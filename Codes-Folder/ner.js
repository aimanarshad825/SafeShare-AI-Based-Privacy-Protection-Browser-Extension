(function(root){
'use strict';
const DIM=32768;
function tokens(s){return Array.from(s.matchAll(/[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*|\p{N}+|[^\s]/gu),m=>({v:m[0],start:m.index,end:m.index+m[0].length}));}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0)%DIM;}
function shape(s){return s.replace(/\p{Lu}/gu,'A').replace(/\p{Ll}/gu,'a').replace(/\p{N}/gu,'0').replace(/(.)\1+/g,'$1');}
function features(ts,i){const f=['bias'];for(let d=-2;d<=2;d++){const v=ts[i+d]?.v||'__BOUNDARY__', w=v.toLowerCase();f.push(d+'w'+w,d+'s'+shape(v));if(d===0){for(let n=1;n<=4;n++)f.push('p'+w.slice(0,n),'s'+w.slice(-n));f.push('len'+Math.min(v.length,15));}}return [...new Set(f.map(hash))];}
function predict(text,model=root.SafeShareModel){if(!model)return [];const ts=tokens(text),out=[];let current=null;for(let i=0;i<ts.length;i++){const ids=features(ts,i),scores=model.weights.map((w,j)=>ids.reduce((a,k)=>a+w[k],model.bias[j]));const label=scores.indexOf(Math.max(...scores));const t=ts[i];if(label===0||!/[\p{L}]/u.test(t.v)){current=null;continue;}if(label===2&&current&&/^\s*$/u.test(text.slice(current.end,t.start))){current.end=t.end;current.value=text.slice(current.start,current.end);}else{current={type:'PERSON',start:t.start,end:t.end,value:t.v};out.push(current);}}return out;}
const api={DIM,tokens,features,predict};root.SafeShareNER=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
