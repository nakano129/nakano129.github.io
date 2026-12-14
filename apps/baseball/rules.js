/* NAKANO BASEBALL – pure rules and shared simulation constants. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BaseballRules=api;
})(globalThis,function(){
 'use strict';
 const CPU={easy:{reaction:.8,catchRate:.80,pace:.8,error:.117,chase:.36},normal:{reaction:.4,catchRate:.90,pace:1,error:.082,chase:.22},hard:{reaction:.1,catchRate:.98,pace:1.2,error:.048,chase:.09}};
 const SPEEDS=[.5,1], INNINGS=[1,3,5,7,9];
 const defaults=()=>({innings:3,speed:1,cpu:'normal',field:'auto',run:'auto',arrows:true,assist:false,
  players:[{name:'あおい',meet:3,power:3,run:3},{name:'はる',meet:5,power:2,run:2},{name:'そら',meet:2,power:4,run:3}]});
 const validPlayer=p=>!!p&&typeof p.name==='string'&&p.name.trim().length>0&&p.name.trim().length<=16&&['meet','power','run'].every(k=>Number.isInteger(p[k])&&p[k]>=1&&p[k]<=7)&&p.meet+p.power+p.run===9;
 function normalize(a){
  const d=defaults();if(!a||typeof a!=='object')return d;
  for(const [k,values] of Object.entries({innings:INNINGS,speed:SPEEDS,cpu:Object.keys(CPU),field:['auto','manual'],run:['auto','manual'],arrows:[true,false],assist:[true,false]}))if(values.includes(a[k]))d[k]=a[k];
  if(Array.isArray(a.players)&&a.players.length===3&&a.players.every(validPlayer))d.players=a.players.map(({name,meet,power,run})=>({name:name.trim(),meet,power,run}));
  return d;
 }
 const pos=n=>((n%4)+4)%4;
 const runnersOn=b=>b.slice(1,4);
 function pitchCall(count,{inZone,swing,contact}){
  let {balls,strikes}=count;
  if(swing&&contact==='fair')return {balls,strikes,result:'fair'};
  if(swing&&contact==='foul')return {balls,strikes:Math.min(2,strikes+1),result:'foul'};
  if(swing||inZone){strikes++;return {balls,strikes,result:strikes===3?'strikeout':swing?'whiff':'strike'};}
  balls++;return {balls,strikes,result:balls===4?'walk':'ball'};
 }
 function walk(bases,batter){
  const b=bases.slice();let carry=batter;
  for(let i=1;i<=3&&carry!=null;i++){const old=b[i];b[i]=carry;carry=old;}
  return {bases:b,run:carry==null?0:1};
 }
 function makeRunner(id,player,origin){
  return {id,player,origin,p:origin,target:origin,last:origin,out:false,scored:false,retouch:false,tagRequested:false,cross:null,moveAt:0};
 }
 function buildPlay(bases,batter,t=0){
  return {runners:[makeRunner(batter.id,batter.player,0),...runnersOn(bases).flatMap((b,i)=>b?[makeRunner(b.id,b.player,i+1)]:[])],t,outs:[],crossings:[],caught:false,air:false,firstTouch:null};
 }
 function forceBase(play,r){
  if(play.caught||r.out||r.scored)return null;
  if(r.origin===0)return r.last===0?1:null;
  for(let i=0;i<r.origin;i++)if(!play.runners.some(x=>x.origin===i&&!x.out))return null;
  return r.last<=r.origin?r.origin+1:null;
 }
 const onBase=(r,base)=>Math.abs(r.p-base)<.001;
 function request(r,base){
  if(r.out||r.scored)return false;
  const b=Math.max(r.origin===0?1:r.origin,Math.min(4,base));
  if(b===r.target)return false;r.target=b;return true;
 }
 function catchFly(play,t){
  play.firstTouch??=t;play.caught=true;play.air=false;
  for(const r of play.runners)if(r.origin>0&&!r.out){
   if(r.scored){r.scored=false;r.p=4;r.last=4;play.crossings=play.crossings.filter(x=>x.id!==r.id);r.cross=null;}
   r.retouch=!onBase(r,r.origin);
   if(onBase(r,r.origin))r.last=r.origin;
   r.target=r.origin;
  }
  return addOut(play,play.runners[0],'fly',t);
 }
 function addOut(play,r,kind,t){
  if(!r||r.out||(r.scored&&kind!=='appeal'))return null;
  r.out=true;r.retouch=false;
  const out={id:r.id,kind,t,batterBeforeFirst:r.origin===0&&kind!=='fly'&&r.last<1,origin:r.origin};
  play.outs.push(out);return out;
 }
 function crossHome(play,r,t){
  if(r.out||r.scored||r.retouch)return false;
  r.scored=true;r.cross=t;play.crossings.push({id:r.id,t,origin:r.origin});return true;
 }
 function stepRunners(play,from,to){
  // Lead runner first permits following runners to advance without overtaking.
  const lead=play.runners.slice().sort((a,b)=>b.origin-a.origin);
  let front=Infinity;
  for(const r of lead){
   if(r.out||r.scored)continue;
   const dt=Math.max(0,to-Math.max(from,r.moveAt));
   if(dt<=0){front=r.p;continue;}
   const rate=(.275+(r.player.run-1)*.017), prev=r.p, dir=Math.sign(r.target-r.p);
   const distance=rate*dt;
   if(dir>0){
    const ceiling=Math.max(prev,front-.035);
    r.p=Math.min(r.target,prev+distance,ceiling);
    for(let k=Math.floor(prev)+1;k<=r.p+.0000001;k++)r.last=k;
    if(onBase(r,4))crossHome(play,r,Math.max(from,r.moveAt)+(4-prev)/rate);
   }else if(dir<0){
    r.p=Math.max(r.target,prev-distance);
    for(let k=Math.ceil(prev)-1;k>=r.p-.0000001;k--)r.last=k;
    if(onBase(r,r.origin)){r.last=r.origin;if(r.retouch){r.retouch=false;if(r.tagRequested)r.target=r.origin+1;}}
   }
   if(!r.scored)front=r.p;
  }
 }
 function defensiveOut(play,base,t,tagProgress=null){
  if(play.caught){
   const a=play.runners.find(r=>!r.out&&r.origin===base&&r.retouch);
   if(a)return addOut(play,a,'appeal',t);
  }
  const f=play.runners.find(r=>forceBase(play,r)===base&&!onBase(r,base));
  if(f)return addOut(play,f,f.origin===0?'first':'force',t);
  // A catch at the bag is not a tag. The UI supplies the glove position
  // only when the selected fielder actually attempts to touch a nearby runner.
  if(tagProgress!==null){
   const target=play.runners.filter(r=>!r.out&&!r.scored&&!Number.isInteger(r.p)&&Math.abs(r.p-tagProgress)<.06&&Math.abs(r.p-base)<.22)
     .sort((a,b)=>Math.abs(a.p-tagProgress)-Math.abs(b.p-tagProgress))[0];
   if(target)return addOut(play,target,'tag',t);
  }
  return null;
 }
 function settledBases(play){
  const bases=[null,null,null,null];
  for(const r of play.runners)if(!r.out&&!r.scored&&r.p>=1&&r.p<4&&onBase(r,Math.round(r.p)))bases[Math.round(r.p)]={id:r.id,player:r.player};
  return bases;
 }
 function runsAllowed(play,initialOuts){
  const third=play.outs[2-initialOuts];
  if(third&&(third.kind==='force'||third.kind==='first'||third.batterBeforeFirst))return 0;
  const appealOrigin=third?.kind==='appeal'?third.origin:null;
  return play.crossings.filter(c=>(!third||c.t<third.t-1e-7)&&!play.runners.some(r=>r.id===c.id&&r.out)&&
   (appealOrigin===null||c.origin>appealOrigin)).length;
 }
 function winner(g){
  const {inning,limit,half,score}=g;
  if(inning<limit)return null;
  if(half==='top')return score[1]>score[0]?'home':null;
  return score[1]===score[0]?'tie':score[1]>score[0]?'home':'away';
 }
 function playableTime(realSeconds,speed){return realSeconds*speed;}
 return {CPU,SPEEDS,INNINGS,defaults,validPlayer,normalize,pos,pitchCall,walk,makeRunner,buildPlay,forceBase,onBase,request,catchFly,addOut,crossHome,stepRunners,defensiveOut,settledBases,runsAllowed,winner,playableTime};
});
