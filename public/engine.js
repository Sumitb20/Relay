// Room state is authoritative. Clients extrapolate continuous motion from a common clock.
function createRoom(now=Date.now()){
  const prizes=()=>[ [17,19,0],[40,16,1],[65,22,2],[86,13,3],[28,55,3],[54,57,0],[78,60,1],[11,89,2],[43,90,2],[67,93,3],[91,90,0] ];
  const s={mode:'domino',people:[],order:[],scores:{},votes:{},started:now,
    d:{origin:.53,at:now,speed:1,dir:1,run:false},
    c:{pattern:'aurora',columns:4,tempo:1,bits:[],label:'HELLO'},
    a:{x:50,y:50,queue:[],until:0,grab:null,prizes:prizes(),result:'',rig:false}};
  const {d,c,a}=s;
  const count=()=>s.order.length||3;
  function freeze(t){d.origin=position(d,t);d.at=t}
  function route(ids,t){
    freeze(t);
    let p=mod(d.origin,count()),old=s.order[Math.floor(p)];
    s.order=ids;
    d.origin=Math.max(0,ids.indexOf(old))+(p%1);
  }
  function next(t){a.queue.shift();a.until=a.queue.length?t+45000:0;a.grab=null;a.x=a.y=50}
  function add(id,t){
    s.people.push(id);s.scores[id]=0;
    if(id!=='HOST')route([...s.order,id],t)
  }
  function remove(id,t){
    s.people=s.people.filter(x=>x!==id);delete s.scores[id];delete s.votes[id];
    if(s.order.includes(id))route(s.order.filter(x=>x!==id),t);
    if(a.queue[0]===id)next(t);else a.queue=a.queue.filter(x=>x!==id);
    if(id==='HOST'){a.rig=false;d.run=false;a.queue=[];a.grab=null;a.until=0}
  }
  function tick(t){
    if(a.grab && t>=a.grab.at+3600){
      let g=a.grab;
      if(a.rig)a.result=g.id+' · Check the prize chute';
      else if(g.index>=0){
        a.prizes.splice(g.index,1);s.scores[g.id]++;a.result=g.id+' won a plush!';
        if(!a.prizes.length)a.prizes=prizes()
      }else a.result=g.id+' missed. Try again!';
      next(t);return true
    }
    if(!a.grab&&a.until&&t>=a.until){a.result='Turn expired';next(t);return true}
    return false
  }
  function act(id,m,t){
    if(!s.people.includes(id)||!m)return false;
    const host=id==='HOST',n=m.value,k=m.type;
    if(host&&k==='mode'&&['domino','crowd','arcade'].includes(n)&&n!==s.mode){
      freeze(t);d.run=false;s.mode=n;s.started=t;
      Object.assign(a,{queue:[],until:0,grab:null,rig:false,x:50,y:50,result:''});return true
    }
    if(s.mode==='domino'){
      if(host&&k==='order'&&Array.isArray(n)&&n.length===s.order.length&&n.every(x=>s.order.includes(x))&&new Set(n).size===n.length)route([...n],t);
      else if(host&&k==='run'){freeze(t);d.run=!d.run}
      else if(host&&k==='reset'){Object.assign(d,{origin:.53,at:t,dir:1,run:false})}
      else if(host&&k==='speed'&&Number.isFinite(n)){freeze(t);d.speed=Math.min(3,Math.max(.25,n))}
      else if(k==='reverse'&&(host||s.order[Math.floor(mod(position(d,t),count()))]===id)){
        freeze(t);d.dir=n===1||n===-1?n:-d.dir
      }else return false
    }else if(s.mode==='crowd'){
      if(host&&k==='pattern'&&['aurora','wave','heart','flag','text','vote','logo','black'].includes(n)){
        if(['text','logo'].includes(n)){
          if(!Array.isArray(m.bits)||m.bits.length!==384||!m.bits.every(x=>x===0||x===1))return false;
          c.bits=m.bits;c.label=String(m.label||'').slice(0,8)
        }
        c.pattern=n;s.started=t;if(n==='vote')s.votes={}
      }else if(host&&k==='columns'&&Number.isInteger(n)&&n>=1&&n<=100)c.columns=n;
      else if(host&&k==='tempo'&&Number.isFinite(n))c.tempo=Math.min(3,Math.max(.25,n));
      else if(k==='vote'&&c.pattern==='vote'&&[1,2].includes(n))s.votes[id]=n;
      else return false
    }else{
      if(host&&k==='rig'){a.rig=n===true;a.queue=[];a.until=0;a.grab=null;a.x=a.y=50;a.result=''}
      else if(k==='join'&&!a.queue.includes(id)){a.queue.push(id);if(a.queue.length===1)a.until=t+45000}
      else if(k==='leave'&&!a.grab&&a.queue.includes(id)){if(a.queue[0]===id)next(t);else a.queue=a.queue.filter(x=>x!==id)}
      else if(id===a.queue[0]&&!a.grab&&t<a.until){
        if(k==='aim'&&Number.isFinite(m.x)&&Number.isFinite(m.y)){
          a.x=clamp(m.x,5,95);a.y=clamp(m.y,5,95)
        }else if(k==='drop'){
          const dist=a.prizes.map(([x,y])=>Math.hypot(a.x-x,(a.y-y)*.65));
          const i=dist.indexOf(Math.min(...dist));
          a.grab={at:t,id,index:a.rig||dist[i]>8?-1:i}
        }else return false
      }else return false
    }return true
  }
  return {s,add,remove,act,tick}
}
function position(d,t){return d.origin+(d.run?(t-d.at)*d.speed*d.dir/2100:0)}
function clamp(v,a,b){return Math.min(b,Math.max(a,v))}
function mod(v,b){return (v%b+b)%b}
if(typeof module!=='undefined')module.exports={createRoom,position,mod};
