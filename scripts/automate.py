#!/usr/bin/env python3
"""One-command check + package for AniStage Studio."""
import subprocess, sys, zipfile, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
def run(cmd):
    print('+', ' '.join(cmd)); r = subprocess.run(cmd, cwd=root); return r.returncode
code = run(['node', 'tests/run-tests.js'])
# secret scan
bad = []
for p in root.rglob('*'):
    if p.is_file() and p.suffix in {'.js','.html','.md','.json','.py','.css'} and 'screenshots' not in str(p):
        txt = p.read_text(errors='ignore')
        if re.search(r'sk-[A-Za-z0-9]{20,}|gsk_[A-Za-z0-9]{20,}', txt): bad.append(str(p))
print('secret scan:', 'FAIL '+str(bad) if bad else 'clean')
if code or bad: sys.exit(1)
if '--package' in sys.argv:
    out = root.parent / 'anistage-studio-package.zip'
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for p in sorted(root.rglob('*')):
            if p.is_file() and '.git' not in p.parts: z.write(p, p.relative_to(root.parent))
    print('packaged:', out)
print('ALL CHECKS PASSED')
