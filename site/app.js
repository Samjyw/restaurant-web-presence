'use strict';
const $=id=>document.getElementById(id), form=$('filters');
const api=['localhost','127.0.0.1'].includes(location.hostname)?location.origin:'https://api.porchandpaige.com';
const get=(path,data)=>api+'/v1/'+path+'?'+new URLSearchParams(data);
if($('sample')){
 $('sample').textContent='GET '+get('leads',{country:'US',website:'broken',limit_per_city:5,limit:10});
 $('connect').textContent=[api+'/mcp','codex mcp add restaurant-web --url '+api+'/mcp','claude mcp add --transport http restaurant-web '+api+'/mcp'].join('\n');
}
if(form) start().catch(e=>notify(e.message));
function notify(s){$('msg').textContent=s}
function checkbox(place,name,value,title,checked=false){
 const box=document.createElement('input'),lab=document.createElement('label');
 box.type='checkbox';box.checked=box.defaultChecked=checked;box.name=name;box.value=value;
 lab.append(box,' '+title);$(place).append(lab)
}
async function start(){
 const cities=(await (await fetch('/data/cities.json')).json()).cities;
 const columns=['instagram','facebook','phone','address','ordering_urls','sources'];
 for(const c of cities){
  checkbox('citylist','city',c.city,c.name);
  $('whole').add(new Option(c.name,c.city))
 }
 for(const k of columns)checkbox('columns','include',k.replace('_',' '),k==='instagram');
 const field=k=>form.elements.namedItem(k);
 const saved=new URLSearchParams(location.search);
 function show(){ $('citylist').hidden=field('region').value!=='pick';field('start').disabled=field('time').value!=='custom' }
 if(saved.size){
  let invalid=false;
  for(const name of new Set(saved.keys())){
   const els=[...form.elements].filter(e=>e.name===name);
   if(!els.length){invalid=true;continue}
   if(els[0].type==='checkbox'){
    els.forEach(el=>el.checked=saved.getAll(name).includes(el.value));
    if(saved.getAll(name).some(k=>k&&!els.some(el=>el.value===k)))invalid=true
   }else{els[0].value=saved.get(name);if(els[0].value!==saved.get(name))invalid=true}
  }
  if(saved.has('time')||saved.has('include'))form.querySelector('details').open=true;
  notify(invalid?'Some saved filters are no longer available. Review your choices.':'Filters restored. Select Search leads to get current results.')
 }
 show();
 let current=null,applied,share,stack=[],busy=false,dirty=false;
 form.addEventListener('change',show);
 form.addEventListener('input',()=>{dirty=true;if(current){$('output').hidden=true;notify('Filters changed. Search again to apply them.')}});
 form.addEventListener('reset',()=>{setTimeout(show);$('output').hidden=true;current=null;dirty=false;history.replaceState(null,'',location.pathname);notify('Filters cleared.')});
 function extract(){
  const data=new FormData(form),r=data.get('region');
  let args={limit:data.get('limit')};
  if(r==='pick'){
   if(!data.getAll('city').length)throw Error('Select at least one city.');
   args.cities=data.getAll('city').join(',')
  }else if(r==='all')args.scope='all';else if(r)args.country=r;else throw Error('Select a valid region.');
  for(const k of ['has_instagram','has_facebook','has_phone'])if(data.has(k))args[k]='true';
  for(const k of ['website','cuisine','limit_per_city'])if(data.get(k)?.trim())args[k]=data.get(k).trim();
  if(data.get('time')){
   const date=data.get('time')==='custom'?data.get('start'):data.get('time');
   if(!date)throw Error('Choose a starting date.');
   args[data.get('event')]=date
  }
  if(data.has('include'))args.include=data.getAll('include').join(',');
  else data.set('include','');
  if(r!=='pick')data.delete('city');
  return {args,url:location.origin+location.pathname+'?'+new URLSearchParams(data)}
 }
 async function response(url){
  const res=await fetch(url);
  if(!res.ok){const m=await res.json().catch(()=>({}));throw Error(m.error||'No response. Try again later or open a city report.')}
  return res
 }
 function label(k){return ({website_status:'Website',last_checked_at:'Last checked',ordering_urls:'Ordering',id:'ID'})[k]||k.replace(/^./,c=>c.toUpperCase())}
 function content(td,v,k){
  if(v==null){td.textContent='—';return}
  if(Array.isArray(v)){for(const item of v){content(td,item,k);td.append(document.createElement('br'))}return}
  if(typeof v==='object'){
   td.append(v.number||v.provider||'', ' ', v.level||v.record||'');
   for(const l of [v.url,v.second])if(l)content(td,l,'source');
   if(v.verified_at)td.append(' '+v.verified_at);return
  }
  if(/^https?:\/\//.test(v)){
   const link=document.createElement('a');link.href=v;link.textContent=' '+label(k)+' ↗';link.target='_blank';link.rel='noopener noreferrer';td.append(link);return
  }
  td.append(k==='last_checked_at'?v.slice(0,10):k==='website_status'?(v==='missing'?'Not found in scope':'Failed site'):k==='city'?cities.find(x=>x.city===v)?.name||v:v)
 }
 function render(){
  const d=current;
  $('output').hidden=false;$('raw').hidden=true;$('download').hidden=true;
  $('raw').textContent=JSON.stringify(d,null,2);
  $('results').replaceChildren();
  const keys=['name','city','area','cuisine','website_status','last_checked_at',...columns.filter(k=>applied.include?.split(',').includes(k)),'id'];
  const head=$('results').createTHead().insertRow();
  for(const k of keys){const th=document.createElement('th');th.textContent=label(k);head.append(th)}
  const body=$('results').createTBody();
  for(const lead of d.results){let row=body.insertRow();for(const k of keys)content(row.insertCell(),lead[k],k)}
  notify(d.matched+' matches · '+d.selected+' selected · '+d.returned+' on this page'+(!d.matched?' · Try removing a filter.':''));
  $('page').textContent='Page '+stack.length;
  $('back').disabled=stack.length===1;$('next').disabled=!d.next_cursor;
  $('coverage').textContent='At first search · '+Object.entries(d.counts).map(([k,n])=>k+' '+n).join(' · ')+' | Data through '+d.as_of+(d.unavailable.length?' | Not covered: '+d.unavailable.join(', '):'');
  $('range').replaceChildren();
  for(const [key,title] of [['results','Query results · '+d.selected],['page','This page · '+d.returned],['all','All matches · '+d.matched],['city','Entire city (no filters)']])$('range').add(new Option(title,key));
  $('whole').value=d.cities[0];$('whole').hidden=true;
 }
 async function run(dir){
  if(busy)return;
  let updated=dir==='next'?[...stack,current.next_cursor]:dir==='back'?stack.slice(0,-1):[null];
  const {args,url}=dir?{args:applied,url:share}:extract();
  const req={...args};if(updated.at(-1))req.cursor=updated.at(-1);
  busy=true;dirty=false;notify('Checking current records…');
  try{
   const d=await (await response(get('leads',req))).json();
   if(dirty){notify('Filters changed. Search again.');return}
   current=d;applied=args;share=url;stack=updated;if(d.page_cursor)stack[stack.length-1]=d.page_cursor;
   history.replaceState(null,'',share);render()
  }finally{busy=false}
 }
 form.onsubmit=e=>{e.preventDefault();run().catch(e=>notify(e.message))};
 $('range').onchange=()=>$('whole').hidden=$('range').value!=='city';
 document.addEventListener('click',async e=>{
  const cmd=e.target.dataset.act;if(!cmd||busy)return;
  try{
   if(cmd==='back'||cmd==='next'){await run(cmd);return}
   if(cmd==='json'||cmd==='export'){const panel=$(cmd==='json'?'raw':'download');panel.hidden=!panel.hidden;return}
   if(cmd==='save'){
    const range=$('range').value,format=$('format').value.toLowerCase();
    const params=range==='city'?{city:$('whole').value}:{...applied};
    if(['results','page'].includes(range)&&current.page_cursor)params.cursor=current.page_cursor;
    if(range==='all')delete params.limit_per_city;
    const res=await response(get('download',{...params,range,format}));
    const a=document.createElement('a');a.href=URL.createObjectURL(await res.blob());a.download='restaurant-web-presence-'+range+'.'+format;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    notify('Downloaded '+res.headers.get('X-Returned')+' current records. Withdrawn and expired entries are excluded.');return
   }
   const text=cmd==='share'?extract().url:cmd==='api'?get('leads',applied):'Use Restaurant Web Presence to search current restaurant listings with these exact filters: '+JSON.stringify(applied)+'. Sort by latest website check. Show the coverage, timestamps and links to sources. If the tool is unavailable, say so.';
   await navigator.clipboard.writeText(text);notify('Copied '+({share:'a link to these filters',api:'the API URL',prompt:'the AI prompt'})[cmd]+'. Running it again may return newer results.')
  }catch(error){notify(error.message)}
 })
}
