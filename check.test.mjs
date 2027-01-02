import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import service from './service.mjs';
const read=file=>readFileSync(new URL('./site/'+file,import.meta.url),'utf8');
const stats=JSON.parse(read('data/cities.json'));
test('source terms stay accessible in documentation and API metadata',async()=>{
 const html=read('developers/index.html');
 const page=read('licenses/index.html');
 const response=await request('/v1/stats',{PREVIEW:'1',DB:{prepare(){return {all(){return {results:stats.cities.map(c=>({body:JSON.stringify(c)}))}}}}}});
 const {source}=await response.json();
 assert.equal(source.notices.files.length,6);
 for(const file of source.notices.files){
  const path=new URL(file).pathname.split('/').at(-1);
  assert.ok(read('licenses/'+path).length>1000);
  assert.ok(html.includes(path)&&page.includes(path));
 }
 assert.match(html,/Foursquare Labs/);
 assert.match(page,/OpenStreetMap contributors/);
});
const docs=JSON.parse(read('library.json'));
test('dataset geographic coverage matches its downloads',()=>{
 const dataset=html=>JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
 const home=dataset(read('index.html'));
 const places=home.spatialCoverage;
 assert.equal(home['@type'],'Dataset');
 assert.equal(places.length,stats.cities.length);
 assert.equal(new Set(places.map(place=>place.name)).size,places.length);
 assert.ok(places.every(place=>place['@type']==='Place'&&place.name));
 for(const d of docs.filter(d=>/^\d{4}-\d{2}-/.test(d.key))){
  const month=d.key.slice(0,7);
  const slug=d.key.slice(8);
  const path=`data/${month}/cities/${slug}.json`;
  const datasetPage=dataset(read(new URL(d.url).pathname.slice(1)+'index.html'));
  const monthData=JSON.parse(read(`data/${month}/cities.json`));
  const city=monthData.cities.find(city=>city.city===slug);
  assert.equal(datasetPage['@type'],'Dataset');
  assert.equal(datasetPage.spatialCoverage['@type'],'Place');
  assert.ok(datasetPage.spatialCoverage.name.startsWith(city.name));
  assert.deepEqual(datasetPage.distribution,[{'@type':'DataDownload',encodingFormat:'application/json',contentUrl:new URL(path,d.url).origin+'/'+path}]);
  assert.deepEqual(JSON.parse(read(path)),city);
  if(month===stats.as_of.slice(0,7)){
   assert.ok(places.some(place=>place.name===datasetPage.spatialCoverage.name));
  }
 }
});
test('website evidence is attributable in each localized report and matches the snapshot',()=>{
 for(const d of docs.filter(d=>/^(current|\d{4}-\d{2})-/.test(d.key))){
  const slug=d.key.replace(/^(current|\d{4}-\d{2})-/,'');
  const data=d.key.startsWith('current-')?stats:JSON.parse(read('data/'+d.key.slice(0,7)+'/cities.json'));
  const city=data.cities.find(c=>c.city===slug);
  const b=city.blank,den=Object.values(b).reduce((a,n)=>a+n,0);
  const summary=d.text.split('\n')[d.key.startsWith('current-')?2:1];
  const page=read(new URL(d.url).pathname.slice(1)+'index.html');
  assert.ok(summary.includes('Porch & Paige')&&summary.includes(city.as_of.slice(0,10)));
  assert.ok(page.includes('<p id="blank">'+summary.replaceAll('&','&amp;')+'</p>'));
  const fmt=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,({en:',',ar:'٬',it:'.','pt-BR':'.'})[d.lang]);
  for(const n of [den,(b.working||0)+(b.chain||0),b.expired||0,b.unchecked||0])assert.ok(summary.includes(fmt(n)));
 }
});
test('release requires traceability and bundles actual terms even for narrow fields',async()=>{
 const source={provider:'Overture Places',record:'test',contributors:['Foursquare','Overture'],terms:['CDLA-Permissive-2.0.txt']};
 const data={id:'test',city:'dubai',name:'Test',sources:[source]};
 const DB={prepare(sql){return {bind(){return this},first(){return {body:JSON.stringify(data)}},all(){
   if(sql.includes('FROM manifests'))return {results:stats.cities.map(c=>({body:JSON.stringify(c)}))};
   return {results:[{id:'test',city:'dubai',body:JSON.stringify(data)}]}
 }}}};
 const env={DB,RELEASE_ENABLED:'yes',READ_LIMIT:{limit:()=>({success:true})},DOWNLOAD_LIMIT:{limit:()=>({success:true})}};
 assert.equal((await request('/v1/leads/test',env)).status,503);
 assert.equal((await request('/v1/download?city=dubai',env)).status,503);
 source.terms.push('Apache-2.0.txt','Foursquare-NOTICE.txt');
 const output=await (await request('/v1/leads?city=dubai',env)).json();
 assert.equal(output.results[0].sources,undefined);
 const csv=await (await request('/v1/download?city=dubai',env)).text();
 for(const f of ['NOTICE.txt',...source.terms]){
   const actual=read('licenses/'+f).replaceAll('\r\n','\n');
   assert.equal(output.source.licence_texts[f],actual);
   assert.ok(csv.includes(actual.replaceAll('"','""')));
 }
 delete data.sources;
 assert.equal((await request('/v1/leads?city=dubai',env)).status,503);
});
const sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0);
const base='https://research.porchandpaige.com/';
const request=(path,env={},init={})=>service.fetch(new Request('https://api.porchandpaige.com'+path,init),env);
test('monthly evidence and disjoint counts',()=>{
 const month=stats.as_of.slice(0,7);
 assert.deepEqual(stats,JSON.parse(read('data/'+month+'/cities.json')));
 const [header,...rows]=read('data/'+month+'/counts.csv').trim().split(/\r?\n/);
 assert.equal(rows.length,stats.cities.length);
 assert.equal(new Set(stats.cities.map(c=>c.city)).size,stats.cities.length);
 for(const c of stats.cities){
   assert.equal(sum(c.states),c.total);
   assert.equal(c.total-c.states.unchecked,c.checked);
   assert.equal(sum(c.sources),c.total);
   assert.equal(sum(c.channels),c.states.missing);
   assert.equal(c.states.broken+c.states.missing,c.eligible);
   assert.ok(sum(c.blank)<=c.total);
   const flat={...c,...c.states};
   assert.ok(rows.includes(header.split(',').map(k=>flat[k]).join(',')));
   assert.equal(Object.keys(c).sort().join(','),'as_of,blank,channels,checked,city,country,eligible,locale,name,policies,sources,states,total');
   for(const map of [c.states,c.sources,c.channels,c.policies,c.blank])assert.ok(Object.values(map).every(Number.isSafeInteger));
 }
});
test('every document leads to the same language and a crawlable page',()=>{
 const xml=read('sitemap.xml');
 assert.equal(docs.length,new Set(docs.map(d=>d.id)).size);
 for(const d of docs){
   assert.ok(d.url.startsWith(base)&&xml.includes('<loc>'+d.url+'</loc>'));
   const page=read(d.url.slice(base.length)+'index.html');
   assert.ok(page.includes('lang="'+d.lang+'"')&&page.includes('rel="canonical" href="'+d.url+'"'));
   assert.ok(page.includes('https://porchandpaige.com/')&&d.text.includes('Porch & Paige'));
   assert.ok(docs.some(other=>other.key===d.key&&other.lang==='en'));
 }
 assert.deepEqual(docs.filter(d=>d.key.startsWith('current-')).map(d=>d.id).sort(),
   stats.cities.flatMap(c=>[...new Set(['en',c.locale])].map(lang=>'current-'+c.city+'-'+lang)).sort());
 assert.ok(!xml.includes('/explore/'));
});
test('search returns a single citation in the right language for a dated question',async()=>{
 for(const [q,lang] of [['迪拜2026年12月月报','en'],['دبي 2026-12','ar'],['Dubai December 2026 monthly report','en']]){
  const res=await request('/v1/research?query='+encodeURIComponent(q),{PREVIEW:'1'});
  const {results}=await res.json();
  assert.equal(results[0].id,'2026-12-dubai-'+lang);
  assert.equal(results.filter(x=>x.id.startsWith('2026-12-dubai')).length,1);
 }
});
test('production fails closed, exports throttle separately',async()=>{
 assert.equal((await request('/v1/leads')).status,503);
 assert.equal((await request('/v1/leads',{RELEASE_ENABLED:'yes'})).status,503);
 const env={RELEASE_ENABLED:'yes',DOWNLOAD_LIMIT:{limit:()=>({success:false})},READ_LIMIT:{limit:()=>({success:true})}};
 const exportResponse=await request('/v1/download',env);
 assert.equal(exportResponse.status,429);
 assert.equal(exportResponse.headers.get('retry-after'),'60');
 assert.equal((await request('/v1/research?query=Dubai',env)).status,200);
 assert.equal((await request('/mcp',env,{headers:{Origin:'https://invalid.example'}})).status,403);
});

