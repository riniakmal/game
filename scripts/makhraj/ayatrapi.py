import json,re,pathlib,sys
A=pathlib.Path(sys.argv[1]); K=json.load(open(pathlib.Path(__file__).parent/'kemenag.json',encoding='utf8')); W='[\u06D6-\u06DC\u08D6-\u08E1\u08E3\u0615-\u061A]'
F='97-2-4-5* 106-2-4-4* 106-3-3-4* 101-2-1-2* 91-2-1-1 91-6-1-1 101-5-1-2 99-3-1-2 91-1-1-1 91-3-1-1 91-4-1-1 91-5-1-1 97-4-3-3 91-9-4-4 91-10-4-4 91-11-1-1 99-5-1-2 106-3-2-3 99-7-1-2 99-8-1-2 91-7-1-3 106-4-4-5 105-5-2-3* 91-12-1-2 91-14-6-6 97-1-1-2 101-6-2-3 106-4-3-4 97-4-7-9* 101-5-4-4* 101-8-2-3 106-4-6-7* 101-11-1-2* 99-7-4-5'.split()
H={}
for q in F:
    akhir=q.endswith('*'); q=q.strip('*'); n,v,a,z=map(int,q.split('-')); k=[x for x in (re.sub(W+'|\u06D5','',w) for w in K[str(n)][v-1].split()) if x]
    t=' '.join(k[a-1:z]); t=re.sub('^(.)\u0651',r'\1',t); H[q]=t+(' \u06DD' if akhir else '')
for n,L in K.items():
    for i,t in enumerate(L): t=re.sub(r'\s+('+W+r'+)(?=\s|$)',r'\1',' '.join(t.split())); H[f'{n}-{i+1}']=t
json.dump(H,open(A/'src/ayat.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=0)
for p in (A/'public/audio/ayat').glob('*.mp3'):
    if p.stem not in H: p.unlink()
for q in H:
    if q.count('-')==3: print(q,H[q],end=' ; ')
