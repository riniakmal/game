import json,urllib.request,sys,re; sys.stdout.reconfigure(encoding='utf8'); K={}; T=json.load(open('surah/teks.json',encoding='utf8'))
for n in (91,97,99,101,105,106):
    d=json.loads(urllib.request.urlopen(urllib.request.Request(f'https://equran.id/api/v2/surat/{n}',headers={'User-Agent':'edu-audio-fetch/1.0'}),timeout=40).read())['data']; K[n]=[a['teksArab'] for a in d['ayat']]
    for i,(a,b) in enumerate(zip(K[n],T[str(n)])): x=len(a.split()); y=len(b.split())-(4 if i==0 else 0); print(n,i+1,'' if x==y else f'<<< {x} {y}',a)
json.dump(K,open('kemenag.json','w',encoding='utf8'),ensure_ascii=False)
