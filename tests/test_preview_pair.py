"""Managed preview lifecycle tests; no listeners, subprocesses or real DBs touched."""
import contextlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from types import SimpleNamespace

spec = importlib.util.spec_from_file_location('readiness_preview', Path(__file__).resolve().parents[1] / 'scripts/sfi-phase2-preview.py')
preview = importlib.util.module_from_spec(spec)
spec.loader.exec_module(preview)


class PairedPreviewTests(unittest.TestCase):
    def storage(self, backend):
        root = backend / 'instance/sfi'
        run = root / 'run'
        run.mkdir(parents=True, exist_ok=True)
        return SimpleNamespace(root=root, run=run, databases=root/'databases', config=root/'config')

    def run_action(self, action):
        with tempfile.TemporaryDirectory() as folder, \
             patch('sys.argv', ['preview', '--workspace', folder, '--phase', 'phase2f', action]), \
             patch.object(preview.preview, 'listener', return_value=None), \
             patch.object(preview, 'backend_listener', return_value=None), \
             patch.object(preview, 'storage_paths', side_effect=lambda backend: self.storage(backend)), \
             patch.object(preview.subprocess, 'run') as run, \
             contextlib.redirect_stdout(io.StringIO()) as output:
            preview.main()
            return folder, run.call_args_list, output.getvalue()

    def test_stopping_already_stopped_pair_is_safe(self):
        folder, calls, _ = self.run_action('stop')
        self.assertEqual(len(calls), 1)
        command = calls[0].args[0]
        self.assertEqual(command[-1], 'stop')
        self.assertIn(str(Path(folder, 'worktrees/phase2f/Frontend')), command)

    def test_phase2f_status_selects_integrated_paths_and_current_configuration(self):
        folder, calls, output = self.run_action('status')
        self.assertEqual(calls, [])
        self.assertIn(str(Path(folder, 'worktrees/phase2f/Backend')), output)
        self.assertIn('_config.yml,_config.phase2f-local.yml', output)
        self.assertIn(str(Path(folder, 'worktrees/phase2f/Backend/instance/sfi/databases/manufacturer-preview.db')), output)
