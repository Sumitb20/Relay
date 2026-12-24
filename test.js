const test=require('node:test'),ok=require('node:assert/strict');
const {createRoom,position,mod}=require('./public/engine');
const {wss}=require('./server');
const WS=require('./vendor/ws'),{Duplex}=require('node:stream');
function fixture(){
 const r=createRoom(0);
 for(let i of ['HOST','P01','P02','P03'])r.add(i,0);
 return r
}
test('ball travels across screens and preserves phase on speed change',()=>{
 const r=fixture(),d=r.s.d;
 r.act('HOST',{type:'run'},0);
 ok.equal(Math.floor(position(d,2100)),1);
 ok.equal(r.act('P03',{type:'reverse'},2100),false);
 ok.equal(r.act('P02',{type:'reverse'},2100),true);
 ok.equal(d.dir,-1);let before=position(d,3500);
 r.act('HOST',{type:'speed',value:2},3500);
 ok.equal(before,position(d,3500));ok.equal(mod(-1,3),2);
});
test('route order is validated and reroutes on disconnect',()=>{
 const r=fixture();
 ok.equal(r.act('HOST',{type:'order',value:['P02','P02','P01']},0),false);
 ok.equal(r.act('HOST',{type:'order',value:['P03','P01','P02']},0),true);
 r.remove('P01',3000);ok.deepEqual(r.s.order,['P03','P02']);ok.equal(Math.floor(r.s.d.origin),0)
});
test('only the host can select patterns, one vote per connected device',()=>{
 const r=fixture();
 ok(!r.act('P02',{type:'mode',value:'arcade'},0));
 r.act('HOST',{type:'mode',value:'crowd'},0);
 r.act('HOST',{type:'pattern',value:'vote'},0);
 for(let v of [1,1,2])r.act('P01',{type:'vote',value:v},0);
 ok.deepEqual(r.s.votes,{P01:2});r.remove('P01',1);ok.deepEqual(r.s.votes,{})
});
test('arcade queued players cannot steer or drop, player wins, timeout works',()=>{
 const r=fixture(),a=r.s.a;
 r.act('HOST',{type:'mode',value:'arcade'},0);
 for(let id of ['P02','P03','P02'])r.act(id,{type:'join'},0);
 ok.deepEqual(a.queue,['P02','P03']);ok(!r.act('P03',{type:'drop'},1));
 ok(!r.act('P03',{type:'aim',x:20,y:20},1));ok.equal(a.x,50);
 r.act('P02',{type:'aim',x:17,y:19},2);r.act('P02',{type:'drop'},3);
 ok(!r.act('P02',{type:'aim',x:70,y:30},10));
 r.tick(3604);ok.equal(r.s.scores.P02,1);ok.equal(a.prizes.length,10);
 ok.deepEqual(a.queue,['P03']);r.tick(49000);ok.equal(a.queue.length,0)
});
test('physical mode requires host and clears on host loss',()=>{
 const r=fixture();r.act('HOST',{type:'mode',value:'arcade'},0);
 ok(!r.act('P01',{type:'rig',value:true},1));r.act('HOST',{type:'rig',value:true},1);
 r.act('P03',{type:'join'},2);r.remove('HOST',100);
 ok(!r.s.a.rig);ok(!r.s.a.queue.length)
});
function wire(){
 function end(){return new Duplex({read(){},write(data,enc,cb){this.peer.push(Buffer.from(data));cb()}})}
 let a=end(),b=end();a.peer=b;b.peer=a;
 const client=new WS(null,undefined,{}),server=new WS(null,undefined,{});
 client._isServer=false;
 for(const [ws,stream] of [[client,a],[server,b]])ws.setSocket(stream,Buffer.alloc(0),{maxPayload:150000});
 wss.emit('connection',server,{headers:{host:'192.168.0.2:8080',origin:'http://192.168.0.2:8080'}});
 let messages=[];
 client.on('message',data=>messages.push(JSON.parse(data.toString())));
 return {messages,send:o=>client.send(JSON.stringify(o)),close:()=>{client.terminate();server.terminate()}}
}
const wait=()=>new Promise(r=>setTimeout(r,50));
test('WebSocket frames in memory: QR join, room isolation, host control and disconnect',async()=>{
 const host=wire(),phone=wire(),other=wire();
 try{
 host.send({type:'hello'});other.send({type:'hello'});await wait();
 let {room,url,qr}=host.messages[0];ok(qr.includes('<svg'));ok(url.endsWith('?room='+room));
 phone.send({type:'hello',room});await wait();ok.equal(phone.messages[0].id,'P01');ok(!phone.messages[0].key);
 host.send({type:'mode',value:'crowd'});await wait();
 ok.equal(phone.messages.at(-1).state.mode,'crowd');ok.equal(other.messages.at(-1).state.mode,'domino');
 phone.close();await wait();ok.equal(host.messages.at(-1).state.order.length,0)
 }finally{host.close();phone.close();other.close()}
});
