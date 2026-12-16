import csv,json,random
from pathlib import Path
from collections import Counter
root=Path(__file__).resolve().parent.parent; out=root/'results';out.mkdir(exist_ok=True)
rng=random.Random(42); stats=Counter(); sample=[]
for name in ['english_train','pakistan_train']:
    with (root/'datasets/prepared'/f'{name}.jsonl').open(encoding='utf-8') as f:
        rows=[json.loads(l) for l in f if l.strip()]
    for r in rows:
        for a in r['privacy_mask']:
            v=r['source_text'][a['start']:a['end']];stats[name+': '+a['label']]+=1
            if 'value' in a and isinstance(a['value'],str) and v!=a['value']:stats[name+': value mismatch']+=1
    for r in rng.sample(rows,min(50,len(rows))):
        for a in r['privacy_mask']:
            sample.append([name,r['uid'],r['source_text'],a['label'],r['source_text'][a['start']:a['end']],''])
with (out/'annotation_audit.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.writer(f);w.writerow(['dataset','uid','text','label','span','manual verdict']);w.writerows(sample)
(out/'annotation_counts.json').write_text(json.dumps(stats,indent=2),encoding='utf-8');print(json.dumps(stats,indent=2));print('Review results/annotation_audit.csv manually.')
