// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Porch & Paige
import manifest from "./site/data/cities.json" with {type:"json"};
import snapshot from "./site/data/candidates.json" with {type:"json"};
import documents from "./site/library.json" with {type:"json"};
import texts from "./site/licenses/terms.json" with {type:"json"};
const label='Restaurant Web Presence by Porch & Paige';
const base='https://research.porchandpaige.com';
const researchTools=new Set(['list_cities','get_city_stats','search','fetch']);
const notices={credits:'© OpenStreetMap contributors (ODbL) · Overture Maps Foundation, Places',terms:base+'/licenses/',files:['NOTICE.txt','ODbL-1.0.txt','CDLA-Permissive-2.0.txt','Apache-2.0.txt','Foursquare-NOTICE.txt','CC0-1.0.txt'].map(f=>base+'/licenses/'+f)};
const optional=['address','phone','instagram','facebook','ordering_urls','sources'];
const choices=['city','cities','country','scope','cuisine','website','has_phone','has_instagram','has_facebook','new_since','relisted_since','checked_since','include','limit_per_city','limit','cursor','format','range'];
const strings=keys=>Object.fromEntries(keys.split(' ').map(k=>[k,{type:'string'}]));
const defs={
 list_cities:['List city slugs and cutoffs. greater-miami excludes Miami city. Select both to cover the full sample.',{}],
 search_leads:['Search current public restaurant candidates. Missing means no independent site identified in scope. Use include for columns. Use cursor with the same filters for the next page.',Object.fromEntries(choices.filter(k=>!['format','range'].includes(k)).map(k=>[k,{type:k.startsWith('has_')?'boolean':k.startsWith('limit')?'integer':'string'}]))],
 get_lead:['Read a current listing by ID.',strings('id'),['id']],
 get_city_stats:['Read full sample counts by status, including unknown and expired.',strings('city cities country scope')],
 get_download:['Get the latest whole-city CSV or JSON link.',strings('city format'),['city']],
 search:['Find city reports, studies and methods in the question language. Check unavailable locations before citing results. Use list_cities to confirm coverage.',strings('query'),['query']],
 fetch:['Read one public document and its citation URL.',strings('id'),['id']]
};
const tools=Object.entries(defs).map(([name,[description,properties,required=[]]])=>({name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},annotations:{readOnlyHint:true,destructiveHint:false}}));
const publicTools=[...tools.filter(t=>researchTools.has(t.name)),{
 name:'search_candidates',description:'Find dated observations by city, country or website status. Returns directory IDs, no contact data. Use the same filters with the next cursor. The samples do not establish purchase intent.',
 inputSchema:{type:'object',properties:{...strings('city cities country scope cursor'),website:{type:'string',enum:['missing','broken']},include:{type:'string',description:'Optional comma-separated blank,channel or all'},limit:{type:'integer',minimum:1,maximum:100},limit_per_city:{type:'integer',minimum:1,maximum:500}},additionalProperties:false},
 annotations:{readOnlyHint:true,destructiveHint:false}
}];
function snapshotSearch(a,src,selected,unavailable){
 const keys=['city','cities','country','scope','website','include','limit','limit_per_city','cursor'];
 check(Object.keys(a).every(k=>keys.includes(k)),'Unsupported parameter');
 const limit=n(a.limit,20,100), cap=n(a.limit_per_city,0,500);
 const include=split(a.include);
 check(include.every(s=>['blank','channel','all'].includes(s)),'Unknown field');
 check(!a.website||['missing','broken'].includes(a.website),'Use missing or broken');
 const cities=selected.map(c=>c.city);
 const asOf=selected.map(c=>c.as_of).sort()[0]??manifest.as_of;
 const filters=JSON.stringify([cities,cap,a.website||'']);
 const stamp=Date.now();
 let expiry=stamp+1800000,offset=0;
 if(a.cursor){
   let cursor;
   try{cursor=JSON.parse(atob(a.cursor))}catch{fail('Invalid cursor')}
   check(Array.isArray(cursor)&&cursor.length===4,'Invalid cursor');
   const [version,key,until,pos]=cursor;
   if(version!==snapshot.version||until<=stamp)fail('Snapshot expired. Run a new search.',410);
   check(filters===key&&Number.isSafeInteger(until)&&until<=expiry&&Number.isSafeInteger(pos)&&pos>=0,'Use the original filters');
   expiry=until;offset=pos;
 }
 const counts=Object.fromEntries(cities.map(city=>[city,0]));
 let total=0,matched=0;
 const results=[];
 for(const row of snapshot.rows){
  const [city,id,website,blank,channel]=row;
  if(!Object.hasOwn(counts,city)||a.website&&website!==a.website)continue;
  counts[city]++;matched++;
  if(cap&&counts[city]>cap)continue;
  if(total++<offset||results.length>=limit)continue;
  const result={city,source_id:id,website,url:base+'/reports/'+manifest.as_of.slice(0,7)+'/'+city+'/'};
  if(include.includes('blank')||include.includes('all'))result.blank=Boolean(blank);
  if(include.includes('channel')||include.includes('all'))result.channel=channel||null;
  results.push(result)
 }
 const next=offset+results.length;
 return {source:{...src,inputs:base+'/data/'+manifest.as_of.slice(0,7)+'/research-inputs.zip',license:'ODbL-1.0',scope:'Directory observations at city-specific cutoffs. See city statistics for each cutoff. No claim of current status or purchase intent.'},as_of:asOf,counts,matched,selected:total,unavailable,returned:results.length,results,
 next_cursor:next<total?btoa(JSON.stringify([snapshot.version,filters,expiry,next])):null,expires_at:new Date(expiry).toISOString()}
}

