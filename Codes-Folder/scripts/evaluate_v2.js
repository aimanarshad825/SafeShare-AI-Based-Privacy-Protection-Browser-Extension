// Evaluate SafeShare against OpenPII annotations (offline, Node.js).
// Run after downloading an English subset:
// node scripts/evaluate_openpii_subset.js datasets/openpii_english_validation.jsonl
// Strict span-level evaluation. No training; no internet required here.
const fs=require("node:fs");
const path=require("node:path");
const {detect}=require(process.argv.includes("--baseline")?"../results/detector_v1_baseline.js":"../detector.js");
const filename=process.argv[2]||"datasets/openpii_english_validation.jsonl";
if(!fs.existsSync(filename)){
 console.error("Missing "+filename+"\nFirst run: py scripts/prepare_openpii_subset.py --train 10000 --validation 2000");
 process.exit(1);
}
const labels={EMAIL:"EMAIL",TELEPHONENUM:"PHONE",CREDITCARDNUMBER:"CARD",GIVENNAME:"PERSON",SURNAME:"PERSON",PERSON:"PERSON",PHONE:"PHONE",CARD:"CARD",CNIC:"CNIC"};
const types=["EMAIL","PHONE","CARD","PERSON","CNIC"];
const stats=Object.fromEntries(types.map(t=>[t,{TP:0,FP:0,FN:0}]));
let examples=0;
for(const line of fs.readFileSync(filename,"utf8").split(/\r?\n/)){
 if(!line.trim())continue;
 const row=JSON.parse(line),text=String(row.source_text||"");
 const spans=(row.privacy_mask||[]).filter(x=>labels[x.label]&&Number.isInteger(x.start)&&Number.isInteger(x.end))
 .map(x=>({type:labels[x.label],start:Array.from(text).slice(0,x.start).join("").length,end:Array.from(text).slice(0,x.end).join("").length})).sort((a,b)=>a.start-b.start);
 // Combine adjacent given and family names to approximate a full-person span.
 const merged=[];
 for(const x of spans){
  const last=merged[merged.length-1];
  if(last&&x.type==="PERSON"&&last.type==="PERSON"&&/^\s+$/.test(text.slice(last.end,x.start))){
   last.end=x.end;
  }else merged.push({...x});
 }
 const pred=detect(text).filter(x=>types.includes(x.type));
 for(const t of types){
  const actual=merged.filter(x=>x.type===t);
  const guesses=pred.filter(x=>x.type===t);
  const matched=new Set();
  for(const p of guesses){
   const index=actual.findIndex((a,i)=>!matched.has(i)&&a.start===p.start&&a.end===p.end);
   if(index>=0){matched.add(index);stats[t].TP++;}
   else stats[t].FP++;
  }
  stats[t].FN+=actual.length-matched.size;
 }
 examples++;
}
function metrics(s){
 const precision=s.TP+s.FP?s.TP/(s.TP+s.FP):0;
 const recall=s.TP+s.FN?s.TP/(s.TP+s.FN):0;
 const f1=precision+recall?2*precision*recall/(precision+recall):0;
 return {...s,precision:+precision.toFixed(3),recall:+recall.toFixed(3),f1:+f1.toFixed(3)};
}
console.log(JSON.stringify({examples,method:"strict span-level; person names merged across adjacent GIVENNAME/SURNAME",results:Object.fromEntries(types.map(t=>[t,metrics(stats[t])]))},null,2));
console.log("Note: this is an evaluation only. International phones and unprompted names may have low recall.");
