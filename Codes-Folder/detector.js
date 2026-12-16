(function(root){
"use strict";
if(typeof module!=="undefined"&&module.exports){require('./ner.js');if(require('fs').existsSync(require('path').join(__dirname,'ner_model.js')))require('./ner_model.js');}
const DEFAULTS={email:true,cnic:true,phone:true,card:true,name:true,blockHighRisk:false};
const P={CNIC:100,EMAIL:90,PHONE:80,CARD:85,PERSON:50};
function luhn(s){let d=s.replace(/\D/g,"");if(d.length<13||d.length>19)return false;let sum=0,alt=false;for(let i=d.length-1;i>=0;i--){let n=+d[i];if(alt){n*=2;if(n>9)n-=9;}sum+=n;alt=!alt;}return sum%10===0;}
function detect(text,opts={}){
 text=String(text||"");const settings={...DEFAULTS,...opts},found=[];
 function add(type,re,valid){
  if(!settings[({PERSON:"name",CARD:"card",CNIC:"cnic",PHONE:"phone",EMAIL:"email"})[type]])return;
  for(const m of text.matchAll(re)){
   if(valid&&!valid(m[0]))continue;
   found.push({type,start:m.index,end:m.index+m[0].length,value:m[0],priority:P[type]});
  }
 }
 add("EMAIL",/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi);
 add("CNIC",/(?<!\d)\d{5}[- ]?\d{7}[- ]?\d(?!\d)/g);
 add("PHONE",/(?<!\d)(?:\+92|0092|0)[ -]?3\d{2}[ -]?\d{7}(?!\d)/g);
 // International phone candidates; explicit plus, parentheses or common grouped formats.
 add("PHONE",/(?<![\d+])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]\d{2,4}[ .-]\d{3,4}(?:[ .-]\d{1,4})?(?!\d)/g,v=>{const n=v.replace(/\D/g,'').length;return n>=7&&n<=15&&!/^\d{4}-\d{2}-\d{2}$/.test(v);});
 add("CARD",/(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g,luhn);
 if(settings.card){for(const m of text.matchAll(/\b(?:credit card|card number|card)\s*[:#]?\s*((?:\d[ -]?){12,18}\d)(?!\d)/gi)){const v=m[1],start=m.index+m[0].lastIndexOf(v);found.push({type:"CARD",start,end:start+v.length,value:v,priority:86});}}
 if(settings.name){
  if(root.SafeShareNER&&root.SafeShareModel)for(const x of root.SafeShareNER.predict(text))found.push({...x,priority:49});
  // High-precision, explicit contexts. Deliberately do NOT treat "I am" as a name trigger:
  // "I am reporting", "I am concerned" and "I am writing" are NOT personal names.
  const patterns=[
   /\b(?:[Mm]y (?:full )?name is|[Mm]y name's|[Nn]ame\s*:|[Ff]ull name\s*:|[Cc]ustomer\s*:|[Ee]mployee\s*:|[Pp]atient\s*:|[Ee]mergency contact\s*:|[Cc]ontact person\s*:)\s*([A-Z][a-z]{1,}(?:[ \t]+[A-Z][a-z]{1,}){0,2})/gm,
   /\b(?:[Aa]ccount belongs to|[Aa]ccount is registered to|[Bb]elongs to)\s+([A-Z][a-z]{1,}(?:[ \t]+[A-Z][a-z]{1,}){0,2})/gm,
   /\b(?:[Cc]lass representative|[Ss]upport employee|[Cc]ustomer representative|[Mm]y brother|[Mm]y sister|[Mm]y friend|[Mm]y colleague)\s*,\s*([A-Z][a-z]{1,}(?:[ \t]+[A-Z][a-z]{1,}){0,2})/gm
  ];
  const names=new Set();
  for(const re of patterns)for(const m of text.matchAll(re)){
   const name=m[1],start=m.index+m[0].lastIndexOf(name);
   // Filter a few common false positives even after explicit labels.
   if(/^(?:the|this|that|please|dear|hello|reporting|writing|concerned)$/i.test(name))continue;
   names.add(name);
   found.push({type:"PERSON",start,end:start+name.length,value:name,priority:P.PERSON});
  }
  // Propagate only names established by explicit context. Never use a dataset as a name list.
  for(const name of names){
   let from=0,lowerText=text.toLocaleLowerCase(),lowerName=name.toLocaleLowerCase();
   while((from=lowerText.indexOf(lowerName,from))!==-1){
    const start=from,end=start+name.length;
    const before=start?text[start-1]:"",after=end<text.length?text[end]:"";
    if(!/[\p{L}\p{N}]/u.test(before)&&!/[\p{L}\p{N}]/u.test(after))
     found.push({type:"PERSON",start,end,value:text.slice(start,end),priority:P.PERSON});
    from=end;
   }
  }
 }
 found.sort((a,b)=>b.priority-a.priority||(b.end-b.start)-(a.end-a.start));
 const accepted=[];for(const f of found)if(!accepted.some(a=>f.start<a.end&&a.start<f.end))accepted.push(f);
 return accepted.sort((a,b)=>a.start-b.start);
}
function protect(text,opts={}){
 text=String(text||"");const items=detect(text,opts),count={},mapping=new Map(),counts={};let output="",cursor=0;
 for(const i of items){
  output+=text.slice(cursor,i.start);
  const key=i.type+"\0"+i.value.toLowerCase();
  if(!mapping.has(key)){count[i.type]=(count[i.type]||0)+1;mapping.set(key,`[${i.type}_${count[i.type]}]`);}
  output+=mapping.get(key);counts[i.type]=(counts[i.type]||0)+1;cursor=i.end;
 }
 return {output:output+text.slice(cursor),counts,total:items.length};
}
const api={DEFAULTS,detect,protect,luhn};root.SafeShareDetector=api;
if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(globalThis);