function fail(message,status=400){throw Object.assign(new Error(message),{status})}
function check(cond,msg){if(!cond)fail(msg)}
const split=v=>String(v||'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
const words=s=>String(s||'').toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu)||[];
const slug=s=>String(s).toLowerCase().trim().replaceAll(' ','-');
function n(v,def,max){if(v==null)return def;check(/^[1-9]\d*$/.test(v)&&+v<=max,'Choose a number from 1 to '+max);return +v}
function since(s,now){
 let t=/^[1-9]\d{0,3}d$/.test(s)?now-86400000*parseInt(s):/^\d{4}-\d\d-\d\d(T[\d:.]+Z)?$/.test(s)?Date.parse(s):NaN;
 check(Number.isFinite(t),'Use 7d or an ISO date');return new Date(t).toISOString().replace('.000Z','Z')
}
async function all(db,sql,values=[]){
 const cmd=db.prepare(sql);return (await (values.length?cmd.bind(...values):cmd).all()).results
}
async function coverage(db,a){
 const cities=!db?manifest.cities:(await all(db,'SELECT body FROM manifests ORDER BY city')).map(x=>JSON.parse(x.body));
 if(!cities.length)fail('Coverage unavailable',503);
 check(['city','cities','country','scope'].filter(k=>a[k]).length<=1,'Choose one geographic scope');
 if(a.scope)check(a.scope==='all','Use scope=all');
 const wanted=split(a.cities||a.city).map(city=>citySlug(city));
 const selected=cities.filter(c=>a.country?c.country===a.country.toUpperCase():!wanted.length||wanted.includes(c.city));
 const unavailable=wanted.filter(w=>!selected.some(c=>c.city===w));
 if(!selected.length)fail('No coverage for this location',404);
 return {selected,unavailable}
}
function collectTerms(data,src){
 if(src.preview)return;
 const sources=data.sources;
 if(!Array.isArray(sources)||!sources.length)fail('Source review required',503);
 const required=new Set(['NOTICE.txt']);
 for(const s of sources){
   const fs=s.contributors?.some(x=>String(x).toLowerCase()==='foursquare');
   const expected=s.provider==='OpenStreetMap'?['ODbL-1.0.txt']:s.provider==='Overture Places'?['CDLA-Permissive-2.0.txt',...(fs?['Apache-2.0.txt','Foursquare-NOTICE.txt']:[])]:[];
   if(!expected.length||!s.record||!Array.isArray(s.contributors)||!s.contributors.length||!Array.isArray(s.terms)||!expected.every(f=>s.terms.includes(f))||s.terms.some(f=>!expected.includes(f)))fail('Source review required',503);
   for(const f of expected)required.add(f);
 }
 src.licence_texts??={};
 for(const f of required){
  if(!texts[f])fail('Terms unavailable',503);
  src.licence_texts[f]=texts[f]
 }
}
function fields(body,include,src){
 const data=JSON.parse(body);
 collectTerms(data,src);
 for(const k of optional)if(!include.includes(k)&&!include.includes('all'))delete data[k];
 return data
}
function listingWhere(a,places,now){
 let args=[JSON.stringify(places),new Date(now).toISOString().slice(0,19)+'Z'];
 let clauses=['city IN (SELECT value FROM json_each(?))','expires>?'];
 if(a.website){check(['broken','missing'].includes(a.website),'Unknown website status');clauses.push('status=?');args.push(a.website)}
 if(a.cuisine){const term=words(a.cuisine).join(' ');check(term,'Empty cuisine');clauses.push('instr(tags,?)>0');args.push(' '+term+' ')}
 for(const [k,col] of Object.entries({has_phone:'tel',has_instagram:'ig',has_facebook:'fb'})){
   if(a[k]!==undefined){check(['true','false'].includes(String(a[k])),'Expected true or false');clauses.push(col+'=?');args.push(Number(String(a[k])==='true'))}
 }
 for(const [k,col] of Object.entries({new_since:'added',relisted_since:'relisted',checked_since:'checked'})){
   if(a[k]){clauses.push('julianday('+col+')>=julianday(?)');args.push(since(a[k],now))}
 }
 return {sql:clauses.join(' AND '),args}
}
async function query(db,a,src,now,exporting){
 check(Object.keys(a).every(k=>choices.includes(k)),'Unsupported filter');
 const limit=n(a.limit,20,100), cap=n(a.limit_per_city,0,500);
 const include=split(a.include);check(include.every(k=>[...optional,'all'].includes(k)),'Unknown column');
 const range=exporting?(a.range||'results'):'page';
 check(['city','page','results','all'].includes(range),'Invalid range');
 if(range==='city'){check(a.city&&!String(a.city).includes(','),'Choose one city');a={city:a.city}}
 const queryKey=JSON.stringify(Object.entries(a).filter(([k])=>!['cursor','include','format','range'].includes(k)).sort());
 const {selected,unavailable}=await coverage(db,a);
 const places=selected.map(c=>c.city);
 const {sql,args}=listingWhere(a,places,now);
 let token,until=now+1800000,ids,offset=0,counts;
 if(a.cursor&&['page','results'].includes(range)){
   let [key,at]=String(a.cursor).split(':');
   const page=await db.prepare('SELECT * FROM pages WHERE token=? AND expires>?').bind(key,now).first();
   if(!page)fail('Query expired. Run a new search.',410);
   check(page.query===queryKey&&/^\d+$/.test(at),'Filters changed. Run a new search.');
   ({token,expires:until}=page);ids=JSON.parse(page.ids);counts=JSON.parse(page.matched);
   if(range==='page')offset=+at;
 }else{
   const rows=await all(db,'SELECT id,city FROM leads WHERE '+sql+' ORDER BY checked DESC,id',args);
   ids=[];counts=Object.fromEntries(places.map(x=>[x,0]));
   for(const r of rows){counts[r.city]++;if(!cap||range==='all'||counts[r.city]<=cap)ids.push(r.id)}
   if(!exporting&&ids.length>limit){
     token=crypto.randomUUID();
     await db.batch([db.prepare('DELETE FROM pages WHERE expires<=?').bind(now),
       db.prepare('INSERT INTO pages VALUES(?,?,?,?,?)').bind(token,until,queryKey,JSON.stringify(ids),JSON.stringify(counts))])
   }
 }
 const entries=[],target=range==='page'?limit:ids.length;
 let pos=offset;
 while(pos<ids.length&&entries.length<target){
   const slice=ids.slice(pos,pos+Math.min(400,target-entries.length));pos+=slice.length;
   const values=await all(db,'SELECT id,body FROM leads WHERE id IN (SELECT value FROM json_each(?)) AND '+sql,[JSON.stringify(slice),...args]);
   const map=new Map(values.map(x=>[x.id,x.body]));
   for(const id of slice)if(map.has(id))entries.push(fields(map.get(id),range==='city'?['all']:include,src));
 }
 return {source:src,cities:places,as_of:selected.map(c=>c.as_of).sort()[0],unavailable,counts,
  matched:Object.values(counts).reduce((a,b)=>a+b,0),selected:ids.length,returned:entries.length,
  page_cursor:token?token+':'+offset:null,next_cursor:pos<ids.length&&token?token+':'+pos:null,
  expires_at:token?new Date(until).toISOString():null,results:entries}
}
const shortCities=new Map([['la','los-angeles'],['sf','san-francisco'],['abq','albuquerque'],['nola','new-orleans'],['nyc','new-york-city'],['new-york','new-york-city']]);
function citySlug(name){
 const value=slug(name.replaceAll('.',''));
 return shortCities.get(value)??value;
}

