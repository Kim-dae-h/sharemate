#!/usr/bin/env python3
"""ShareMate 일자별 백업 도구. daily-backup 브랜치의 최상위 폴더에서 실행한다.

  python3 tools/backup.py js
      실제 사이트 코드를 읽는 JavaScript를 출력한다. Cloudflare execute 도구에 그대로 넣는다(읽기 전용).
      GitHub main의 코드와 같은 조각은 번호로, 다른 조각만 글자로 돌려준다.
  python3 tools/backup.py save YYYY-MM-DD live.json [커밋]
      위 결과(live.json)를 원본으로 복원하고 SHA-256이 맞을 때만 backups/날짜/ 에 저장한다.
"""
import hashlib, json, re, subprocess, sys
from pathlib import Path

ACCOUNT = "2e0180e0c8347d4af16313ee0995a351"
DB = "0706dd98-c07b-49ac-8ef8-2a389d66f270"
SECRET = re.compile(r"sk_(live|test)_[A-Za-z0-9]{10,}|rk_live_\w{10,}|whsec_\w{10,}|gh[pousr]_\w{20,}|github_pat_\w{20,}"
                    r"|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|sk-ant-[\w-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY")

def git(*a): return subprocess.run(["git", *a], check=True, capture_output=True).stdout
def tree(ref): return [f for f in git("ls-tree", "-rz", "--name-only", ref).decode().split("\0") if f]
def worker(ref):
    c = sorted(f for f in tree(ref) if re.fullmatch(r"versions/[^/]+/src/worker\.js", f))
    if not c: sys.exit("main에서 versions/*/src/worker.js를 찾지 못함")
    return c[-1]
def h(s): return hashlib.sha256(s.encode()).hexdigest()
def split(t):
    """내용을 기준으로 약 2KB 조각으로 나눈다. 일부만 바뀌면 그 주변 조각만 달라진다."""
    out, cur = [], ""
    for p in re.split(r"(?<=\n)|(?<=\],)", t):
        cur += p
        if p and h(p)[:2] < "08": out.append(cur); cur = ""
    return out + ([cur] if cur else [])

def js(ref):
    known = list(dict.fromkeys(h(p)[:12] for p in split(git("show", f"{ref}:{worker(ref)}").decode())))
    print("""async () => {
const known=new Map(%s.map((k,i)=>[k,i]));
const h=async s=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,"0")).join("");
const p="/accounts/%s";
const c=await cloudflare.request({method:"GET",path:p+"/workers/scripts/sharemate/content/v2"});
const b=c.slice(0,c.indexOf("\\r\\n"));
const parts=c.split(b).slice(1,-1).map(x=>x.slice(x.indexOf("\\r\\n\\r\\n")+4,-2));
if(parts.length!==1) return {error:"파일이 "+parts.length+"개라 도구를 고쳐야 함"};
const t=parts[0], ops=[];
const chunks=[]; let cur="";
for(const s of t.split(/(?<=\\n)|(?<=\\],)/)){ cur+=s; if(s&&(await h(s)).slice(0,2)<"08"){chunks.push(cur);cur="";} }
if(cur) chunks.push(cur);
for(const s of chunks){ const i=known.get((await h(s)).slice(0,12)); const l=ops[ops.length-1];
 if(i===undefined) ops.push(s); else if(Array.isArray(l)&&l[1]+1===i) l[1]=i; else ops.push([i,i]); }
const d=await cloudflare.request({method:"GET",path:p+"/workers/scripts/sharemate/deployments"});
const q=await cloudflare.request({method:"POST",path:p+"/d1/database/%s/query",body:{sql:"select sql from sqlite_master where sql is not null and name not like 'sqlite_%%' and name not like '_cf_%%' order by type desc,name"}});
return {sha256:await h(t),deployed:d.result.deployments[0].created_on,ops,schema:q.result[0].results.map(r=>r.sql)};
}""" % (json.dumps(known, separators=(",", ":")), ACCOUNT, DB))

def save(day, live, ref):
    if not re.fullmatch(r"\d{4}-\d\d-\d\d", day): sys.exit("날짜 형식 오류")
    out = Path("backups") / day
    wk, files = worker(ref), {f: git("show", f"{ref}:{f}") for f in tree(ref)}
    info = {"date": day, "github_main": git("rev-parse", ref).decode().strip()}
    data = {f"github/{f}": b for f, b in files.items()}
    if live:
        L = json.loads(Path(live).read_text())
        known = list({h(p)[:12]: p for p in split(files[wk].decode())}.values())
        text = "".join(o if isinstance(o, str) else "".join(known[o[0]:o[1] + 1]) for o in L["ops"])
        if h(text) != L["sha256"]: sys.exit("복원한 코드가 실제 사이트와 다름. 저장하지 않음")
        data["site/worker.js"] = text.encode()
        data["site/db-schema.sql"] = ("-- 실제 사이트 DB 구조만 저장 (고객 데이터 없음)\n" + "".join(s + ";\n" for s in L["schema"])).encode()
        info.update(site_deployed_at=L["deployed"], site_sha256=L["sha256"], site_equals_github=text.encode() == files[wk])
    bad = [f for f, b in data.items() if SECRET.search(b.decode("utf-8", "ignore"))]
    if bad: sys.exit("비밀 키로 보이는 값이 있어 중단: " + ", ".join(bad))
    data["info.json"] = (json.dumps(info, ensure_ascii=False, indent=2) + "\n").encode()
    if out.exists(): sys.exit(f"{out} 이 이미 있음")
    prev = sorted(p for p in Path("backups").glob("*") if p.is_dir())
    for f, b in data.items():
        p = out / f; p.parent.mkdir(parents=True, exist_ok=True); p.write_bytes(b)
    if prev:
        old = {str(p.relative_to(prev[-1])) for p in prev[-1].rglob("*") if p.is_file()} - {"info.json"}
        new = set(data) - {"info.json"}
        ch = [f for f in sorted(old | new) if f not in old or f not in new or (prev[-1] / f).read_bytes() != data[f]]
        print(f"{prev[-1].name}과 비교해 바뀐 파일:", ch or "없음")
    print(json.dumps(info, ensure_ascii=False))

a = sys.argv[1:]
if a[:1] == ["js"]: js(a[1] if len(a) > 1 else "origin/main")
elif a[:1] == ["save"] and len(a) >= 3: save(a[1], None if a[2] == "-" else a[2], a[3] if len(a) > 3 else "origin/main")
else: sys.exit(__doc__)
