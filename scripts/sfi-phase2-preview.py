"""Serve a selected frontend/backend pair using Backend/instance/sfi storage.

Never seeds, imports, or creates database tables. Only known processes from the
same Git repositories on 4500/8605 are replaceable; other previews stay intact.
"""
import argparse
import fcntl
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
from urllib.request import ProxyHandler, build_opener

spec = spec_from_file_location('local_preview', Path(__file__).with_name('sfi-local-preview.py'))
preview = module_from_spec(spec)
spec.loader.exec_module(preview)


def backend_listener():
    output = subprocess.check_output(['ss', '-H', '-ltnp', 'sport = :8605'], text=True)
    if not output.strip():
        return None
    pids = set(map(int, re.findall(r'pid=(\d+)', output)))
    if not pids:
        raise RuntimeError('Backend owner cannot be identified; no process stopped')
    processes = [dict(pid=pid, cwd=Path(f'/proc/{pid}/cwd').resolve(),
                      command=Path(f'/proc/{pid}/cmdline').read_bytes().rstrip(b'\0').decode().split('\0')) for pid in pids]
    if len({p['cwd'] for p in processes}) != 1:
        raise RuntimeError('Mixed backend owners; no process stopped')
    return max(processes, key=lambda p: p['pid'])


def storage_paths(backend):
    spec = spec_from_file_location('sfi_preview_storage', backend / 'storage_paths.py')
    module = module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module.StoragePaths.resolve(backend_root=backend).ensure()


def owned_backend(process, backend):
    if preview.common_directory(process['cwd']) != preview.common_directory(backend):
        raise RuntimeError('Backend belongs to another repository; no process stopped')
    if not any('manufacturer_local.py' in part or part == 'main.py' for part in process['command']):
        raise RuntimeError('Unknown backend command; no process stopped')


def stop_backend(process, backend):
    if not process:
        return
    owned_backend(process, backend)
    if any('manufacturer_local.py' in part for part in process['command']):
        leader = os.getpgid(process['pid'])
        command = Path(f'/proc/{leader}/cmdline').read_bytes().decode()
        if (leader == os.getpgrp() or Path(f'/proc/{leader}/cwd').resolve() != process['cwd']
                or 'manufacturer_local.py' not in command):
            raise RuntimeError('Unknown backend supervisor; no process stopped')
        os.killpg(leader, signal.SIGTERM)
    else:
        os.kill(process['pid'], signal.SIGTERM)
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        try:
            if not backend_listener():
                return
        except (RuntimeError, FileNotFoundError):
            pass
        time.sleep(.2)
    raise RuntimeError('Backend failed to stop; no force kill used')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['start', 'restart', 'status', 'stop', 'refresh'])
    parser.add_argument('--workspace', type=Path, default=Path(__file__).resolve().parents[2])
    parser.add_argument('--frontend', type=Path)
    parser.add_argument('--backend', type=Path)
    parser.add_argument('--python', type=Path)
    parser.add_argument('--phase', choices=['phase2d', 'phase2e', 'phase2f'], default='phase2f')
    args = parser.parse_args()
    root = args.workspace.resolve()
    here = Path(__file__).resolve().parents[1]
    frontend = (args.frontend or (here if here.is_relative_to(root) else root / 'worktrees' / args.phase / 'Frontend')).resolve()
    backend = (args.backend or frontend.parent / 'Backend').resolve()
    if not backend.is_dir() and (root / 'SFI-Backend').is_dir():
        backend = root / 'SFI-Backend'
    paths = storage_paths(backend)
    os.umask(0o077)
    config = '_config.yml,_config.' + args.phase + '-local.yml'
    database = paths.databases / 'manufacturer-preview.db'
    configuration = paths.config / 'local-preview.json'
    with (paths.run / 'preview.lock').open('w') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        front, back = preview.listener(4500), backend_listener()
        if args.action == 'status':
            for name, process in [('frontend', front), ('backend', back)]:
                print(json.dumps({**process, 'service': name, 'cwd': str(process['cwd'])} if process else dict(service=name, running=False)))
            print('Selected source:', frontend, 'and', backend, '\nConfig:', config, '\nPrivate database:', database,
                  '\nPrivate configuration:', configuration)
            return
        if front:
            preview.owned_jekyll(front, frontend)
        if back:
            owned_backend(back, backend)
        front_command = [sys.executable, str(frontend / 'scripts/sfi-local-preview.py'), '--source', str(frontend),
                         '--host', '127.0.0.1', '--port', '4500', '--destination', '/tmp/sfi-instance-storage-site',
                         '--config', config, '--force-polling']
        if args.action == 'stop':
            subprocess.run([*front_command, 'stop'], check=True)
            stop_backend(back, backend)
            return
        if not database.is_file() or not configuration.is_file():
            raise RuntimeError('Securely provision the existing private database and configuration under Backend/instance/sfi first; startup never seeds records')
        candidates = [backend / '.venv/bin/python', backend / 'venv/bin/python', root / 'SFI-Backend/venv/bin/python']
        python = args.python or next((p for p in candidates if p.is_file()), Path(sys.executable))
        env = dict(os.environ, PYTHON_DOTENV_DISABLED='1', SFI_DATABASE_URI='sqlite://',
                   SFI_PRIVATE_DATA_DIR=str(paths.root), JEKYLL_ENV='development', IS_PRODUCTION='false', PYTHONUNBUFFERED='1')
        back_command = [str(python), str(backend / 'scripts/manufacturer_local.py'), '--database', str(database),
                        '--configuration', str(configuration), '--port', '8605', '--reload']
        restart = args.action in ('restart', 'refresh')
        if back and (restart or back['cwd'] != backend):
            stop_backend(back, backend)
            back = None
        if not back:
            with (paths.run / 'backend-preview.log').open('ab') as log:
                child = subprocess.Popen(back_command, cwd=backend, env=env, stdin=subprocess.DEVNULL,
                                         stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
            (paths.run / 'backend-preview.json').write_text(json.dumps(dict(pid=child.pid, source=str(backend),
                command=back_command, database=str(database)), indent=2) + '\n')
            opener = build_opener(ProxyHandler({}))
            deadline = time.monotonic() + 90
            while time.monotonic() < deadline:
                if child.poll() is not None:
                    raise RuntimeError('Backend startup failed; inspect the private run/backend-preview.log')
                try:
                    with opener.open('http://localhost:8605/api/sfi/health', timeout=2) as response:
                        if response.status == 200:
                            break
                except OSError:
                    pass
                time.sleep(.3)
            else:
                raise RuntimeError('Backend startup timed out')
        subprocess.run([*front_command, 'restart' if restart or (front and front['cwd'] != frontend) else 'start'],
                       cwd=frontend, env=env, check=True)
        print('Frontend: http://localhost:4500/\nManufacturer hub: http://localhost:4500/sfi-manufacturer-management/'
              '\nAPI: http://localhost:8605/api/sfi/health')


if __name__ == '__main__':
    main()
