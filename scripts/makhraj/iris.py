"""Potong rekaman makharij-huruf menjadi klip huruf mati dan tanwin, lalu periksa tiap klip.
Perlu: torch transformers parselmouth soundfile; berkas dataset (<huruf>-<pembaca>.wav) di mk/wav dan model di ctc/, di folder skrip ini.
Urutan: python potong.py 8 (juga 1, 5, 10), lalu python iris.py . <folder audio/hijaiyah>. Klip yang tidak cocok ("<<<") dibuang.
"""
import sys,re,pickle,difflib; sys.path.insert(0,sys.argv[1]); from potong import *; import soundfile as sf
D=dict(hamzah='alif',baa='ba',taa='ta',tsaa='tsa',jiim='jim',haa1='hah',khaa='kha',daal='dal',dzaal='dzal',raa='ra',zaay='zay',siin='sin',syiin='shin',shaad='sad',dhaad='dad',taa2='tah',zhaa='zah',aiin='ain',ghaiin='ghaiin',faa='fa',qaaf='qaf',kaaf='kaf',laam='lam',miim='mim',nuun='nun',waaw='waw',haa2='Ha',yaa='ya')
polos=lambda s:re.sub('[أإؤئآ]','ء',re.sub('[\\sّ]','',s)); JENIS={3:'sukun',4:'tanwin-u',9:'tanwin-i'}
def iris(n,k,i,R):
    b,_,_,_=R[n,k]; y,sr=sf.read(S/f'mk/wav/{k}-{n}.wav'); y=y if y.ndim==1 else y.mean(1); w=sr//100; e=np.sqrt(np.convolve(y**2,np.ones(2*w)/(2*w),'same'))
    def batas(p,q): # titik paling hening di antara dua bacaan
        a,z=int((p[1]+1)*.02*sr),int((q[0]+1.5)*.02*sr); z=max(z,a+w); return a+int(np.argmin(e[a:z]))
    a,z=batas(b[i-1],b[i]),(batas(b[i],b[i+1]) if i+1<len(b) else len(y)); x=y[a:z].copy(); g=np.sqrt([np.mean(x[j:j+w]**2) for j in range(0,len(x)-w,w)]); on=np.where(g>g.max()*.03)[0]; x=x[max(0,on[0]-2)*w:(on[-1]+5)*w]
    f=min(w,len(x)//8); x[:f]*=np.linspace(0,1,f); x[-3*f:]*=np.linspace(1,0,3*f); tepi=(round(float(e[a]/e.max()),2),round(float(e[min(z,len(e)-1)]/e.max()),2)); return x,sr,tepi
if __name__=='__main__':
    R={}; [R.update(pickle.load(open(S/f'jajar_{n}.pkl','rb'))) for n in (8,1,5,10)]
    P=pathlib.Path(sys.argv[2]); gagal=[]
    for i,d in JENIS.items():
        (P/d).mkdir(exist_ok=True)
        for k,h in H.items():
            u=urut(h)[i]; best=None
            for n in (8,5,1,10):
                x,sr,tepi=iris(n,k,i,R); s=parselmouth.Sound(x.astype(float),sr).resample(16000).values[0]; r=baca(logp(np.concatenate([np.zeros(3200),s,np.zeros(3200)]))); c=difflib.SequenceMatcher(None,polos(u),polos(r)).ratio()
                if best is None or c>best[0]+.1: best=(c,n,x,sr,r,tepi)
                if c>.8: break
            c,n,x,sr,r,tepi=best; x=parselmouth.Sound(x.astype(float),sr).resample(24000).values[0]; x=x*min(.12/np.sqrt(np.mean(x**2)),.95/np.abs(x).max()); sf.write(P/d/f'{D[k]}.mp3',x,24000,format='MP3')
            print(d,D[k],u,'->',r,round(c,2),'pembaca',n,f'{len(x)/24000:.2f}s',tepi,'' if c>.8 else '<<<',flush=True)