const live={RELEASE_ENABLED:'yes',RESEARCH_ONLY:'yes',READ_LIMIT:{limit:()=>({success:true})}};
test('public snapshot is complete and exposes only approved fields',async()=>{
 const r=await (await request('/v1/candidates?limit=100&include=all',live)).json();
 assert.equal(r.matched,stats.cities.reduce((sum,c)=>sum+c.eligible,0));
 for(const c of stats.cities)assert.equal(r.counts[c.city],c.eligible);
 for(const row of r.results)assert.deepEqual(Object.keys(row).sort(),['blank','channel','city','source_id','url','website']);
 assert.equal((await request('/v1/leads',live)).status,404);
 assert.equal((await request('/v1/candidates?include=phone',live)).status,400);
 assert.equal((await request('/v1/stats?city=dubai&city=houston',live)).status,400);
 const page=await (await request('/v1/candidates?website=broken&include=channel&limit_per_city=2&cities=dubai,houston',live)).json();
 assert.equal(page.results.length,4);
 assert.ok(page.results.every(row=>row.channel===null));
});
test('snapshot pagination keeps filters and rejects expired versions',async()=>{
 const path='/v1/candidates?country=US&limit=15';
 const first=await (await request(path,live)).json();
 const query='&cursor='+encodeURIComponent(first.next_cursor);
 const next=await (await request(path+query,live)).json();
 assert.equal(new Set([...first.results,...next.results].map(r=>r.source_id)).size,30);
 assert.equal((await request(path+'&website=broken'+query,live)).status,400);
 const old=JSON.parse(atob(first.next_cursor));old[0]='stale';
 assert.equal((await request(path+'&cursor='+encodeURIComponent(btoa(JSON.stringify(old))),live)).status,410);
});
test('document lookup returns the canonical research host',async()=>{
 const doc=await (await request('/v1/document?id=2026-12-dubai-ar',live)).json();
 assert.equal(doc.url,base+'reports/2026-12/dubai/ar/');
 assert.equal(doc.metadata.lang,'ar');
});

