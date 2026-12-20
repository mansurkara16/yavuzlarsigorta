"""SMDYCODE 1.4. Read-only scans on a disposable x64 Linux worker."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tarfile
import tempfile
import urllib.request

RELEASES = {
    'gitleaks': ('gitleaks/gitleaks','v8.30.1','gitleaks_8.30.1_linux_x64.tar.gz'),
    'osv-scanner': ('google/osv-scanner','v2.8.0','osv-scanner_linux_amd64'),
    'lychee': ('lycheeverse/lychee','lychee-v0.24.2','lychee-x86_64-unknown-linux-gnu.tar.gz'),
}

def download(name, folder):
    repo, tag, filename = RELEASES[name]
    url = f'https://api.github.com/repos/{repo}/releases/tags/{tag}'
    with urllib.request.urlopen(url, timeout=30) as response:
        assets = json.load(response)['assets']
    asset = next((a for a in assets if a['name']==filename),None)
    if not asset:
        raise ValueError([a['name'] for a in assets if 'linux' in a['name']])
    package = folder / filename
    with urllib.request.urlopen(asset['browser_download_url'],timeout=90) as response, package.open('wb') as dest:
        shutil.copyfileobj(response,dest)
    if asset.get('digest') != 'sha256:'+hashlib.sha256(package.read_bytes()).hexdigest():
        raise RuntimeError('Missing or invalid upstream release digest')
    exe = folder / name
    if filename.endswith('.gz'):
        with tarfile.open(package) as archive:
            entry = next(m for m in archive if m.isfile() and Path(m.name).name==name)
            with archive.extractfile(entry) as src, exe.open('wb') as dest:
                shutil.copyfileobj(src,dest)
    else:
        package.rename(exe)
    exe.chmod(0o700)
    print(name, tag, asset['digest'],flush=True)
    return exe

def run(name,folder):
    exe = download(name,folder)
    if name=='gitleaks':
        # Export current tracked files only. Never print matching lines or secrets.
        source=folder/'source'
        source.mkdir()
        subprocess.run(['git','checkout-index','--all','--prefix='+str(source)+'/'],check=True)
        for path in source.rglob('*'):
            if path.is_symlink():
                path.unlink()
        result=subprocess.run([exe,'dir','--redact','--no-banner','--ignore-gitleaks-allow','--exit-code','17',source],
                              cwd=folder,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        if result.returncode==17:
            sys.exit('Potential secrets found. Inspect locally with redaction.')
        if result.returncode:
            sys.exit('Secret scanner execution failed.')
    elif name=='lychee':
        pages=sorted(Path('.').glob('*.html'))
        if not pages:
            sys.exit('No pages')
        subprocess.run([exe,'--offline','--root-dir',str(Path.cwd()),*pages],check=True)
    else:
        lock=Path(sys.argv[2])
        if not lock.is_file():
            sys.exit('Dependency lock not found')
        data=json.loads(lock.read_text(encoding='utf-8-sig'))
        if not (data.get('dependencies') or len(data.get('packages',{}))>1):
            sys.exit('Empty dependency lock')
        target=folder/lock.name
        shutil.copyfile(lock,target)
        print('Lock',lock,flush=True)
        subprocess.run([exe,'scan','source','--offline','--download-offline-databases','--lockfile',target],cwd=folder,check=True)
    print(name,'PASS')

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as tmp:
        run(sys.argv[1],Path(tmp))
