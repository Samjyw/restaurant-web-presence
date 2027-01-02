'use strict';
const form=document.getElementById('filters'), city=document.getElementById('city'), statusField=document.getElementById('state');
const list=document.querySelector('tbody'), msg=document.getElementById('msg'), fields=['working','chain','missing','broken','uncertain','expired','excluded','unchecked'];
const q=new URLSearchParams(location.search);
const add=(el,v)=>{const td=document.createElement('td');td.textContent=v;el.append(td);return td};
let download;
const areaCutoffs=new Map();
async function init(){
 const r=await fetch('../data/cities.json');
 if(!r.ok)throw Error('City counts unavailable');
 const data=await r.json();
 for(const c of data.cities){city.add(new Option(c.name,c.city));areaCutoffs.set(c.city,c.as_of)}
 for(const k of fields)statusField.add(new Option(k[0].toUpperCase()+k.slice(1),k));
 for(const id of ['city','state','country']){
   const el=document.getElementById(id);
   if(q.has(id)&&Array.from(el.options).some(o=>o.value===q.get(id)))el.value=q.get(id)
 }
 function filter(){
   resetCandidates();
   byId('asof').dateTime=data.as_of;
   byId('asof').textContent=data.as_of;
   const sel=data.cities.filter(c=>(!city.value||c.city===city.value)&&(!form.country.value||c.country===form.country.value));
   const k=statusField.value;
   const rows=[['city','country','sample',k||'candidates','as_of']];
   list.replaceChildren();
   document.getElementById('metric').textContent=statusField.selectedOptions[0].text;
   for(const c of sel){
    const n=k?c.states[k]:c.eligible;
    const tr=document.createElement('tr'),a=document.createElement('a');
    a.href='../reports/'+data.as_of.slice(0,7)+'/'+c.city+'/';a.textContent=c.name;
    add(tr,'').append(a);add(tr,c.country);add(tr,c.total.toLocaleString('en-US'));add(tr,n.toLocaleString('en-US'));list.append(tr);
    rows.push([c.city,c.country,c.total,n,c.as_of])
   }
   const url=new URL(location.href);url.search=new URLSearchParams(new FormData(form));history.replaceState(null,'',url);
   msg.textContent=sel.length?sel.length+(sel.length===1?' area · ':' areas · ')+rows.slice(1).reduce((s,r)=>s+r[3],0).toLocaleString('en-US')+' records in this category · '+data.as_of:'No cities here. Check the selected city and country.';
   if(download)URL.revokeObjectURL(download);
   download=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
   document.getElementById('save').href=download;
   document.getElementById('output').hidden=!sel.length;
 }
 form.onsubmit=e=>{e.preventDefault();filter()};
 document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);msg.textContent='Query link copied.'}catch{msg.textContent='Copy this page address to share the filters.'}};
 form.oninput=()=>{resetCandidates();document.getElementById('output').hidden=true;msg.textContent='Select Show counts to update.'};
 form.querySelector('button').disabled=false;
 msg.textContent=q.size?'Filters restored. Select Show counts to run.':'Choose a category, then select Show counts.'
}
init().catch(()=>{msg.textContent='Could not open the city data. Use the direct downloads below.'});

const byId=id=>document.getElementById(id);
let snapshotPromise, selection=[],current=0,version=0;
const pageSize=20;
const ready=()=>['','missing','broken'].includes(statusField.value);
function resetCandidates(){
 version++;selection=[];current=0;
 byId('browse').hidden=!ready();
 byId('observations').hidden=true;
 byId('browse').disabled=false;
 byId('browse').textContent='View candidate IDs';
}
function renderCandidates(){
 const body=byId('sample');
 body.replaceChildren();
 const start=current*pageSize;
 const rows=selection.slice(start,start+pageSize);
 for(const [place,id,state,blank,channel] of rows){
  const tr=document.createElement('tr');
  add(tr,place);add(tr,id);add(tr,state);add(tr,blank?'Yes':'No');add(tr,channel||'—');
  body.append(tr)
 }
 byId('position').textContent=selection.length?(start+1)+'–'+(start+rows.length)+' of '+selection.length:'No candidate IDs for this selection.';
 byId('prev').disabled=!current;
 byId('next').disabled=start+rows.length>=selection.length;
 byId('pagefile').disabled=byId('filtered').disabled=!selection.length;
 byId('observations').hidden=false
}
byId('browse').onclick=async()=>{
 const rev=++version;
 byId('browse').disabled=true;
 try{
  snapshotPromise??=fetch('../data/candidates.json').then(r=>{if(!r.ok)throw Error();return r.json()});
  const data=await snapshotPromise;
  if(rev!==version)return;
  const places=new Set([...list.querySelectorAll('a')].map(a=>new URL(a.href).pathname.split('/').at(-2)));
  selection=data.rows.filter(r=>places.has(r[0])&&(!statusField.value||r[2]===statusField.value));
  current=0;renderCandidates();byId('browse').hidden=true
 }catch{
  snapshotPromise=null;
  if(rev===version){byId('browse').disabled=false;byId('browse').textContent='Retry loading candidate IDs'}
 }
};
byId('prev').onclick=()=>{if(current>0){current--;renderCandidates()}};
byId('next').onclick=()=>{if((current+1)*pageSize<selection.length){current++;renderCandidates()}};
function saveCandidates(rows,range){
 const columns=['city','source_id','website','blank','channel','as_of','publisher','terms','inputs'];
 const lines=rows.map(r=>[...r,areaCutoffs.get(r[0]),'Porch & Paige','https://research.porchandpaige.com/licenses/','https://research.porchandpaige.com/data/'+byId('asof').dateTime.slice(0,7)+'/research-inputs.zip']);
 const href=URL.createObjectURL(new Blob([[columns,...lines].map(line=>line.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=href;a.download='candidates-'+range+'.csv';a.click();
 setTimeout(()=>URL.revokeObjectURL(href),30000)
}
byId('pagefile').onclick=()=>saveCandidates(selection.slice(current*pageSize,(current+1)*pageSize),'page');
byId('filtered').onclick=()=>saveCandidates(selection,'selection');
