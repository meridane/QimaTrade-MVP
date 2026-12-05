#!/usr/bin/env python3
"""QES single controller; permanent host: Kali. Ubuntu is controlled through SSH."""
from __future__ import annotations
import argparse, base64, hashlib, json, os, re, sqlite3, subprocess, sys, time, urllib.parse, urllib.request, uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
try:
    import yaml
except ImportError:
    raise SystemExit("Install dependency: python3 -m pip install --user PyYAML")

HERE=Path(__file__).resolve().parent
ENV_FILE=HERE/"controller.env"
DB_FILE=HERE/"qes_controller_state.sqlite3"
REPO=os.getenv("QES_GITHUB_REPO","meridane/QimaTrade-MVP")
BRANCH=os.getenv("QES_GITHUB_BRANCH","chore/qes-mission-control-bootstrap")
REGISTRY="QES-MISSIONS/MISSION_REGISTRY.yml"
KALI_SESSION=os.getenv("QES_KALI_SESSION_ID","ses_dd9f83e43ffeYZFPprZk36uw")
UBUNTU_SESSION=os.getenv("QES_UBUNTU_SESSION_ID","ses_dd787a5f3ffejHKZyRU9gOr3Ee")
SSH_HOST=os.getenv("QES_UBUNTU_SSH_HOST","ubuntu")
PORT=int(os.getenv("QES_OPENCODE_PORT","49374"))

def load_env():
    if ENV_FILE.exists():
        for line in ENV_FILE.read_text().splitlines():
            line=line.strip()
            if line and not line.startswith("#") and "=" in line:
                k,v=line.split("=",1); os.environ.setdefault(k.strip(),v.strip().strip('"').strip("'"))

def run(cmd, data=None, timeout=60):
    p=subprocess.run(cmd,input=data,text=True,capture_output=True,timeout=timeout)
    if p.returncode: raise RuntimeError((p.stderr or p.stdout)[-2500:])
    return p.stdout

def fetch(path):
    url=f"https://raw.githubusercontent.com/{REPO}/{urllib.parse.quote(BRANCH,safe='/')}/{path}"
    req=urllib.request.Request(url,headers={"User-Agent":"QES-Controller/1.0"})
    with urllib.request.urlopen(req,timeout=30) as r: return r.read()

def gh_api(endpoint, method="GET", body=None):
    cmd=["gh","api",endpoint,"--method",method]
    raw=None
    if body is not None: cmd+=["--input","-"]; raw=json.dumps(body,ensure_ascii=False)
    out=run(cmd,raw,60)
    return json.loads(out) if out.strip() else {}

def publish(path, content, message):
    endpoint=f"repos/{REPO}/contents/{path}"
    old=None
    try: old=gh_api(endpoint+"?ref="+urllib.parse.quote(BRANCH,safe=""))
    except Exception: pass
    body={"message":message,"content":base64.b64encode(content.encode()).decode(),"branch":BRANCH}
    if isinstance(old,dict) and old.get("sha"): body["sha"]=old["sha"]
    return gh_api(endpoint,"PUT",body)

def load_registry():
    raw=fetch(REGISTRY)
    return yaml.safe_load(raw.decode()),hashlib.sha256(raw).hexdigest()

def state_db():
    c=sqlite3.connect(DB_FILE)
    c.execute("""CREATE TABLE IF NOT EXISTS dispatches(
      mission TEXT, role TEXT, attempt TEXT, prompt_sha TEXT, status TEXT,
      created_utc TEXT, detail TEXT, PRIMARY KEY(mission,role,attempt))""")
    c.execute("""CREATE TABLE IF NOT EXISTS verdicts(
      mission TEXT PRIMARY KEY, verdict TEXT, created_utc TEXT, evidence TEXT)""")
    return c

def find_mission(registry, mid):
    return next((m for m in registry.get("missions",[]) if m.get("id")==mid),None)

def check_deps(registry, mission):
    statuses={m["id"]:m.get("final_verdict",m.get("status")) for m in registry.get("missions",[])}
    missing=[d for d in mission.get("depends_on",[]) if statuses.get(d)!="PASS"]
    if missing: raise RuntimeError("Dependencies not PASS: "+", ".join(missing))

