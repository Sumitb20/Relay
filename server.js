const http=require('node:http'),fs=require('node:fs'),os=require('node:os'),crypto=require('node:crypto');
const {WebSocketServer}=require('./vendor/ws'),QR=require('./vendor/QRCode');
const {createRoom}=require('./public/engine');
const rooms=new Map(),port=Number(process.env.PORT||8080);
let ip='localhost';try{ip=Object.values(os.networkInterfaces()).flat().find(x=>!x.internal&&x.family==='IPv4')?.address||'localhost'}catch{}
const base=process.env.BASE_URL||'http://'+ip+':'+port;
const files={'/':'index.html','/app.js':'app.js','/engine.js':'engine.js','/art.js':'art.js','/style.css':'style.css'};
function qr(url){
 const q=new QR(-1,0);q.addData(url);q.make();let p='',n=q.getModuleCount();
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))p+='M'+j+' '+i+'h1v1h-1z';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+p+'"/></svg>'
}
const server=http.createServer((req,res)=>{
 let path=req.url.split('?')[0];
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
 if(Object.hasOwn(files,path)){
   res.setHeader('Content-Type',({'css':'text/css','js':'text/javascript','html':'text/html'})[files[path].split('.')[1]]+'; charset=utf-8');
   return res.end(fs.readFileSync(__dirname+'/public/'+files[path]))
 }
 res.writeHead(404);res.end()
});
const wss=new WebSocketServer({server,maxPayload:150000,perMessageDeflate:false});
const token=()=>crypto.randomBytes(12).toString('hex');
function send(ws,o){if(ws.readyState===1)ws.send(JSON.stringify(o))}
function sync(r){
 if(r.timer)return;
 r.timer=setTimeout(()=>{r.timer=null;broadcast(r)},r.clients.size>40?65:12)
}
function broadcast(r){
 let msg=JSON.stringify({state:r.engine.s,time:Date.now()});
 for(const c of r.clients.values())if(c.readyState===1&&c.bufferedAmount<1e6)c.send(msg)
}
wss.on('connection',(ws,req)=>{
 try{if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)return ws.close(1008)}catch{return ws.close(1008)}
 let r,id,last=0,frame=0,n=0;ws.alive=true;ws.on('pong',()=>ws.alive=true);
 ws.on('message',(buf,binary)=>{
  let t=Date.now();
  if(t-last>1000){n=0;last=t}if(++n>80)return;
  if(binary){
    if(id==='HOST'&&r.engine.s.a.rig&&t-frame>=90&&buf[0]===255&&buf[1]===216){
      frame=t;for(const [key,c] of r.clients)if(key!==id&&c.readyState===1&&c.bufferedAmount<200000)c.send(buf)
    }return
  }
  if(buf.length>5000)return;
  let m;try{m=JSON.parse(buf)}catch{return}if(!m||typeof m!=='object')return;
  if(!r){
    if(m.type!=='hello'||!req.headers.host||req.headers.host.length>255)return ws.close(1008);
    if(m.room){
      let found=rooms.get(m.room);
      if(!found||found.clients.size>=1001||(!found.clients.has('HOST')&&m.key!==found.key))return send(ws,{error:'Room unavailable. Scan the current QR code.'});
      r=found;id=m.key===r.key&&!r.clients.has('HOST')?'HOST':'P'+String(++r.serial).padStart(2,'0')
    }else{
      if(rooms.size>=128)return ws.close(1013);
      r={room:token(),key:token(),clients:new Map(),serial:0,engine:createRoom(t)};
      rooms.set(r.room,r);id='HOST'
    }
    r.clients.set(id,ws);r.engine.add(id,t);
    const origin=process.env.BASE_URL||(/^localhost:|^127\.0\.0\.1:/.test(req.headers.host)?base:'http://'+req.headers.host);
    const url=origin.replace(/\/$/,'')+'/?room='+r.room;
    send(ws,{id,room:r.room,...(id==='HOST'?{key:r.key,url,qr:qr(url)}:{})});sync(r);return
  }
  if(m.type==='ping')return send(ws,{pong:m.value,time:t});
  if(r.clients.has('HOST')&&r.engine.act(id,m,t))sync(r)
 });
 ws.on('close',()=>{if(!r)return;r.clients.delete(id);r.engine.remove(id,Date.now());if(id==='HOST')r.offline=Date.now();sync(r)})
});
module.exports={wss,server,qr};
if(require.main===module){
setInterval(()=>{
 let t=Date.now();for(const [key,r] of rooms){
 if(!r.clients.has('HOST')&&t-r.offline>30000){for(let c of r.clients.values()){send(c,{error:'Host left the room.'});c.close()}rooms.delete(key)}
 else if(r.engine.tick(t))sync(r)
 }
},50);
setInterval(()=>{for(let c of wss.clients){if(!c.alive)c.terminate();else{c.alive=false;c.ping()}}},5000);
server.listen(port,process.env.BIND||'0.0.0.0',()=>console.log('Relay host: http://localhost:'+port+'   LAN: '+base));
}
