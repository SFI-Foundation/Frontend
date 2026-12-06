"""Manage the private local Phase 2 pair on the user's selected 4500/8605 ports.

No DB creation, imports, or seeding at server startup. Independent 4600/8606
and all other listeners are left alone. Only known SFI processes are replaceable.
"""
import argparse
import fcntl
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
from urllib.request import ProxyHandler, build_opener
from importlib.util import module_from_spec, spec_from_file_location
spec=spec_from_file_location('local_preview',Path(__file__).with_name('sfi-local-preview.py'))
preview=module_from_spec(spec);spec.loader.exec_module(preview)


def backend_listener():
    output=subprocess.check_output(['ss','-H','-ltnp','sport = :8605'],text=True)
    if not output.strip():return None
    pids=set(map(int,re.findall(r'pid=(\d+)',output)))
    if not pids:raise RuntimeError('Backend owner cannot be identified; no process stopped')
    processes=[]
    for pid in pids:
        processes.append(dict(pid=pid,cwd=Path(f'/proc/{pid}/cwd').resolve(),command=Path(f'/proc/{pid}/cmdline').read_bytes().rstrip(b'\0').decode().split('\0')))
    if len({p['cwd'] for p in processes})!=1:raise RuntimeError('Mixed backend owners; no process stopped')
    return max(processes,key=lambda p:p['pid'])


def stop_backend(process,source,original,state):
    if not process:return
    command=process['command']
    if process['cwd']==original and 'main.py' in command:
        os.kill(process['pid'],signal.SIGTERM)
    elif process['cwd']==source and any('manufacturer_local.py' in a for a in command):
        saved=json.loads(state.read_text()) if state.exists() else {}
        leader=saved.get('pid')
        if not leader or os.getpgid(process['pid'])!=leader:raise RuntimeError('Unknown backend supervisor; no process stopped')
        if Path(f'/proc/{leader}/cwd').resolve()!=source:raise RuntimeError('Supervisor changed')
        os.killpg(leader,signal.SIGTERM)
    else:raise RuntimeError('Unrelated backend on 8605; no process stopped')
    deadline=time.monotonic()+20
    while True:
        try:
            if not backend_listener():break
        except (RuntimeError, FileNotFoundError):
            pass  # Socket teardown can briefly have no identifiable owner.
        if time.monotonic()>deadline:raise RuntimeError('Backend failed to stop; no force kill used')
        time.sleep(.2)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['start','restart','status','stop','refresh'])
    parser.add_argument('--workspace',type=Path,required=True)
    parser.add_argument('--phase', choices=['phase2d','phase2e','phase2f'], default='phase2d')
    args=parser.parse_args();root=args.workspace.resolve()
    frontend=root/('worktrees/'+args.phase+'/Frontend');backend=root/('worktrees/'+args.phase+'/Backend')
    private=root/('sfi-private-data/'+args.phase);private.mkdir(parents=True,exist_ok=True,mode=0o700);os.chmod(private,0o700)
    os.umask(0o077)
    state=private/'backend-preview.json'
    config='_config.yml,_config.'+args.phase+'-local.yml'
    with (private/'preview.lock').open('w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        front=preview.listener(4500);back=backend_listener()
        if args.action=='status':
            for name,process in [('frontend',front),('backend',back)]:
                print(json.dumps({**process,'service':name,'cwd':str(process['cwd'])} if process else dict(service=name,running=False)))
            print('Selected source:',frontend,'and',backend,'\nConfig:',config,'\nPrivate database:',private/'manufacturer-preview.db')
            return
        if front:preview.owned_jekyll(front,frontend)
        known_sources={root/('worktrees/'+phase+'/Backend'): root/('sfi-private-data/'+phase+'/backend-preview.json') for phase in ('phase2d','phase2e','phase2f')}
        if back and not ((back['cwd'] in known_sources and any('manufacturer_local.py' in a for a in back['command'])) or (back['cwd']==root/'SFI-Backend' and 'main.py' in back['command'])):
            raise RuntimeError('Unrelated backend on 8605; nothing was stopped')
        front_command=[sys.executable,str(frontend/'scripts/sfi-local-preview.py'),'--source',str(frontend),'--host','127.0.0.1','--port','4500','--destination','/tmp/sfi-'+args.phase+'-site','--config',config,'--force-polling']
        if args.action=='stop':
            subprocess.run([*front_command,'stop'],check=True)
            if back:stop_backend(back,back['cwd'],root/'SFI-Backend',known_sources.get(back['cwd'],state))
            return
        if not (private/'manufacturer-preview.db').is_file() or not (private/'local-configuration.json').is_file():raise RuntimeError('Prepare private local database and configuration first')
        env=dict(os.environ,PYTHON_DOTENV_DISABLED='1',SFI_DATABASE_URI='sqlite://',JEKYLL_ENV='development',IS_PRODUCTION='false',PYTHONUNBUFFERED='1')
        back_command=[str(root/'SFI-Backend/venv/bin/python'),'scripts/manufacturer_local.py','--database',str(private/'manufacturer-preview.db'),'--configuration',str(private/'local-configuration.json'),'--port','8605','--reload']
        restart=args.action in ('restart','refresh')
        if back and (restart or back['cwd']!=backend):
            stop_backend(back,back['cwd'],root/'SFI-Backend',known_sources.get(back['cwd'],state));back=None
        if not back:
            with (private/'backend-preview.log').open('ab') as log:
                child=subprocess.Popen(back_command,cwd=backend,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
            state.write_text(json.dumps(dict(pid=child.pid,source=str(backend),command=back_command,database=str(private/'manufacturer-preview.db')),indent=2))
            opener=build_opener(ProxyHandler({}));deadline=time.monotonic()+30
            while True:
                if child.poll() is not None:raise RuntimeError('Backend startup failed; inspect private local log')
                try:
                    with opener.open('http://localhost:8605/api/sfi/health',timeout=2) as response:
                        if response.status==200:break
                except OSError:pass
                if time.monotonic()>deadline:raise RuntimeError('Backend startup timed out')
                time.sleep(.3)
        subprocess.run([*front_command,'restart' if restart or (front and front['cwd']!=frontend) else 'start'],cwd=frontend,env=env,check=True)
        print('Manufacturer Accounts: http://localhost:4500/sfi-manufacturer-accounts/\nRequest Access: http://localhost:4500/sfi-manufacturer-access/\nMy Manufacturer: http://localhost:4500/sfi-my-manufacturer/\nDashboard: http://localhost:4500/sfi-manufacturer-records/\nImport Records: http://localhost:4500/sfi-import-records/\nImport History: http://localhost:4500/sfi-import-history/\nAPI: http://localhost:8605/api/sfi/health')


if __name__=='__main__':
    main()
