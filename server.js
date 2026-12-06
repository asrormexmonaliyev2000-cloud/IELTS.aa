const http=require('http'),fs=require('fs'),path=require('path');
const KEY=process.env.OPENAI_API_KEY,MODEL=process.env.MODEL||'gpt-4o-mini',PORT=process.env.PORT||3000;
const hits=new Map(); // IP boshiga daqiqasiga 20 so'rov
function limited(ip){const n=Date.now(),a=(hits.get(ip)||[]).filter(t=>n-t<60000);a.push(n);hits.set(ip,a);return a.length>20}
http.createServer(async(req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');
  if(req.method==='OPTIONS'){res.writeHead(204);return res.end()}
  if(req.method==='POST'&&req.url==='/api/ai'){
    const ip=req.headers['x-forwarded-for']||req.socket.remoteAddress;
    if(limited(ip)){res.writeHead(429);return res.end('{"error":"limit"}')}
    let body='';for await(const c of req){body+=c;if(body.length>20000){res.writeHead(413);return res.end()}}
    try{
      const {prompt}=JSON.parse(body);
      const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',
        headers:{'Authorization':'Bearer '+KEY,'Content-Type':'application/json'},
        body:JSON.stringify({model:MODEL,response_format:{type:'json_object'},temperature:0.7,
          messages:[{role:'system',content:'Return only valid JSON.'},{role:'user',content:String(prompt)}]})});
      const d=await r.json();
      if(!r.ok){console.error(d);res.writeHead(502);return res.end('{"error":"openai"}')}
      const t=d.choices[0].message.content;JSON.parse(t);
      res.writeHead(200,{'Content-Type':'application/json'});res.end(t);
    }catch(e){console.error(e);res.writeHead(500);res.end('{"error":"fail"}')}
    return;
  }
  const name=req.url==='/'||req.url==='/index.html'?'index.html':req.url==='/config.js'?'config.js':null;
  if(!name){res.writeHead(404);return res.end('404')}
  fs.readFile(path.join(__dirname,name),(e,d)=>{if(e){res.writeHead(404);return res.end('404')}
    res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'text/javascript'});res.end(d)});
}).listen(PORT,()=>console.log('IELTSBek http://localhost:'+PORT));