def status(registry, sha):
    cur=registry.get("current",{})
    print("Repository:",REPO)
    print("Branch:",BRANCH)
    print("Registry SHA-256:",sha)
    print("Current mission:",cur.get("mission_id"))
    print("Current status:",cur.get("status"))
    print("Proposed/final verdict:",cur.get("final_verdict",cur.get("proposed_verdict")))
    print("Next mission unlocked:",cur.get("next_mission_unlocked",False))
    for m in registry.get("missions",[]):
        print(f"{m.get('order')} | {m.get('id')} | {m.get('status')} | deps={m.get('depends_on',[])}")
    if cur.get("status")=="IN_PROGRESS" or not cur.get("next_mission_unlocked",False):
        print("GATE CLOSED: no new mission may be dispatched.")

def password():
    p=Path.home()/".config/opencode/service.json"
    if not p.exists(): raise RuntimeError("OpenCode service.json not found")
    data=json.loads(p.read_text()); found=[]
    def walk(x):
        if isinstance(x,dict):
            for k,v in x.items():
                if k.lower() in ("password","serverpassword","server_password") and isinstance(v,str): found.append(v)
                else: walk(v)
        elif isinstance(x,list):
            for v in x: walk(v)
    walk(data)
    if not found: raise RuntimeError("OpenCode service password not found")
    return found[0]

def headers(pw):
    token=base64.b64encode(("opencode:"+pw).encode()).decode()
    return {"Authorization":"Basic "+token,"Content-Type":"application/json","Accept":"application/json"}

def local_post(session,payload):
    sid=urllib.parse.quote(session,safe="")
    req=urllib.request.Request(f"http://127.0.0.1:{PORT}/api/session/{sid}/prompt",
      data=json.dumps(payload).encode(),headers=headers(password()),method="POST")
    with urllib.request.urlopen(req,timeout=900) as r:
        raw=r.read(); return json.loads(raw.decode()) if raw else {}

REMOTE = r'''
import sys,json,os,base64,urllib.request,urllib.parse
x=json.load(sys.stdin); d=json.load(open(os.path.expanduser("~/.config/opencode/service.json")))
p=[]
def w(o):
 if isinstance(o,dict):
  for k,v in o.items():
   if k.lower() in ("password","serverpassword","server_password") and isinstance(v,str): p.append(v)
   else: w(v)
 elif isinstance(o,list):
  for v in o: w(v)
w(d)
if not p: raise SystemExit("OpenCode server password missing")
s=urllib.parse.quote(x["session"],safe="")
t=base64.b64encode(("opencode:"+p[0]).encode()).decode()
q=urllib.request.Request("http://127.0.0.1:"+str(x["port"])+"/api/session/"+s+"/prompt",
 data=json.dumps(x["payload"]).encode(),headers={"Authorization":"Basic "+t,"Content-Type":"application/json","Accept":"application/json"},method="POST")
with urllib.request.urlopen(q,timeout=900) as r:
 z=r.read(); print(z.decode() if z else "{}")
'''

def ubuntu_post(session,payload):
    req={"session":session,"port":PORT,"payload":payload}
    out=run(["ssh","-o","BatchMode=yes","-o","ConnectTimeout=12",SSH_HOST,"python3","-c",REMOTE],
            json.dumps(req),950)
    return json.loads(out) if out.strip() else {}

def text_from(result):
    if isinstance(result,dict) and isinstance(result.get("data"),dict): result=result["data"]
    if isinstance(result,dict):
        parts=result.get("parts",[])
        texts=[p.get("text","") for p in parts if isinstance(p,dict) and p.get("type")=="text"]
        if texts: return "\n".join(texts)
        for k in ("message","result"):
            if isinstance(result.get(k),dict):
                t=text_from(result[k])
                if t:return t
    return ""

def extract(text):
    a="<!-- QES_REPORT_START -->"; b="<!-- QES_REPORT_END -->"
    return text.split(a,1)[1].split(b,1)[0].strip() if a in text and b in text else ""