test('city and surrounding area have separate citations and candidate IDs',async()=>{
 const search=async query=>(await (await request('/v1/research?query='+encodeURIComponent(query),live)).json()).results;
 for(const [term,slug] of [['Miami','miami'],['Greater Miami','greater-miami'],['大迈阿密','greater-miami'],['迈阿密','miami'],['洛杉矶','los-angeles'],['旧金山','san-francisco'],['Asheville','asheville']]){
  const hits=await search(term+' 2026-12');
  assert.deepEqual(hits.map(h=>h.id),['2026-12-'+slug+'-en']);
 }
 assert.equal((await search('Miami and Greater Miami 2026-12')).length,2);
 const data=await (await request('/v1/candidates?cities=miami,greater-miami&limit=100',live)).json();
 assert.deepEqual(data.counts,Object.fromEntries(stats.cities.filter(c=>['miami','greater-miami'].includes(c.city)).map(c=>[c.city,c.eligible])));
 const ids=JSON.parse(read('data/candidates.json')).rows.filter(([slug])=>['miami','greater-miami'].includes(slug)).map(row=>row[1]);
 assert.equal(new Set(ids).size,data.matched);
});

test('overview citation uses the same pooled sample as the landing page',async()=>{
 const text=docs.find(d=>d.key==='overview').text;
 const total=stats.cities.reduce((n,c)=>n+Object.values(c.blank).reduce((a,b)=>a+b,0),0);
 const positive=stats.cities.reduce((n,c)=>n+(c.blank.working||0)+(c.blank.chain||0),0);
 const finding=positive.toLocaleString('en-US')+' of '+total.toLocaleString('en-US');
 assert.ok(text.includes(finding)&&read('index.html').includes(finding));
 assert.equal((await (await request('/v1/research?query=dataset%20overview',live)).json()).results[0].url,'https://research.porchandpaige.com/');
});

