#!/usr/bin/env python3
"""Disposable fictional API fixture. Never reads customer configuration or data.

Run with the backend venv Python, PYTHON_DOTENV_DISABLED=1, SFI_DATABASE_URI=sqlite://:
  python scripts/sfi-certification-fixture.py --backend /path/to/merged/Backend
The database and documents live in a new tempfile directory and are removed on exit.
"""
import argparse
from pathlib import Path
import os
import sys

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--backend',type=Path,required=True)
p.add_argument('--port',type=int,default=8608)
p.add_argument('--document',type=Path,help='Optional destination for a generated fictional Word document')
args=p.parse_args()
if args.port in (8605,8607) or not 1024<args.port<65536:
    p.error('Choose an isolated secondary port, never the customer backend port.')
os.environ['PYTHON_DOTENV_DISABLED']='1'
os.environ['SFI_DATABASE_URI']='sqlite://'
os.environ['IS_PRODUCTION']='false'
sys.path[:0]=[str(args.backend.resolve()),str(args.backend.resolve()/'tests')]
from test_certification_reminders import CertificationWorkflowTests,facts
from sqlalchemy import select
from sqlalchemy.orm import Session
from __init__ import db
from model.sfi_manufacturer import TestReport
from model.sfi_record_management import RecordState
from model.sfi_expiration import Notification
from werkzeug.serving import run_simple
if args.document:
    from fixtures.documents import example_document
    document=example_document()
    if args.document.exists() and args.document.read_bytes()!=document:
        p.error('Refusing to overwrite an existing document')
    args.document.write_bytes(document)

fixture=CertificationWorkflowTests()
try:
    fixture.setUp()
    fixture.recipient()
    fixture.grant('bob',1)
    fixture.enable_intervals()
    fixture.set_facts()
    # More than one server page, plus explicit missing/unverified/lifecycle states.
    with fixture.app.app_context(),Session(db.engine) as session:
        for i in range(56):
            report=TestReport(manufacturer_id=fixture.makers[0],identity=f'fictional-dashboard-{i}',number=f'QA-DASH-{i:03}')
            session.add(report);session.flush()
            source=facts('2028-02-29' if i==0 else '2028-02-28' if i==1 else '2028-08-31')
            if i==2:source=facts(None,'missing')
            if i==3:source=facts(verification='unverified')
            if i==4:source=facts(lifecycle='held')
            if i==5:source=facts(lifecycle='removed')
            session.add(RecordState(record_type='reports',record_key=str(report.id),manufacturer_id=report.manufacturer_id,revision=1,archived=i==6,details={'certification':source}))
        session.commit()
    fixture.plan()
    # Inert delivery is a hard fixture precondition, not a browser mock.
    assert fixture.app.config['SFI_LIVE_NOTIFICATION_DELIVERY'] is False
    with fixture.app.app_context(),Session(db.engine) as session:
        assert all(n.state!='delivered' for n in session.scalars(select(Notification)))
    print('Fictional certification API ready; disposable database; live delivery disabled.',flush=True)
    run_simple('127.0.0.1',args.port,fixture.app,use_reloader=False,threaded=True)
finally:
    fixture.doCleanups()
