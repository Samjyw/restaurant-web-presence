// Local research-only edition. No access to a live database or any private files.
import {createServer} from 'node:http';
import {once} from 'node:events';
import {pathToFileURL} from 'node:url';
import service from './service.mjs';
import data from './site/data/cities.json' with {type:'json'};
const results=data.cities.map(city=>({body:JSON.stringify(city)}));
const DB={prepare(sql){
 if(sql!=='SELECT body FROM manifests ORDER BY city')throw Error('Unsupported query');
 return {all:()=>({results})};
}};
export async function start(port=4183){
 const server=createServer(async(req,res)=>{
  const end=(code,msg)=>{res.writeHead(code,{'Content-Type':'text/plain'});res.end(msg)};
  try{
   const host='127.0.0.1:'+server.address().port;
   const origin='http://'+host;
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||!/^\/(v1\/|mcp(?:$|\?))/.test(req.url))return end(403,'Loopback research access only');
   if(!['GET','POST','OPTIONS'].includes(req.method))return end(405,'Method not supported');
   let bytes=0,chunks=[];
   for await(const chunk of req){bytes+=chunk.length;if(bytes>32768)return end(413,'Request too large');chunks.push(chunk)}
   const request=new Request(origin+req.url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined});
   const reply=await service.fetch(request,{DB,RESEARCH_ONLY:'yes',PREVIEW:'1'});
   const headers=Object.fromEntries(reply.headers);
   delete headers['access-control-allow-origin'];
   res.writeHead(reply.status,headers);
   res.end(Buffer.from(await reply.arrayBuffer()));
  }catch{end(400,'Invalid request')}
 });
 server.listen(port,'127.0.0.1');
 await once(server,'listening');
 return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const server=await start(Number(process.env.PORT||4183));
 console.log('Local research MCP at http://127.0.0.1:'+server.address().port+'/mcp');
}
