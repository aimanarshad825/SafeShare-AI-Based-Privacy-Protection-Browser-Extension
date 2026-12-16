import json, random, hashlib
from pathlib import Path
from collections import Counter
ROOT=Path(__file__).resolve().parent.parent
D=ROOT/'datasets'; O=D/'prepared'; O.mkdir(parents=True,exist_ok=True)
rng=random.Random(42)
def read(p):
    with p.open(encoding='utf-8-sig') as f: return [json.loads(l) for l in f if l.strip()]
def write(p,rows):
    with p.open('w',encoding='utf-8') as f:
        for r in rows: f.write(json.dumps(r,ensure_ascii=False)+'\n')
first=['Ayesha','Sara','Fatima','Hira','Zainab','Ali','Ahmed','Hamza','Usman','Bilal','Maryam','Noor','Hassan','Omar','Saad','Farah','Sana','Imran','Danish','Asad']
last=['Khan','Ahmed','Malik','Shah','Iqbal','Raza','Hussain','Butt','Sheikh','Mirza','Siddiqui','Qureshi','Akhtar','Javed','Nawaz','Abbas','Tariq','Aziz','Aslam','Rehman']
patterns=['{} submitted the form.','Please contact {} about the request.','The application was reviewed by {}.','My name is {}.','Yesterday, {} attended the meeting.']
rows=[]
for group,n in [('cnic',1000),('phone',1000),('name',1000),('mixed',1000),('negative',500)]:
    for i in range(n):
        name=rng.choice(first)+' '+rng.choice(last)
        digits=f'00000{1000000+len(rows):07d}{rng.randrange(10)}'
        cnic=rng.choice([digits, digits[:5]+'-'+digits[5:12]+'-'+digits[12:],digits[:5]+' '+digits[5:12]+' '+digits[12:]])
        phone='0300'+f'{len(rows):07d}'
        phone=rng.choice([phone,phone[:4]+'-'+phone[4:],'+92 '+phone[1:4]+' '+phone[4:]])
        email=f'demo{len(rows)}@example.com'
        if group=='cnic': text=f'Example {i}: CNIC {cnic}.'; entities=[('CNIC',cnic)]
        elif group=='phone': text=f'Example {i}: Mobile {phone}.'; entities=[('PHONE',phone)]
        elif group=='name': text=f'Example {i}: '+rng.choice(patterns).format(name); entities=[('PERSON',name)]
        elif group=='mixed': text=f'{name} submitted CNIC {cnic}; mobile {phone}; email {email}.'; entities=[('PERSON',name),('CNIC',cnic),('PHONE',phone),('EMAIL',email)]
        else: text=f'The fictional item reference is REF-{i:06d}; no contact details supplied.'; entities=[]
        spans=[{'label':lab,'start':text.index(v),'end':text.index(v)+len(v),'value':v} for lab,v in entities]
        rows.append({'uid':f'PK-NEW-{len(rows):05d}','source_text':text,'privacy_mask':spans,'language':'en','region':'PK','category':group,'origin':'synthetic'})
write(D/'pakistan_synthetic_additional_4500.jsonl',rows)
# Keep legacy CNIC benchmark separate: its negatives are not fully annotated for other PII.
legacy=read(D/'pakistan_cnic_synthetic_500.jsonl'); assert len(legacy)==500
train=read(D/'openpii_english_train.jsonl'); val=read(D/'openpii_english_validation.jsonl')
assert len(train)==40000 and len(val)==10000, (len(train),len(val))
seen=set(); stats=Counter()
def clean(data):
    result=[]
    for r in data:
        t=r.get('source_text'); spans=r.get('privacy_mask')
        if not isinstance(t,str) or not t.strip() or not isinstance(spans,list) or str(r.get('language','')).lower() not in ('en','eng','english'):
            stats['invalid_record']+=1; continue
        if any(not isinstance(s,dict) or not isinstance(s.get('label'),str) or type(s.get('start')) is not int or type(s.get('end')) is not int or not 0<=s['start']<s['end']<=len(t) for s in spans):
            stats['invalid_span']+=1; continue
        key=hashlib.sha256(t.encode()).hexdigest()
        if key in seen: stats['duplicate']+=1; continue
        seen.add(key); result.append(r)
    return result
# Reserve held-out examples first so duplicated training examples cannot enter training.
rng.shuffle(val); test=clean(val[:5000]); dev=clean(val[5000:]); tr=clean(train)
for name,data in [('english_train',tr),('english_validation',dev),('english_test',test)]: write(O/(name+'.jsonl'),data)
# Partition synthetic examples per category, without using legacy benchmark for training.
for name,lo,hi in [('train',0,.8),('validation',.8,.9),('test',.9,1)]:
    part=[]
    for group in ['cnic','phone','name','mixed','negative']:
        subset=[r for r in rows if r['category']==group]; n=len(subset); part.extend(subset[int(n*lo):int(n*hi)])
    write(O/('pakistan_'+name+'.jsonl'),part)
report={'raw_english':len(train)+len(val),'raw_pakistan':len(rows)+len(legacy),'clean_english_train':len(tr),'clean_english_validation':len(dev),'clean_english_test':len(test),'pakistan_train':3600,'pakistan_validation':450,'pakistan_test':450,'legacy_cnic_benchmark':len(legacy),'excluded_english':dict(stats),'note':'Structural span checks only; annotation correctness requires manual audit. Synthetic templates are not independent real-world data.'}
(ROOT/'results').mkdir(exist_ok=True)
(ROOT/'results'/'dataset_statistics.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
