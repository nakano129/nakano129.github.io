(()=>{'use strict';
const R=UltRules,$=id=>document.getElementById(id),cv=$('field'),c=cv.getContext('2d'),F=R.field;
const mix=(a,b,t)=>a+(b-a)*t, lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
const clamp=(p,r=17)=>({x:R.bound(p.x,F.left+r,F.right-r),y:R.bound(p.y,F.top+r,F.bottom-r)});
const WHITE='#fff8d2', BLUE='#a1ddff', ORANGE='#ffb681', DARK='#10362b';
const profiles={easy:{speed:58,reach:11,cpu:85,wait:1.9,err:18},normal:{speed:90,reach:17,cpu:99,wait:1.5,err:10},hard:{speed:106,reach:22,cpu:108,wait:1.12,err:7}};
let g=null,last=null,acc=0,clock=0,uiKey='';
const tactics=['マンツーマン','ディスク集中','エンドゾーン重視','バランス守備'];
const explanations=['相手を1人ずつマークし、余った選手はパスコースへ。','1人が保持者をマークし、ほかは周りの短いパスコースへ。','保持者より自陣エンドゾーンを優先。','ゴールが近いときは自陣、中央ではマークと短いパスを守ります。'];
const labels=['青','オレンジ'], people=t=>t===0||g?.mode==='versus';
const panel=t=>$('team-panel-'+t);
const refreshRosters=()=>{const mode=$('mode').value; $('level-wrap').hidden=mode!=='cpu';$('skills-1').hidden=mode==='cpu';
 for(let t=0;t<2;t++){const count=+$('count-'+t).value;
  document.querySelectorAll('[data-squad="'+t+'"]').forEach((row,i)=>{row.hidden=i>=count;});
 }
 validate();
};
function validate(){
 const cfg=getConfig(), bad=[];
 cfg.skills.forEach((team,t)=>{if(t===1&&cfg.mode==='cpu')return;team.forEach((a,i)=>{const ok=R.validSkills(a);const row=$('rating-'+t+'-'+i);
 row.textContent=a.reduce((x,y)=>x+y,0)+'/9';row.parentNode.classList.toggle('invalid',!ok);if(!ok)bad.push(labels[t]+' '+(i+1)+'番');});});
 $('setup-status').textContent=bad.length?'合計を9にしてください：'+bad.join('、'):'';
 $('start').disabled=bad.length>0;return bad.length===0;
}
function getConfig(){
 return {mode:$('mode').value,level:$('level').value,limit:$('limit').value,speed:$('speed').value,countRule:$('countRule').checked,reachAid:$('reachAid').checked,
 count:[0,1].map(t=>+$('count-'+t).value),skills:[0,1].map(t=>Array.from({length:+$('count-'+t).value},(_,i)=>[0,1,2].map(k=>+$('skill-'+t+'-'+i+'-'+k).value)))};
}
const saved=(()=>{try{return JSON.parse(localStorage.getItem('nakano-ultimate-1'))||{}}catch{return {}}})();
$('countRule').checked=saved.countRule===true;
for(const k of ['level','limit','speed'])if([...$(k).options].some(o=>o.value===saved[k]))$(k).value=saved[k];
const advancePoint=(w,dir)=>w.x*dir;
const side=n=>g?.mode==='versus'?labels[n]:n===0?'あなた（青）':'CPU（オレンジ）';
$('mode').value=saved.mode==='versus'?'versus':'cpu';$('reachAid').checked=saved.reachAid===true;
for(let t=0;t<2;t++){
 const sect=document.createElement('fieldset');sect.className='squad';sect.innerHTML='<legend>'+labels[t]+'チーム</legend><label>人数 <select id="count-'+t+'"><option>3</option><option>4</option><option>5</option></select></label><div id="skills-'+t+'"></div>';$('rosters').append(sect);
 $('count-'+t).value=[3,4,5].includes(saved.count?.[t])?saved.count[t]:3;
 const box=$('skills-'+t);box.innerHTML='<div class="skill-row skill-head" aria-hidden="true"><span>選手</span><span>走力</span><span>スロー</span><span>キャッチ</span><span>合計</span></div>';
 for(let i=0;i<5;i++){
  const row=document.createElement('div');row.className='skill-row';row.dataset.squad=t;row.innerHTML='<b>'+(i+1)+'番</b>'+['走力','スロー','キャッチ'].map((n,k)=>'<select id="skill-'+t+'-'+i+'-'+k+'" aria-label="'+labels[t]+' '+(i+1)+'番 '+n+'">'+[1,2,3,4,5].map(v=>'<option>'+v+'</option>').join('')+'</select>').join('')+'<output id="rating-'+t+'-'+i+'"></output>';box.append(row);
  for(let k=0;k<3;k++){const v=(saved.rosterSkills||saved.skills)?.[t]?.[i]?.[k];$('skill-'+t+'-'+i+'-'+k).value=[1,2,3,4,5].includes(v)?v:3;}
 }
}
$('setup').addEventListener('change',refreshRosters);refreshRosters();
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
 if(!validate())return;
 const config=getConfig();
 config.rosterSkills=[0,1].map(t=>Array.from({length:5},(_,i)=>[0,1,2].map(k=>+$('skill-'+t+'-'+i+'-'+k).value)));
 try{localStorage.setItem('nakano-ultimate-1',JSON.stringify(config));}catch{}
 const cpuSkill={easy:[2,2,1],normal:[3,3,3],hard:[4,4,5]}[$('level').value];
 g={mode:config.mode,count:config.count,skills:config.skills,score:[0,0],limit:Number(config.limit),speed:Number(config.speed),prof:profiles[config.level],cpuSkill,countRule:config.countRule,reachAid:config.reachAid,phase:'hold',paused:false,turn:0,stall:0,chain:0,disc:null,tactics:[3,3],fx:null,players:[]};
 if(!people(1))g.skills[1]=Array.from({length:g.count[1]},()=>cpuSkill);
 $('blue-label').textContent=g.mode==='versus'?'青':'あなた（青）';$('orange-label').textContent=g.mode==='versus'?'オレンジ':'CPU';
 $('game').classList.toggle('versus',people(1));buildPanels();
 clock=0;acc=0;uiKey='';$('setup').hidden=true;$('game').hidden=false;
 formation(1);
 $('game').scrollIntoView({block:'start'});
}
function formation(throwing){
 g.turn=1-throwing;g.phase='lineup';g.stall=0;g.chain=0;g.f=null;g.holder=null;g.fx=null;
 g.players=[0,1].map(team=>Array.from({length:g.count[team]},(_,i)=>({team,i,x:team===0?(i===0?115:126):(i===0?685:674),y:[240,162,318,96,384][i],skills:g.skills[team][i]})));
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
 move(p.receiver,p.to,runSpeed(p.receiver),dt);
 for(const q of g.players.flat()){
  if(q===p.receiver)continue;
  const qx=q.team===g.turn?(q.team===0?286:514):(q.team===0?535:265);
  move(q,{x:qx,y:[240,160,320,98,382][q.i]},(q.team===g.turn?84:95)+(q.skills[0]-3)*9,dt);
 }
 if(t>=1){
  Object.assign(p.receiver,p.to);g.pull=null;possess(p.receiver);
  say(side(p.receiver.team)+'が拾って攻撃開始。ディスクを持つ選手は止まります。');
 }
}
function possess(p){
 g.phase='hold';g.f=null;g.turn=p.team;g.holder=p;g.holdAt=clock;g.stall=0;g.routes=new Map();
 g.disc=p;refresh();
}
const lane=(i,n)=>n===1?240:114+252*i/(n-1);
const runSpeed=p=>(people(p.team)?111:g.prof.cpu)+(p.skills[0]-3)*10;
function assignRoutes(){
 const h=g.holder,team=h.team,d=facing(team),rank=g.players[team].filter(p=>p!==h).sort((a,b)=>a.i-b.i);
 rank.forEach((p,j)=>{
  const ahead=d===1?F.right-26:F.left+26;
  const short=((g.chain+j)%2===1);
  let target={x:d===1?Math.min(h.x+(short?107:205),ahead):Math.max(h.x-(short?107:205),ahead),y:lane(j,rank.length)};
  if(d===1&&h.x>F.right-F.end-55||d===-1&&h.x<F.left+F.end+55){
    target.x=ahead;target.y=lane(j,rank.length);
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
 return clamp(lerp(p,run,d<1?1:Math.min(1,runSpeed(p)*dur/d)));
}
function coverage(a,b,team){
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
 return Math.min(...g.players[opponent(team)].map(p=>{
  const t=R.bound(((p.x-a.x)*dx+(p.y-a.y)*dy)/(len||1),.22,.98);
  return R.dist(p,lerp(a,b,t));
 }));
}
function flightAim(h,aim,lob){
 const range=(lob?333:249)+(h.skills[1]-3)*(lob?32:28),distance=R.dist(h,aim);
 return {aim:distance>range?lerp(h,aim,range/distance):{...aim},short:distance>range};
}
function throwTo(p,lob){
 if(!g||g.paused||g.phase!=='hold'||p.team!==g.turn||p===g.holder)return false;
 const h=g.holder,suggested=suggestion(p),v=lob?247:405;
 if(!suggested)return false;
 const {aim,short}=flightAim(h,suggested,lob),skill=h.skills[1];
 const er=(people(h.team)?[16,12,8,4,0][skill-1]:g.prof.err)*(short?1.35:1);
 aim.x+=er*(Math.random()-.5)*2;aim.y+=er*(Math.random()-.5)*2;
 const from={x:h.x,y:h.y},dt=R.bound(R.dist(from,aim)/v,.37,1.7);
 g.phase='flight';g.f={team:h.team,from,to:aim,receiver:p,thrower:h,start:clock,end:clock+dt,lob,dur:dt,near:null};
 g.stall=0;g.disc=from;say(lob?'高いパス！':'パス！');refresh();return true;
}
function playerPass(team,i){if(g?.turn===team&&g.phase==='hold'&&people(team)&&g.players[team][i])throwTo(g.players[team][i],$('lob-'+team).checked);}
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
 if(p&&p.team===team&&R.inside(point)&&!R.canCatch(p.skills[2])){g.fx={kind:'miss',p:{...point},at:clock};switchDisc(side(p.team)+' '+(p.i+1)+'番：ディスクに届いたが捕球ミス！',point);return;}
 if(res.kind==='pass'){possess(p);g.chain++;say('キャッチ成功！ '+g.chain+'本つながった。');}
 else if(res.kind==='score'){g.disc=p;g.f=null;onGoal(res.team);}
 else switchDisc(res.kind==='out'?'ラインの外！':res.kind==='intercept'?'インターセプト！':'パスが届かなかった！ ディスクは地面へ。',point,res.kind==='intercept'?p:null);
}
function moveAll(dt){
 const attack=g.players[g.turn],defense=g.players[1-g.turn];
 const h=g.phase==='hold'?g.holder:g.f.thrower;
 const d=facing(g.turn);
 if(g.phase==='hold'){
  assignRoutes();
  for(const p of attack)if(p!==h)move(p,g.routes.get(p),runSpeed(p),dt);
 }else{
  const {receiver,to}=g.f;
  move(receiver,to,runSpeed(receiver)+19,dt);
  for(const p of attack)if(p!==receiver&&p!==h)move(p,clamp({x:p.x+d*55,y:p.y+(p.i%2?-45:45)}),runSpeed(p)*.43,dt);
 }
 const team=1-g.turn,tactic=g.tactics[team], goalX=team===0?F.left+F.end+12:F.right-F.end-12;
 const marked=nearest(defense,h),others=defense.filter(p=>p!==marked).sort((a,b)=>a.i-b.i);
 const chase=g.phase==='flight'&&clock-g.f.start>=.28?nearest(defense,g.f.to):null;
 const threat=attack.filter(p=>p!==h).sort((a,b)=>Math.abs(a.x-goalX)-Math.abs(b.x-goalX));
 const assignments=new Map();
 for(const p of threat.slice(0,others.length)){
  const available=others.filter(o=>!assignments.has(o));assignments.set(nearest(available,p),p);
 }
 for(const p of defense){
  const j=others.indexOf(p),mark=assignments.get(p);
  const m={x:h.x+d*42,y:h.y};
  const man=p===marked?m:mark?{x:mark.x+d*40,y:mark.y+(p.i%2?-12:12)}:{x:h.x+d*124,y:lane(j,others.length)};
  const disk=p===marked?m:{x:h.x+d*(105+(j%2)*41),y:h.y+(j-(others.length-1)/2)*101};
  const zone={x:goalX+d*(p.i%2)*23,y:lane(p.i,defense.length)};
  const close=Math.abs(h.x-goalX)<144;
  let target=tactic===0?man:tactic===1?disk:tactic===2?zone:close?lerp(man,zone,.68):lerp(man,disk,.29);
  if(p===chase&&(!g.f.lob||people(team)||g.prof!==profiles.easy)){
    const cut=lerp(g.disc,g.f.to,g.f.lob?.86:.59);
    if(tactic!==2||Math.abs(cut.x-goalX)<188)target=cut;
  }
  move(p,clamp(target,12),(people(team)?99:g.prof.speed)+(p.skills[0]-3)*9,dt);
 }
}
const cutRadius=p=>people(p.team)?19:g.prof.reach;
function cutNow(f,age,t,height,point){
 const defense=g.players[1-f.team],p=nearest(defense,point),reach=cutRadius(p);
 if(!R.canCut(age,t,height,reach,R.dist(p,point)))return false;
 const intercept=R.dist(p,point)<=reach*.69&&R.canCatch(p.skills[2]);
 g.fx={kind:'cut',from:{x:p.x,y:p.y},p:{...point},at:clock,who:p};
 switchDisc(side(p.team)+' '+(p.i+1)+'番が'+(intercept?'パスをカットしてキャッチ！':'パスをカット！ ディスクをはたき落とした。'),point,intercept?p:null);
 return true;
}
function sim(dt){
 if(!g||g.paused||g.phase==='end')return;
 clock+=dt;
 if(g.phase==='point'){if(clock>=g.after)formation(g.next);return;}
 if(g.phase==='lineup')return;
 if(g.phase==='pull'){flyPull(dt);return;}
 if(g.phase==='hold'){
  if(!people(1)&&g.turn===0)g.tactics[1]=Math.abs(g.holder.x-(F.right-F.end))<148?2:3;
  moveAll(dt);
  const h=g.holder,marked=g.players[1-g.turn].some(p=>R.dist(p,h)<65);
  g.stall=g.countRule?R.stallCount(g.stall,dt,marked):0;
  if(g.stall>=10){switchDisc('ストール10！ ディスクを投げきれなかった。',h);return;}
  if(!people(g.turn)&&clock-g.holdAt>=g.prof.wait){
   g.tactics[1]=Math.abs(h.x-(F.right-F.end))<148?2:3;
   const choices=g.players[1].filter(p=>p!==h).map(p=>{const a=suggestion(p);const gap=coverage(h,a,1);return {p,gap,value:gap*1.8+(advancePoint(a,facing(1))-advancePoint(h,facing(1)))*.53+(R.inGoal(a,facing(1))?29:0)};}).sort((a,b)=>b.value-a.value);
   const q=choices[0];throwTo(q.p,(q.gap<29&&R.dist(h,q.p)>112)||flightAim(h,suggestion(q.p),false).short);
  }
  return;
 }
 if(g.phase==='flight'){
  const f=g.f,t=R.bound((clock-f.start)/f.dur,0,1),pt=lerp(f.from,f.to,t);
  g.disc=pt;moveAll(dt);
  const ht=Math.sin(t*Math.PI)*(f.lob?68:22);
  if(!R.inside(pt)){decideCatch(null,pt);return;}
  if(cutNow(f,clock-f.start,t,ht,pt))return;
  if(t>=1){
   const mate=nearest(g.players[f.team].filter(p=>p!==f.thrower),pt);
   decideCatch(R.dist(mate,pt)<(people(f.team)?26:22)?mate:null,pt);
  }
 }
}
function chooseTactic(team,i){
 if(!g||!people(team)||g.paused||g.turn===team||!['hold','flight'].includes(g.phase))return;
 g.tactics[team]=i;say(side(team)+'：'+tactics[i]+'。'+explanations[i]);refresh();
}
// Touch neither waits for the other player to lift a finger nor relies on
// a synthetic click (which some browsers suppress for a second finger).
function bindPlayButton(el,action){
 let touchAt=-Infinity;
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'||el.disabled)return;
  touchAt=performance.now();e.preventDefault();action();
 });
 el.addEventListener('click',e=>{
  if(e.pointerType==='touch'||(e.detail&&performance.now()-touchAt<650))return;
  action();
 });
}
function buildPanels(){
 for(let team=0;team<2;team++){
  const box=panel(team);
  box.innerHTML='<div class="panel-status"><b class="team-title"></b><strong class="team-role"></strong><span class="active-tactic"></span></div>'+
  '<div class="attack-buttons"><div class="buttonrow">' + Array.from({length:g.count[team]},(_,i)=>'<button class="primary" data-pass="'+i+'">'+(i+1)+'番</button>').join('')+'</div><label class="lob"><input type="checkbox" id="lob-'+team+'"> 山なりパス</label></div>'+
  '<div class="defense-buttons buttonrow">'+tactics.map((name,i)=>'<button data-tactic="'+i+'" aria-pressed="false">'+name+'</button>').join('')+'</div>'+
  '<button class="team-pull primary" hidden>スローオフを投げる</button>';
  box.querySelectorAll('[data-pass]').forEach(b=>bindPlayButton(b,()=>playerPass(team,+b.dataset.pass)));
  box.querySelectorAll('[data-tactic]').forEach(b=>bindPlayButton(b,()=>chooseTactic(team,+b.dataset.tactic)));
  bindPlayButton(box.querySelector('.team-pull'),()=>{if(g?.pull?.throwing===team)startPull();});
 }
}
function refresh(){
 if(!g)return;
 const key=[g.phase,g.turn,g.score.join(','),g.paused,g.holder?.i,g.tactics.join(',')].join('|');
 if(key!==uiKey){
  uiKey=key;$('you').textContent=g.score[0];$('cpu').textContent=g.score[1];$('target').textContent=g.limit+'点先取';
  $('attack').textContent=g.phase==='end'?'試合終了':g.paused?'一時停止中':g.phase==='point'?'得点！':(g.phase==='lineup'||g.phase==='pull')?'スローオフ':side(g.turn)+'の攻撃 '+(facing(g.turn)===1?'→':'←');
  const live=g.phase==='hold'||g.phase==='flight';
  $('pull-button').hidden=g.phase!=='lineup'||people(1);$('pull-button').disabled=g.paused;
  $('pull-button').textContent=g.pull?.throwing===1?'CPUのスローオフを開始 [Space]':'スローオフを投げる [Space]';
  for(let team=0;team<2;team++){
   const q=panel(team),attack=team===g.turn,human=people(team);
   q.querySelector('.team-title').textContent=side(team)+' '+g.score[team]+'点';
   q.querySelector('.team-role').textContent=live?(attack?'攻撃':'守備'):g.phase==='lineup'?(g.pull.throwing===team?'投げる側':'受ける側'):g.phase==='pull'?'スローオフ中':'';
   q.querySelector('.active-tactic').textContent='守備戦術：'+tactics[g.tactics[team]];
   q.querySelector('.attack-buttons').hidden=!live||!attack||!human;
   q.querySelector('.defense-buttons').hidden=!live||attack||!human;
   q.querySelector('.team-pull').hidden=!people(1)||g.phase!=='lineup'||g.pull?.throwing!==team;
   q.querySelector('.team-pull').disabled=g.paused;
   q.querySelectorAll('[data-pass]').forEach((b,i)=>b.disabled=g.paused||g.phase!=='hold'||g.holder?.i===i);
   q.querySelectorAll('[data-tactic]').forEach((b,i)=>{b.disabled=g.paused;b.setAttribute('aria-pressed',String(i===g.tactics[team]));});
  }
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
 c.font='bold 14px system-ui';c.textAlign='center';c.fillStyle=BLUE;c.fillText('青の自陣',blueX+F.end/2,68);c.fillStyle=ORANGE;c.fillText('オレンジの自陣',orangeX+F.end/2,68);
 c.font='bold 13px system-ui';c.fillStyle='#f7f9ed';c.fillText('← オレンジが得点',blueX+F.end/2,86);c.fillText('青が得点 →',orangeX+F.end/2,86);
 if(g.phase==='hold'&&people(g.turn)){
  for(const p of g.players[g.turn])if(p!==g.holder){const tar=flightAim(g.holder,suggestion(p),$('lob-'+g.turn).checked).aim;c.setLineDash([3,7]);line(g.holder,tar,coverage(g.holder,tar,g.turn)<31?'#ffcd84b0':'#e7ffb391',2.2);c.setLineDash([]);circ(tar,4,'#e8ffac');}
 }
 if(g.f||g.pull){const f=g.f||g.pull;c.setLineDash(g.pull?[7,8]:[3,6]);line(f.from,f.to,'#ffffbdd0',2);c.setLineDash([]);circ(f.to,5,'#fff6a3','#2d4a39');}
 for(const p of g.players.flat()){
  const color=p.team===0?BLUE:ORANGE;
  if(p===g.holder&&g.phase==='hold'||g.phase==='lineup'&&p===g.pull?.thrower)circ(p,24,'#e5ff6d',DARK);
  circ(p,17,color,DARK);c.fillStyle='#173032';c.font='bold 18px system-ui';c.fillText(String(p.i+1),p.x,p.y+6);
 }
 if(g.reachAid&&g.f){
  const f=g.f,t=R.bound((clock-f.start)/f.dur,0,1);
  if(R.canCut(clock-f.start,t,Math.sin(t*Math.PI)*(f.lob?68:22),1,0))
   for(const p of g.players[1-f.team])circ(p,cutRadius(p),'#fbe28836','#fbe288b8');
 }
 if(g.fx&&clock-g.fx.at<.65){
  const {kind,p,from,at}=g.fx,elapsed=clock-at,ease=Math.min(1,elapsed/.10);
  if(kind==='cut'){const tip=lerp(from,p,ease);line(from,tip,'#ffe26e',7);circ(tip,5,'#fffae6','#654820');circ(p,8,'#fff1a0');}
  else {const k=7+elapsed*18;line({x:p.x-k,y:p.y-k},{x:p.x+k,y:p.y+k},'#ffe1df',4);line({x:p.x+k,y:p.y-k},{x:p.x-k,y:p.y+k},'#ffe1df',4);}
 }
 if(g.disc){const arc=g.phase==='pull'?g.pull:g.f,t=arc?R.bound((clock-arc.start)/arc.dur,0,1):0,h=arc?Math.sin(t*Math.PI)*(g.phase==='pull'?91:arc.lob?68:22):0;disc({x:g.disc.x+(arc?0:14)},g.disc.y-5-h,arc?1+.005*h:1);}
 if(g.phase==='end'||g.paused){c.fillStyle='#092b28c7';c.fillRect(0,0,800,480);c.fillStyle=WHITE;c.font='bold 42px system-ui';c.fillText(g.paused?'一時停止':side(g.score[0]>g.score[1]?0:1)+'の勝ち！',400,245);}
}
const esc=()=>{if(!g||g.phase==='end')return;g.paused=!g.paused;refresh();};
$('start').onclick=newMatch;$('pull-button').onclick=startPull;$('back').onclick=()=>{g=null;$('game').hidden=true;$('setup').hidden=false;$('start').focus();};$('pause').onclick=esc;
cv.addEventListener('pointerup',e=>{
 if(!g||g.paused||g.mode!=='cpu'||g.turn!==0||g.phase!=='hold')return;
 const r=cv.getBoundingClientRect(),scale=Math.min(r.width/800,r.height/480);
 const p={x:(e.clientX-r.left-(r.width-800*scale)/2)/scale,y:(e.clientY-r.top-(r.height-480*scale)/2)/scale};
 if(!R.inside(p))return;
 const q=nearest(g.players[0].filter(a=>a!==g.holder),p);if(R.dist(q,p)<49)playerPass(0,q.i);
});
document.addEventListener('keydown',e=>{
 if(!g||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('select,input,textarea,summary,a'))return;
 const k=e.key.toLowerCase();
 if(e.key==='Escape'){e.preventDefault();esc();return;}
 if(e.key===' '&&!people(1)&&g.phase==='lineup'){e.preventDefault();startPull();return;}
 
 for(let team=0;team<2;team++){
  if(!people(team))continue;
  const numbers=team===0?'12345':'67890',method=team===0?'asdf':'hjkl';
  if(numbers.includes(k)&&k.length===1){e.preventDefault();playerPass(team,numbers.indexOf(k));return;}
  if(method.includes(k)&&k.length===1){e.preventDefault();chooseTactic(team,method.indexOf(k));return;}
  if(k===(team===0?'q':'p')&&g.turn===team&&g.phase==='hold'&&!g.paused){e.preventDefault();$('lob-'+team).checked=!$('lob-'+team).checked;return;}
  if(k===(team===0?'g':'m')&&g.phase==='lineup'&&g.pull?.throwing===team){e.preventDefault();startPull();return;}
 }
});
function loop(t){
 if(last==null)last=t;
 if(g&&!document.hidden){acc+=Math.min(.10,(t-last)/1000)*g.speed;while(acc>=1/120){sim(1/120);acc-=1/120;}draw();refresh();}else acc=0;
 last=t;requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