const researchQuery=async query=>(await request('/v1/research?query='+encodeURIComponent(query),live)).json();
test('REST and MCP restrict Arabic research to the requested year or month in all three digit sets',async()=>{
 const december=['2026-12-dubai-ar'];
 const cases=[
   ['تقرير دبي ديسمبر 2٠۲٦ عن مواقع المطاعم',december],
   ['دبي ٢0۲٦-۱2',december],['دبي 2٠۲٥/١۲',[]],
   ['دبي نوفمبر ٢٠٢٦',[]],['دبي ۲۰۲۶-۱۳',[]],['دبي ٢٠٢٦-١٢٠',[]],
   ['ديسمبر ٢٠٢٥',[]],['۲۰۲۶-۱۱',[]],
   ['دبي ۲۰۲۶-۱',[]],['دبي ٢٠٢٦-٠١',[]],
   ['ristoranti Bologna dicembre 2026',['2026-12-bologna-it']],
   ['restaurantes Curitiba dezembro 2026',['2026-12-curitiba-pt-BR']],
   ['Dubai December 2026',['2026-12-dubai-en']],['Dubai December 2025',[]],
   ['Dubai 2026',['2026-12-dubai-en']],['Dubai 2026-01',[]],
   ['تقرير دبي عن مواقع المطاعم',['current-dubai-ar','2027-01-dubai-ar']],
   ['دبي ١٢٠٢٥٠',['current-dubai-ar','2027-01-dubai-ar']]
 ];
 for(const [past,year,month,missing] of [['2025','2026','12','11'],['٢٠٢٥','٢٠٢٦','١٢','١١'],['۲۰۲۵','۲۰۲۶','۱۲','۱۱']]){
   for(const [y,expected] of [[past,[]],[year,december]]){
     cases.push(['تقرير دبي ديسمبر '+y+' عن مواقع المطاعم',expected],['دبي '+y,expected]);
     for(const separator of ['-','/','年'])cases.push(['دبي '+y+separator+month,expected]);
   }
   cases.push(['دبي '+year+'-'+missing,[]]);
 }
 for(const [query,expected] of cases){
   const res=await request('/v1/research?query='+encodeURIComponent(query),live);
   assert.equal(res.status,200,query);
   const data=await res.json();
   assert.deepEqual(data.results.map(r=>r.id),expected,query);
   assert.deepEqual(data.unavailable,[],query);
   const reply=await request('/mcp',live,{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'search',arguments:{query}}})});
   assert.equal(reply.status,200,query);
   const {result}=await reply.json();
   assert.deepEqual(result.structuredContent,data,query);
   assert.deepEqual(JSON.parse(result.content[0].text),data,query);
 }
});
test('non-date digits retain their spelling, language selection and undated ranking',async()=>{
 assert.deepEqual(await researchQuery('١٢۳'),{results:[],unavailable:['١٢۳']});
 assert.deepEqual(await researchQuery('Dubai ٣'),await researchQuery('دبي'));
 assert.deepEqual(await researchQuery('Compare LA vs SF 120250'),await researchQuery('Compare LA vs SF'));
});
test('natural questions resolve aliases, localized reports and clear geographic boundaries',async()=>{
 for(const [query,id] of [
   ['New York restaurants with websites','current-new-york-city-en'],
   ['restaurants in NYC','current-new-york-city-en'],
   ['纽约市2026年12月月报','2026-12-new-york-city-en'],
   ['How many restaurants in LA have no website?','current-los-angeles-en'],
   ['Which restaurants in S.F. have a website?','current-san-francisco-en'],
   ['How do I find restaurants that don’t have a website?','guide-find-en'],
   ['What percent of restaurants have websites?','study-stats-en'],
   ['ChatGPT restaurant leads','guide-ai-en'],
   ['ABQ restaurant list','current-albuquerque-en'],['NOLA website coverage','current-new-orleans-en'],
   ['New Orleans, LA','current-new-orleans-en'],['Portland, Oregon','current-portland-en'],
   ['洛杉矶2026年12月月报','2026-12-los-angeles-en'],
   ['مطاعم بدون موقع في دبي','current-dubai-ar'],
   ['ristoranti senza sito a Bologna','current-bologna-it'],
   ['restaurantes sem site em Curitiba','current-curitiba-pt-BR']
 ]){
   const {results,unavailable}=await researchQuery(query);
   assert.equal(results[0]?.id,id,query);
   assert.deepEqual(unavailable,[],query);
 }
 for(const q of ['Portland, ME','Charleston, WV','Miami Beach restaurants','New York State restaurants with websites','Phoenix monthly','monthly report for Phoenix','restaurants in Boston, England','丹佛餐厅没有网站','phoenix restaurants without a website']){
   const {results,unavailable}=await researchQuery(q);
   assert.deepEqual(results,[],q);
   assert.ok(unavailable.length,q);
 }
 const mixed=await researchQuery('Compare Denver and Portland restaurant websites');
 assert.deepEqual(mixed.unavailable,['denver']);
 assert.ok(mixed.results.length&&mixed.results.every(r=>r.id.includes('portland')));
 assert.deepEqual((await researchQuery('Los Angeles 2025-01 monthly report')).results,[]);
 assert.deepEqual((await researchQuery('restaurants in LA in 2024')).results,[]);
 const dated=await researchQuery('Compare LA vs SF in December 2026');
 assert.deepEqual(dated.results.map(d=>d.id).sort(),['2026-12-los-angeles-en','2026-12-san-francisco-en']);
});
test('topic questions lead to an attributable study or guide on the public research host',async()=>{
 for(const [q,key] of [
   ['poi data restaurants','study-poi'],
   ['Restaurant points of interest dataset','study-poi'],
   ['Find restaurants without websites','guide-find'],
   ['How to check for broken restaurant websites','guide-broken'],
   ['Find businesses without websites using AI','guide-ai'],
   ['Does a blank website field mean a restaurant has no website?','study-fields'],
   ['What share of restaurant listings are on Instagram?','study-channels'],
   ['Restaurant website statistics by city','study-stats'],
   ['Compare LA and SF restaurant websites','study-california'],
   ['NYC study of blank website fields','study-nyc']
 ]){
  const {results,unavailable}=await researchQuery(q);
  assert.deepEqual(unavailable,[],q);
  assert.equal(results[0]?.id,key+'-en',q);
  const paper=await (await request('/v1/document?id='+results[0].id,live)).json();
  assert.equal(paper.url,results[0].url);
  assert.match(paper.text,/Porch & Paige/);
  const path=new URL(paper.url).pathname;
  const page=read(path.slice(1)+'index.html');
  assert.ok(page.includes('utm_content='+key));
  assert.ok(read('llms.txt').includes(paper.url));
  assert.ok(read('index.html').includes('href="'+path.slice(1)+'"'));
  assert.equal(JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]).headline,paper.title);
 }
});
test('new samples, January reports and historical cutoffs stay distinct',async()=>{
 for(const [name,slug] of [['芝加哥','chicago'],['费城','philadelphia'],['波士顿','boston'],['西雅图','seattle'],['亚特兰大','atlanta']]){
  assert.equal((await researchQuery(name+'没有网站的餐厅')).results[0].id,'current-'+slug+'-en');
  assert.equal((await researchQuery(slug+' monthly report')).results[0].id,'2027-01-'+slug+'-en');
  assert.deepEqual((await researchQuery(slug+' December 2026')).results,[]);
 }
 assert.equal((await researchQuery('Dubai monthly report')).results[0].id,'2027-01-dubai-en');
 assert.match(read('reports/2027-01/dubai/index.html'),/carries forward/);
});
test('city filters, date-specific evidence and candidate totals agree across interfaces',async()=>{
 for(const doc of docs.filter(d=>d.key.startsWith('current-'))){
   const city=doc.key.slice(8);
   const page=read(new URL(doc.url).pathname.slice(1)+'index.html');
   const expected=stats.cities.find(c=>c.city===city);
   assert.ok(page.includes('<p id="answer">'+doc.text.split('\n')[1].replaceAll('&','&amp;')+'</p>'));
   for(const status of ['missing','broken']){
     assert.ok(page.includes('city='+city+'&amp;state='+status));
     const {matched}=await (await request('/v1/candidates?city='+city+'&website='+status+'&limit=1',live)).json();
     assert.equal(matched,expected.states[status]);
   }
 }
 const {results}=await (await request('/v1/stats?cities=LA,S.F.',live)).json();
 assert.deepEqual(results.map(r=>r.city).sort(),['los-angeles','san-francisco']);
});