def validate(report,role,required_count):
    if not report: raise RuntimeError(f"{role}: report markers missing; response not publishable")
    if re.search(r"(?i)(password\s*[:=]|bearer\s+[a-z0-9._-]{12,}|-----BEGIN .*PRIVATE KEY-----)",report):
        raise RuntimeError(f"{role}: possible secret detected; report blocked")
    v=re.search(r"(?im)^\s*(?:[-*]\s*)?Verdict proposé\s*:\s*(PASS|PARTIAL_PASS|BLOCKED|FAIL)\s*$",report)
    if not v: raise RuntimeError(f"{role}: verdict line missing")
    checks=re.findall(r"(?m)^\s*[-*]\s*\[[ xX]\]\s+.+$",report)
    if len(checks)<required_count or not checks or any(re.search(r"\[ \]",x) for x in checks):
        raise RuntimeError(f"{role}: checklist incomplete ({len(checks)}/{required_count})")
    return v.group(1),hashlib.sha256(report.encode()).hexdigest()

def make_prompt(mid,role,mission,attempt,raw):
    digest=hashlib.sha256(raw.encode()).hexdigest()
    return (f"QES mission={mid}; role={role}; attempt={attempt}; source_sha256={digest}\n"
      "Respecte strictement les limites de la mission. Ne crée aucune session et ne lance aucune autre mission.\n"
      "Retourne le rapport complet dans ta réponse entre ces marqueurs exacts :\n"
      "<!-- QES_REPORT_START -->\n[rapport Markdown complet avec 'Verdict proposé: PASS/PARTIAL_PASS/BLOCKED/FAIL' "
      "et checklist '- [x] ...' pour tous les critères]\n<!-- QES_REPORT_END -->\n"
      "N'inclus aucun secret, mot de passe, token ou fichier .env.\n\n"+raw)

def send(role,mission,folder,prompt,attempt):
    session=KALI_SESSION if role=="kali" else UBUNTU_SESSION
    con=state_db()
    con.execute("INSERT INTO dispatches VALUES(?,?,?,?,?,?,?)",
      (mission["id"],role,attempt,hashlib.sha256(prompt.encode()).hexdigest(),"DISPATCHING",
       time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"intent persisted before network request"))
    con.commit()
    payload={"id":"msg_"+uuid.uuid4().hex,"parts":[{"type":"text","text":prompt}]}
    try:
        result=local_post(session,payload) if role=="kali" else ubuntu_post(session,payload)
        report=extract(text_from(result))
        verdict,digest=validate(report,role,len(mission.get("pass_criteria",[])))
        con.execute("UPDATE dispatches SET status=?,detail=? WHERE mission=? AND role=? AND attempt=?",
          ("RESPONSE_RECEIVED",f"verdict={verdict}; report_sha256={digest}",mission["id"],role,attempt))
        con.commit()
        return role,report,verdict,digest
    except Exception as e:
        con.execute("UPDATE dispatches SET status=?,detail=? WHERE mission=? AND role=? AND attempt=?",
          ("AMBIGUOUS",str(e)[:1500],mission["id"],role,attempt))
        con.commit()
        raise
    finally: con.close()

def check_existing_session(role, session):
    path="/api/session/"+urllib.parse.quote(session,safe="")
    command=["opencode","api","get",path] if role=="kali" else ["ssh","-o","BatchMode=yes","-o","ConnectTimeout=12",SSH_HOST,"opencode","api","get",path]
    raw=run(command,timeout=30)
    obj=json.loads(raw)
    if isinstance(obj,dict) and isinstance(obj.get("data"),dict): obj=obj["data"]
    if not isinstance(obj,dict) or obj.get("id")!=session:
        raise RuntimeError(f"{role}: existing OpenCode session identity mismatch")
    print(f"{role}: existing session verified ({session})")

