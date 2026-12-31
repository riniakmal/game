import time,json,urllib.request,urllib.parse,re,sys,pathlib; sys.stdout.reconfigure(encoding='utf8')
UA={'User-Agent':'edu-audio-fetch/1.0'}
def g(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
q=lambda **k:json.loads(g('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(format='json',action='query',**k))))
semua={}
for s in ("(Quran OR Surah) recitation","intitle:Chapter intitle:Recitation Holy","intitle:Fatihah"):
    d=q(generator='search',gsrsearch='filetype:audio '+s,gsrnamespace=6,gsrlimit=100,prop='imageinfo',iiprop='url|size|extmetadata')
    for p in d.get('query',{}).get('pages',{}).values(): semua[p['title']]=p['imageinfo'][0]
info=[]; unduh=[]
for t,i in sorted(semua.items()):
    m=re.search(r'Chapter (\d+)',t); n=int(m[1]) if m else 1 if t.startswith('File:1. Al Fatihah') else 0
    if n in (91,97,99,101,105,106):
        x=i['extmetadata']; f=f"{n:03d}_{re.sub('[^A-Za-z0-9]+','_',t[5:-5])[-40:]}{pathlib.Path(urllib.parse.urlparse(i['url']).path).suffix}"
        print(n,t,'|',x['LicenseShortName']['value'],'|',re.sub('<.*?>','',x.get('Artist',{}).get('value','')),'|',re.sub('<.*?>','',x.get('Credit',{}).get('value','')),'|',i['size'],round(i.get('duration',0)),i['descriptionurl'])
        info.append((n,t,f,i['descriptionurl'])); unduh.append((f,i['url']))
json.dump(info,open('info.json','w',encoding='utf8'))

for f,u in unduh:
    if pathlib.Path(f).exists(): continue
    for k in range(4):
        try: time.sleep(6); pathlib.Path(f).write_bytes(g(u)); print('ok',f,flush=True); break
        except urllib.error.HTTPError as e: w=int(e.headers.get('Retry-After') or 30); print(e.code,'tunggu',w,flush=True); time.sleep(min(w,60)+2)
