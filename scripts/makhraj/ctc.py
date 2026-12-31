import sys,json,re,pathlib,numpy as np,soundfile as sf,torch,parselmouth
from transformers import Wav2Vec2ForCTC
sys.stdout.reconfigure(encoding='utf8'); torch.set_num_threads(6); S=pathlib.Path(__file__).parent; V=json.load(open(S/'ctc/vocab.json',encoding='utf8')); W={v:k for k,v in V.items()}
M=Wav2Vec2ForCTC.from_pretrained(S/'ctc').eval()
def muat(p,ms=None):
    y,sr=sf.read(p); y=y if y.ndim==1 else y.mean(1); return parselmouth.Sound(y.astype(float),sr).resample(16000).values[0] if sr!=16000 else y
@torch.no_grad()
def logp(y): y=np.asarray(y,np.float32); y=(y-y.mean())/(y.std()+1e-7); return M(torch.from_numpy(y)[None]).logits[0].log_softmax(-1).numpy()
def baca(L): t=L.argmax(1); return ''.join(W[k] for i,k in enumerate(t) if k!=0 and (i==0 or t[i-1]!=k)).replace('|',' ')
def jajar(L,ids):
    """Viterbi CTC: kembalikan bingkai pertama & terakhir tiap token, dan nilai rata-rata."""
    s=[0]
    for k in ids: s+=[k,0]
    T,N=len(L),len(s); D=np.full((T,N),-1e9); B=np.zeros((T,N),int); D[0,0]=L[0,0]; D[0,1]=L[0,s[1]]
    for t in range(1,T):
        for j in range(N):
            c=[(D[t-1,j],j)]; 
            if j: c.append((D[t-1,j-1],j-1))
            if j>1 and s[j]!=0 and s[j]!=s[j-2]: c.append((D[t-1,j-2],j-2))
            v,b=max(c); D[t,j]=v+L[t,s[j]]; B[t,j]=b
    j=N-1 if D[-1,N-1]>D[-1,N-2] else N-2; nilai=D[-1,j]/T; R={}
    for t in range(T-1,-1,-1):
        if s[j]: R.setdefault(j//2,[t,t])[0]=t
        j=B[t,j]
    return [R.get(i) for i in range(len(ids))],nilai
if __name__=='__main__':
    A=S.parent.parent/'public/audio/hijaiyah'
    for d in ('','panjang-a','kasrah','panjang-i','dhammah','panjang-u'):
        print(d or 'fathah',' '.join(f"{p.stem}:{baca(logp(np.concatenate([np.zeros(4000),muat(p),np.zeros(4000)])))}" for p in sorted((A/d).glob('*.wav'))),flush=True)
    for n in (1,4,5,8,10):
        for h in ('baa','nuun','qaaf'): print(n,h,baca(logp(muat(S/f'mk/wav/{h}-{n}.wav'))),flush=True)
