import sys,json,pickle,difflib,re,glob; sys.path.insert(0,'.'); from ctc import *
T=json.load(open('surah/teks.json',encoding='utf8'))
def jajarv(L,ids):
    s=[0]
    for k in ids: s+=[k,0]
    s=np.array(s); N=len(s); D=np.full(N,-1e9); D[0]=L[0,0]; D[1]=L[0,s[1]]; B=np.zeros((len(L),N),np.int8); bisa=np.zeros(N,bool); bisa[2:]=(s[2:]!=0)&(s[2:]!=s[:-2])
    for t in range(1,len(L)):
        a=np.r_[-1e9,D[:-1]]; b=np.where(bisa,np.r_[-1e9,-1e9,D[:-2]],-1e9); K=np.stack([D,a,b]); k=K.argmax(0); D=K[k,np.arange(N)]+L[t,s]; B[t]=k
    j=N-1 if D[-1]>D[-2] else N-2; R={}
    for t in range(len(L)-1,-1,-1):
        if s[j]: R.setdefault(j//2,[t,t])[0]=t
        j-=int(B[t,j])
    return R
for f in sys.argv[1:]:
    p=glob.glob(f'surah/{f}*')[0]; n=int(re.search(r'surah.(\d+)',p)[1]); y=muat(p); w=320; e=np.convolve(np.array([np.mean(y[i:i+w]**2) for i in range(0,len(y)-w,w)]),np.ones(9)/9,'same')
    pot=[0]
    while len(y)-pot[-1]>22*16000: a=pot[-1]+12*16000; z=min(pot[-1]+22*16000,len(y)-8000); pot.append(a+int(np.argmin(e[a//w:z//w]))*w)
    pot.append(len(y)); L=np.concatenate([logp(y[a:z]) for a,z in zip(pot,pot[1:])]); 
    teks=' '.join(T[str(n)]); kata=[(i,k) for i,a in enumerate(T[str(n)]) for k in a.split()]; tr=baca(L)
    ids=[]; milik=[]
    for i,(v,k) in enumerate(kata):
        for c in k:
            if c in V: ids.append(V[c]); milik.append(i)
    R=jajarv(L,ids); W=[]
    for i,(v,k) in enumerate(kata):
        t=[R[j] for j in range(len(ids)) if milik[j]==i and j in R]; W.append((v+1,k,min(x[0] for x in t)*.02,(max(x[1] for x in t)+1)*.02))
    pickle.dump((p,W,tr),open(f'ayat_{f}.pkl','wb')); h=lambda s:re.sub('[^\u0621-\u064A]','',s).replace('ٱ','ا')
    print('==',f,round(difflib.SequenceMatcher(None,h(teks),h(tr),autojunk=False).ratio(),3),len(L)*.02,'\n',tr,'\n',' '.join(f'{k}[{a:.1f}-{b:.1f}]' for _,k,a,b in W),flush=True)
