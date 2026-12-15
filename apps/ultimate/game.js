(()=>{'use strict';
const R=UltRules,$=id=>document.getElementById(id),cv=$('field'),c=cv.getContext('2d'),F=R.field;
const mix=(a,b,t)=>a+(b-a)*t, lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
const clamp=(p,r=17)=>({x:R.bound(p.x,F.left+r,F.right-r),y:R.bound(p.y,F.top+r,F.bottom-r)});
const WHITE='#fff8d2', BLUE='#a1ddff', ORANGE='#ffb681', DARK='#10362b';
const profiles={easy:{speed:58,reach:11,cpu:85,wait:1.9,err:18},normal:{speed:90,reach:17,cpu:99,wait:1.5,err:10},hard:{speed:106,reach:22,cpu:108,wait:1.12,err:7}};
let g=null,last=null,acc=0,clock=0,uiKey='';
const buttons=[...document.querySelectorAll('[data-pass]')];
const saved=(()=>{try{return JSON.parse(localStorage.getItem('nakano-ultimate-1'))||{}}catch{return {}}})();
$('countRule').checked=saved.countRule===true;
for(const k of ['level','limit','speed'])if([...$(k).options].some(o=>o.value===saved[k]))$(k).value=saved[k];
const advancePoint=(w,dir)=>w.x*dir;
const side=n=>n===0?'あなた':'CPU';
const facing=n=>n===0?1:-1;
const opponent=t=>1-t;
function say(s){$('notice').textContent=s;}
function move(p,to,v,dt){
 const d=R.dist(p,to),t=d<.001?1:Math.min(1,v*dt/d);
 const next=lerp(p,to,t),others=g.players[1-p.team];
 const clear=q=>others.every(o=>R.dist(o,q)>=Math.min(34,R.dist(o,p))-.0001);
 if(clear(next)){Object.assign(p,next);return;}
 const dx=next.x-p.x,dy=next.y-p.y;
 const alternatives=[1,-1].flatMap(k=>[.87,1.40].map(a=>clamp({x:p.x+Math.cos(a)*dx-k*Math.sin(a)*dy,y:p.y+k*Math.sin(a)*dx+Math.cos(a)*dy},10))).filter(clear).sort((a,b)=>R.dist(a,to)-R.dist(b,to));
 if(alternatives[0])Object.assign(p,alternatives[0]);
}
function nearest(arr,pos){return arr.reduce((a,b)=>!a||R.dist(b,pos)<R.dist(a,pos)?b:a,null);}
function newMatch(){
 const config={level:$('level').value,limit:$('limit').value,speed:$('speed').value,countRule:$('countRule').checked};
 try{localStorage.setItem('nakano-ultimate-1',JSON.stringify(config));}catch{}
 g={score:[0,0],limit:Number(config.limit),speed:Number(config.speed),prof:profiles[config.level],countRule:config.countRule,phase:'hold',paused:false,turn:0,stall:0,chain:0,disc:null,manual:null,track:false,players:[]};
 clock=0;acc=0;uiKey='';$('setup').hidden=true;$('game').hidden=false;
 formation(1);
 $('game').scrollIntoView({block:'start'});
}
function formation(throwing){
 g.turn=1-throwing;g.phase='lineup';g.stall=0;g.chain=0;g.f=null;g.holder=null;g.manual=null;g.track=false;
 g.players=[0,1].map(team=>[0,1,2].map((i)=>({team,i,x:team===0?(i===0?115:126):(i===0?685:674),y:[240,140,340][i]})));
 const thrower=g.players[throwing][0],receiver=g.players[1-throwing][0];
 g.pull={throwing,thrower,receiver,from:{x:thrower.x,y:thrower.y},to:{x:receiver.team===0?178:622,y:240},start:null,dur:2.4};
 g.disc=thrower;
 say(side(throwing)+'が自陣からスローオフ。両チームがエンドゾーンで待ちます。'); refresh();
}
function startPull(){
 if(!g||g.paused||g.phase!=='lineup')return;
 g.pull.start=clock;g.phase='pull';
 say(side(g.pull.throwing)+'がスローオフ！ '+side(g.turn)+'がディスクを受けて攻撃します。');refresh();
}
function flyPull(dt){
 const p=g.pull,t=R.bound((clock-p.start)/p.dur,0,1);
 g.disc=lerp(p.from,p.to,t);
 // Both teams may enter the field only after release.
 move(p.receiver,p.to,110,dt);
 for(const q of g.players.flat()){
  if(q===p.receiver)continue;
  const qx=q.team===g.turn?(q.team===0?286:514):(q.team===0?535:265);
  move(q,{x:qx,y:[240,140,340][q.i]},q.team===g.turn?84:95,dt);
 }
 if(t>=1){
  Object.assign(p.receiver,p.to);g.pull=null;possess(p.receiver);
  say(side(p.receiver.team)+'が拾って攻撃開始。ディスクを持つ選手は止まります。');
 }
}
function possess(p){
 g.phase='hold';g.f=null;g.turn=p.team;g.holder=p;g.holdAt=clock;g.stall=0;g.manual=null;g.track=false;g.routes=new Map();
 g.disc=p;refresh();
}
function assignRoutes(){
 const h=g.holder,team=h.team,d=facing(team),rank=g.players[team].filter(p=>p!==h).sort((a,b)=>a.i-b.i);
 rank.forEach((p,j)=>{
  const ahead=d===1?F.right-26:F.left+26;
  const short=((g.chain+j)%2===1);
  let target={x:d===1?Math.min(h.x+(short?107:205),ahead):Math.max(h.x-(short?107:205),ahead),y:j===0?137:343};
  if(d===1&&h.x>F.right-F.end-55||d===-1&&h.x<F.left+F.end+55){
    target.x=ahead;target.y=j===0?137:343;
  }
  if(Math.abs(p.y-target.y)<16&&Math.abs(p.x-target.x)<24)target.y+=14*Math.sin((clock-g.holdAt)*2.3+p.i);
  g.routes.set(p,clamp(target));
 });
}
function suggestion(p){
 const h=g.holder;
 if(!h||p===h)return null;
 const run=g.routes?.get(p)||p, dur=R.bound(R.dist(p,h)/330,.39,1.0);
 const d=R.dist(p,run);
 return clamp(lerp(p,run,d<1?1:Math.min(1,100*dur/d)));
}
function coverage(a,b,team){
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 return Math.min(...g.players[opponent(team)].map(p=>{
  const t=R.bound(((p.x-a.x)*dx+(p.y-a.y)*dy)/(len||1),.22,.98);
  return R.dist(p,lerp(a,b,t));
 }));
}
function throwTo(p,lob){
 if(!g||g.paused||g.phase!=='hold'||p.team!==g.turn||p===g.holder)return false;
 const h=g.holder, aim=suggestion(p),v=lob?247:405;
 if(!aim)return false;
 if(p.team===1){
  const er=g.prof.err,noise=(Math.random()-.5)*2;aim.x+=er*noise;aim.y+=er*(Math.random()-.5)*2;
 }
 const from={x:h.x,y:h.y},dt=R.bound(R.dist(from,aim)/v,.37,1.7);
 g.phase='flight';g.f={team:h.team,from,to:aim,receiver:p,thrower:h,start:clock,end:clock+dt,lob,dur:dt,near:null};
 g.stall=0;g.disc=from;say(lob?'高いパス！':'パス！');refresh();return true;
}
function playerPass(i){if(g?.turn===0&&g.phase==='hold')throwTo(g.players[0][i],$('lob').checked);}
function onGoal(team){
 g.score[team]++;
 if(g.score[team]>=g.limit){g.phase='end';say(side(team)+'の勝ち！ エンドゾーンでキャッチして試合終了。');}
 else{g.phase='point';g.after=clock+1.7;g.next=team;say(side(team)+'が1点！ 次は得点したチームのスローオフです。');}
 refresh();
}
function switchDisc(reason,p,first=null){
 const t=1-g.turn,pos=R.restart(p),old=g.turn;
 const h=first||nearest(g.players[t],pos);
 if(!first||!R.inside(first))Object.assign(h,pos);
 possess(h);g.chain=0;say(reason+'　'+side(old)+'から'+side(h.team)+'の攻撃へ。');refresh();
}
function decideCatch(p,point){
 const team=g.turn, res=R.result(team,p?.team,point,facing(team));
 if(res.kind==='pass'){possess(p);g.chain++;say('キャッチ成功！ '+g.chain+'本つながった。');}
 else if(res.kind==='score'){g.disc=p;g.f=null;onGoal(res.team);}
 else switchDisc(res.kind==='out'?'ラインの外！':res.kind==='intercept'?'インターセプト！':'ディスクが地面に落ちた！',point,res.kind==='intercept'?p:null);
}
function moveAll(dt){
 const attack=g.players[g.turn],defense=g.players[1-g.turn];
 const h=g.phase==='hold'?g.holder:g.f.thrower;
 const d=facing(g.turn),run=g.turn===0?111:g.prof.cpu;
 if(g.phase==='hold'){
  assignRoutes();
  for(const p of attack)if(p!==h)move(p,g.routes.get(p),run,dt);
 }else{
  const {receiver,to}=g.f;
  move(receiver,to,run+19,dt);
  for(const p of attack)if(p!==receiver)move(p,clamp({x:p.x+d*55,y:p.y+(p.i===1?-45:45)}),run*.43,dt);
 }
 const marked=nearest(defense,h), remaining=attack.filter(p=>p!==h);
 const other=defense.filter(p=>p!==marked).sort((a,b)=>a.y-b.y);
 const chase=g.phase==='flight'?nearest(defense,g.f.to):null;
 for(const p of defense){
  const man=remaining[Math.min(1,other.indexOf(p)<0?0:other.indexOf(p))];
  let target=p===marked?{x:h.x+d*37,y:h.y+9}:{x:man.x+d*38,y:man.y+(p.i===1?-18:18)};
  const isCounter=g.phase==='flight'&&p===chase&&(p.team===1?(!g.f.lob||g.prof!==profiles.easy):g.track);
  if(isCounter)target=lerp(g.disc,g.f.to,g.f.lob?.81:.61);
  if(p.team===0&&g.manual?.p===p&&!g.track)target=g.manual.to;
  move(p,clamp(target,10),p.team===0?105:g.prof.speed,dt);
 }
}
function sim(dt){
 if(!g||g.paused||g.phase==='end')return;
 clock+=dt;
 if(g.phase==='point'){if(clock>=g.after)formation(g.next);return;}
 if(g.phase==='lineup')return;
 if(g.phase==='pull'){flyPull(dt);return;}
 if(g.phase==='hold'){
  moveAll(dt);
  const h=g.holder,marked=g.players[1-g.turn].some(p=>R.dist(p,h)<65);
  g.stall=g.countRule?R.stallCount(g.stall,dt,marked):0;
  if(g.stall>=10){switchDisc('ストール10！ ディスクを投げきれなかった。',h);return;}
  if(g.turn===1&&clock-g.holdAt>=g.prof.wait){
   const choices=g.players[1].filter(p=>p!==h).map(p=>{const a=suggestion(p);const gap=coverage(h,a,1);return {p,gap,value:gap*1.8+(advancePoint(a,facing(1))-advancePoint(h,facing(1)))*.53+(R.inGoal(a,facing(1))?29:0)};}).sort((a,b)=>b.value-a.value);
   const q=choices[0];throwTo(q.p,q.gap<29&&R.dist(h,q.p)>112);
  }
  return;
 }
 if(g.phase==='flight'){
  const f=g.f,t=R.bound((clock-f.start)/f.dur,0,1),pt=lerp(f.from,f.to,t);
  g.disc=pt;moveAll(dt);
  const ht=Math.sin(t*Math.PI)*(f.lob?68:22),def=g.players[1-f.team];
  if(!R.inside(pt)){decideCatch(null,pt);return;}
  if(t>.18&&ht<23){
   const d=nearest(def,pt);
   const gap=R.dist(d,pt),reach=d.team===0?(g.track?28:19):g.prof.reach;
   if(gap<reach){if(gap<=reach*.74)decideCatch(d,pt);else switchDisc('守備がディスクをはたき落とした！',pt);return;}
  }
  if(t>=1){
   const mate=nearest(g.players[f.team].filter(p=>p!==f.thrower),pt);
   decideCatch(R.dist(mate,pt)<(f.team===0?26:22)?mate:null,pt);
  }
 }
}
function defensePick(to){
 if(g?.turn!==1||g.paused||!['hold','flight'].includes(g.phase))return;
 g.track=false;g.manual={p:nearest(g.players[0],to),to:clamp(to,10)};say('青の選手を指定した場所へ移動します。');refresh();
}
function chase(){
 if(g?.turn===1&&g.phase==='flight'&&!g.paused){g.manual=null;g.track=true;say('一番近い青の選手がディスクを追います。');refresh();}
}
function auto(){if(g?.turn===1){g.manual=null;g.track=false;say('自動マークに戻しました。');refresh();}}
function refresh(){
 if(!g)return;
 const key=[g.phase,g.turn,g.score.join(','),g.paused,g.holder?.i,g.track].join('|');
 if(key!==uiKey){
  uiKey=key;$('you').textContent=g.score[0];$('cpu').textContent=g.score[1];$('target').textContent=g.limit+'点先取';
  $('attack').textContent=g.phase==='end'?'試合終了':g.paused?'一時停止中':g.phase==='point'?'得点！':(g.phase==='lineup'||g.phase==='pull')?'スローオフ':side(g.turn)+'の攻撃 '+(facing(g.turn)===1?'→':'←');
  const live=g.phase==='hold'||g.phase==='flight';
  $('offense').hidden=g.turn!==0||!live;$('defense').hidden=g.turn!==1||!live;
  $('pull-button').hidden=g.phase!=='lineup';$('pull-button').disabled=g.paused;
  $('pull-button').textContent=g.pull?.throwing===1?'CPUのスローオフを開始 [Space]':'スローオフを投げる [Space]';
  buttons.forEach((b,i)=>b.disabled=g.paused||g.phase!=='hold'||g.holder?.i===i);
  $('chase').disabled=g.paused||g.phase!=='flight'||g.track;
  $('pause').textContent=g.paused?'再開':'一時停止';$('pause').disabled=g.phase==='end';
 }
 $('counter').hidden=!g.countRule||g.phase!=='hold';
 const number=Math.min(10,Math.floor(g.stall));
 if($('number').textContent!==String(number))$('number').textContent=String(number);
 $('stall').value=g.stall;
}
function line(a,b,color,w=1){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=w;c.stroke();}
function circ(p,r,color,stroke){c.beginPath();c.arc(p.x,p.y,r,0,Math.PI*2);c.fillStyle=color;c.fill();if(stroke){c.lineWidth=2.5;c.strokeStyle=stroke;c.stroke();}}
function disc(p,y,scale=1){c.beginPath();c.ellipse(p.x,y,10*scale,5.5*scale,.12,0,Math.PI*2);c.fillStyle=WHITE;c.fill();c.lineWidth=2;c.strokeStyle='#4b4b32';c.stroke();}
function draw(){
 c.fillStyle='#144837';c.fillRect(0,0,800,480);
 for(let i=0;i<9;i++){c.fillStyle=i%2?'#26704f':'#286a50';c.fillRect(F.left+i*81,F.top,81,F.bottom-F.top);}
 const blueX=F.left,orangeX=F.right-F.end;
 c.fillStyle='#78bcff50';c.fillRect(blueX,F.top,F.end,F.bottom-F.top);c.fillStyle='#ff9e5e50';c.fillRect(orangeX,F.top,F.end,F.bottom-F.top);
 c.strokeStyle='#f8f9df';c.lineWidth=2.4;c.strokeRect(F.left,F.top,F.right-F.left,F.bottom-F.top);
 [F.left+F.end,F.right-F.end,400].forEach((x,i)=>{c.setLineDash(i===2?[5,7]:[]);line({x,y:F.top},{x,y:F.bottom},'#dbecda',i===2?1.4:2.4);});c.setLineDash([]);
 c.font='bold 19px system-ui';c.textAlign='center';c.fillStyle=BLUE;c.fillText('青の自陣',blueX+F.end/2,68);c.fillStyle=ORANGE;c.fillText('CPUの自陣',orangeX+F.end/2,68);
 c.font='bold 13px system-ui';c.fillStyle='#f7f9ed';c.fillText('← CPUが得点',blueX+F.end/2,86);c.fillText('青が得点 →',orangeX+F.end/2,86);
 if(g.phase==='hold'&&g.turn===0){
  for(const p of g.players[0])if(p!==g.holder){const tar=suggestion(p);c.setLineDash([3,7]);line(g.holder,tar,coverage(g.holder,tar,0)<31?'#ffcd84b0':'#e7ffb391',2.2);c.setLineDash([]);circ(tar,4,'#e8ffac');}
 }
 if(g.f||g.pull){const f=g.f||g.pull;c.setLineDash(g.pull?[7,8]:[3,6]);line(f.from,f.to,'#ffffbdd0',2);c.setLineDash([]);circ(f.to,5,'#fff6a3','#2d4a39');}
 for(const p of g.players.flat()){
  const color=p.team===0?BLUE:ORANGE;
  if(p===g.holder&&g.phase==='hold'||g.phase==='lineup'&&p===g.pull?.thrower)circ(p,24,'#e5ff6d',DARK);
  circ(p,17,color,DARK);c.fillStyle='#173032';c.font='bold 18px system-ui';c.fillText(String(p.i+1),p.x,p.y+6);
 }
 if(g.disc){const arc=g.phase==='pull'?g.pull:g.f,t=arc?R.bound((clock-arc.start)/arc.dur,0,1):0,h=arc?Math.sin(t*Math.PI)*(g.phase==='pull'?91:arc.lob?68:22):0;disc({x:g.disc.x+(arc?0:14)},g.disc.y-5-h,arc?1+.005*h:1);}
 if(g.phase==='end'||g.paused){c.fillStyle='#092b28c7';c.fillRect(0,0,800,480);c.fillStyle=WHITE;c.font='bold 42px system-ui';c.fillText(g.paused?'一時停止':side(g.score[0]>g.score[1]?0:1)+'の勝ち！',400,245);}
}
const esc=()=>{if(!g||g.phase==='end')return;g.paused=!g.paused;refresh();};
$('start').onclick=newMatch;$('pull-button').onclick=startPull;$('back').onclick=()=>{g=null;$('game').hidden=true;$('setup').hidden=false;$('start').focus();};$('pause').onclick=esc;
buttons.forEach(b=>b.onclick=()=>playerPass(+b.dataset.pass));$('chase').onclick=chase;$('mark').onclick=auto;
cv.addEventListener('pointerup',e=>{
 if(!g||g.paused)return;
 const r=cv.getBoundingClientRect(),scale=Math.min(r.width/800,r.height/480);
 const p={x:(e.clientX-r.left-(r.width-800*scale)/2)/scale,y:(e.clientY-r.top-(r.height-480*scale)/2)/scale};
 if(!R.inside(p))return;
 if(g.turn===0&&g.phase==='hold'){
  const q=nearest(g.players[0].filter(a=>a!==g.holder),p);
  if(R.dist(q,p)<49)playerPass(q.i);
 }else defensePick(p);
});
document.addEventListener('keydown',e=>{
 if(!g||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,button,summary,a'))return;
 if(/^[123]$/.test(e.key)){e.preventDefault();playerPass(Number(e.key)-1);}
 if(e.key===' '){e.preventDefault();if(g.phase==='lineup')startPull();else chase();}
 if(e.key.toLowerCase()==='a')auto();
 if(e.key==='Escape')esc();
});
function loop(t){
 if(last==null)last=t;
 if(g&&!document.hidden){acc+=Math.min(.10,(t-last)/1000)*g.speed;while(acc>=1/120){sim(1/120);acc-=1/120;}draw();refresh();}else acc=0;
 last=t;requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