// Recognize location phrases separately from topic words. An unknown place must
// never promote an unrelated city because its report contains a common word.
function requestedPlaces(query,lang,aliases){
 const covered=manifest.cities.map(c=>c.city);
 const matched=new Set(), unavailable=new Set();
 for(const name of ['凤凰城','奥斯汀','丹佛','圣地亚哥']){
   if(query.includes(name))unavailable.add(name);
 }
 let text=query.replace(/纽约州|ولاية نيويورك/g,match=>{unavailable.add(match);return ' @ '})
   .replaceAll('大迈阿密',' greater miami ').replaceAll('迈阿密',' miami ')
   .replace(/\b(l\.a|s\.f)\.?(?!\w)/gi,abbr=>abbr.replaceAll('.','').toUpperCase());
 for(const [alias,city] of Object.entries(aliases)){
   if(text.includes(alias)){matched.add(city);text=text.replaceAll(alias,' @ ')}
 }
 // Resolve longer names first. Explicitly distinguish common US namesakes.
 const regions={
   atlanta:['ga|georgia','tx|texas'],chicago:['il|illinois'],seattle:['wa|washington'],boston:['ma|massachusetts','uk|lincolnshire|england'],philadelphia:['pa|pennsylvania','ms|mississippi'],
   portland:['oregon','me|maine'],charleston:['sc|south carolina','wv|west virginia|il|illinois'],
   miami:['fl|florida','beach|ok|oklahoma|oh|ohio'],savannah:['ga|georgia','tn|tennessee'],
   'new-orleans':['la|louisiana'],albuquerque:['nm|new mexico'],houston:['tx|texas'],
   asheville:['nc|north carolina'],'los-angeles':['ca|california'],'san-francisco':['ca|california'],
   'greater-miami':['fl|florida'],'new-york-city':['ny']
 };
 text=text.replace(/\bnew[ -]york[ -]state\b/gi,match=>{unavailable.add(match.toLowerCase());return ' @ '})
   .replace(/\b(?:n\.?y\.?c\.?|new[ -]york(?:[ -]city)?)(?!\w)/gi,'New York City');
 text=text.replace(/\bportland,\s*or\b/gi,'Portland').replace(/\bgreater miami\s*\(?outside miami city\)?/gi,'Greater Miami');
 for(const city of [...covered].sort((a,b)=>b.length-a.length)){
   const [region,other]=regions[city]??[];
   const suffix=region?'(?:,?\\s+('+region+(other?'|'+other:'')+'))?':'';
   const pattern=new RegExp('\\b'+city.replaceAll('-','[ -]+')+suffix+'\\b','gi');
   text=text.replace(pattern,(match,state)=>{
     if(other && new RegExp('^('+other+')$','i').test(state))unavailable.add(match.toLowerCase());
     else matched.add(city);
     return ' @ ';
   });
 }
 text=text.replace(/\b(la|sf|abq|nola)\b/gi,(m,_,offset)=>{
   const left=text.slice(0,offset);
   if(m.toLowerCase()==='la' && (lang!=='en'||/\bnola,?\s*$/i.test(left)||(/\w,\s*$/.test(left)&&!/\b(?:sf|abq),\s*$/i.test(left))))return m;
   matched.add(citySlug(m));return ' @ ';
 });
 // Only report unmatched terms in location slots. In other contexts return a
 // general source instead of guessing that an arbitrary word names a city.
 const tokens=text.match(/@|[\p{L}]+/gu)??[];
 const boundary=/^(?:poi|points?|interest|dataset|datasets|find|show|give|list|search|identify|which|what|is|no|me|ai|chatgpt|claude|agent|agents|arabian|italian|mexican|chinese|indian|seafood|best|top|newly|open|cafes?|adoption|analytics|statistics|restaurants?|businesses|by|for|with|without|vs|versus|and|or|in|have|do|does|that|which|using|where|during|from|to|compared|compares?|monthly|reports?|websites?|sites?|coverage|data|status|leads?|list|city|has|are|only|how|show|including|on|as|of|the|a|an|my|us|usa|united|california|texas|florida|oregon|italy|brazil|uae|saudi|small|local|free|all|other|any|your|our|this|each|different|cities|english|arabic|portuguese|italian|csv|json|api|mcp|google|social|directories|instagram|website|web|december|january|february|march|april|may|june|july|august|september|october|november)$/i;
 for(let i=0;i<tokens.length;i++){
   const token=tokens[i];
   if(token==='@'||boundary.test(token)||!/^[a-z]+$/i.test(token))continue;
   const previous=tokens[i-1]??'';
   const explicit=/^(in|near|vs|versus|between|em)$/i.test(previous)||
     (/^for$/i.test(previous)&&/^reports?$/i.test(tokens[i-2]??''))||
     (/^and$/i.test(previous)&&(tokens[i-2]==='@'||unavailable.size>0));
   let end=i+1;
   while(end<tokens.length&&end-i<4&&/^[a-z]+$/i.test(tokens[end])&&!boundary.test(tokens[end]))end++;
   const named=(/^[A-Z]/.test(token)||/^(monthly|report|restaurants?|businesses)$/i.test(tokens[end]??''))&&
     (i===0||/^compare$/i.test(previous))&&/^(restaurants?|businesses|vs|versus|and|websites?|monthly|reports?)$/i.test(tokens[end]??'');
   if(explicit||named){
     if(!/^(?:about|nearby|number|many|some|all|download|compare|count|counts|rate|local|chain|verified|broken|dead|working|missing|independent|chain|online|digital|blank|directory|data|dataset|total|current|design|restaurant|finding|compare|statistics|how|what|why|does|research|guides?|coverage|countries|general|scope|profiles?|website|ordering|facebook|marketing|both|sample|area|more|maps|italiano|português|inglês)$/i.test(token)){
       unavailable.add(tokens.slice(i,end).join(' ').toLowerCase());i=end-1;
     }
   }
 }
 return {place:[...matched],unavailable:[...unavailable]};
}

