const canvas=document.querySelector('#scene'),g=canvas.getContext('2d');
let W,H;
function sizeScene(){
 let r=canvas.getBoundingClientRect(),dpi=Math.min(2,devicePixelRatio);
 W=r.width;H=r.height;canvas.width=Math.round(W*dpi);canvas.height=Math.round(H*dpi);g.setTransform(dpi,0,0,dpi,0,0)
}
new ResizeObserver(sizeScene).observe(canvas);sizeScene();
function box(x,y,w,h,r,c,stroke,lw=1){
 g.beginPath();g.roundRect(x,y,w,h,r);
 if(c){g.fillStyle=c;g.fill()}if(stroke){g.lineWidth=lw;g.strokeStyle=stroke;g.stroke()}
}
function ellipse(x,y,r,b,c){g.beginPath();g.ellipse(x,y,r,b,0,0,Math.PI*2);g.fillStyle=c;g.fill()}
function text(str,x,y,f,c='#fff',align='center',font='monospace'){
 g.fillStyle=c;g.font='bold '+f+'px '+font;g.textBaseline='middle';g.textAlign=align;g.fillText(str,x,y)
}
function grad(y,h,...colors){let a=g.createLinearGradient(0,y,0,y+h);colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
function glow(x,y,r,c){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'transparent');ellipse(x,y,r,r,a)}
const hues=['#ff7238','#43e6f6','#bc90ff','#ffcc5d','#62f4b6'];
function field(t){
 box(0,0,W,H,0,'#10121b');glow(W*.36,H*.55,W*.58,'#222a45');
 for(let x=12;x<W;x+=21)for(let y=10;y<H;y+=21)ellipse(x,y,.85,.85,'#ffffff24');
 for(let i=0;i<28;i++){
   let x=mod(i*229.3,W),y=mod(i*i*73.13,H);
   g.globalAlpha=.35+.22*Math.cos(t/900+i);box(x-3,y,7,1,0,'#c9d9ff');box(x,y-3,1,7,0,'#c9d9ff')
 }g.globalAlpha=1
}
function domino(s,t,guest,id){
 const d=s.d,n=s.order.length||3,p=mod(position(d,t),n),active=Math.floor(p);
 let show=Math.min(n,W<600?3:5),offset=clamp(active-Math.floor(show/2),0,n-show);
 if(guest){show=1;offset=Math.max(0,s.order.indexOf(id))}
 field(t);
 const w=guest?W:Math.min(W*.84/(show+(show-1)*.18),H*.338),
 h=guest?H:Math.min(w*1.93,H*.652),gap=guest?0:w*.18,left=(W-show*w-(show-1)*gap)/2,top=guest?0:(H-h)*.5-3;
 if(!guest)for(let k=1;k<show;k++){
   let x=left+k*(w+gap)-gap/2,y=top+h*.52;
   box(x-gap/2,y-1,gap,2,0,'#ccd7ff6b')
 }
 for(let i=0;i<show;i++){
  let j=i+offset,c=hues[j%5],on=j===active,x=left+i*(w+gap);
  g.save();g.translate(x,top);
  if(!guest){
    g.shadowColor=on?c+'55':'#05050b';g.shadowBlur=on?32:12;g.shadowOffsetY=7;
    box(-4,-4,w+8,h+8,w*.145,'#090c14',on?c:'#697087',2);
    g.shadowBlur=g.shadowOffsetY=0;
    box(-6,h*.22,2,h*.065,1,'#abb0bd');box(w+4,h*.29,2,h*.11,1,'#9ba5b5');
    box(1,1,w-2,h-2,w*.115,grad(0,h,'#191e32','#101422'),c+'66')
  }
  g.save();box(1,1,w-2,h-2,guest?0:w*.115,null);g.clip();
  glow(w*.45,h*.6,h*.6,c+'34');
  for(let a=0;a<w;a+=w/8)box(a,0,.6,h,0,c+'16');
  for(let b=0;b<h;b+=w/8)box(0,b,w,.6,0,c+'16');
  if(!guest)box(w*.355,h*.03,w*.29,h*.039,w*.1,'#060810');
  if(!guest||!on)text(String(j+1).padStart(2,'0'),w*.5,h*.24,w*.34,c+'39','center','Arial');
  function curve(z){return h*(.52+.21*Math.sin(Math.PI*z)-.3*Math.abs(Math.sin(2*Math.PI*z)))}
  g.setLineDash([w*.017,w*.04]);g.lineCap='round';g.lineWidth=Math.max(1.6,w*.012);g.strokeStyle=c+'c5';g.beginPath();
  for(let l=0;l<=120;l++)g.lineTo(w*l/120,curve(l/120));g.stroke();g.setLineDash([]);
  const bx=w*.22,by=h*.73+w*.082;
  g.shadowColor=c;g.shadowBlur=w*.1;box(bx,by,w*.56,w*.052,w*.022,c);
  g.shadowBlur=0;box(bx+2,by,w*.56-4,w*.018,w*.01,'#ffffffab');
  for(let l=0;l<3;l++)box(w*(.44+.05*l),by+w*.108,w*.025,w*.025,w,c+'aa');
  if(on){
    let u=p-j,y=curve(u),r=w*.092;
    for(let l=28;l>0;l--){let v=u-l*.009*d.dir;if(v<0||v>1)continue;
      g.globalAlpha=(1-l/30)*.24;ellipse(v*w,curve(v),r*(1-l/30),r*(1-l/30),'#ff7831')}
    g.globalAlpha=1;glow(u*w,y,r*3.8,'#ff80368c');
    let a=g.createRadialGradient(u*w-r*.4,y-r*.52,r*.04,u*w,y,r);
    ['#fffce6','#ffbb56','#ff6824','#c62a12'].forEach((col,k)=>a.addColorStop(k/3,col));
    ellipse(u*w,y,r,r,a)
  }
  if(!guest)box(w*.34,h*.95,w*.32,h*.009,w,'#ffffff77');
  g.restore();
  if(!guest)text(s.order[j]||'SCREEN '+(j+1),w/2,h+30,clamp(w*.075,10,14),on?c:'#a4a9bd');
  g.restore()
 }
 if(!guest&&H>430)text(d.run?'IN MOTION':'READY TO PLAY',W/2,H-27,12,'#979db1')
}
function pixel(s,t,x,y,id){
 const c=s.c,u=(t-s.started)/1000*c.tempo;
 if(c.pattern==='black')return '#000';
 if(c.pattern==='vote')return s.votes[id]===1?'#ff642c':s.votes[id]===2?'#4164ff':'#262538';
 if(c.pattern==='heart'){
  let a=(x-.5)*3.6,b=(.48-y)*2.8,v=1+.055*Math.sin(u*3);a/=v;b/=v;
  return (a*a+b*b-1)**3-a*a*b*b*b<0?'#ff416c':'#211736'
 }
 if(c.pattern==='text'||c.pattern==='logo')return c.bits[Math.floor(y*12)*32+Math.floor(x*32)]?'#78ffe4':'#14233a';
 if(c.pattern==='flag')return y<.333?'#ff9238':y>.666?'#16af6b':Math.hypot((x-.5)*2,y-.5)<.134?'#2040b7':'#fff';
 if(c.pattern==='wave')return 'hsl(187 94% '+(10+56*Math.pow(.5+.5*Math.cos(x*6.28-u*2),4))+'%)';
 return 'hsl('+mod(x*178+y*74+170+u*32+45*Math.sin(x*5+y*5+u),360)+' 95% 63%)'
}
function crowd(s,t,guest,id){
 const n=s.order.length,cols=n?Math.min(n,s.c.columns):32,rows=n?Math.ceil(n/cols):12;
 if(guest){let i=Math.max(0,s.order.indexOf(id));box(0,0,W,H,0,pixel(s,t,(i%cols+.5)/cols,(Math.floor(i/cols)+.5)/rows,id));return}
 box(0,0,W,H,0,'#0c0e19');let cw=W*.91/cols,ch=(H-145)/rows;
 for(let i=0;i<(n||cols*rows);i++){
  let x=i%cols,y=Math.floor(i/cols),c=pixel(s,t,(x+.5)/cols,(y+.5)/rows,s.order[i]);
  g.shadowColor=c;g.shadowBlur=n?0:6;
  box(W*.045+x*cw,76+y*ch,cw*.88,ch*.88,Math.min(cw,ch)*.17,c);g.shadowBlur=0;
  if(n&&cw>38&&ch>27)text(s.order[i],W*.045+(x+.44)*cw,76+(y+.44)*ch,12,'#080913')
 }
 let votes=Object.values(s.votes);
 text(s.c.pattern==='vote'?'A  '+votes.filter(v=>v===1).length+'     /     B  '+votes.filter(v=>v===2).length:cols+' × '+rows+'   ·   '+(n?n+' CONNECTED':'PREVIEW GRID'),W/2,H-35,13,'#cad0e7')
}
function toy(x,y,k,r){
 g.save();g.translate(x,y);g.scale(r/40,r/40);
 const c=['#ffae42','#ff85c2','#84e6df','#ac93ff'][k],dark='#3c2942';
 ellipse(0,22,39,12,'#16082855');
 for(let side of [-1,1]){
   if(k===1){ellipse(side*17,-28,12,29,c);ellipse(side*17,-30,6,20,'#ffdbeb')}
   else if(k===2){g.fillStyle=c;g.beginPath();g.moveTo(side*32,-33);g.lineTo(side*34,-8);g.lineTo(side*5,-20);g.fill()}
   else {ellipse(side*24,-20,13,13,c);ellipse(side*24,-20,7,7,'#fff5')}
 }
 ellipse(0,0,36,29,grad(-24,52,'#fff',c,c));ellipse(0,12,14,10,'#fff8');
 for(let side of [-1,1]){ellipse(side*14,0,3.5,5,dark);ellipse(side*14-1,-2,1,1,'white');ellipse(side*22,9,5,3,'#ff52788c')}
 ellipse(0,7,4,2.6,dark);g.strokeStyle=dark;g.lineWidth=1.8;g.beginPath();g.arc(0,10,4,0,Math.PI);g.stroke();g.restore()
}
let camImage;
function arcade(s,t){
 let a=s.a;if(a.rig){box(0,0,W,H,0,'#141421');if(camImage){let w=camImage.videoWidth||camImage.width,h=camImage.videoHeight||camImage.height,z=Math.min(W/w,H/h);if(w&&h)g.drawImage(camImage,(W-z*w)/2,(H-z*h)/2,z*w,z*h)}
 else text('Waiting for camera…',W/2,H/2,15);return}
 box(0,0,W,H,0,grad(0,H,'#161436','#482670','#a4499e'));glow(W/2,H/2,W*.6,'#a25cf299');
 for(let i=0;i<25;i++){let x=W*mod(i*.347,1),y=H*mod(i*.754,1);box(x-4,y,9,1,0,'#fffb');box(x,y-4,1,9,0,'#fffb')}
 text('PLUSH CLUB',W*.5,H*.32,Math.min(W*.107,H*.15),'#fbcaff30','center','Arial');
 box(0,H*.54,W,H*.46,0,grad(H*.54,H*.46,'#4d286c','#c973b4'));
 for(let j=0;j<=10;j++)box(j*W/10,H*.54,1,H*.46,0,'#fff2');
 for(let j=0;j<=5;j++)box(0,H*(.54+j*.08),W,1,0,'#fff2');
 const px=x=>W*(.06+x*.0088),py=y=>H*(.55+y*.00355);
 let z=a.grab?clamp((t-a.grab.at)/1000,0,3.6):0,closed=z>=1&&z<3.1,x=px(a.x)+(px(9)-px(a.x))*clamp((z-2)/.9,0,1),y=py(a.y),r=Math.min(W*.087,H*.115);
 const drop=Math.min(z,Math.max(0,2-z)),cy=H*.24+drop*(y-H*.24-r*.32);
 a.prizes.forEach(([u,v,k],i)=>{if(!a.grab||a.grab.index!==i||z<1)toy(px(u),py(v),k,r)});
 g.strokeStyle='#fff';g.lineWidth=2;g.setLineDash([5,5]);g.beginPath();g.ellipse(px(a.x),y,r*.95,r*.55,0,0,6.29);g.stroke();g.setLineDash([]);
 if(a.grab?.index>=0&&z>=1)toy(x,cy+r*.32+Math.max(0,z-3.1)*H*2,a.prizes[a.grab.index][2],r);
 box(x-4,0,8,cy-r*.75,3,'#161627');
 g.save();g.translate(x,cy);g.scale(r/50,r/50);
 for(let k of [-1,1]){
 g.beginPath();g.moveTo(0,-43);g.lineTo(k*(closed?45:57),-6);g.lineTo(k*(closed?35:65),36);g.lineTo(k*(closed?15:52),42);g.lineJoin='round';g.lineWidth=11;g.strokeStyle='#392d55';g.stroke();g.lineWidth=7;g.strokeStyle='#dfedff';g.stroke()
 }
 box(-25,-67,50,36,9,grad(-67,36,'#ffcfef','#f6428a','#b12672'));ellipse(0,-48,7,7,'#fff');g.restore();
 box(0,H*.946,W,H*.054,0,grad(H*.946,H*.054,'#ffacea','#b8429d'));box(W*.04,H*.93,W*.2,H*.07,6,'#301935');text('PRIZE',W*.14,H*.965,12)
}
