(() => {
'use strict';
const R=BaseballRules, $=id=>document.getElementById(id);
const canvas=$('diamond'),ctx=canvas.getContext('2d');
const BASE=[{x:320,y:436},{x:430,y:350},{x:320,y:264},{x:210,y:350},{x:320,y:436}];
const SPOTS=[[320,360],[451,347],[375,271],[184,340],[271,271],[152,180],[320,122],[490,180]];
const names=['本塁','一塁','二塁','三塁','本塁'];
const CPU_PLAYERS=[{name:'CPU アキ',meet:4,power:3,run:2},{name:'CPU リク',meet:2,power:5,run:2},{name:'CPU カイ',meet:3,power:2,run:4}];
const K='nakano-baseball-v1', MAX_LOG=25, STEP=1/120, PITCH_TIME=.94;
let link=null,nm=null;
let cfg=R.normalize(load(K)),g=null,clock=0,acc=0,last=null,layoutKey='';
const DUEL=K+'-duel';
const prefs=load(DUEL)||{}, modeValue=v=>['duel','online'].includes(v)?v:'cpu';
const duel={mode:modeValue(prefs.mode),run:prefs.run==='auto'?'auto':'manual',field:prefs.field==='auto'?'auto':'manual',
 rotated:prefs.rotated===true,players:R.normalize({players:prefs.players}).players.map((p,i)=>
 Array.isArray(prefs.players)&&prefs.players.length===3&&prefs.players.every(R.validPlayer)?p:{...p,name:['ひなた','れん','みなと'][i]})};
function persistDuel(){save(DUEL,duel);}
const rand=()=>Math.random(), pick=a=>a[Math.floor(rand()*a.length)];
const bound=(x,min,max)=>Math.max(min,Math.min(max,x)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,f)=>a+(b-a)*f, lerp=(a,b,f)=>({x:mix(a.x,b.x,f),y:mix(a.y,b.y,f)});
const runnerXY=p=>{const i=Math.min(3,Math.floor(bound(p,0,4)));return lerp(BASE[i],BASE[i+1],p-i);};
function load(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}
function save(k,value){try{localStorage.setItem(k,JSON.stringify(value));return true;}catch{return false;}}
function topHalf(){return g.half==='top';}
function attackSide(){return topHalf()?0:1;}
function humanBat(){return g.duel||g.online||topHalf();}
function humanPitch(){return g.duel||g.online||!topHalf();}
function humanRun(){return humanBat()&&(g.online?g.options[attackSide()].run:g.duel?duel.run:cfg.run)==='manual';}
function humanField(){return humanPitch()&&(g.online?g.options[1-attackSide()].field:g.duel?duel.field:cfg.field)==='manual';}
function uiBat(){return g.online?nm.side===attackSide():humanBat();}
function uiPitch(){return g.online?nm.side!==attackSide():humanPitch();}
function defenseProfile(){return humanPitch()?{reaction:.15,catchRate:.985,pace:1}:R.CPU[cfg.cpu];}
const teams=['チームA','チームB'];
function team(side){return g.duel||g.online?teams[side]:side===0?'あなた':'CPU';}
function say(s,log=false){$('message').textContent=s;if(g?.online){g.note=s;if(log){g.log.unshift(g.inning+'回'+(topHalf()?'表':'裏')+'：'+s);g.log.length=Math.min(g.log.length,MAX_LOG);}}if(log){const li=document.createElement('li');li.textContent=g.inning+'回'+(topHalf()?'表':'裏')+'：'+s;$('log').prepend(li);while($('log').children.length>MAX_LOG)$('log').lastChild.remove();}}
function fillSettings(){for(const k of ['innings','cpu','speed','field','run'])$(k).value=k==='speed'&&cfg.speed===.5?'.5':String(cfg[k]);for(const k of ['arrows','assist'])$(k).checked=cfg[k];
 $('mode').value=duel.mode;$('duel-field').value=duel.field;$('duel-run').value=duel.run;
 fillTeam('players',cfg.players);fillTeam('opponents',duel.players);setupMode();
}
function setupMode(){
 const local=g?g.duel:$('mode').value==='duel';
 const online=g?g.online:$('mode').value==='online';
 $('room-setup').hidden=!online;$('local-start').hidden=!!online;
 $('team-b-setup').hidden=!local;
 for(const id of ['cpu-option','cpu-field-setting','cpu-run-setting'])$(id).hidden=local||online;
 for(const id of ['duel-field-setting','duel-run-setting'])$(id).hidden=!local;
 for(const id of ['speed','assist','innings'])$(id).disabled=!!g?.online;
 $('force-out').hidden=$('force-change').hidden=!!g?.online;
 $('team-a-setup').textContent=local?'チームA（先攻）の選手を3人作ろう':'選手を3人作ろう';
 // Do not let hidden optional players invalidate the CPU form.
 for(const e of $('opponents').querySelectorAll('input'))e.disabled=!local;
}
function fillTeam(id,players){
 const el=$(id);el.replaceChildren();players.forEach((p,i)=>{
 const fs=document.createElement('fieldset');
 fs.innerHTML='<legend>選手 '+(i+1)+'</legend><label>名前 <input type="text" maxlength="16" required></label><div class="skills"><label>ミート<input type="number" min="1" max="7" required></label><label>パワー<input type="number" min="1" max="7" required></label><label>走力<input type="number" min="1" max="7" required></label></div><output class="total"></output>';
 const inputs=[...fs.querySelectorAll('input')]; inputs.forEach((x,j)=>{x.value=[p.name,p.meet,p.power,p.run][j];x.id=(id==='players'?'player':id)+'-'+i+'-'+j});
 const total=()=>{const n=inputs.slice(1).reduce((s,x)=>s+Number(x.value),0), o=fs.querySelector('output');o.value='合計 '+n+' / 9';o.classList.toggle('bad',n!==9);};
 fs.addEventListener('input',()=>{total();const ps=readPlayers(id);if(ps.every(R.validPlayer)){if(id==='players'){cfg.players=ps;save(K,cfg);}else{duel.players=ps;persistDuel();}}});total();el.append(fs);
 });}
function readPlayers(id='players'){return [...$(id).querySelectorAll('fieldset')].map(fs=>{const a=[...fs.querySelectorAll('input')].map(x=>x.value);return {name:a[0].trim(),meet:+a[1],power:+a[2],run:+a[3]};});}
function start(){
 if($('mode').value==='online')return;
 const players=readPlayers(),local=$('mode').value==='duel',opponents=local?readPlayers('opponents'):CPU_PLAYERS;
 if(!players.every(R.validPlayer)||!opponents.every(R.validPlayer)){$('form-error').textContent='各選手の名前を入力し、3つの能力の合計を9にしてください。';return;}
 $('form-error').textContent='';cfg.players=players;cfg.innings=+$('innings').value;save(K,cfg);
 duel.mode=local?'duel':'cpu';if(local)duel.players=opponents;persistDuel();
 g={duel:local,rosters:[players,opponents],inning:1,half:'top',limit:cfg.innings,outs:0,count:{balls:0,strikes:0},bases:[null,null,null,null],score:[0,0],frames:[[],[]],nextID:1,practice:cfg.assist,phase:'ready',batter:null,outcome:null,swingVisualAt:null};
 clock=0;acc=0;$('setup').hidden=true;$('game').hidden=false;$('log').replaceChildren();$('result').hidden=true;layoutKey='';
 g.frames[0][0]=0;setupMode();syncSeats();plate();scrollGame();
}
function plate(){
 g.batter={id:g.nextID++,player:pick(g.rosters[attackSide()])};
 g.count={balls:0,strikes:0};g.play=null;g.pitch=null;g.swingVisualAt=null;ready();
}
function ready(){
 g.phase='ready';g.readyAt=clock;g.pitch=null;if(g.online)g.readyID=(g.readyID||0)+1;
 say((g.duel||g.online)?team(1-attackSide())+'：コースを選んで投球。'+team(attackSide())+'：球を見てスイング。':humanBat()?'球をよく見て、タイミングを合わせて打とう。':'投げるコースを選ぼう。');refresh();
}
function wait(action,sec=1.0){
 g.phase='pause';g.advance=action;g.until=clock+sec;refresh();
}
function advance(){
 if(!g||g.phase!=='pause')return;
 const n=g.advance;if(n==='pitch')ready();else if(n==='plate')plate();else if(n==='change')change();else finish(g.outcome);
}
function setScore(n){
 const j=attackSide();g.score[j]+=n;g.frames[j][g.inning-1]=(g.frames[j][g.inning-1]||0)+n;
}
function change(){
 if(topHalf()){
  if(g.inning===g.limit&&g.score[1]>g.score[0])return finish('home');
  g.half='bottom';g.frames[1][g.inning-1]=0;
 }else{
  const w=R.winner(g);if(w)return finish(w);
  g.inning++;g.half='top';g.frames[0][g.inning-1]=0;
 }
 g.outs=0;g.bases=[null,null,null,null];plate();
}
function finish(w){
 g.phase='end';g.outcome=w;
 const label=w==='away'?team(0)+'の勝ち！':w==='home'?team(1)+'の勝ち！':'引き分け';
 if(g.online){say('試合終了：'+label,true);refresh();return;}
 const mode=g.practice?'練習試合':'通常試合';
 const group=g.practice?'practice':'normal', statKey=(g.duel?DUEL:K)+'-results';
 const rs=load(statKey)||{}, tally=rs[group]||{win:0,loss:0,tie:0};
 tally[w==='away'?'win':w==='home'?'loss':'tie']++;rs[group]=tally;
 const saved=save(statKey,rs);
 const stats=g.duel?'A '+tally.win+'勝／B '+tally.loss+'勝／'+tally.tie+'分':tally.win+'勝 '+tally.loss+'敗 '+tally.tie+'分';
 say('試合終了：'+label,true);
 const box=$('result');box.hidden=false;box.textContent=(g.duel?'対人':'対CPU')+'・'+mode+' ｜ '+team(0)+' '+g.score[0]+' − '+g.score[1]+' '+team(1)+'。'+(saved?'この端末の成績：'+stats+'。':'ブラウザに成績を保存できませんでした。');
 refresh();
}
function abort(){if(link)leaveRoom();g=null; $('game').classList.remove('online','is-fielding');$('room-live').hidden=true;layoutKey='';syncSeats();setupMode();$('game').hidden=true;$('setup').hidden=false;$('force-out').disabled=$('force-change').disabled=true;$('innings').focus();}
function afterPlate(msg){
 g.pitch=null;g.play=null;say(msg,true);
 if(!topHalf()&&g.inning===g.limit&&g.score[1]>g.score[0]){g.outcome='home';wait('end',.7);}
 else if(g.outs>=3){say(msg+' ｜ 3アウト、攻守交代。');wait('change',1.35);}
 else wait('plate');
}
function pitch(x,y){
 if(!g||g.phase!=='ready')return;
 x=bound(x,-1,1);y=bound(y,-1,1);
 if(!g.online&&humanPitch()&&cfg.assist){x*=.6;y*=.6;g.practice=true;}
 const speed=g.online?g.speed:cfg.speed, t0=g.online?clock+.28*speed:clock;
 const p={t0,plate:t0+PITCH_TIME,x,y,zone:Math.max(Math.abs(x),Math.abs(y))<=2/3,swing:null,cpuSwing:null};
 if(!humanBat()){
  const c=R.CPU[cfg.cpu], chase=p.zone?.97:c.chase;
  if(rand()<chase){const jitter=(rand()+rand()+rand()-1.5)*2*c.error;
   p.cpuSwing=Math.max(p.t0+c.reaction,p.plate+jitter);}
 }
 if(g.online){p.netAt=Date.now()+280;p.id=++nm.pitchId;}
 g.pitch=p;g.phase='pitch';say(humanBat()?'投げた！':'投球中…');refresh();
}
function cpuPitch(){
 const inZone=rand()<.70;
 let x=(rand()*2-1)*.60,y=(rand()*2-1)*.60;
 if(!inZone){if(rand()<.5)x=(rand()<.5?-1:1)*(.69+rand()*.29);else y=(rand()<.5?-1:1)*(.69+rand()*.29);}
 pitch(x,y);
}
function swing(){
 if(!g||!humanBat()||g.phase!=='pitch'||g.pitch.swing!==null)return;
 g.pitch.swing=clock;g.swingVisualAt=clock;say('スイング！');refresh();
}
function resolvePitch(){
 const p=g.pitch, sw=p.swing, me=g.batter.player;
 let contact=null,dt=0,edge=Math.max(Math.abs(p.x),Math.abs(p.y));
 if(sw!==null){
  dt=sw-p.plate;
  const window=(.104+(me.meet-1)*.013)*(1-.48*edge)*(p.zone?1:.62);
  if(Math.abs(dt)<=window){
   const limit=window*(.73-.13*edge);
   contact=Math.abs(dt)>limit?'foul':'fair';
   // Extreme locations may be reached, but seldom squared up.
   if(!p.zone&&rand()<.43)contact='foul';
  }
 }
 const c=R.pitchCall(g.count,{inZone:p.zone,swing:sw!==null,contact});g.count={balls:c.balls,strikes:c.strikes};
 switch(c.result){
  case 'fair': batted(p,dt,me);return;
  case 'foul':say('ファウル'+(c.strikes===2?' ｜ ストライクは2つまで。':''),true);break;
  case 'strikeout':g.outs++;afterPlate('三振！');return;
  case 'walk': {
   const w=R.walk(g.bases,g.batter);g.bases=w.bases;setScore(w.run);
   afterPlate(w.run?'四球、押し出しで1点！':'四球、打者は一塁へ。');return;
  }
  case 'ball':say('ボール。ストライクゾーンの外。',true);break;
  case 'strike':say('見逃しストライク。',true);break;
  case 'whiff':say('空振りストライク。',true);break;
 }
 wait('pitch',.72);
}
function batted(p,dt,me){
 const type=pick(['ground','ground','line','fly','fly']), power=me.power;
 const angle=bound(dt*550+(rand()-.5)*19,-44,44)*Math.PI/180;
 const length=(type==='ground'?145:type==='line'?217:248)+power*14+rand()*63;
 const target={x:BASE[0].x+Math.sin(angle)*length,y:BASE[0].y-Math.cos(angle)*length};
 const names={ground:'ゴロ',line:'ライナー',fly:'フライ'};
 const direction=dt<-.021?'引っ張った':dt>.021?'流し打ち':'センター方向';
 const play=R.buildPlay(g.bases,g.batter,clock);
 Object.assign(play,{air:type!=='ground',type,target,ball:{...BASE[0]},start:clock,land:clock+(type==='fly'?2.95+length/510:type==='line'?1.17+length/650:.85+length/190),
  fielder:0,fielders:SPOTS.map(([x,y])=>({x,y})),carrier:null,throw:null,loose:false,attempt:false,error:false,tag:null,hold:0,cpuDecision:0,doneSince:null,settling:false,changes:0});
 const dest=target;play.fielder=play.fielders.reduce((k,f,i,a)=>dist(f,dest)<dist(a[k],dest)?i:k,0);
 g.pitch=null;g.play=play;g.phase='live';
 for(const r of play.runners){const f=R.forceBase(play,r);if(f!==null){r.target=play.air&&!humanRun()&&r.origin>0?r.origin+.13:f;r.moveAt=(r.origin===0?clock:clock+.10);}}
 say(direction+'！ '+names[type]+'。'+(play.air?' フライに注意。':''),true);refresh();
}
function moveTo(point,dest,velocity,dt){
 const d=dist(point,dest),f=d===0?1:Math.min(1,velocity*dt/d);Object.assign(point,lerp(point,dest,f));return d<=velocity*dt+1e-6;
}
function eventOut(o){
 if(!o)return;
 const p=g.play,n=g.outs+p.outs.length;
 const word={fly:'フライアウト',first:'打者走者アウト（一塁）',force:'フォースアウト',tag:'タッチアウト',appeal:'帰塁前にアピールアウト'}[o.kind];
 say(word+'！ '+(p.outs.length===2?'ダブルプレー！ ':p.outs.length===3?'トリプルプレー！ ':'')+n+'アウト。',true);
}
function takeBall(p){
 p.carrier={...p.ball,base:null};p.cpuDecision=clock+defenseProfile().reaction;
}
function tapThrow(base){
 if(!g||g.phase!=='live'||!humanField())return;
 sendThrow(base);
}
function sendThrow(base){
 const p=g.play;if(!p?.carrier||p.throw||p.tag)return false;
 if(p.carrier.base===base){const out=R.defensiveOut(p,base,clock);eventOut(out);return !!out;}
 const from={...p.carrier},to=BASE[base];
 const duration=Math.max(.14,dist(from,to)/(240*defenseProfile().pace));
 p.throw={base,from,to,start:clock,end:clock+duration};p.carrier=null;p.doneSince=null;
 say(names[base]+'へ送球！');return true;
}
function tagCandidate(p,base){
 return p.runners.filter(r=>!r.out&&!r.scored&&!Number.isInteger(r.p)&&Math.abs(r.p-base)<.22)
  .sort((a,b)=>Math.abs(a.p-base)-Math.abs(b.p-base))[0];
}
function startTag(){
 const p=g?.play,b=p?.carrier?.base;if(!p||!b||p.throw||p.tag)return false;
 const r=tagCandidate(p,b);if(!r)return false;
 p.tag={base:b,id:r.id};p.doneSince=null;say('塁を離れている走者にタッチ！');return true;
}
function aiRun(p){
 if(humanRun())return;
 if(p.caught){
  for(const r of p.runners)if(r.origin>0&&!r.out&&!r.scored&&!r.autoTag&&!r.retouch){
   r.autoTag=true;
   if(!r.retouch&&r.origin===3&&dist(p.carrier??p.target,BASE[4])>230&&g.outs+p.outs.length<3){
    r.tagRequested=true;r.target=4;
   }
  }
  return;
 }
 if(!p.air){for(const r of p.runners){const f=R.forceBase(p,r);if(f!==null&&r.target<f)R.request(r,f);}}
 if(!p.air&&p.carrier&&!p.aiExtra){
  p.aiExtra=true;
  if(dist(p.target,BASE[0])>248){
   const leader=p.runners.filter(r=>!r.out&&!r.scored).at(-1);
   if(leader&&leader.origin>0&&dist(p.carrier,BASE[leader.origin+1])>153&&!R.forceBase(p,leader))R.request(leader,leader.origin+1);
   const batter=p.runners[0];if(!batter.out&&p.error&&dist(p.carrier,BASE[2])>105)R.request(batter,2);
  }
 }
}
function aiDefense(p){
 if(humanField()||!p.carrier||p.throw||p.tag||clock<p.cpuDecision)return;
 const v=240*defenseProfile().pace;
 const choices=[];
 for(let b=1;b<=4;b++){
  const t=Math.max(.14,dist(p.carrier,BASE[b])/v);
  for(const r of p.runners){
   if(r.out||r.scored)continue;
   if(p.caught&&r.retouch&&r.origin===b||R.forceBase(p,r)===b){
    const time=Math.abs(b-r.p)/(.275+(r.player.run-1)*.017);
    if(time>t+.035||p.carrier.base===b)choices.push({b,priority:(b===4?1.55:b===1?.3:.55)+Math.min(1.2,time-t)});
   }else if(!p.air&&!Number.isInteger(r.p)&&r.target===b){
    const time=Math.abs(b-r.p)/(.275+(r.player.run-1)*.017);
    if(t<time-.16&&t+.65>time)choices.push({b,priority:.2+(b===4?.5:0)});
   }
  }
 }
 choices.sort((a,b)=>b.priority-a.priority);
 if(p.carrier.base&&tagCandidate(p,p.carrier.base)&&!choices.some(c=>c.priority>1.5))startTag();
 else if(choices.length)sendThrow(choices[0].b);
 p.cpuDecision=clock+.15;
}
function ballStep(p,dt){
 const prof=defenseProfile(), f=p.fielders[p.fielder];
 if(!p.carrier&&!p.throw){
  const t=bound((clock-p.start)/(p.land-p.start),0,1);
  if(!p.loose){
   p.ball=lerp(BASE[0],p.target,t);
   if(clock>=p.start+prof.reaction){
    // Outfielders move toward the landing point; infielders may charge a grounder.
    const dest=p.type==='ground'?lerp(BASE[0],p.target,Math.min(1,t+.21)):p.target;
    moveTo(f,dest,149*prof.pace,dt);
   }
   const close=dist(f,p.ball)<(p.type==='line'?15:19);
   const catchable=p.air?(p.type==='line'?t>.50&&close:t>=.98&&close):(t>.24&&close);
   if(catchable&&!p.attempt){
    p.attempt=true;p.visualTraceEnd=t;if(p.air)p.firstTouch=clock;
    if(rand()<prof.catchRate){
     takeBall(p);
     if(p.air)eventOut(R.catchFly(p,clock));else p.air=false;
    }else{
     p.error=true;p.loose=true;p.air=false;p.recover=clock+.62;
     p.ball={x:bound(p.ball.x+(rand()<.5?-1:1)*19,50,590),y:bound(p.ball.y-13,27,447)};
     say('エラー！ 捕れそうなボールをこぼした。',true);
    }
   }else if(t>=1&&!p.carrier){
    p.air=false;p.loose=true;p.recover=clock+.05;
    // No fielder got a glove to it, so this is not an error.
   }
  }else if(clock>=p.recover&&moveTo(f,p.ball,149*prof.pace,dt)){takeBall(p);}
 }
 if(p.throw){
  const {from,to,start,end,base}=p.throw;kMove();
  function kMove(){p.ball=lerp(from,to,bound((clock-start)/(end-start),0,1));}
  if(clock>=end){p.throw=null;p.carrier={...to,base};p.cpuDecision=clock+prof.reaction;
   eventOut(R.defensiveOut(p,base,clock));
   if(!p.outs.length)say(names[base]+'に到着。'+(tagCandidate(p,base)?' タッチできます。':''));
  }
 }
 if(p.tag&&p.carrier){
  const tag=p.tag,r=p.runners.find(a=>a.id===tag.id);
  if(!r||r.out||r.scored||R.onBase(r,Math.round(r.p))||Math.abs(r.p-tag.base)>.24){
   p.tag=null;Object.assign(p.carrier,BASE[tag.base]);
  }else if(moveTo(p.carrier,runnerXY(r.p),172*prof.pace,dt)){
   eventOut(R.defensiveOut(p,tag.base,clock,r.p));p.tag=null;p.carrier={...BASE[tag.base],base:tag.base};
  }
  p.ball={...p.carrier};
 }
}
function finishPlay(){
 const p=g.play;if(!p)return;
 const n=Math.min(3-g.outs,p.outs.length);
 const earned=R.runsAllowed(p,g.outs);
 const run=!topHalf()&&g.inning===g.limit?Math.min(earned,Math.max(0,g.score[0]-g.score[1]+1)):earned;
 g.outs+=n;setScore(run);
 if(g.outs<3)g.bases=R.settledBases(p);else g.bases=[null,null,null,null];
 const sac=p.caught&&run>0;
 let outcome=p.outs.length===3?'トリプルプレー':p.outs.length===2?'ダブルプレー':p.outs[0]?{fly:'フライアウト',first:'打者走者アウト（一塁）',force:'フォースアウト',tag:'タッチアウト',appeal:'アピールアウト'}[p.outs[0].kind]:p.error?'エラーで出塁':p.runners[0].last>1?'長打！':'安打！';
 if(sac)outcome='犠牲フライ！';
 if(run>0)outcome+=' ＋'+run+'点';
 else if(p.crossings.length>0&&g.outs===3)outcome+=' ｜ 得点は入りません。';
 afterPlate(outcome);
}
function sim(dt){
 if(!g||g.phase==='end')return;
 const prev=clock;clock+=dt;
 if(g.phase==='ready'&&!humanPitch()&&clock-g.readyAt>.95){cpuPitch();return;}
 if(g.phase==='pause'){if(clock>=g.until)advance();return;}
 if(g.phase==='pitch'){
  const p=g.pitch;if(!humanBat()&&p.cpuSwing!==null&&p.swing===null&&clock>=p.cpuSwing){p.swing=p.cpuSwing;g.swingVisualAt=p.cpuSwing;}
  if(g.online){
   const arrival=(Date.now()-p.netAt)/1000*g.speed;
   if(arrival>=PITCH_TIME+(.23+.65*g.speed)||p.swing!==null&&arrival>=PITCH_TIME+.05)resolvePitch();
  }else if(clock>=p.plate+.20||(p.swing!==null&&clock>=p.plate+.035))resolvePitch();return;
 }
 if(g.phase!=='live')return;
 const p=g.play;
 aiRun(p);R.stepRunners(p,prev,clock);ballStep(p,dt);
 if(p.outs.length+g.outs>=3)return finishPlay();
 aiDefense(p);
 // Preserve a manual decision window while the ball is held at the end of play.
 const settled=p.carrier&&!p.throw&&!p.tag&&!p.air&&p.runners.every(r=>r.out||r.scored||(!r.retouch&&R.onBase(r,r.target)));
 if(settled){p.doneSince??=clock;const delay=humanField()||humanRun()?1.85:.43;if(clock-p.doneSince>=delay)finishPlay();}
 else p.doneSince=null;
}
function listRun(key){
 const p=g?.play;if(!p||!humanRun())return [];
 const rs=p.runners.filter(r=>!r.out&&!r.scored);
 if(key==='tag')return p.caught&&p.firstTouch!==null?rs.filter(r=>r.origin>0&&r.target===r.origin&&!r.tagRequested):[];
 if(key==='back'||key[0]==='r')return rs.filter(r=>r.origin>0&&(key==='back'||r.origin===+key[1])&&R.forceBase(p,r)===null&&!r.scored&&(r.target!==r.origin||r.tagRequested));
 if(p.caught||p.air)return [];
 const canAdvance=r=>{
  const current=r.target;
  const next=current+1;
  return next<=4&&!rs.some(a=>a!==r&&a.origin>r.origin&&a.target===next);
 };
 if(key==='all'){
  const moving=[];for(const r of [...rs].reverse()){const next=r.target+1;if(next<=4&&!rs.some(a=>a.origin>r.origin&&a.target===next&&!moving.includes(a)))moving.push(r);}
  return moving;
 }
 if(key==='b')return rs.filter(r=>r.origin===0&&r.last>=1&&canAdvance(r));
 return rs.filter(r=>r.origin>0&&r.last===+key&&R.onBase(r,+key)&&r.target===r.last&&canAdvance(r));
}
function run(key){
 const p=g?.play,rs=listRun(key);if(!p||!rs.length)return;
 for(const r of rs){
  if(key==='tag'){r.tagRequested=true;R.request(r,r.retouch?r.origin:r.origin+1);}
  else if(key==='back'||key[0]==='r'){r.tagRequested=false;R.request(r,r.origin);}
  else if(!p.runners.some(a=>a!==r&&!a.out&&!a.scored&&a.origin>r.origin&&a.target===r.target+1))R.request(r,r.target+1);
 }
 p.doneSince=null;
 if(key==='tag')say('タッチアップ！ 元の塁に触れてから進塁。');
 else if(key==='back'||key[0]==='r')say('元の塁へ戻ります。');
 else say('次の塁へ！');refresh();
}
function force(out){
 if(!g||g.phase==='end')return;
 g.practice=true;
 if(out){g.outs=Math.min(3,g.outs+1);afterPlate('練習：強制アウト。');}
 else {g.play=null;g.pitch=null;say('練習：強制攻守交代。',true);wait('change',.45);}
}
function countView(id,label,n,max){const e=$(id);e.setAttribute('aria-label',label+' '+n);e.innerHTML=label+' <b aria-hidden="true">'+'●'.repeat(Math.min(n,max))+'○'.repeat(Math.max(0,max-n))+'</b>';}
function refresh(){
 if(!g)return;
 const p=g.play,n=g.outs+(p?.outs.length??0),pitching=g.phase==='pitch',readyNow=g.phase==='ready',live=g.phase==='live';
 const key=[g.online?nm.side:null,g.inning,g.half,g.phase,g.practice,g.score,g.frames[0],g.frames[1]].join('|');
 if(key!==layoutKey){
  layoutKey=key;
  $('half').textContent=g.inning+'回'+(topHalf()?'表':'裏')+' ｜ '+(g.duel?team(attackSide())+'の攻撃':uiBat()?'あなたの攻撃':'あなたの守備');
  let h='<table><thead><tr><th scope="col">チーム</th>';
  for(let i=1;i<=g.limit;i++)h+='<th scope="col">'+i+'</th>';
  h+='<th scope="col">計</th></tr></thead><tbody>';
  for(let j=0;j<2;j++){h+='<tr><th scope="row">'+team(j)+'</th>';for(let i=0;i<g.limit;i++){const current=i===g.inning-1&&(j===attackSide());h+='<td'+(current?' class="active"':'')+'>'+(g.frames[j][i]??'–')+'</td>';}h+='<td><strong>'+g.score[j]+'</strong></td></tr>';}
  $('scoreboard').innerHTML=h+'</tbody></table>';
 }
 $('game').classList.toggle('online',!!g.online);$('game').classList.toggle('is-fielding',!!g.online&&uiPitch());
 $('room-live').hidden=!g.online;
 if(g.online){
  const result=$('result');result.hidden=g.phase!=='end';
  if(!result.hidden){const w=g.outcome;result.textContent='オンライン対戦 ｜ '+team(0)+' '+g.score[0]+' − '+g.score[1]+' '+team(1)+' ｜ '+(w==='away'?team(0)+'の勝ち！':w==='home'?team(1)+'の勝ち！':'引き分け');}
  $('room-rematch').hidden=g.phase!=='end';$('room-rematch').disabled=!link?.connected||nm.replay[nm.side];
 }
 $('role').textContent=(g.practice?'練習 ｜ ':'')+(g.duel?team(attackSide())+' 攻撃 ／ '+team(1-attackSide())+' 守備':uiBat()?'攻撃':'守備');
 $('batter').textContent='打者：'+(g.batter?.player.name??'');
 $('compact-score').hidden=!g.duel;
 if(g.duel)$('compact-score').textContent=g.inning+'回'+(topHalf()?'表':'裏')+' ｜ A '+g.score[0]+' − '+g.score[1]+' B';
 countView('balls','B',g.count.balls,3);countView('strikes','S',g.count.strikes,2);countView('outs','O',n,3);
 $('pitch-panel').hidden=live||g.phase==='end'||(g.phase==='pause'&&g.advance!=='pitch');
 $('pitch-title').textContent=g.duel?'打撃タイミング':uiBat()?'打撃':'投球コース';
 $('pitch-hint').textContent=uiBat()?'球がミート線に来たら「打つ」':'四角の中がストライクゾーン';
 $('pitch-center').hidden=g.duel||uiBat();$('pitch-center').disabled=!readyNow||!!g.online&&!usable();
 $('swing').hidden=g.duel||!uiBat();$('swing').disabled=!pitching||g.pitch?.swing!==null||!!g.online&&(!usable()||link.now()<g.pitch.netAt||nm.swingSent===g.pitch.id);
 const cpuAim=!g.duel&&uiPitch()&&readyNow&&(!g.online||usable());
 $('aim').classList.toggle('ready',cpuAim);$('aim').tabIndex=cpuAim?0:-1;$('aim').setAttribute('aria-disabled',String(!cpuAim));
 $('running').hidden=g.duel||!live||!uiBat()||!humanRun();
 for(const e of document.querySelectorAll('[data-run]'))e.disabled=!live||!listRun(e.dataset.run).length||!!g.online&&(!usable()||!uiBat());
 $('defense').hidden=g.duel||!live||!uiPitch()||!humanField();
 for(const e of document.querySelectorAll('[data-throw],[data-base]'))e.disabled=!live||!humanField()||!p?.carrier||!!p.tag||!!g.online&&(!usable()||!uiPitch());
 $('tag-ball').disabled=!!g.online&&(!usable()||!uiPitch())||!live||!humanField()||!p?.carrier?.base||!tagCandidate(p,p.carrier.base)||!!p.tag;
 $('throw-note').textContent=p?.carrier?'塁に送球。塁の近くの走者にはタッチ。':'野手がボールを追っています。';
 $('continue').hidden=g.online||g.phase!=='pause';$('continue').textContent=g.advance==='change'?'攻守交代へ':g.advance==='end'?'試合結果へ':g.advance==='plate'?'次の打者へ':'次の投球へ';
 $('force-out').disabled=$('force-change').disabled=g.online||g.phase==='end';
 $('base-buttons').hidden=!!g.online&&!uiPitch();
 if(g.duel)refreshSeats(p,readyNow,pitching,live);
}
const seatKeys=[
 {swing:'F',center:'F',pitch:['Q','W','E','A','S','D','Z','X','C'],run:['Q','W','E','R','A','S','D','Z','X','C'],throw:['Q','W','E','R','D']},
 {swing:'H',center:'H',pitch:['U','I','O','J','K','L','M',',','.'],run:['U','I','O','P','J','K','L','M',',','.'],throw:['U','I','O','P','L']}
];
const pitches=['左上','上','右上','左','中央','右','左下','下','右下'];
const ballPitch=[{x:0,y:-.91,label:'上外',index:1},{x:-.91,y:0,label:'左外',index:3},{x:.91,y:0,label:'右外',index:5},{x:0,y:.91,label:'下外',index:7}];
const runKeys=['1','2','3','b','all','back','tag','r1','r2','r3'];
const runText=['一 → 二塁','二 → 三塁','三 → 本塁','打者の追加進塁','全員進む','全員戻る','タッチアップ','一塁へ戻る','二塁へ戻る','三塁へ戻る'];
const codeLetter=k=>k===','?'Comma':k==='.'?'Period':'Key'+k;
const seats=[];
function seatAction(side,kind,i=0){
 if(!g?.duel||g.phase==='end')return false;
 const atBat=side===attackSide();
 if(kind==='swing'&&atBat&&g.phase==='pitch'&&g.pitch.swing===null){swing();return true;}
 if(kind==='pitch'&&!atBat&&g.phase==='ready'){
  // A single action commits and throws. Nothing indicating aim is stored/rendered before release.
  const lane=[-.57,0,.57],p=ballPitch[i-9];
  pitch(p?p.x:lane[i%3],p?p.y:lane[Math.floor(i/3)]);return true;
 }
 if(g.phase!=='live'||!g.play)return false;
 if(kind==='run'&&atBat&&listRun(runKeys[i]).length){run(runKeys[i]);return true;}
 if(kind==='throw'&&!atBat&&humanField()){
  const success=i===4?startTag():sendThrow(i+1);if(success)refresh();return success;
 }
 return false;
}
function buildSeats(){
 for(let side=0;side<2;side++){
  const shell=$(side===0?'duel-a':'duel-b'), keys=seatKeys[side];
  const wrap=document.createElement('div');wrap.className='seat-controls';
  wrap.innerHTML='<div class="seat-heading"><h3></h3></div><div class="seat-attack"><button class="seat-swing primary" type="button"></button><div class="seat-basic"></div><div class="seat-utils"></div></div><div class="seat-field"><div class="seat-aim" aria-label="ストライクゾーン"></div><div class="seat-outside" aria-label="ボール球"></div><div class="seat-bases"></div></div><p class="seat-help"></p>';
  shell.append(wrap);
  function wire(node,word,key,kind,i){
   node.type='button';node.append(document.createTextNode(word));
   const kbd=document.createElement('kbd');kbd.textContent='['+key+']';kbd.setAttribute('aria-hidden','true');node.append(kbd);
   node.dataset.action=kind;node.dataset.index=i;node.setAttribute('aria-label',word+' ['+key+']');
   // Simultaneous fingers can actuate opposite panels even if the browser
   // dispatches a synthesized click for the first contact only.
   let touchAt=-Infinity;
   node.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.button===0){touchAt=performance.now();e.preventDefault();seatAction(side,kind,i);}});
   node.addEventListener('click',e=>{if(e.pointerType==='touch'||e.detail!==0&&performance.now()-touchAt<550)return;seatAction(side,kind,i);});
   return node;
  }
  const q=sel=>wrap.querySelector(sel);
  function add(parent,word,key,kind,i){const b=wire(document.createElement('button'),word,key,kind,i);parent.append(b);return b;}
  const swing=wire(q('.seat-swing'),'打つ',keys.swing,'swing',0);
  const aim=pitches.map((word,i)=>add(q('.seat-aim'),word,keys.pitch[i],'pitch',i));
  ballPitch.forEach((spot,i)=>aim.push(add(q('.seat-outside'),spot.label,'⇧'+keys.pitch[spot.index],'pitch',i+9)));
  const running=runText.map((word,i)=>add(q(i<5?'.seat-basic':'.seat-utils'),word,keys.run[i],'run',i));
  const throwing=[...names.slice(1,5),'タッチ'].map((word,i)=>add(q('.seat-bases'),word,keys.throw[i],'throw',i));
  seats.push({shell,heading:q('h3'),help:q('.seat-help'),att:q('.seat-attack'),def:q('.seat-field'),aimBox:q('.seat-aim'),outside:q('.seat-outside'),bases:q('.seat-bases'),swing,aim,running,throwing});
 }
}
function scrollGame(){
 (g?.duel&&duel.rotated?document.querySelector('#game .game-grid'):$('game')).scrollIntoView({block:'start'});
}
function syncSeats(){
 const shown=!!g?.duel;
 $('game').classList.toggle('duel',shown);
 $('game').classList.toggle('duel-facing',shown&&duel.rotated);
 $('duel-layout').hidden=!shown;
 $('rotate-duel').setAttribute('aria-pressed',String(duel.rotated));
 $('rotate-duel').textContent=duel.rotated?'横並びに戻す':'向かい合わせにする';
 for(const seat of seats)seat.shell.hidden=!shown;
 seats[1].shell.classList.toggle('rotated',duel.rotated);
}
function refreshSeats(p,readyNow,pitching,live){
 for(let side=0;side<2;side++){
  const seat=seats[side],bat=side===attackSide();
  const over=g.phase==='end';
  seat.heading.textContent=teams[side]+'（'+(side===0?'先攻':'後攻')+'）'+(over?'':'｜ '+(bat?'攻撃':'守備'));
  seat.att.hidden=over||!bat;
  seat.def.hidden=over||bat;
  seat.swing.hidden=live;
  seat.swing.disabled=!bat||!pitching||g.pitch?.swing!==null;
  for(let i=0;i<seat.running.length;i++){
   seat.running[i].hidden=!live||!humanRun();
   seat.running[i].disabled=!bat||!live||!listRun(runKeys[i]).length;
  }
  seat.aimBox.hidden=seat.outside.hidden=live;
  for(const b of seat.aim)b.disabled=bat||!readyNow;
  seat.bases.hidden=!live||!humanField();
  for(let i=0;i<seat.throwing.length;i++){
   seat.throwing[i].disabled=bat||!live||!humanField()||!p?.carrier||!!p.tag||(i===4&&(!p.carrier?.base||!tagCandidate(p,p.carrier.base)));
  }
  seat.help.textContent=over?'試合終了':bat
   ?live?(humanRun()?'塁に着いてから追加進塁。フライ捕球後はタッチアップを選べます。':'走塁は自動です。'):pitching?'金色の線に合わせて打とう。':'相手の投球を待とう。'
   :live?(humanField()?(p?.carrier?'送球する塁を選ぼう。タッチは塁の近くで。':'野手がボールを追っています。'):'送球とタッチは自動です。')
    :readyNow?'マスを押すとすぐ投球。3×3はストライク。「外」はボール球です。':'投球中';
 }
}
function duelKey(code,shift){
 if(!g?.duel)return false;
 for(let side=0;side<2;side++){
  const bat=side===attackSide(), key=seatKeys[side];
  if(bat&&g.phase==='pitch'&&codeLetter(key.swing)===code)return seatAction(side,'swing');
  if(!bat&&g.phase==='ready'){
   if(shift){const out=ballPitch.findIndex(v=>codeLetter(key.pitch[v.index])===code);if(out>=0)return seatAction(side,'pitch',out+9);continue;}
   if(codeLetter(key.center)===code)return seatAction(side,'pitch',4);
   const i=key.pitch.findIndex(k=>codeLetter(k)===code);
   if(i>=0)return seatAction(side,'pitch',i);
  }
  if(g.phase==='live'){
   const i=(bat?key.run:key.throw).findIndex(k=>codeLetter(k)===code);
   if(i>=0)return seatAction(side,bat?'run':'throw',i);
  }
 }
 return false;
}
function dot(el,p){
 if(g.online&&p&&(p.hiddenCourse||link.now()<p.netAt))p=null;
 el.hidden=!p;
 if(!p){$('aim').classList.remove('at-plate');$('timing-ball').style.left='0%';return;}
 const t=bound((clock-p.t0)/(p.plate-p.t0),0,1);
 $('aim').classList.toggle('at-plate',Math.abs(clock-p.plate)<.056);
 const meter=$('timing-ball');meter.style.left=(100*bound((clock-p.t0)/(p.plate+.20-p.t0),0,1))+'%';
 el.style.left=(50+p.x*48*t)+'%';
 el.style.top=(50+p.y*42+(t-1)*49)+'%';
 el.style.transform='translate(-50%,-50%) scale('+(.52+t*.55)+')';
}
function poly(points,fill,stroke,width=1){
 ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(a,b,ink,width){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
function circle(p,r,fill,stroke){ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2.4;ctx.stroke();}}
function arrow(a,b){
 const ang=Math.atan2(b.y-a.y,b.x-a.x),p=lerp(a,b,.29),q=lerp(a,b,.70);
 line(p,q,'#ffe075',5);poly([q,{x:q.x-15*Math.cos(ang-.48),y:q.y-15*Math.sin(ang-.48)},{x:q.x-15*Math.cos(ang+.48),y:q.y-15*Math.sin(ang+.48)}],'#ffe075');
}
const motionReduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const BLACK='#163329', BAT='#fce6ad', BALL='#fffdf1';
const BATTED={ground:{name:'ゴロ',color:'#f7da94'},line:{name:'ライナー',color:'#b5eeff'},fly:{name:'フライ',color:'#fff0b5'}};
function limb(a,b,ink,width){
 line(a,b,BLACK,width+3);line(a,b,ink,width);
}
function person(x,y,ink,moving=false,index=0,groundRing=false,type='fielder'){
 const stride=moving&&!motionReduced.matches?Math.sin(clock*20+index)*4:0;
 const head={x,y:y-25},neck={x,y:y-18},hip={x,y:y-9};
 if(groundRing){ctx.save();ctx.globalAlpha=.62;ctx.beginPath();ctx.ellipse(x,y+1,13,5,0,0,Math.PI*2);ctx.fillStyle='#102d24';ctx.fill();ctx.restore();}
 const arms=type==='batter'?[{x:x-5,y:y-16},{x:x+7,y:y-18}]:[{x:x-7,y:y-12-stride*.5},{x:x+7,y:y-12+stride*.5}];
 limb(neck,hip,ink,3.5);
 limb(hip,{x:x-6+stride,y},ink,3);limb(hip,{x:x+6-stride,y},ink,3);
 for(const hand of arms)limb({x,y:y-16},hand,ink,3);
 circle(head,5.4,ink,BLACK);
}
function drawBatter(){
 const x=295,y=449, elapsed=g.swingVisualAt==null?Infinity:clock-g.swingVisualAt;
 const active=elapsed>=0&&elapsed<.30;
 // The bat goes from behind the shoulder to across the plate, independently of the pitch decision.
 const t=active?(motionReduced.matches?.85:bound(elapsed/.22,0,1)):0;
 const u=1-Math.pow(1-t,2.3), loadAngle=2.22, finishAngle=-.88;
 const ang=mix(loadAngle,finishAngle,u);
 const grip={x:x+7+7*u,y:y-16-3*u};
 const tip={x:grip.x+32*Math.cos(ang),y:grip.y+32*Math.sin(ang)};
 if(active&&t<.95&&!motionReduced.matches){
  ctx.save();ctx.beginPath();ctx.arc(grip.x,grip.y,29,Math.min(loadAngle,ang+1.15),ang,true);
  ctx.strokeStyle='#ffe69ea6';ctx.lineWidth=4;ctx.lineCap='round';ctx.stroke();ctx.restore();
 }
 person(x,y,'#ffd76d',false,0,true,'batter');
 limb({x:x+2,y:y-16},grip,'#ffd76d',3.2);
 limb(grip,tip,BAT,5);
}
function altitude(type,t){
 if(type==='ground')return Math.max(0,Math.sin(t*Math.PI*7))*3*(1-t);
 const arc=4*t*(1-t);
 return (type==='fly'?100:27)*arc+(1-t)*6;
}
function projected(p,t){
 const b=lerp(BASE[0],p.target,t);
 return {x:b.x,y:b.y-altitude(p.type,t)*.67};
}
function dotted(point,end,color,width){
 ctx.save();ctx.beginPath();ctx.lineCap='round';ctx.lineWidth=width;
 ctx.strokeStyle=color;ctx.setLineDash([1,8]);
 for(let j=0;j<=36;j++){
  const a=point(end*j/36);
  if(j===0)ctx.moveTo(a.x,a.y);else ctx.lineTo(a.x,a.y);
 }
 ctx.stroke();ctx.restore();
}
function drawTrajectory(p){
 const spec=BATTED[p.type];
 const t=bound((clock-p.start)/(p.land-p.start),0,1),end=p.visualTraceEnd??1;
 dotted(u=>projected(p,u),end,spec.color,3.6);
 // A side view makes the arc readable even on a straight hit to centre field.
 const x=14,y=14,w=149,h=103;
 ctx.save();ctx.fillStyle='#102f26f5';ctx.strokeStyle='#cee4ceb0';ctx.lineWidth=1.5;
 ctx.beginPath();if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,11);else ctx.rect(x,y,w,h);ctx.fill();ctx.stroke();
 ctx.fillStyle='#fffdf1';ctx.font='bold 15px system-ui';ctx.fillText(spec.name+'（横から）',x+10,y+21);
 const x0=x+12,x1=x+w-12,floor=y+80;
 line({x:x0,y:floor},{x:x1,y:floor},'#68897b',1.2);
 const side=u=>({x:mix(x0,x1,u),y:floor-altitude(p.type,u)*.43-3});
 dotted(side,end,spec.color,2.8);
 circle(side(Math.min(t,end)),4.8,BALL,BLACK);
 ctx.restore();
}
function draw(){
 if(!g)return;
 ctx.fillStyle='#194d3b';ctx.fillRect(0,0,640,510);
 for(let y=0;y<510;y+=40){ctx.fillStyle=y%80===0?'#226a4b':'#1e6045';ctx.fillRect(0,y,640,40);}
 ctx.beginPath();ctx.moveTo(320,436);ctx.lineTo(19,201);ctx.quadraticCurveTo(317,-108,621,201);ctx.closePath();ctx.strokeStyle='#a0c19b';ctx.lineWidth=5;ctx.stroke();
 poly([{x:320,y:460},{x:468,y:350},{x:320,y:235},{x:172,y:350}],'#a66b43','#d9a46f',3);
 poly([{x:320,y:421},{x:410,y:351},{x:320,y:283},{x:230,y:351}],'#276849');
 circle({x:320,y:350},23,'#ae7448'); line(BASE[0],{x:626,y:197},'#fbf4d3',2.2);line(BASE[0],{x:14,y:197},'#fbf4d3',2.2);
 BASE.slice(0,4).forEach(b=>poly([{x:b.x,y:b.y-9},{x:b.x+10,y:b.y},{x:b.x,y:b.y+9},{x:b.x-10,y:b.y}],'#fff3d2','#233d30',2));
 const p=g.play, fs=p?.fielders??SPOTS.map(([x,y])=>({x,y}));
 if(p)drawTrajectory(p);
 fs.forEach((f,i)=>{
  const active=i===p?.fielder;
  person(f.x,f.y,g.duel?(topHalf()?'#ffe2b2':'#b9dcff'):humanBat()?'#b9dcff':'#9ef7d5',active&&!p.carrier&&!p.throw,i,active);
 });
 if(p){
  for(const r of p.runners){
   if(r.out||r.scored)continue;
   const f=R.forceBase(p,r);
   if(cfg.arrows&&f!==null)arrow(BASE[f-1],BASE[f]);
   const xy=runnerXY(r.p);circle(xy,10,'#ffd76d','#533b19');
   if(r.retouch){ctx.font='bold 15px system-ui';ctx.fillStyle='#fff1b8';ctx.fillText('↩',xy.x+11,xy.y);}
  }
  let ball=p.ball;
  if(!p.attempt&&!p.loose&&!p.carrier&&!p.throw){
   const t=bound((clock-p.start)/(p.land-p.start),0,1);
   ball=projected(p,t);
   if(p.air){ctx.save();ctx.globalAlpha=.48;circle(p.ball,4,BLACK);ctx.restore();}
  }
  circle(ball,5.5,BALL,BLACK);
  if(p.carrier?.base)circle(p.carrier,9,'#fff','#3373a3');
 }else{
  for(let i=1;i<=3;i++)if(g.bases[i])circle(BASE[i],10,'#ffd76d','#533b19');
  if(g.phase!=='end'&&(g.outs<3||g.swingVisualAt!==null&&clock-g.swingVisualAt<.30))drawBatter();
  if(g.pitch&&g.phase==='pitch'&&(!g.online||(!g.pitch.hiddenCourse&&link.now()>=g.pitch.netAt)))circle(lerp({x:320,y:350},BASE[0],bound((clock-g.pitch.t0)/PITCH_TIME,0,1)),5,'#fff','#49352c');
 }
 if(p&&g.swingVisualAt!==null&&clock-g.swingVisualAt<.30)drawBatter();
 dot($('pitch-dot'),g.phase==='pitch'||g.phase==='pause'&&g.advance==='pitch'?g.pitch:null);
}
function tick(t){
 if(last===null)last=t;
 if(g&&!document.hidden){
  const dt=Math.min(.10,(t-last)/1000);
  if(!g.online||link?.isHost&&usable()){
   acc+=R.playableTime(dt,g.online?g.speed:cfg.speed);
   while(acc>=STEP){sim(STEP);acc-=STEP;}
   if(g.online)publishFrame();
  }
  if(g.online&&g.phase==='pitch'&&g.pitch&&usable()){
   const c=clock;clock=g.pitch.t0+(link.now()-g.pitch.netAt)/1000*g.speed;draw();clock=c;
   if(t%45<20)refresh();
  }else{
   if(g.phase==='live'&&t%66<28)refresh();
   draw();
  }
 }else acc=0;
 last=t;requestAnimationFrame(tick);
}
$('start-form').addEventListener('submit',e=>{e.preventDefault();start();});
for(const k of ['innings','cpu','speed','field','run','arrows','assist'])$(k).addEventListener('change',()=>{
 cfg[k]=['arrows','assist'].includes(k)?$(k).checked:['innings','speed'].includes(k)?+$(k).value:$(k).value;
 if(k==='assist'&&cfg[k]&&g?.phase!=='end'&&g)g.practice=true;
 save(K,cfg);refresh();
});
$('restart').onclick=()=>{if(!g||g.phase==='end'||window.confirm('この試合を終了して、選手設定に戻りますか？'))abort();};
$('continue').onclick=advance;$('force-out').onclick=()=>force(true);$('force-change').onclick=()=>force(false);
$('pitch-center').onclick=()=>control('pitch',0,0);$('swing').onclick=()=>control('swing');$('tag-ball').onclick=()=>{if(g&&uiPitch()&&humanField())control('tag');};
$('aim').addEventListener('click',e=>{if(!g||g.duel||uiBat()||g.phase!=='ready')return;const b=$('aim').getBoundingClientRect();control('pitch',2*(e.clientX-b.left)/b.width-1,2*(e.clientY-b.top)/b.height-1);});
$('aim').addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&g&&!g.duel&&uiPitch()&&g.phase==='ready'){e.preventDefault();control('pitch',0,0);}});
document.querySelectorAll('[data-base],[data-throw]').forEach(e=>e.onclick=()=>control('throw',+(e.dataset.base||e.dataset.throw)));
document.querySelectorAll('[data-run]').forEach(e=>e.onclick=()=>control('run',e.dataset.run));
document.addEventListener('keydown',e=>{
 if(!g||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,summary,[contenteditable]')||e.defaultPrevented)return;
 if(g.duel){if(duelKey(e.code,e.shiftKey))e.preventDefault();return;}
 const k=e.key.toLowerCase();let action=null;
 if(k===' '&&uiBat()&&g.phase==='pitch')action=()=>control('swing');
 else if(k==='p'&&uiPitch()&&g.phase==='ready')action=()=>control('pitch',0,0);
 else if(g.phase==='live'&&uiPitch()&&humanField()&&/^[1234]$/.test(k))action=()=>control('throw',+k);
 else if(g.phase==='live'&&uiPitch()&&humanField()&&k==='t')action=()=>control('tag');
 else if(g.phase==='live'&&uiBat()&&humanRun()&&['1','2','3','a','b','r','q','w','e','t'].includes(k))action=()=>control('run',({a:'all',r:'back',q:'r1',w:'r2',e:'r3',t:'tag'})[k]??k);
 if(action){e.preventDefault();action();}
});
$('mode').addEventListener('change',()=>{if(link)leaveRoom();duel.mode=modeValue($('mode').value);persistDuel();setupMode();});
for(const k of ['run','field'])$('duel-'+k).addEventListener('change',()=>{duel[k]=$('duel-'+k).value;persistDuel();refresh();});
$('rotate-duel').onclick=()=>{if(g?.duel){duel.rotated=!duel.rotated;persistDuel();syncSeats();scrollGame();}};
function status(msg){$('room-status').textContent=msg;if(g?.online)$('room-live-message').textContent=msg;}
function usable(){return !!(link?.connected&&nm?.active&&nm?.transportReady);}
function readRoomTeam(){
 const players=readPlayers().map(({meet,power,run},i)=>({name:'選手'+(i+1),meet,power,run}));
 if(!players.every(R.validPlayer))return null;
 return {players,run:$('room-run').value,field:$('room-field').value};
}
function normalizedTeam(t){
 if(!t||!Array.isArray(t.players)||t.players.length!==3)return null;
 const players=t.players.map((p,i)=>p&&({name:'選手'+(i+1),meet:p.meet,power:p.power,run:p.run}));
 if(!players.every(R.validPlayer)||!['manual','auto'].includes(t.run)||!['manual','auto'].includes(t.field))return null;
 return {players,run:t.run,field:t.field};
}
function leaveRoom(){
 const old=link;link=null;nm=null;
 if(old)old.close();
 $('room-code').hidden=true;$('room-leave').hidden=true;$('room-ready').disabled=true;
 $('room-host').disabled=$('room-join').disabled=$('room-code-input').disabled=false;status('');
}
function openRoom(host){
 if(link?.connected||g)return;
 const players=readRoomTeam();
 if(!players){status('各選手の能力を1〜7にし、合計を9にしてください。');return;}
 if(!window.NakanoRoom){status('通信機能を読み込めませんでした。このページを開き直してください。');return;}
 const code=$('room-code-input').value;
 if(!host&&!/^\d{6}$/.test(code)){status('部屋番号の数字を6けた入れてください。');return;}
 if(link)leaveRoom();
 const state=nm={side:host?0:1,pitchId:0,plays:0,seq:0,seen:0,frame:0,lastFrame:0,round:0,replay:[false,false],teams:[null,null],transportReady:false,lastSig:'',logText:'',active:false};
 $('room-code').hidden=!host;$('room-leave').hidden=false;
 $('room-host').disabled=$('room-join').disabled=$('room-code-input').disabled=true;
 link=window.NakanoRoom.create({namespace:'baseball-v12',
  onStatus(msg){if(nm!==state)return;status(msg);if(!g&&host&&link?.code)$('room-code').textContent='部屋番号： '+link.code;},
  onConnected(){if(nm!==state)return;
   if(!g){$('room-ready').disabled=false;status('つながりました。「準備できた」を押してください。');}
   else if(!host){status('試合の状態を受け取っています。');}
  },
  onDisconnected({recovering=true}={}){if(nm!==state)return;
   nm.active=false;nm.transportReady=false;$('room-ready').disabled=true;
   if(g?.online){
    if(host&&g.phase==='pitch'){ready();g.note='投球中に通信が切れたため、この球は投げ直します。';say(g.note);}
    if(recovering)status('通信が切れました。つなぎ直しています…');refresh();
   }
  },
  onReady(){if(nm!==state)return;nm.transportReady=true;
   if(host){if(g){nm.active=true;status('部屋 '+link.code+' ｜ '+team(nm.side));publishFrame(true);refresh();}else maybeStart();}
   else {if(nm.teams[1])link.send({t:'team',team:nm.teams[1]});if(g?.online)refresh();}
  },
  onMessage(msg){if(nm===state)netReceive(msg);}
 });
 try{const x=host?link.host():link.join(code);Promise.resolve(x).then(()=>{if(nm===state&&host&&link?.code)$('room-code').textContent='部屋番号： '+link.code;}).catch(()=>{if(nm===state)status('接続できませんでした。「部屋から出る」からやり直してください。');});}catch{status('接続できませんでした。「部屋から出る」からやり直してください。');}
}
function onlineReady(){
 if(!link?.connected||!nm)return;
 const team=readRoomTeam();
 if(!team){status('各選手の能力を1〜7にし、合計を9にしてください。');return;}
 nm.teams[nm.side]=team;
 $('room-ready').disabled=true;status('相手の準備を待っています。');
 if(!link.isHost)link.send({t:'team',team});
 link.ready();
 if(link.isHost)maybeStart();
}
function maybeStart(){if(link?.isHost&&nm.transportReady&&nm.teams.every(Boolean)&&!g)beginNetworkGame();}
function enterOnlineView(){
 $('setup').hidden=true;$('game').hidden=false;layoutKey='';$('result').hidden=true;
 setupMode();syncSeats();status('部屋 '+link.code+' ｜ '+team(nm.side));scrollGame();
}
function beginNetworkGame(){
 const [a,b]=nm.teams;
 nm.active=true;nm.round++;nm.replay=[false,false];nm.lastSig='';nm.swingSent=null;nm.seen=0;
 const options=[{run:a.run,field:a.field},{run:b.run,field:b.field}];
 g={online:true,duel:false,rosters:[a.players,b.players],options,limit:cfg.innings,speed:cfg.speed,inning:1,half:'top',outs:0,count:{balls:0,strikes:0},bases:[null,null,null,null],score:[0,0],frames:[[0],[]],nextID:1,practice:false,phase:'ready',batter:null,outcome:null,swingVisualAt:null,log:[]};
 clock=acc=0;$('log').replaceChildren();enterOnlineView();plate();publishFrame(true);
}
function publishFrame(force=false){
 if(!g?.online||!link?.isHost||!usable())return;
 const now=Date.now(),conceal=g.phase==='pitch'&&now<g.pitch.netAt;
 const sig=[g.phase,g.half,g.inning,g.count.balls,g.count.strikes,g.outs,g.score,g.note,g.pitch?.id,g.pitch?.swing,conceal].join('|');
 if(!force&&sig===nm.lastSig&&now-nm.lastFrame<(g.phase==='live'?43:500))return;
 nm.lastSig=sig;nm.lastFrame=now;
 // Synchronize the start time, but do not send the pitch location until that time.
 const state=conceal?{...g,pitch:{id:g.pitch.id,t0:g.pitch.t0,plate:g.pitch.plate,netAt:g.pitch.netAt,swing:null,hiddenCourse:true}}:g;
 link.send({t:'frame',n:++nm.frame,round:nm.round,time:clock,state,replay:nm.replay});
}
function netReceive(msg){
 if(!msg||typeof msg!=='object')return;
 if(link.isHost){
  if(msg.t==='team'&&!g){const t=normalizedTeam(msg.team);if(t){nm.teams[1]=t;maybeStart();}}
  if(msg.t==='input')applyNet(1,msg);
  return;
 }
 if(msg.t!=='frame'||!Number.isSafeInteger(msg.n)||msg.n<=nm.frame||!Number.isSafeInteger(msg.round)||msg.round<nm.round)return;
 const v=msg.state;if(!v?.online||!Array.isArray(v.score)||v.score.length!==2||!v.count||!Array.isArray(v.log)||!Number.isFinite(msg.time))return;
 const fresh=nm.round!==msg.round||!g;
 g=v;nm.frame=msg.n;nm.round=msg.round;nm.replay=msg.replay;nm.active=true;
 if(fresh){nm.seq=0;nm.swingSent=null;nm.logText='';}
 clock=msg.time;if(fresh)enterOnlineView();
 if(!fresh)status('部屋 '+link.code+' ｜ '+team(nm.side));
 $('message').textContent=g.note||'';
 const log=g.log.join('\n');if(nm.logText!==log){nm.logText=log;$('log').replaceChildren(...g.log.map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));}
 refresh();
}
function control(type,a,b){
 if(!g)return;
 if(!g.online){({pitch:()=>pitch(a,b),swing,run:()=>run(a),throw:()=>tapThrow(a),tag:startTag})[type]?.();return;}
 if(!usable())return;
 if(type==='swing'){
  if(!uiBat()||g.phase!=='pitch'||!g.pitch||link.now()<g.pitch.netAt||nm.swingSent===g.pitch.id)return;
  nm.swingSent=g.pitch.id;
 }
 const msg={t:'input',round:nm.round,n:++nm.seq,type,a:a??null,b:b??null,phase:g.phase,inning:g.inning,half:g.half,batter:g.batter?.id??null,readyID:g.readyID,pid:g.pitch?.id??null,time:link.now()};
 if(link.isHost)applyNet(0,msg);else link.send(msg);
}
function applyNet(side,m){
 if(!g?.online||!usable()||!link.isHost||m.round!==nm.round||!Number.isSafeInteger(m.n)||m.n<1||side===1&&m.n<=nm.seen)return;
 if(side===1)nm.seen=m.n;
 if(g.phase!==m.phase||g.inning!==m.inning||g.half!==m.half||g.batter?.id!==m.batter||g.readyID!==m.readyID)return;
 const bat=side===attackSide();
 if(m.type==='pitch'&&!bat&&g.phase==='ready'&&Number.isFinite(m.a)&&Number.isFinite(m.b)&&Math.abs(m.a)<=1&&Math.abs(m.b)<=1)pitch(m.a,m.b);
 else if(m.type==='swing'&&bat&&g.phase==='pitch'){
  const p=g.pitch,now=Date.now(),elapsed=(m.time-p.netAt)/1000*g.speed;
  if(p.id!==m.pid||p.swing!==null||!Number.isFinite(m.time)||m.time>now+100||now-m.time>680||elapsed<0||elapsed>PITCH_TIME+.24)return;
  p.swing=p.t0+elapsed;g.swingVisualAt=Math.min(clock,p.swing);say('スイング！');
 } else if(m.type==='run'&&bat&&g.phase==='live'&&['1','2','3','b','all','back','tag','r1','r2','r3'].includes(m.a))run(m.a);
 else if(m.type==='throw'&&!bat&&g.phase==='live'&&[1,2,3,4].includes(m.a))tapThrow(m.a);
 else if(m.type==='tag'&&!bat&&g.phase==='live'&&humanField())startTag();
 else if(m.type==='replay'&&g.phase==='end'){
  nm.replay[side]=true;
  if(nm.replay.every(Boolean)){beginNetworkGame();return;}
  status('相手の再戦ボタンを待っています。');
 }else return;
 publishFrame(true);refresh();
}
$('room-host').onclick=()=>openRoom(true);
$('room-join').onclick=()=>openRoom(false);
$('room-code-input').addEventListener('input',e=>{e.target.value=e.target.value.normalize('NFKC').replace(/[^0-9]/g,'').slice(0,6);});
$('room-ready').onclick=onlineReady;
$('room-leave').onclick=leaveRoom;
$('room-rematch').onclick=()=>control('replay');

fillSettings();buildSeats();requestAnimationFrame(tick);
})();
