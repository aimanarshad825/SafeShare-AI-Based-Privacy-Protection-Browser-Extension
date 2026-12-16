import argparse,json,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.sparse import csr_matrix
from sklearn.linear_model import SGDClassifier
ROOT=Path(__file__).resolve().parent.parent
p=argparse.ArgumentParser();p.add_argument('--epochs',type=int,default=3);p.add_argument('--smoke',action='store_true');a=p.parse_args()
files=[ROOT/'datasets/prepared'/f'{x}_train.jsonl' for x in ['english','pakistan']]
for f in files:
    if not f.exists():sys.exit(f'Missing {f}')
clf=SGDClassifier(loss='log_loss',random_state=42,alpha=0.00003,average=True)
for epoch in range(a.epochs):
    proc=subprocess.Popen(['node',str(ROOT/'scripts/ner_features.js'),*map(str,files)],stdout=subprocess.PIPE,text=True,encoding='utf-8')
    ids=[];ptr=[0];ys=[];records=0
    def fit():
        if not ys:return
        X=csr_matrix((np.ones(len(ids),dtype=np.float32),np.array(ids,dtype=np.int32),np.array(ptr,dtype=np.int32)),shape=(len(ys),32768))
        clf.partial_fit(X,np.array(ys),classes=np.array([0,1,2]),sample_weight=np.where(np.array(ys)==0,1.,3.))
        ids.clear();ptr[:]=[0];ys.clear()
    for line in proc.stdout:
        x,y=json.loads(line);records+=1
        for row,label in zip(x,y):ids.extend(row);ptr.append(len(ids));ys.append(label)
        if len(ys)>=16000:fit()
        if a.smoke and records>=100:proc.terminate();break
    fit();code=proc.wait()
    if code and not a.smoke:sys.exit(f'Feature extraction failed: {code}')
    print(f'Epoch {epoch+1}: {records} records processed',flush=True)
model={'weights':np.round(clf.coef_,6).tolist(),'bias':np.round(clf.intercept_,6).tolist()}
out=ROOT/('ner_model_smoke.js' if a.smoke else 'ner_model.js')
out.write_text('globalThis.SafeShareModel='+json.dumps(model,separators=(',',':'))+';\n',encoding='utf-8')
print('Saved',out)
