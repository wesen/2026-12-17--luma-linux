"""Run from the repository root with the Dec 25 zip. Reads, never applies patches."""
from pathlib import Path
from itertools import combinations
from zipfile import ZipFile
from tempfile import TemporaryDirectory
import hashlib, json, subprocess, sys

BASE = "b84a28a"
LOCAL = "9cc68f3"
path = Path(sys.argv[1])
digest = hashlib.sha256(path.read_bytes()).hexdigest()
if digest != "29489895a0b9585bcc1b345e596b465685578a0c4e78c1c9312dc4921455b960":
    raise SystemExit("Expected the Dec 25 worlds-workspace.zip")
print("Archive SHA-256", digest)
z = ZipFile(path)
names = [p.removeprefix("worlds-workspace/") for p in z.namelist() if not p.endswith("/")]
def subtree(prefix):
    return {p[len(prefix):]:z.read("worlds-workspace/"+p) for p in names if p.startswith(prefix)}
def git(*args):
    return subprocess.check_output(["git", *args])
def tracked(commit, subdir):
    ref = commit+":worlds/"+subdir
    return {p:git("show", ref+"/"+p) for p in git("ls-tree","-r","--name-only",ref).decode().splitlines()}

apps = ["book","understorey","ninety-nine"]
libs = {BASE:tracked(BASE,"lib"),LOCAL:tracked(LOCAL,"lib")}
vendor = tracked(LOCAL,"vendor")
for name in apps:
    root = f"source/{name}/"
    libs[name] = subtree(root+"site/lib/")
    ready = subtree(f"ready/{name}/")
    print(name, len(ready), "ready files,", sum(map(len,ready.values())), "bytes. Identical vendor tree:", vendor==subtree(root+"site/vendor/"))
    if name=="book":
        for folder in ["src/demos","site/plays","site/posters"]:
            files = subtree(root+folder+"/")
            print(folder,len(files),"files,",sum(p.endswith(".js") for p in files),"js")
        print("Local scenes vs book demos:",{p:subtree(root+"src/demos/").get(p)==v for p,v in tracked(LOCAL,"scenes").items()})
        print("Chapters:",[c["title"] for c in json.loads(subtree(root+"src/")["contents.json"])])
print("Recursive site/lib or worlds/lib, all file types")
for a,b in combinations(libs,2):
    A,B=libs[a],libs[b]
    same=sum(A[k]==B[k] for k in A.keys() & B.keys())
    print(a,len(A),b,len(B),"equal",same,"changed",len(A.keys() & B.keys())-same,"only first",len(A.keys()-B.keys()),"only second",len(B.keys()-A.keys()))
common=set.intersection(*(set(libs[a]) for a in apps))
print("Three archive libs: shared names",len(common),"identical",sum(len({libs[a][k] for a in apps})==1 for k in common))
base,local = libs[BASE],libs[LOCAL]
edits=[p for p in base if local[p]!=base[p]]
print("Local edits",edits)
with TemporaryDirectory() as tmp:
    paths = [Path(tmp)/s for s in ("local","base","incoming")]
    for name in apps:
        print(name, "changed vs original:", " ".join(sorted(k for k in base if libs[name].get(k)!=base[k])))
        for p in edits:
            for dest,tree in zip(paths,[local,base,libs[name]]):
                dest.write_bytes(tree[p])
            result=subprocess.run(["git","merge-file","-p","-L","Luma","-L","import","-L",name,*paths],stdout=subprocess.PIPE)
            if result.returncode>127: raise SystemExit("merge-file failed")
            lines = result.stdout.decode().splitlines()
            print(name,p,"conflicts",result.returncode)
            for i,l in enumerate(lines):
                if l.startswith("<<<<<<<"):
                    print("  after",next((s.strip()[:88] for s in reversed(lines[:i]) if s.strip()),"start"))
print("Differences across product renderers")
for p in ("stage.js","press.js","session.js","core.js","reverie.js","atlas.js","wander.js","feet.js","listen.js","tables.js","exact.js"):
    print(p,*(hashlib.sha256(libs[x][p]).hexdigest()[:12] if p in libs[x] else "-" for x in libs))