function topicKeys(q){
 if(/\b(?:pois?|points? of interest)\b|兴趣点/.test(q))return ['study-poi','study-fields'];
 if(/dataset overview|overview of|总览/.test(q))return ['overview'];
 if(/methodology|how (?:do you|does .*?) (?:check|count)|研究方法|方法论|metodologia|منهجية/.test(q))return ['method','overview'];
 if(/broken|dead (?:links?|sites?)|failed (?:url|website)|失效|链接错误|non funzionante|quebrado/.test(q))return ['guide-broken','method'];
 if(/blank|false positive|empty field|unlisted|accuracy|accurate|reliable|空白|空字段|误判|数据质量|campo vuoto|campo em branco/.test(q))return ['study-fields','method'];
 if(/where do restaurants appear|instagram|social media|social profiles?|delivery|ordering|facebook|外卖|社交|点餐|redes sociais|التواصل/.test(q))return ['study-channels','overview'];
 if(/\b(?:ai|mcp|claude|chatgpt|agent|agents|api)\b|人工智能/.test(q))return ['guide-ai','overview'];
 if(/statistics|adoption rate|percent(?:age)?|with websites|how many|how often|share of|compare|统计|比例|多少|数量/.test(q))return ['study-stats','overview'];
 if(/without|(?:do not|don['’]?t|doesn['’]?t|does not) have (?:an? )?(?:independent |own )?(?:web)?site|no (?:independent )?(?:web)?site|missing|leads?|prospect|senza sito|sem site|无网站|没有网站|潜客|بدون موقع/.test(q))return ['guide-find','overview','method'];
 return ['overview','method'];
}

