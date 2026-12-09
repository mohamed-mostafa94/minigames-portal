import json, pathlib, re, sys, urllib.request, concurrent.futures, time
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent))
import apply_content_batches as A
rows=A.rows()
print("rows in the effective manifest:", len(rows))
jobs={}
for r in rows: jobs.setdefault((r["slug"],r["lang"]),[]).append(r)
def flat(t):
    t=re.sub(r'<[^>]+>',' ',t)
    return " ".join(t.split())
def get(key):
    slug,lang=key
    url="https://boxgames.online/"+("" if lang=="en" else lang+"/")+"game/%s/?cb=%d"%(slug,int(time.time()*1000)%100000)
    for _ in range(3):
        try:
            s=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=30).read().decode("utf-8","replace")
            return (key,s)
        except Exception: time.sleep(3)
    return (key,None)
pages={}
with concurrent.futures.ThreadPoolExecutor(max_workers=20) as ex:
    for k,s in ex.map(get,list(jobs)): pages[k]=s
checked=miss_exact=0; misses=[]; nostore=0
flatpages={k:(flat(v) if v else None) for k,v in pages.items()}
for k,rs in jobs.items():
    s=pages[k]
    if s is None: nostore+=len(rs); continue
    for r in rs:
        checked+=1
        new=r.get("new") or ""
        if not new:
            if r.get("old") and r["old"] not in s: continue
            continue
        if new in s: continue
        if flat(new) and flat(new) in flatpages[k]:
            misses.append((r["slug"],r["lang"],r.get("_file"),"markup-only",new[:60]))
            continue
        misses.append((r["slug"],r["lang"],r.get("_file"),"absent",new[:60]))
print("rows checked:", checked, "pages unfetched:", nostore)
defect=[m for m in misses if m[3]=="absent" and (m[4] or "")]
print("rows whose new text is NOT on the served page:", len(misses))
# the defect class: the old text is still there AND the new text never arrived
d=[]
for r in rows:
    k=(r["slug"],r["lang"]); s=pages.get(k)
    if not s: continue
    new=(r.get("new") or ""); old=(r.get("old") or "")
    if not new or not old: continue
    if new in s: continue
    if flat(new) in flatpages[k]: continue
    if old in s or flat(old) in flatpages[k]:
        d.append((r["slug"],r["lang"],r.get("_file"),r.get("block"),old[:50]))
print("DEFECT (old still on the page, new never arrived):", len(d))
for x in sorted(d): print("  DEFECT %-30s %-3s %-34s %-8s %r"%x)
for m in misses: print("  MISS %-30s %-3s %-34s %-11s %r"%m)
