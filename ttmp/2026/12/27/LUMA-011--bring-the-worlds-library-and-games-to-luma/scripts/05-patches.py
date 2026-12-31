"""Check supplied patch direction and overlap against a scratch copy of source/."""
import subprocess, sys, tempfile, shutil
from pathlib import Path
root = Path(sys.argv[1]).resolve()
def check(folder, patches, *args):
    result = subprocess.run(["git","apply","--check",*args,*patches],cwd=folder,stderr=subprocess.PIPE)
    return "clean" if not result.returncode else result.stderr.decode().splitlines()[0]
u=root/"source/understorey"
n=root/"source/ninety-nine"
for patch in sorted((root/"branches").glob("*.patch")):
    target = u if patch.name.startswith("under") else n
    print(patch.name, "forward", check(target,[patch]),"reverse",check(target,[patch],"--reverse"))
with tempfile.TemporaryDirectory() as tmp:
    d=Path(tmp)/"nine"
    shutil.copytree(n,d)
    for patch in sorted((root/"branches").glob("n-*.patch"),key=lambda p: ("wip" in p.name,p.name)):
        status=check(d,[patch])
        print("sequential",patch.name,status)
        if status=="clean":
            subprocess.run(["git","apply","--whitespace=nowarn",patch],cwd=d,check=True)
