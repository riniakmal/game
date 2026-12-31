import sys,re,numpy as np,pickle,pathlib; sys.path.insert(0,'.'); from ctc import *
H=dict(zip('hamzah baa taa tsaa jiim haa1 khaa daal dzaal raa zaay siin syiin shaad dhaad taa2 zhaa aiin ghaiin faa qaaf kaaf laam miim nuun waaw haa2 yaa'.split(),'ءبتثجحخدذرزسشصضطظعغفقكلمنوهي'))
def urut(h):
    a='أ' if h=='ء' else h
    u=[h+'َا',('إ' if h=='ء' else h)+'ِي',a+'ُو','بَ'+a+'ْ',a+'ُو'+a+'ًا',a+'َنِ',a+'َ'+a+'ْنَ','مِنَ','الْمُ'+('ؤ' if h=='ء' else h)+'ْنِ','مَ'+('ئ' if h=='ء' else h)+'ِي'+('ئ' if h=='ء' else h)+'ًا',a+'َنِ'+a+'ًا']
    return u
if __name__=='__main__':
    R={}
    for n in map(int,sys.argv[1].split(',')):
        for nama,h in H.items():
            y=muat(S/f'mk/wav/{nama}-{n}.wav'); L=logp(y); u=urut(h); ids=[]; milik=[]
            for i,w in enumerate(u):
                for c in w: ids.append(V[c]); milik.append(i)
            t,skor=jajar(L,ids); b=[[min(t[k][0] for k in range(len(ids)) if milik[k]==i and t[k]),max(t[k][1] for k in range(len(ids)) if milik[k]==i and t[k])] for i in range(len(u))]
            R[n,nama]=(b,skor,len(y)/16000,baca(L)); print(n,nama,round(skor,2),flush=True)
        pickle.dump(R,open(f'jajar_{n}.pkl','wb')); s=[R[n,k][1] for k in H]; print('== pembaca',n,'rata',round(np.mean(s),3),'terburuk',round(min(s),2),flush=True)