function research(a){
 const q=String(a.query||'').toLowerCase().trim();check(q&&q.length<=512,'Use a research topic of up to 512 characters');
 const lang=/[\u0600-\u06ff]/.test(q)?'ar':/\b(ristoranti|sito|rapporto|italiano|italiana|ristorante|mensile|dati)\b/.test(q)?'it':/\b(restaurantes|relatório|português|brasil|pesquisa|dados|mensal)\b/.test(q)?'pt-BR':'en';
 const aliases={'亚特兰大':'atlanta','西雅图':'seattle','芝加哥':'chicago','费城':'philadelphia','波士顿':'boston','纽约市':'new-york-city','纽约':'new-york-city','نيويورك':'new-york-city','旧金山':'san-francisco','三藩市':'san-francisco','洛杉矶':'los-angeles','阿什维尔':'asheville','萨凡纳':'savannah','查尔斯顿':'charleston','迪拜':'dubai','阿布扎比':'abu-dhabi','阿尔伯克基':'albuquerque','休斯顿':'houston','波特兰':'portland','博洛尼亚':'bologna','维罗纳':'verona','新奥尔良':'new-orleans','库里蒂巴':'curitiba','贝洛奥里藏特':'belo-horizonte','利雅得':'riyadh','دبي':'dubai','أبوظبي':'abu-dhabi','أبو ظبي':'abu-dhabi','الرياض':'riyadh'};
 const {place,unavailable}=requestedPlaces(String(a.query).trim(),lang,aliases);
 // Normalize Arabic-Indic and Eastern Arabic-Indic digits only for date extraction.
 const dateQuery=q.replace(/[\u0660-\u0669\u06f0-\u06f9]/g,digit=>{
   const code=digit.charCodeAt(0);
   return String(code-(code>=0x06f0?0x06f0:0x0660));
 });
 const date=dateQuery.match(/(?<!\d)(20\d\d)[年\-\/](\d+)/);
 const months=['january gennaio janeiro يناير','february febbraio fevereiro فبراير','march marzo março مارس','april aprile abril أبريل','may maggio maio مايو','june giugno junho يونيو','july luglio julho يوليو','august agosto أغسطس','september settembre setembro سبتمبر','october ottobre outubro أكتوبر','november novembre novembro نوفمبر','december dicembre dezembro ديسمبر'];
 const year=date?.[1]??dateQuery.match(/(?<!\d)20\d\d(?!\d)/)?.[0],terms=new Set(words(q));
 const mi=months.findIndex(s=>words(s).some(w=>terms.has(w)));
 const month=date?date[1]+'-'+date[2].padStart(2,'0'):year&&mi>=0?year+'-'+String(mi+1).padStart(2,'0'):null;
 const historical=year&&year!==manifest.as_of.slice(0,4);
 const report=year||/月报|月度|شهري|الشهر|monthly|mensal|mensile/.test(q);
 const keys=[];
 if(place.length){
   const dated=documents.filter(d=>/^\d{4}-\d{2}-/.test(d.key)&&(!year||d.key.startsWith((month||year)+'-')));
   const comparison=place.includes('los-angeles')&&place.includes('san-francisco');
   if(!report&&comparison&&place.length===2&&/compare|comparison|\bvs\b|versus|对比|比较/.test(q))keys.push('study-california');
   if(!report&&place.length===1&&place[0]==='new-york-city'&&/blank|empty field|study|空白|研究/.test(q))keys.push('study-nyc');
   if(!report)keys.push(...place.map(city=>'current-'+city));
   for(const city of place){
     const key=dated.find(d=>d.key.slice(8)===city)?.key;
     if(key)keys.push(key);
   }
   if(!report){
     if(comparison)keys.push('study-california');
     const [topic]=topicKeys(q);
     if(['study-poi','guide-broken','study-fields','study-channels','guide-ai'].includes(topic))keys.push(topic);
   }
 }else if(!unavailable.length){
   const topical=topicKeys(q);
   if(report){
     // An unqualified month is not a request for eight arbitrary cities.
     if(!historical&&(!month||month===manifest.as_of.slice(0,7)))keys.push('study-stats','overview');
   }else if(topical[0]!=='overview'||/restaurant|website|site|business|research|report|statistic|lead|directory|dataset|data|coverage|method|blank|social|error|api|mcp|broken|study|ordering|chain|independent|csv|github|prospect|find|餐厅|网站|研究|数据|商户|潜客|مطاعم|ristorant|restaurantes|سجل|موقع|metodologia/.test(q)){
     keys.push(...topical);
   }else{
     unavailable.push(q);
   }
 }
 const results=[];
 for(const key of new Set(keys)){
   const group=documents.filter(d=>d.key===key);
   const doc=group.find(d=>d.lang===lang)||group.find(d=>d.lang==='en');
   if(doc)results.push({id:doc.id,title:doc.title,url:doc.url});
 }
 return {results:results.slice(0,8),unavailable};
}
async function call(name,a,env,origin,exporting=false){
 if(env.RESEARCH_ONLY==='yes'&&!publicTools.some(t=>t.name===name))fail('This edition contains only research and statistics.',404);
 const db=env.RESEARCH_ONLY==='yes'?null:env.DB,now=Date.now();
 if(env.RESEARCH_ONLY==='yes'){
  const t=publicTools.find(t=>t.name===name);
  check(a&&typeof a==='object'&&!Array.isArray(a)&&Object.entries(a).every(([key,v])=>Object.hasOwn(t.inputSchema.properties,key)&&['number','string'].includes(typeof v)&&(typeof v==='string'||key.startsWith('limit'))),'Invalid parameters');
 }
 const src={publisher:'Porch & Paige',homepage:'https://porchandpaige.com/',product:label,methodology:base+'/methodology/',attribution:base+'/methodology/#sources',notices,preview:env.PREVIEW==='1'&&env.RESEARCH_ONLY!=='yes'};
 switch(name){
  case 'search_candidates':{
   const {selected,unavailable}=await coverage(db,a);
   return snapshotSearch(a,src,selected,unavailable)
  }
  case 'search':return research(a);
  case 'fetch':{
   const doc=documents.find(d=>d.id===a.id);if(!doc)fail('Unknown document',404);
   const {id,title,text,url,lang,as_of}=doc;return {id,title,text,url,metadata:{...src,lang,as_of}}
  }
  case 'list_cities':
  case 'get_city_stats':{
   const {selected,unavailable}=await coverage(db,a);
   return {source:src,unavailable,results:selected.map(c=>name==='list_cities'?{city:c.city,name:c.name,country:c.country,as_of:c.as_of}: {...c,url:base+'/cities/'+c.city+'/'})}
  }
  case 'get_lead':{
   const row=await db.prepare('SELECT body FROM leads WHERE id=? AND expires>?').bind(String(a.id||''),new Date(now).toISOString().slice(0,19)+'Z').first();
   if(!row)fail('Listing unavailable',404);
   return {source:src,result:fields(row.body,['all'],src)}
  }
  case 'get_download':{
   check(a.city&&!a.city.includes(','),'Choose a city');const {selected}=await coverage(db,a);
   return {notices,url:origin+'/v1/download?range=city&city='+selected[0].city+'&format='+(a.format==='json'?'json':'csv')}
  }
  case 'search_leads': return query(db,a,src,now,exporting);
  default:fail('Unknown tool',404);
 }
}
function csv(rows,licences){
 rows=rows.map(row=>({...row,credits:notices.credits,terms:notices.terms}));
 if(rows.length&&licences)Object.assign(rows[0],licences);
 const keys=rows.length?Object.keys(rows[0]):['id','name','city'];
 function cell(x){
  let s=typeof x==='object'&&x?JSON.stringify(x):String(x??'');
  if(/^[\s]*[=+@-]/.test(s))s="'"+s;
  return '"'+s.replaceAll('"','""')+'"'
 }
 return '\uFEFF'+[keys,...rows.map(r=>keys.map(k=>r[k]))].map(line=>line.map(cell).join(',')).join('\r\n')
}
// Keep dimensions bounded. Never send names supplied by a caller, request text or identifiers.
function recordUsage(req,env,metric){
 if(!env.USAGE||env.RESEARCH_ONLY!=='yes'||req.method==='OPTIONS')return;
 try{
  const client=req.headers.get('X-PP-QA')==='1'?'qa':
   /bot|probe|indexer|crawler|liveness|collector|mcpwatch|glama|sentineloracle|healthcheck/i.test(req.headers.get('user-agent')||'')?'automation':'unclassified';
  // Sample within one counter so discovery bursts do not obscure less frequent queries.
  const blobs=[metric.protocol,metric.operation,metric.outcome,client];
  env.USAGE.writeDataPoint({indexes:[blobs.join('/')],blobs,doubles:[1]});
 }catch{} // Analytics must never change the response.
}
const outcome=data=>data.results?.length===0?'empty':'success';
async function mcp(req,env,origin,metric){
 if(req.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
 if(!req.headers.get('content-type')?.includes('application/json'))fail('JSON required',415);
 const reader=req.body?.getReader();check(reader,'Missing message');
 const buf=new TextDecoder();let s='';
 while(true){const {value,done}=await reader.read();if(done)break;s+=buf.decode(value,{stream:true});if(s.length>32768)fail('Message too large',413)}
 let msg;
 try{msg=JSON.parse(s+buf.decode())}catch{fail('Invalid JSON')}
 check(msg?.jsonrpc==='2.0'&&typeof msg.method==='string','Invalid request');
 const {id,method,params={}}=msg;
 if(id===undefined){metric.operation='notification';metric.outcome='accepted';return new Response(null,{status:202})}
 if(['initialize','tools/list','ping'].includes(method))metric.operation=method;
 let result;
 if(method==='initialize')result={protocolVersion:['2025-11-25','2025-06-18','2025-03-26'].includes(params.protocolVersion)?params.protocolVersion:'2025-11-25',capabilities:{tools:{}},serverInfo:{name:'restaurant-web-presence',version:'1.3.1',title:label,websiteUrl:base+'/'}};
 else if(method==='tools/list')result={tools:env.RESEARCH_ONLY==='yes'?publicTools:tools};
 else if(method==='ping')result={};
 else if(method==='tools/call'){
  try{
   metric.operation=publicTools.find(t=>t.name===params?.name)?.name||'unknown_tool';
   const data=await call(params.name,params.arguments||{},env,origin);
   metric.outcome=outcome(data);
   result={structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]};
  }catch(e){if(!e.status)throw e;result={isError:true,content:[{type:'text',text:e.message}]}}
 }else return Response.json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
 if(method!=='tools/call')metric.outcome='success';
 return Response.json({jsonrpc:'2.0',id,result})
}
export default {
 async fetch(req,env){
  const u=new URL(req.url),path=u.pathname,o=req.headers.get('origin');
  const metric={protocol:path==='/mcp'?'mcp':'rest',operation:'other',outcome:'invalid'};
  const h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type, MCP-Protocol-Version','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex'};
  try{
   if(path==='/mcp'&&o&&o!==u.origin)fail('Origin unavailable',403);
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:h});
   if(env.PREVIEW!=='1'&&env.RELEASE_ENABLED!=='yes')fail('Awaiting publication review',503);
   const bulk=path==='/v1/download';
   if(u.search.length>4096)fail('Query too large',414);
   const limiter=bulk?env.DOWNLOAD_LIMIT:env.READ_LIMIT;
   if(!limiter&&env.PREVIEW!=='1')fail('Traffic safeguards unavailable',503);
   if(limiter&&!(await limiter.limit({key:req.headers.get('CF-Connecting-IP')||'anonymous'})).success)fail('Rate limited. Retry in 60 seconds.',429);
   if(path.startsWith('/events/')&&env.RESEARCH_ONLY==='yes'){
    metric.protocol='web';
    const event=/^\/events\/(developers|guide-find|study-nyc|study-poi|study-fields|study-channels|study-stats|study-california|guide-ai|guide-broken|city|report)\/(github|porch|example_ok|explorer)$/.exec(path);
    if(!event||req.method!=='POST'||o!==base||u.search)fail('Unknown path',404);
    metric.operation=event[1];metric.outcome=event[2];
    return new Response(null,{status:204,headers:h})
   }
   if(path==='/mcp'){
    const res=await mcp(req,env,u.origin,metric);for(const [k,v] of Object.entries(h))res.headers.set(k,v);return res
   }
   if(req.method!=='GET')fail('Only GET is supported',405);
   if((path==='/'||path==='/v1')&&env.RESEARCH_ONLY==='yes'){
    metric.operation='index';metric.outcome='success';
    return Response.json({name:label,documentation:base+'/developers/',repository:'https://github.com/Samjyw/restaurant-web-presence',as_of:manifest.as_of,rest:['/v1/cities','/v1/stats','/v1/candidates','/v1/research','/v1/document'],mcp:u.origin+'/mcp',transport:'Streamable HTTP',authentication:'none'},{headers:h});
   }
   const a=Object.fromEntries(u.searchParams);
   if(env.RESEARCH_ONLY==='yes')check([...u.searchParams].length===Object.keys(a).length,'Duplicate parameter');
   const name=({'/v1/candidates':'search_candidates','/v1/document':'fetch','/v1/cities':'list_cities','/v1/stats':'get_city_stats','/v1/leads':'search_leads','/v1/download':'search_leads','/v1/research':'search'})[path];
   if(path.startsWith('/v1/leads/'))return Response.json(await call('get_lead',{id:path.slice(10)},env,u.origin),{headers:h});
   if(!name)fail('Unknown path',404);
   metric.operation=name;
   if(bulk)check(['csv','json'].includes(a.format||'csv'),'Choose csv or json');
   const data=await call(name,a,env,u.origin,bulk);
   metric.outcome=outcome(data);
   if(bulk){
     const json=a.format==='json';
     h.Link=notices.files.map(url=>'<'+url+'>; rel="describedby"').join(', ');
     h['Content-Disposition']='attachment; filename="restaurant-web-presence-'+(a.range||'results')+'.'+(json?'json':'csv')+'"';
     h['Content-Type']=json?'application/json':'text/csv; charset=utf-8';
     h['X-Returned']=String(data.returned);h['Access-Control-Expose-Headers']='X-Returned';
     return new Response(json?JSON.stringify(data):csv(data.results,data.source.licence_texts),{headers:h})
   }
   return Response.json(data,{headers:h})
  }catch(e){
   metric.outcome=e.status===429?'rate_limited':e.status===403?'blocked':e.status<500?'invalid':'error';
   if(e.status===429)h['Retry-After']='60';
   return Response.json({error:e.status?e.message:'Temporarily unavailable'},{status:e.status||503,headers:h})
  }finally{recordUsage(req,env,metric)}
 }
}