def main():
    load_env()
    global REPO, BRANCH, KALI_SESSION, UBUNTU_SESSION, SSH_HOST, PORT
    REPO=os.getenv("QES_GITHUB_REPO",REPO)
    BRANCH=os.getenv("QES_GITHUB_BRANCH",BRANCH)
    KALI_SESSION=os.getenv("QES_KALI_SESSION_ID",KALI_SESSION)
    UBUNTU_SESSION=os.getenv("QES_UBUNTU_SESSION_ID",UBUNTU_SESSION)
    SSH_HOST=os.getenv("QES_UBUNTU_SSH_HOST",SSH_HOST)
    PORT=int(os.getenv("QES_OPENCODE_PORT",str(PORT)))
    ap=argparse.ArgumentParser(description="QES single controller — run on Kali only")
    ap.add_argument("command",choices=["status","validate","dispatch"])
    ap.add_argument("--mission")
    ap.add_argument("--confirm")
    a=ap.parse_args()
    reg,regsha=load_registry()
    cur=reg.get("current",{})
    if a.command=="status": status(reg,regsha); return 0
    mid=a.mission or cur.get("mission_id")
    m=find_mission(reg,mid)
    if not m: raise RuntimeError("Mission not found in registry: "+str(mid))
    if a.command=="validate":
        check_deps(reg,m); print("No dispatch. Registry and dependencies checked."); return 0
    if m.get("carry_in") or m.get("status")!="READY":
        raise RuntimeError(f"REFUS DISPATCH: {mid} status={m.get('status')} carry_in={m.get('carry_in',False)}. Do not resend an in-progress mission.")
    if cur.get("mission_id")!=mid or cur.get("next_mission_unlocked") is not True:
        raise RuntimeError("REFUS DISPATCH: registry current gate is closed.")
    if a.confirm!=mid: raise RuntimeError("Explicit confirmation required: --confirm "+mid)
    check_deps(reg,m)
    check_existing_session("kali",KALI_SESSION)
    check_existing_session("ubuntu",UBUNTU_SESSION)
    folder=m.get("folder",mid)
    prompts={}
    for role in ("kali","ubuntu"):
        filename="MISSION_KALI.md" if role=="kali" else "MISSION_UBUNTU.md"
        prompts[role]=make_prompt(mid,role,m,"pending",fetch(f"QES-MISSIONS/missions/{folder}/{filename}").decode())
    attempt="attempt_"+time.strftime("%Y%m%dT%H%M%SZ",time.gmtime())+"_"+uuid.uuid4().hex[:8]
    for role in prompts: prompts[role]=prompts[role].replace("attempt=pending","attempt="+attempt)
    print("Mission:",mid,"Attempt:",attempt)
    for role,p in prompts.items(): print(role,"prompt SHA-256:",hashlib.sha256(p.encode()).hexdigest())
    print("Dispatching only to the two pre-existing sessions.")
    results={}; errors=[]
    with ThreadPoolExecutor(max_workers=2) as pool:
        fs={pool.submit(send,r,m,folder,prompts[r],attempt):r for r in prompts}
        for f in as_completed(fs):
            role=fs[f]
            try: results[role]=f.result()
            except Exception as e: errors.append(role+": "+str(e))
    if errors: raise RuntimeError("AMBIGUOUS/FAILED delivery. Do not rerun. Reconcile session history first. "+" | ".join(errors))
    verdicts={r:x[2] for r,x in results.items()}
    final="PASS" if all(verdicts.get(r)=="PASS" for r in ("kali","ubuntu")) else (
      "BLOCKED" if "BLOCKED" in verdicts.values() else "FAIL" if "FAIL" in verdicts.values() else "PARTIAL_PASS")
    report_dir=f"QES-MISSIONS/reports/{folder}"
    evidence={}
    for role,(r,report,v,digest) in results.items():
        path=f"{report_dir}/{folder}_{role.upper()}_REPORT.md"
        publish(path,report+"\n",f"QES {mid}: publish {role} report {attempt}")
        evidence[role]={"verdict":v,"sha256":digest,"path":path}
    consolidated=(f"# {mid} — Verdict consolidé\n\n- Attempt: {attempt}\n- Verdict: **{final}**\n- Registry SHA-256: {regsha}\n\n"+
      "\n".join(f"- {r}: {v['verdict']} — SHA-256 {v['sha256']} — {v['path']}" for r,v in evidence.items())+
      "\n\nAucune mission suivante n'est déclenchée par ce rapport.\n")
    publish(f"{report_dir}/{mid}_CONSOLIDATED.md",consolidated,f"QES {mid}: consolidated verdict {final}")
    con=state_db()
    con.execute("INSERT OR REPLACE INTO verdicts VALUES(?,?,?,?)",
      (mid,final,time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),json.dumps(evidence)))
    con.commit(); con.close()
    print("Consolidated verdict:",final)
    if final!="PASS": print("STOP: next mission remains locked.")
    else: print("PASS evidence published. Registry advancement remains a separate verified operation.")
    return 0 if final=="PASS" else 20

if __name__=="__main__":
    try: raise SystemExit(main())
    except Exception as e:
        print("QES CONTROLLER STOP:",e,file=sys.stderr); raise SystemExit(2)
