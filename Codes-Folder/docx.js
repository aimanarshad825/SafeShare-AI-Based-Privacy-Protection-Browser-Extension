/* Local DOCX text extraction, Chrome/Edge, no external packages. */
(function(root){"use strict";
async function readDocx(file){
 if(file.size>4*1024*1024)throw Error("DOCX exceeds 4 MB limit.");
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let e=-1;for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50){e=p;break;}
 if(e<0)throw Error("Invalid DOCX ZIP file.");
 let p=u32(e+16),entry=null;const dec=new TextDecoder();
 for(let i=0;i<u16(e+10);i++){
  if(p+46>bytes.length||u32(p)!==0x02014b50)throw Error("Corrupt DOCX.");
  const nameLen=u16(p+28),extra=u16(p+30),comment=u16(p+32);
  const name=dec.decode(bytes.subarray(p+46,p+46+nameLen));
  if(name==="word/document.xml")entry={method:u16(p+10),size:u32(p+20),original:u32(p+24),offset:u32(p+42),flags:u16(p+8)};
  p+=46+nameLen+extra+comment;
 }
 if(!entry)throw Error("DOCX text entry missing.");
 if(entry.original>8*1024*1024)throw Error("DOCX expands beyond 8 MB safety limit.");
 if(entry.flags&1)throw Error("Encrypted DOCX not supported.");
 const pos=entry.offset;if(u32(pos)!==0x04034b50)throw Error("Invalid DOCX entry.");
 const start=pos+30+u16(pos+26)+u16(pos+28);
 if(start+entry.size>bytes.length)throw Error("Truncated DOCX.");
 let xmlBytes=bytes.subarray(start,start+entry.size);
 if(entry.method===8){
  if(!globalThis.DecompressionStream)throw Error("Update Chrome/Edge to import DOCX.");
  const reader=new Blob([xmlBytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const chunks=[];let total=0;
  while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;
   if(total>8*1024*1024){await reader.cancel();throw Error("DOCX expands beyond safety limit.");}chunks.push(value);}
  xmlBytes=new Uint8Array(total);let j=0;for(const c of chunks){xmlBytes.set(c,j);j+=c.length;}
 }else if(entry.method!==0)throw Error("Unsupported DOCX compression.");
 const doc=new DOMParser().parseFromString(dec.decode(xmlBytes),"application/xml");
 if(doc.getElementsByTagName("parsererror").length)throw Error("DOCX XML invalid.");
 const ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main";
 const lines=[...doc.getElementsByTagNameNS(ns,"p")].map(para=>{
  let s="",walker=doc.createTreeWalker(para,NodeFilter.SHOW_ELEMENT);
  while(walker.nextNode()){const n=walker.currentNode;if(n.namespaceURI!==ns)continue;
   if(n.localName==="t")s+=n.textContent;else if(n.localName==="tab")s+="\t";else if(n.localName==="br")s+="\n";}
  return s;
 });
 return lines.join("\n").trim();
}
root.SafeShareDocx={readDocx};
})(globalThis);