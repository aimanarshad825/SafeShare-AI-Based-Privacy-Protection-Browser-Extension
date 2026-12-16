// Optional Node.js benchmark: node tests/cnic_benchmark.js
// All examples are synthetic; no real CNIC records are used.
const fs=require("node:fs");
const path=require("node:path");
const {detect}=require("../detector.js");
const file=path.join(__dirname,"../datasets/pakistan_cnic_synthetic_500.jsonl");
const rows=fs.readFileSync(file,"utf8").trim().split(/\r?\n/).map(JSON.parse);
let tp=0,fp=0,fn=0,tn=0;
for(const row of rows){
 const found=detect(row.text).some(x=>x.type==="CNIC");
 if(found&&row.expected_cnic)tp++;
 else if(found&&!row.expected_cnic)fp++;
 else if(!found&&row.expected_cnic)fn++;
 else tn++;
}
const precision=tp/(tp+fp)||0,recall=tp/(tp+fn)||0;
const f1=(precision+recall)?2*precision*recall/(precision+recall):0;
console.log(JSON.stringify({examples:rows.length,TP:tp,FP:fp,FN:fn,TN:tn,precision,recall,f1},null,2));
