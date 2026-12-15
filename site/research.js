'use strict';
const form=document.getElementById('filters'), city=document.getElementById('city'), statusField=document.getElementById('state');
const list=document.querySelector('tbody'), msg=document.getElementById('msg'), fields=['working','chain','missing','broken','uncertain','expired','excluded','unchecked'];
const q=new URLSearchParams(location.search);
const add=(el,v)=>{const td=document.createElement('td');td.textContent=v;el.append(td);return td};
let download;
async function init(){
 const r=await fetch('../data/cities.json');
 if(!r.ok)throw Error('City counts unavailable');
 const data=await r.json();
 for(const c of data.cities)city.add(new Option(c.name,c.city));
 for(const k of fields)statusField.add(new Option(k[0].toUpperCase()+k.slice(1),k));
 for(const id of ['city','state','country']){
   const el=document.getElementById(id);
   if(q.has(id)&&Array.from(el.options).some(o=>o.value===q.get(id)))el.value=q.get(id)
 }
 function filter(){
   const sel=data.cities.filter(c=>(!city.value||c.city===city.value)&&(!form.country.value||c.country===form.country.value));
   const k=statusField.value;
   const rows=[['city','country','sample',k||'candidates','as_of']];
   list.replaceChildren();
   document.getElementById('metric').textContent=statusField.selectedOptions[0].text;
   for(const c of sel){
    const n=k?c.states[k]:c.eligible;
    const tr=document.createElement('tr'),a=document.createElement('a');
    a.href='../reports/'+c.as_of.slice(0,7)+'/'+c.city+'/';a.textContent=c.name;
    add(tr,'').append(a);add(tr,c.country);add(tr,c.total.toLocaleString('en-US'));add(tr,n.toLocaleString('en-US'));list.append(tr);
    rows.push([c.city,c.country,c.total,n,c.as_of])
   }
   const url=new URL(location.href);url.search=new URLSearchParams(new FormData(form));history.replaceState(null,'',url);
   msg.textContent=sel.length?sel.length+' cities · '+rows.slice(1).reduce((s,r)=>s+r[3],0).toLocaleString('en-US')+' records in this category · '+data.as_of:'No cities here. Check the selected city and country.';
   if(download)URL.revokeObjectURL(download);
   download=URL.createObjectURL(new Blob([rows.map(row=>row.join(',')).join('\r\n')],{type:'text/csv'}));
   document.getElementById('save').href=download;
   document.getElementById('output').hidden=!sel.length;
 }
 form.onsubmit=e=>{e.preventDefault();filter()};
 document.getElementById('copy').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);msg.textContent='Query link copied.'}catch{msg.textContent='Copy this page address to share the filters.'}};
 form.oninput=()=>{document.getElementById('output').hidden=true;msg.textContent='Select Show counts to update.'};
 form.querySelector('button').disabled=false;
 msg.textContent=q.size?'Filters restored. Select Show counts to run.':'Choose a category, then select Show counts.'
}
init().catch(()=>{msg.textContent='Could not open the city data. Use the direct downloads below.'});
