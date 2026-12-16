(function(){"use strict";
const $=id=>document.getElementById(id),keys=["email","cnic","phone","card","name","blockHighRisk"];
function show(a){$("audit").textContent=`Scans: ${a.scans||0} · PII detections: ${a.detections||0} (counts only)`;}
chrome.storage.local.get({settings:SafeShareDetector.DEFAULTS,audit:{scans:0,detections:0}},d=>{
 for(const k of keys)$(k).checked=Boolean(d.settings[k]);show(d.audit);
});
$("save").onclick=()=>{const settings={};for(const k of keys)settings[k]=$(k).checked;
 chrome.storage.local.set({settings},()=>{$("status").textContent="Saved. Reopen popup to apply changes.";});};
$("reset").onclick=()=>{const audit={scans:0,detections:0};chrome.storage.local.set({audit},()=>show(audit));};
})();