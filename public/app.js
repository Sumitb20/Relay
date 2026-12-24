const $=id=>document.getElementById(id),offline=location.protocol==='file:'||window.RELAY_DEMO;
const modes={
 domino:['Digital Domino','Send a ball from one screen to the next.','Tap a screen to reverse the ball. Use Space to play or pause.','M3 5h7v14H3z M14 5h7v14h-7z M6 15h1 M17 9h1'],
 crowd:['CrowdScreen','Turn connected phones into a single moving canvas.','Phones fill the grid from left to right, one row at a time.','M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z'],
 arcade:['Claw Arcade','Line up the claw and take home a plush.','Tap the prize floor or use the arrow keys. Press Space to drop.','M12 2v6 M7 8h10 M8 8l-5 6 3 6 3-1 M16 8l5 6-3 6-3-1 M10 8h4v3h-4z']
};
const paths={qr:'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 15h1v1h-1z M20 15v3h-2v3 M15 20v1 M21 21h.1',expand:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',reset:'M4 5v6h6 M5 10a8 8 0 1 1 1 7',play:'M6 4v16l13-8z',pause:'M7 5h3v14H7z M14 5h3v14h-3z',hint:'M12 11v5 M12 7v.2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2 M11 18h2',grab:'M9 5h.1 M15 5h.1 M9 12h.1 M15 12h.1 M9 19h.1 M15 19h.1'};
function icon(key,w=19){return '<svg aria-hidden="true" width="'+w+'" height="'+w+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(key==='grab'?3:1.8)+'" fill="'+(['play','pause'].includes(key)?'currentColor':'none')+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+(paths[key]||modes[key][3])+'"/></svg>'}
let s,id,guest=false,ws,local,room,key,invite,offset=0,best=Infinity,ui='',orderKey='',notice,stopped=false,tilt=false,rec,recordUrl,latest=0;
const now=()=>Date.now()+offset;
const btn=(name,label,cls='')=>'<button class="'+cls+'" id="'+name+'">'+label+'</button>';
const click=(name,fn)=>$(name).onclick=fn;
function toast(str){$('toast').textContent=str;$('toast').style.display='block';clearTimeout(notice);notice=setTimeout(()=>$('toast').style.display='none',3400)}
function modal(html){$('content').innerHTML=html;$('popup').showModal()}
document.querySelector('.close').onclick=()=>$('popup').close();
$('expand').innerHTML=icon('expand');click('expand',async()=>{
 let el=$('stage');
 if(document.fullscreenElement)return document.exitFullscreen();
 if(el.classList.contains('full'))return el.classList.remove('full');
 try{await el.requestFullscreen()}catch{el.classList.add('full')}
});
$('invite').innerHTML=offline?'About this demo':icon('qr')+'Connect devices';
click('invite',()=>{
 if(offline)return modal('<h2>Single-device demo</h2><p>Try each experiment here. For QR pairing, live audience screens or a physical claw, start the included Relay server with <b>node server.js</b> and open the printed address.</p>');
 if(!invite)return toast('Waiting for the server');
 modal('<h2>Connect a device</h2><p>Use the same Wi-Fi and scan this code with a phone camera. Keep this host tab open.</p><div id="qr"></div><div class="row"><input type="text" id="url" aria-label="Room link" readonly>'+btn('copy','Copy','dark')+'</div><p class="sub">Anyone with the link can join. The link works until this room closes.</p>');
 $('qr').innerHTML=invite.qr;$('url').value=invite.url;
 click('copy',async()=>{try{await navigator.clipboard.writeText(invite.url);$('copy').textContent='Copied'}catch{$('url').select();$('copy').textContent=document.execCommand('copy')?'Copied':'Select link'}})
});
click('help',()=>{if(!s)return;let help={
 domino:['Arrange the phones side by side. The host shows the whole route. With no phones connected, three virtual screens stand in.','Drag to reorder screens or use the small controls beside each screen. Start the ball.','Tap the active device to reverse direction. On phones with motion access over HTTPS, tilt left or right. The ball loops around the line.'],
 crowd:['Pick a pattern. The host grid previews the colors sent to each phone.','Set the actual number of phones in each row. Arrange by join order and tap each display to hide controls. More phones give finer detail.','Use Vote for a live two-choice poll. Selecting Vote again clears the tally. Logos are reduced to a 32 × 12 silhouette.'],
 arcade:['Take a turn or join the queue. You get 45 seconds to aim.','Tap the center of a toy, or use the direction pad to place the ring. Drop the claw to complete your turn.','A supported browser records the game canvas during your turn. Save the replay before your next turn. Physical controls require the local host and a calibrated rig.']
 };modal('<h2>'+modes[s.mode][0]+'</h2><ol>'+help[s.mode].map(x=>'<li>'+x+'</li>').join('')+'</ol>')});
function send(type,value,extra={}){
 let msg={type,value,...extra};
 if(offline){if(local.act(id,msg,now()))render();return}
 if(ws?.readyState===1)ws.send(JSON.stringify(msg))
}
function accept(data){
 if(data.error){stopped=true;return modal('<h2>Session ended</h2><p>'+data.error+'</p>')}
 if(data.id){id=data.id;room=data.room;guest=id!=='HOST';if(!guest){invite=data;key=data.key}send('ping',Date.now())}
 if(data.pong){let delay=Date.now()-data.pong;if(delay<best){offset=data.time-data.pong-delay/2;best=delay}}
 if(data.state){if(!s)offset=data.time-Date.now();s=data.state;render()}
}
function connect(){
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
 ws.onopen=()=>{best=Infinity;send('hello',null,{room,key})};
 ws.onmessage=e=>{
   if(typeof e.data==='string')accept(JSON.parse(e.data));
   else if(s?.a.rig)createImageBitmap(e.data).then(img=>{camImage?.close?.();camImage=img;latest=Date.now()}).catch(()=>{})
 };
 ws.onclose=()=>{disarm(false);finishClip();$('connection').textContent='Disconnected';$('badge').textContent='Disconnected';if(!stopped)setTimeout(connect,1600)}
}
function range(name,title,value){return '<section><div class="row"><label for="'+name+'">'+title+'</label><output id="rate">'+value.toFixed(2).replace(/0$/,'')+'×</output></div><input type="range" id="'+name+'" min=".25" max="3" step=".25" value="'+value+'"><div class="ends"><span>Slow</span><span>Fast</span></div></section>'}
function bindRange(name){$(name).oninput=e=>send(name,+e.target.value)}
function build(){
 ui=s.mode+id;orderKey='';document.querySelector('.overlay').style.visibility='visible';document.body.className=s.mode+(guest?' guest':'');
 const [title,summary,hint]=modes[s.mode];
 $('tabs').innerHTML=Object.keys(modes).map(k=>btn(k,icon(k)+modes[k][0],s.mode===k?'active':'')).join('');
 Object.keys(modes).forEach(k=>click(k,()=>{if(k!==s.mode){disarm();send('mode',k)}}));
 $('title').textContent=title;$('summary').textContent=summary;$('tip').innerHTML=icon('hint',17)+hint;
 $('player').innerHTML='';let panel=$('controls');panel.innerHTML='';
 if(s.mode==='domino'){
  if(guest){$('player').innerHTML=btn('tilt','Enable tilt')+btn('reverse','Reverse');click('reverse',()=>send('reverse'));click('tilt',enableTilt);return}
  panel.innerHTML='<div class="row"><h2>Controls</h2>'+btn('reverse','Reverse')+'</div><hr>'+range('speed','Ball speed',s.d.speed)+'<hr><section><div class="row"><h3>Screen order</h3><small id="count"></small></div><div id="order"></div></section><div class="actions">'+btn('run','','primary')+btn('reset',icon('reset',23))+'</div>';
  $('reset').ariaLabel='Reset ball';bindRange('speed');['reverse','run','reset'].forEach(k=>click(k,()=>send(k)))
 }else if(s.mode==='crowd'&&!guest){
  let colors=['linear-gradient(135deg,#30f,#ec4,#f29)','#38dcea','#fa4372','linear-gradient(#f92,#fff,#1b5)','#11b795','#ac7cff','linear-gradient(90deg,#ff6522 50%,#4075ff 50%)','#12131a'];
  panel.innerHTML='<h2>Light patterns</h2><div class="grid">'+['Aurora','Wave','Heart','Flag','Text','Logo','Vote','Black'].map((p,i)=>btn(p.toLowerCase(),'<span class="swatch" style="background:'+colors[i]+'"></span>'+p)).join('')+'</div><div class="row"><input id="word" type="text" maxlength="8" value="HELLO" aria-label="Display text">'+btn('show','Display')+'</div><input id="file" type="file" accept="image/png,image/jpeg,image/webp" hidden><hr>'+range('tempo','Animation speed',s.c.tempo)+'<div class="row"><label for="cols">Phones per row</label><input id="cols" type="number" min="1" max="100" value="'+s.c.columns+'"></div><div class="sub" id="poll"></div>';
  ['aurora','wave','heart','flag','black','vote'].forEach(k=>click(k,()=>send('pattern',k)));
  bindRange('tempo');$('cols').onchange=e=>send('columns',clamp(Math.round(+e.target.value),1,100));
  click('text',()=>mask());click('show',()=>mask());click('logo',()=>$('file').click());
  $('file').onchange=async e=>{try{mask(await createImageBitmap(e.target.files[0]))}catch{toast('Choose a PNG, JPG or WebP image.')}e.target.value=''}
 }else if(s.mode==='arcade'){
  panel.innerHTML='<div class="row"><h2 id="turn"></h2><output id="clock"></output></div><div class="row sub" id="result"></div><div class="pad"><span></span>'+btn('up','↑')+'<span></span>'+btn('left','←')+btn('center','◎')+btn('right','→')+'<span></span>'+btn('down','↓')+'</div><div class="actions">'+btn('action','','primary')+'</div><div class="row sub" id="score"></div><div id="clip" class="sub"></div>'+(!guest&&!offline?btn('hardware','Connect physical claw'):'');
  Object.keys(steps).forEach(k=>click(k,()=>move(k)));
  click('action',()=>send(mine()?'drop':s.a.queue.includes(id)?'leave':'join'));
  if($('hardware'))click('hardware',()=>s.a.rig?disarm():rigSetup())
 }
}
function mask(img){
 let b=document.createElement('canvas');b.width=32;b.height=12;
 let x=b.getContext('2d'),label=$('word').value.trim().toUpperCase()||'HI';
 if(img){
  let z=Math.min(32/img.width,12/img.height);x.drawImage(img,(32-img.width*z)/2,(12-img.height*z)/2,img.width*z,img.height*z)
 }else{x.font='900 10px Arial';x.textAlign='center';x.fillText(label,16,10,32)}
 let a=x.getImageData(0,0,32,12).data,bits=[];
 for(let i=0;i<a.length;i+=4)bits.push(+(a[i+3]>90&&(!img||a[i]+a[i+1]+a[i+2]<660)));
 if(img&&!bits.some(Boolean))for(let i=0;i<a.length;i+=4)bits[i/4]=+(a[i+3]>90);
 send('pattern',img?'logo':'text',{bits,label})
}
function order(){
 let key=JSON.stringify(s.order);if(key===orderKey)return;orderKey=key;
 let ids=s.order.length?s.order:['Screen 1','Screen 2','Screen 3'];
 $('count').textContent=ids.length+(s.order.length?' live':' virtual');
 $('order').innerHTML=ids.map((name,i)=>'<div class="line" draggable="'+!!s.order.length+'"><b style="color:'+['#b33912','#067786','#7640b1'][i%3]+'">'+(i+1)+'</b>'+name+'<i>'+(s.order.length?icon('grab',16):icon('phone',17))+'</i>'+(s.order.length>1?'<button aria-label="Move up" '+(!i?'disabled':'')+'>↑</button><button aria-label="Move down" '+(i===ids.length-1?'disabled':'')+'>↓</button>':'')+'</div>').join('');
 function shift(i,j){let copy=[...s.order];copy.splice(j,0,...copy.splice(i,1));send('order',copy)}
 if(s.order.length)[...$('order').children].forEach((row,i)=>{
  row.ondragstart=e=>e.dataTransfer.setData('text/plain',String(i));row.ondragover=e=>e.preventDefault();row.ondrop=e=>{e.preventDefault();shift(+e.dataTransfer.getData('text/plain'),i)};
  row.querySelectorAll('button').forEach((b,k)=>b.onclick=()=>shift(i,i+(k?1:-1)))
 })
}
function mine(){return s.a.queue[0]===id}
const steps={up:[0,-5],down:[0,5],left:[-4,0],right:[4,0],center:[0,0]};
function move(k){if(!mine()||s.a.grab)return;let [dx,dy]=steps[k];send('aim',null,{x:k==='center'?50:s.a.x+dx,y:k==='center'?50:s.a.y+dy})}
function stageControls(){
 if(!s)return;
 if(s.mode==='crowd'&&!guest){
   if(s.c.pattern==='vote'){
    $('player').innerHTML=btn('voteA','Vote A')+btn('voteB','Vote B');
    click('voteA',()=>send('vote',1));click('voteB',()=>send('vote',2));
   }else $('player').innerHTML='';
 }
 if(s.mode!=='arcade')return;
 if(!document.fullscreenElement&&!$('stage').classList.contains('full')){$('player').innerHTML='';return}
 $('player').innerHTML=(s.a.rig&&mine()?['left','up','down','right'].map(k=>btn('pad'+k,$(k).textContent)).join(''):'')+btn('fullAct',$('action').textContent,'primary');
 $('fullAct').disabled=$('action').disabled;click('fullAct',()=>$('action').click());
 for(let k of ['left','up','down','right'])if($('pad'+k))click('pad'+k,()=>move(k))
}
document.addEventListener('fullscreenchange',stageControls);
new MutationObserver(stageControls).observe($('stage'),{attributes:true,attributeFilter:['class']});
function render(){
 if(!s||!id)return;
 if(ui!==s.mode+id)build();
 const {order:ids,a,c,d}=s;
 $('connection').className='connection'+(offline?' off':'');
 $('connection').textContent=offline?'Single-device demo':ids.length?ids.length+' device'+(ids.length===1?'':'s')+' connected':'Room open';
 $('badge').textContent=guest?id+' · '+(ids.indexOf(id)+1):s.mode==='arcade'?(a.rig?'Camera':'Simulator'):ids.length?'Live room':'Preview';
 if(!s.people.includes('HOST'))$('badge').textContent='Waiting for host';
 if(s.mode==='domino'&&!guest){
  order();$('run').innerHTML=icon(d.run?'pause':'play')+(d.run?'Pause':'Start ball');$('rate').textContent=d.speed+'×';$('speed').value=d.speed
 }
 if(s.mode==='crowd'){
  if(!guest){
   document.querySelectorAll('.grid button').forEach(b=>b.classList.toggle('selected',b.id===c.pattern));
   $('rate').textContent=c.tempo+'×';$('tempo').value=c.tempo;
   $('poll').textContent=c.pattern==='vote'?'Vote from connected phones. Select Vote to reset.':ids.length?'Use a full grid for the clearest image.':'Previewing 32 × 12 pixels. Join phones for a live grid.'
  }else{
   $('player').innerHTML=c.pattern==='vote'?btn('a','Vote A')+btn('b','Vote B'):'';
   if(c.pattern==='vote'){click('a',()=>send('vote',1));click('b',()=>send('vote',2))}
   else document.querySelector('.overlay').style.visibility='visible'
  }
 }
 if(s.mode==='arcade'){
  const pos=a.queue.indexOf(id),playing=mine();
  $('turn').textContent=playing?'Your turn':pos>0?'Queue position '+(pos+1):a.queue.length?a.queue[0]+' is playing':'Claw ready';
  $('action').textContent=playing?(a.grab?'Grabbing…':'Drop claw'):pos>0?'Leave queue':a.queue.length?'Join queue':'Take a turn';
  $('action').disabled=!!a.grab&&pos>=0;
  document.querySelectorAll('.pad button').forEach(b=>b.disabled=!playing||!!a.grab);
  $('result').textContent=a.result||(a.rig?'Use the pad to aim.':'Place the ring over a plush.');
  $('score').textContent=(a.rig?'Physical mode':'Your wins · '+s.scores[id])+'   /   Waiting · '+Math.max(0,a.queue.length-1);
  if($('hardware'))$('hardware').textContent=a.rig?'Stop physical claw':'Connect physical claw';
  if(playing&&!rec)startClip();if(a.rig&&!guest)drive()
 }
 stageControls();
 if(s.mode!=='arcade'||!mine())finishClip();
 if(s.mode!=='arcade'||!a.rig){camImage=null;if(writer&&armed&&(lastAck||s.mode!=='arcade'))disarm(false)}
}
function draw(){
 if(s&&id){
  let t=now();
  if(s.mode==='domino')domino(s,t,guest,id);
  if(s.mode==='crowd')crowd(s,t,guest,id);
  if(s.mode==='arcade'){
    arcade(s,t);$('clock').textContent=s.a.until?Math.max(0,Math.ceil((s.a.until-t)/1000))+'s':'45s';
    if(s.a.rig&&guest&&Date.now()-latest>1700)text('Camera delayed',W/2,H*.8,16)
  }
 }requestAnimationFrame(draw)
}
canvas.onclick=e=>{
 if(!s)return;
 if(s.mode==='domino')send('reverse');
 if(s.mode==='crowd'&&guest){let el=document.querySelector('.overlay');el.style.visibility=el.style.visibility==='hidden'?'visible':'hidden'}
 if(s.mode==='arcade'&&mine()&&!s.a.rig)send('aim',null,{x:(e.offsetX/W-.06)/.0088,y:(e.offsetY/H-.55)/.00355})
};
document.addEventListener('keydown',e=>{
 if(!s||$('popup').open||e.target.tagName==='INPUT')return;
 let k=e.key.slice(5).toLowerCase();
 if(e.key==='Escape')$('stage').classList.remove('full');
 if(s.mode==='arcade'&&Object.hasOwn(steps,k)){e.preventDefault();move(k)}
 if(e.code==='Space'&&!e.repeat&&!(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))){
  e.preventDefault();if(s.mode==='domino'&&!guest)send('run');if(s.mode==='arcade'&&mine())send('drop')
 }
});
async function enableTilt(){
 if(tilt){tilt=false;$('tilt').textContent='Enable tilt';return}
 try{
  if(!isSecureContext||!window.DeviceOrientationEvent)throw Error();
  if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')throw Error();
  tilt=true;$('tilt').textContent='Tilt on'
 }catch{toast('Tilt needs HTTPS and motion access. Tap to reverse.')}
}
let lastTilt=0;
window.addEventListener('deviceorientation',e=>{
 if(!tilt||s?.mode!=='domino'||Math.abs(e.gamma)<16||Date.now()-lastTilt<300)return;
 let dir=Math.sign(e.gamma);if(dir!==s.d.dir){lastTilt=Date.now();send('reverse',dir)}
});
function startClip(){
 if(!window.MediaRecorder||!canvas.captureStream){$('clip').textContent='Replay recording unavailable in this browser.';return}
 try{
 let stream=canvas.captureStream(24),parts=[];
 let r=new MediaRecorder(stream,{videoBitsPerSecond:2200000});rec=r;
 r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
 r.onstop=()=>{
   stream.getTracks().forEach(track=>track.stop());if(!parts.length||!$('clip'))return;
   if(recordUrl)URL.revokeObjectURL(recordUrl);
   recordUrl=URL.createObjectURL(new Blob(parts,{type:r.mimeType}));
   $('clip').innerHTML='<a href="'+recordUrl+'" download="relay-turn.'+(r.mimeType.includes('mp4')?'mp4':'webm')+'">Save turn replay</a>'
 };r.start(500)
 }catch{rec=null}
}
function finishClip(){if(rec&&rec.state!=='inactive')rec.stop();rec=null}
// Optional local hardware bridge. No commands leave the computer over serial without explicit arming.
let port,writer,reader,video,armed=false,heartbeat,grabSeen=0,busy=false,lastAck=0,armTime=0;
function rigSetup(){
 if(!['127.0.0.1','localhost'].includes(location.hostname)||!navigator.serial||!navigator.mediaDevices)
  return modal('<h2>Local hardware only</h2><p>Use Chrome or Edge on the controller computer at http://localhost:8080. See the hardware guide for the USB firmware and calibration.</p>');
 modal('<h2>Physical claw</h2><p>Only connect a calibrated Relay rig with independent power cutoff. Keep people clear, check the stop switch and frame only the play area. Everyone in the room can watch the camera, save clips and take turns.</p><p>Arming resets the queue. Test unloaded first.</p><div class="actions">'+btn('arm','Choose USB port and camera','primary')+'</div>');
 click('arm',async()=>{
  $('popup').close();
  try{
   port=await navigator.serial.requestPort();await port.open({baudRate:115200});writer=port.writable.getWriter();
   video=document.createElement('video');video.muted=true;video.playsInline=true;
   video.srcObject=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});await video.play();
   if(s.mode!=='arcade'||ws.readyState!==1)throw Error();
   let view=document.createElement('canvas');view.width=480;view.height=360;let ctx=view.getContext('2d');
   armTime=Date.now();lastAck=0;armed=true;reader=port.readable.getReader();readAck(reader);
   heartbeat=setInterval(()=>{
    if(!armed)return;
    if(!video?.srcObject?.getVideoTracks()[0]?.enabled||video.srcObject.getVideoTracks()[0].readyState!=='live'||video.readyState<2||document.hidden||Date.now()-(lastAck||armTime)>(lastAck?1100:4800)){
      disarm();return toast('Rig stopped. Check camera, switch and serial connection.')
    }
    if(!lastAck){serial('HELLO');return}
    if(!s.a.rig){if(Date.now()-armTime>5500)disarm();return}
    drive();ctx.drawImage(video,0,0,480,360);camImage=video;
    if(ws.bufferedAmount<100000)view.toBlob(b=>{if(armed&&b&&ws.readyState===1)ws.send(b)},'image/jpeg',.64)
   },125)
  }catch{await disarm();toast('No connection. Check port and camera permissions.')}
 })
}
async function readAck(r){
 let buf='';
 try{while(armed){let d=await r.read();if(d.done)break;buf+=new TextDecoder().decode(d.value);
 let parts=buf.split('\n');buf=parts.pop().slice(-60);
 for(let x of parts)if(x.trim()==='RELAY_OK'&&armed){
  if(!lastAck)send('rig',true);lastAck=Date.now()
 }
 }}catch{}finally{r.releaseLock()}
}
async function serial(msg){if(busy||!writer)return;busy=true;try{await writer.write(new TextEncoder().encode(msg+'\n'))}catch{disarm()}finally{busy=false}}
function drive(){
 if(!armed||!lastAck||busy)return;
 let a=s.a,drop=a.grab&&grabSeen!==a.grab.at;
 if(drop)grabSeen=a.grab.at;
 serial(a.grab&&!drop?'M 50 50':(drop?'G':'M')+' '+Math.round(a.x)+' '+Math.round(a.y))
}
async function disarm(report=true){
 if(!writer&&!port&&!armed)return;
 armed=false;clearInterval(heartbeat);if(report&&s?.a.rig)send('rig',false);
 const w=writer,p=port,r=reader;writer=port=reader=null;
 video?.srcObject?.getTracks().forEach(x=>x.stop());video=null;camImage=null;
 try{if(w){await w.write(new TextEncoder().encode('STOP\n'));w.releaseLock()}}catch{}
 try{if(r)await r.cancel()}catch{}try{await p?.close()}catch{}
}
window.addEventListener('pagehide',()=>disarm());
if(offline){
 local=createRoom();id='HOST';local.add(id,now());s=local.s;render();setInterval(()=>{if(local.tick(now()))render()},50)
}else{
 room=new URLSearchParams(location.search).get('room');connect();
 setInterval(()=>{if(!stopped)send('ping',Date.now())},4000)
}
draw();
