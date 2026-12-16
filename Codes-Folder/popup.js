(function(){"use strict";
const $=id=>document.getElementById(id),{protect,detect,DEFAULTS}=SafeShareDetector;
let settings={...DEFAULTS},lastRisk=false;
function status(s){$("status").textContent=s;}
function resetResult(){$("result").hidden=true;$("protected").value="";$("tags").replaceChildren();lastRisk=false;}
chrome.storage.local.get({settings:DEFAULTS},d=>{settings={...DEFAULTS,...d.settings};});
$("settings").onclick=()=>chrome.runtime.openOptionsPage();
$("original").oninput=()=>{resetResult();status("");};
$("file").onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;resetResult();$("filename").textContent=f.name;
 try{
  if(f.size>4*1024*1024)throw Error("Maximum file size is 4 MB.");
  const name=f.name.toLowerCase();
  let s=name.endsWith(".txt")?await f.text():name.endsWith(".docx")?await SafeShareDocx.readDocx(f):null;
  if(s===null)throw Error("Only TXT and DOCX supported.");
  if(!s.trim())throw Error("No readable text found.");
  $("original").value=s;status("Loaded locally. Click Scan & protect.");
 }catch(err){status("Error: "+err.message);}
 e.target.value="";
};
$("scan").onclick=()=>{
 const s=$("original").value;if(!s.trim()){status("Paste text or import a document.");return;}
 const r=protect(s,settings);$("protected").value=r.output;$("result").hidden=false;
 $("total").textContent=r.total+" detected";$("tags").replaceChildren();
 for(const [type,n]of Object.entries(r.counts)){const t=document.createElement("span");t.textContent=type+": "+n;$("tags").append(t);}
 lastRisk=Boolean((r.counts.CNIC||0)+(r.counts.CARD||0));
 $("copy").disabled=settings.blockHighRisk&&lastRisk;
 status(settings.blockHighRisk&&lastRisk?"High-risk data found: copy blocked by settings.":r.total?"Review masked text, then copy.":"No enabled PII patterns found. Review manually.");
 chrome.storage.local.get({audit:{scans:0,detections:0}},d=>{const a=d.audit||{};chrome.storage.local.set({audit:{scans:(a.scans||0)+1,detections:(a.detections||0)+r.total}});});
};
$("copy").onclick=async()=>{
 if(settings.blockHighRisk&&lastRisk){status("Copy blocked by high-risk policy.");return;}
 const s=$("protected").value;if(!s.trim()){status("Nothing to copy.");return;}
 if(detect(s,settings).length){status("Possible PII remains. Please mask it before copying.");return;}
 try{await navigator.clipboard.writeText(s);status("Copied! Paste into ChatGPT or another AI tool.");}
 catch(e){$("protected").select();status("Press Ctrl+C to copy the selected text.");}
};
$("clear").onclick=()=>{$("original").value="";$("filename").textContent="";$("file").value="";resetResult();status("Session cleared.");};
})();