import sys,json,pickle,re,difflib,pathlib,soundfile as sf; sys.path.insert(0,'.'); from ctc import *
A=pathlib.Path(sys.argv[1]); out=A/'public/audio/ayat'; out.mkdir(exist_ok=True); K=json.load(open('kemenag.json',encoding='utf8'))
SUMBER={91:'091',97:'097_dr_Mur',99:'099',101:'101',105:'105',106:'106_sh_Mur'}
D={n:pickle.load(open(f'ayat_{f}.pkl','rb')) for n,f in SUMBER.items()}; Y={}
FRASA='91:2:1-1 99:3:1-2 101:2:1-2 101:5:1-2 91:6:1-1 106:3:3-4 97:2:4-5 97:5:4-5 91:1:1-1 91:3:1-1 91:4:1-1 91:5:1-1 106:2:2-3 106:2:4-4 99:6:2-3 97:4:3-3 97:1:1-1 91:9:4-4 91:10:4-4 91:3:3-3 91:11:1-1 99:5:1-2 106:3:2-3 99:7:4-4 99:7:1-2 99:7:5-6 91:7:1-3 97:3:3-5 106:4:4-5 105:5:2-3 101:7:3-4 99:8:1-2 91:12:1-2 91:14:6-6 97:1:1-2 91:9:3-4 91:10:3-4 97:4:7-9 101:6:2-3 106:4:3-4 101:5:4-4 105:4:3-4 105:3:3-4 97:3:4-5 101:8:2-3 106:4:6-7 101:11:1-2 99:7:4-5 97:4:2-2 101:4:3-3 101:5:3-3'.split()
def norma(s): return re.sub('[^\u0621-\u064A]','',re.sub('[أإآٱ]','ا',s)).replace('ى','ا').replace('ة','ه')
def klip(n,v,a,z):
    p,W,_=D[n]; 
    if n not in Y: y,sr=sf.read(p); y=y if y.ndim==1 else y.mean(1); e=np.sqrt(np.convolve(y**2,np.ones(sr//50)/(sr//50),'same')); Y[n]=(y,sr,e)
    y,sr,e=Y[n]; ix=[i for i,w in enumerate(W) if w[0]==v]; ix=ix[4:] if v==1 else ix; i,j=ix[a-1],ix[z-1] if z else ix[-1]
    def batas(k,akhir=False): # titik paling hening antara kata k-1 dan k
        if k>=len(W): return len(y)-1
        s,t=int((W[k-1][3]-.0)*sr),int((W[k][2]+.03)*sr); t=max(t,s+sr//50)
        if W[k][0]!=W[k-1][0] or (k==ix[0] and v==1): # antar ayat: ambil sampai hening
            q=e[s:t]; h=np.where(q<e.max()*.02)[0]; return s+int(h[-1] if not akhir and len(h) else h[min(len(h)-1,sr//12)] if len(h) else np.argmin(q))
        return s+int(np.argmin(e[s:t]))
    s,t=batas(i),batas(j+1,True); x=y[s:t].copy(); f=sr//100; x[:f]*=np.linspace(0,1,f); x[-2*f:]*=np.linspace(1,0,2*f)
    simple=' '.join(w[1] for w in W[i:j+1]); return x,sr,simple,(round(float(e[s]/e.max()),2),round(float(e[t]/e.max()),2))
hasil={}
for q in FRASA+[f'{n}:{v+1}' for n in SUMBER for v in range(len(K[str(n)]))]:
    b=q.split(':'); n,v=int(b[0]),int(b[1]); a,z=map(int,b[2].split('-')) if len(b)>2 else (1,0); x,sr,s,tepi=klip(n,v,a,z); kt=K[str(n)][v-1].split(); teks=' '.join(kt[a-1:z or None])
    w=parselmouth.Sound(x.astype(float),sr); y16=w.resample(16000).values[0]; r=baca(logp(np.concatenate([np.zeros(3200),y16[:16000*25],np.zeros(3200)]))); c=difflib.SequenceMatcher(None,norma(s),norma(r),autojunk=False).ratio(); x=w.resample(24000).values[0]; x=x*min(.11/np.sqrt(np.mean(x**2)),.95/np.abs(x).max())
    nama=q.replace(':','-'); sf.write(out/f'{nama}.mp3',x,24000,format='MP3'); hasil[nama]=teks; print(nama,f'{len(x)/24000:.1f}s',round(c,2),tepi,'<<<' if c<.85 else '',s,'->',r,flush=True)
json.dump(hasil,open(A/'src/ayat.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