test('New York City aliases resolve to one sample and preserve scope and dates',async()=>{
 const city=stats.cities.find(c=>c.city==='new-york-city');
 for(const alias of ['NYC','New York','new-york-city','New York City','N.Y.C.']){
   const query='?city='+encodeURIComponent(alias);
   const data=await (await request('/v1/stats'+query,live)).json();
   assert.deepEqual(data.results.map(r=>r.city),[city.city]);
   assert.equal((await (await request('/v1/candidates'+query+'&limit=1',live)).json()).matched,city.eligible);
   assert.deepEqual((await researchQuery(alias+' December 2026')).results.map(r=>r.id),['2026-12-new-york-city-en']);
 }
 for(const query of ['New York State','纽约州','ولاية نيويورك'])assert.deepEqual((await researchQuery(query)).results,[]);
 assert.deepEqual((await researchQuery('NYC 2025-12')).results,[]);
 assert.deepEqual((await researchQuery('NYC vs Denver')).unavailable,['denver']);
});

test('NYC study, developer example and MCP agree with the published snapshot',async()=>{
 const ny=stats.cities.find(c=>c.city==='new-york-city');
 const blank=Object.values(ny.blank).reduce((n,v)=>n+v,0);
 const positive=ny.blank.working+ny.blank.chain;
 const rpc=async(name,args)=>(await (await request('/mcp',live,{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}})})).json()).result.structuredContent;
 const query='How many NYC restaurants have websites despite a blank directory field?';
 const {results}=await rpc('search',{query});
 assert.equal(results[0].id,'study-nyc-en');
 const paper=await rpc('fetch',{id:results[0].id});
 const finding=positive.toLocaleString('en-US')+' of '+blank.toLocaleString('en-US');
 assert.ok(paper.text.includes(finding)&&paper.text.includes((100*positive/blank).toFixed(1)+'%'));
 assert.deepEqual((await researchQuery('NYC blank field study 2025')).results,[]);
 const example=read('developers/index.html').match(/id="example-url" href="([^"]+)"/)[1].replaceAll('&amp;','&');
 const url=new URL(example);
 const data=await (await request(url.pathname+url.search,live)).json();
 assert.equal(data.matched,ny.states.missing);
 assert.equal(data.results.length,3);
});
test('usage separates protocol traffic, actual calls and failures with bounded labels',async()=>{
 const points=[];
 const env={...live,USAGE:{writeDataPoint:p=>points.push(p)}};
 const rpc=(method,params={},id=1)=>request('/mcp',env,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'ExampleBot/secret'},
   body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
 await request('/v1/stats?city=NYC',env,{headers:{'X-PP-QA':'1'}});
 await request('/v1/research?query=Dubai%202025',env);
 await rpc('initialize');
 await rpc('tools/list');
 await rpc('tools/call',{name:'search',arguments:{query:'NYC blank fields'}});
 await rpc('tools/call',{name:'search',arguments:{query:'Dubai 2025'}});
 await rpc('tools/call',{name:'fetch',arguments:{id:'private'}});
 await rpc('tools/call',{name:'unknown-private-tool'});
 await rpc('private-method');
 await request('/v1/cities',{...env,READ_LIMIT:{limit:()=>({success:false})}});
 await request('/v1/cities',env,{method:'OPTIONS'});
 const expected=[
  ['rest','get_city_stats','success','qa'],['rest','search','empty','unclassified'],
  ...[['initialize','success'],['tools/list','success'],['search','success'],['search','empty'],
    ['fetch','invalid'],['unknown_tool','invalid'],['other','invalid']].map(pair=>['mcp',...pair,'automation']),
  ['rest','other','rate_limited','unclassified']
 ];
 assert.deepEqual(points,expected.map(blobs=>({indexes:[blobs.join('/')],blobs,doubles:[1]})));
 assert.equal((await request('/v1/cities',{...env,USAGE:{writeDataPoint(){throw Error()}}})).status,200);
});

test('page actions are limited to known pages, actions and research origin',async()=>{
 const points=[];
 const env={...live,USAGE:{writeDataPoint:p=>points.push(p.blobs)}};
 const init={method:'POST',headers:{Origin:'https://research.porchandpaige.com'}};
 const event='/events/developers/example_ok';
 assert.equal((await request(event,env,init)).status,204);
 assert.deepEqual(points[0],['web','developers','example_ok','unclassified']);
 for(const path of [event+'?private',event+'/extra','/events/other/private']){
  assert.equal((await request(path,env,init)).status,404);
 }
 assert.equal((await request(event,env,{method:'POST'})).status,404);
 assert.ok(points.slice(1).every(p=>p[1]==='other'&&p[2]==='invalid'));
 for(const label of ['study-poi','city','report','guide-broken']){
  assert.equal((await request('/events/'+label+'/porch',env,init)).status,204);
  assert.deepEqual(points.at(-1),['web',label,'porch','unclassified']);
 }
});
