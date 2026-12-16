'use strict';
const {catalog}=TrianglePuzzle, {create,HUMAN,CPU}=TriangleDuel;
const $=s=>document.getElementById(s), board=$('board'), settings=$('settings');
const ruby=(t,r)=>'<ruby>'+t+'<rt>'+r+'</rt></ruby>';
const labels={equi:['正三角形','せいさんかくけい'],isos:['二等辺三角形','にとうへんさんかくけい'],right:['直角二等辺三角形','ちょっかくにとうへんさんかくけい'],square:['正方形','せいほうけい'],rect:['長方形','ちょうほうけい'],rhomb:['ひし形','ひしがた'],para:['平行四辺形','へいこうしへんけい'],trap:['台形','だいけい'],pent:['五角形','ごかくけい'],hex:['六角形','ろっかくけい'],regular:['正六角形','せいろっかくけい']};
const palette=[null,['赤','あか','#e45359'],['青','あお','#3986d9'],['黄','き','#f4c64e'],['緑','みどり','#49ab85'],['紫','むらさき','#9b6bd5'],['オレンジ','オレンジ','#f49851']];
const levelNames={easy:'かんたん',normal:'ふつう',hard:'むずかしい',oni:'鬼（おに）'};
const onlineMode=new URLSearchParams(location.search).get('play')==='online'||new URLSearchParams(location.hash.slice(1)).has('room');
const currentInvite=()=>new URLSearchParams(location.hash.slice(1)).get('room')||'';
let session=null, connectSerial=0, mySide=HUMAN, roomPlaying=false;
const inkBase=()=>1+mySide*3;
const onlineStatuses={connecting:'つないでいます…',waiting:'相手が部屋番号を入れるのを待っています。',approval:'たしかめ番号を相手と見くらべてね。',handshake:'相手が入りました。対戦をじゅんびしています…',playing:'対戦中',finished:'対戦が おわりました'};
const who=['あなた','◇ コンピュータ'];
const order=['rhomb','trap','equi','regular','right','square','rect','para','isos','pent','hex'];
const name=k=>ruby(...labels[k]), fmt=n=>n.toLocaleString('ja-JP');
const coords=pts=>pts.map(([x,y])=>x+','+y).join(' ');
const bounds=pts=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];};
function get(k){try{return localStorage.getItem(k);}catch{return null;}}
function set(k,v){try{localStorage.setItem(k,v);}catch{}}
set('nakanoTriangleGameMode',onlineMode?'online':'cpu');
for(const [group,key] of [['level','nakanoTriangleCpuLevel'],['opening','nakanoTriangleCpuOpening'],['boardMode','nakanoTriangleCpuBoard']]){
  for(const input of settings.elements[group])if(input.value===get(onlineMode?'online-'+key:key))input.checked=true;
}
const media=matchMedia('(prefers-reduced-motion: reduce)');
let style=get('nakanoTriangleAnimation')==='simple'?'simple':'fancy';
const models={};
let mode,level,model,game,active=1,focus=0,polys=[],markers=[],effects=[],lastPick,revision=0,recent=null,worker=null,job=null;
let ctx;
function audio(){
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A)return;
  try{ctx ||= new A();if(ctx.state!=='running')ctx.resume().catch(()=>{});}catch{}
}
function tone(p,d,t,vol,kind='sine'){
  if(!ctx||ctx.state!=='running')return;
  try{
    const now=ctx.currentTime+d,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=kind;o.frequency.value=p;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(vol,now+.014);
    g.gain.exponentialRampToValueAtTime(.0001,now+t);o.connect(g);g.connect(ctx.destination);
    o.start(now);o.stop(now+t+.015);o.onended=()=>{o.disconnect();g.disconnect();};
  }catch{}
}
function playAudio(side,n){
  const factor=side===CPU?.8:1;
  tone(290*factor,0,.065,.04);
  if(n>=10)[523,659,784,1047].forEach((p,i)=>tone(p*factor,.035+i*.067,i===3?.23:.11,.052,'triangle'));
  else if(n){const p=440*Math.pow(2,Math.min(n-1,8)/12)*factor;tone(p,.032,.13,.058,'triangle');if(n>1)tone(p*1.25,.106,.16,.045,'triangle');}
}
let seq=[], bubbleTimers=[], summaryTimers=[];
function stopOutlines(){seq.forEach(clearTimeout);seq=[];effects.forEach(e=>e.setAttribute('hidden',''));}
function stopFX(){stopOutlines();bubbleTimers.forEach(clearTimeout);summaryTimers.forEach(clearTimeout);bubbleTimers=[];summaryTimers=[];for(let i=0;i<2;i++)$('fx-'+i).replaceChildren();}
function outline(s,sample=false){
  effects.forEach((p,i)=>{p.setAttribute('points',coords(s.outline));p.setAttribute('class','marks '+(sample?i?'sample-top':'sample-back':i?'glow':'glow-back'));p.removeAttribute('hidden');});
}
function badge(side,html,large=false,bounce=false,sparks=false){
  const area=$('fx-'+side);
  area.innerHTML='<div class="badge '+(side?'cpu-badge':'human-badge')+(large?' large':'')+(bounce?' spark':'')+'"><span class="by">'+who[side]+'</span>'+html+'</div>';
  if(sparks&&!media.matches)for(let i=0;i<7;i++){
    const el=document.createElement('span');el.className='particle';el.textContent=i%2?'•':'✦';el.style.left=side?'76%':'24%';
    const a=2*Math.PI*i/7;el.style.setProperty('--dx',Math.round(70*Math.cos(a))+'px');el.style.setProperty('--dy',Math.round(48*Math.sin(a)+27)+'px');area.append(el);
  }
}
function animate(r){
  if(!r.results.length)return;
  const timing=TriangleComboSpeed.clock(), crowded=seq.length>1;
  stopOutlines();clearTimeout(bubbleTimers[r.side]);clearTimeout(summaryTimers[r.side]);
  const fancy=style==='fancy'&&!media.matches, limit=fancy?(crowded?3:6):(crowded?1:3);
  const n=r.results.length, items=n<=limit?r.results:[...r.results.slice(0,limit-1),r.results.at(-1)];
  const summary=()=>{
    if(n===1)return name(r.results[0].kind)+' ＋'+fmt(r.total)+'点';
    return (n>=10&&fancy?'✦ ':'')+'<span class="'+(fancy&&(n>=5?'rainbow':'shine'))+'">'+n+'コンボ</span> ＋'+fmt(r.total)+'点'+(fancy?'<br><span class="bonus">ボーナス ＋'+fmt(r.bonus)+'点</span>':'');
  };
  if(!fancy)badge(r.side,summary());
  items.forEach((s,i)=>{
    const show=()=>{outline(s);if(fancy)badge(r.side,name(s.kind)+' ＋'+fmt(s.earned)+'点',true,n>=2,n>=3&&i===0);};
    if(i===0)show();else seq.push(setTimeout(show,timing(130*i)));
  });
  // Cancellation only affects outlines. The newest scoring summary per side stays readable.
  const headingMs=130*items.length;
  seq.push(setTimeout(stopOutlines,timing(headingMs+78)));
  if(fancy) summaryTimers[r.side]=setTimeout(()=>badge(r.side,summary(),true,n>=2,n>=3),timing(headingMs));
  bubbleTimers[r.side]=setTimeout(()=>$('fx-'+r.side).replaceChildren(),timing(headingMs+(fancy?920:420)));
}
function chooseStyle(v){
  style=v;set('nakanoTriangleAnimation',v);stopFX();
  for(const k of ['fancy','simple'])$(k).setAttribute('aria-pressed',String(k===v));
}
function setTitle(state){
  $('setup-title').innerHTML=state==='initial'?ruby('対戦','たいせん')+'の じゅんび':ruby('次','つぎ')+'の'+ruby('対戦','たいせん')+'の じゅんび';
}
function updateStock(snap){
  const {stock}=snap;
  const base=inkBase();
  if(!stock[active]&&stock.slice(base,base+3).some(n=>n))active=[base,base+1,base+2].find(c=>stock[c]);
  for(let c=base;c<base+3;c++){
    const el=$('color-'+c);el.disabled=!stock[c]||snap.side===null||(onlineMode&&!roomPlaying);
    el.setAttribute('aria-pressed',String(c===active&&!!stock[c]));
    el.setAttribute('aria-label',palette[c][1]+' のこり '+stock[c]+' まい');
    el.querySelector('.stock-num').textContent=stock[c];
  }
  for(let s=0;s<2;s++){
    const el=$('dots-'+s);
    el.innerHTML=palette.slice(1+s*3,4+s*3).map(([label,,fill],j)=>'<span class="dot" style="background:'+fill+'" title="'+label+'：'+stock[1+s*3+j]+'枚"></span>').join('');
    el.setAttribute('aria-label',palette.slice(1+s*3,4+s*3).map(([l],i)=>l+' '+stock[1+s*3+i]+'枚').join('、'));
  }
  $('count').innerHTML='のこり '+(model.cells.length-snap.ply)+' '+ruby('枚','まい');
}
function refresh(){
  const state=game.snapshot(), [a,b]=game.stats(), gap=Math.abs(a.score-b.score);
  $('score-0').textContent=fmt(a.score);$('score-1').textContent=fmt(b.score);
  $('difference').innerHTML=ruby('得点差','とくてんさ')+' '+fmt(gap)+'点';
  const turn=$('turn-label');
  const remote=state.side!==null&&state.side!==mySide, offline=onlineMode&&!roomPlaying&&state.side!==null;
  turn.classList.toggle('thinking',remote);turn.classList.toggle('done',state.side===null);turn.classList.toggle('net-off',offline);
  turn.textContent=state.side===null?'対戦が おわりました':offline?'接続が 切れました':remote?(onlineMode?'相手の番':'◇ コンピュータの番'):'あなたの番';
  board.classList.toggle('cpu-turn',remote||offline);
  $('prompt').textContent=state.side===null?'ぜんぶのマスが うまりました。':offline?'新しい部屋をつくるか、相手に新しい番号を聞いてね。':remote?(onlineMode?'相手が おく場所を えらんでいます。':'コンピュータが おく場所を えらんでいます。'):'色を えらんで、あいているマスを タップ。';
  updateStock(state);
}
function guide(){
  $('shape-list').innerHTML=order.filter(k=>model.kinds[k]).map(k=>{
    const s=model.kinds[k],p=s.outline,[x,y,X,Y]=bounds(p),g=.13;
    return '<button class="shape" data-shape="'+k+'"><svg aria-hidden="true" viewBox="'+[x-g,y-g,X-x+g*2,Y-y+g*2].join(' ')+'"><polygon points="'+coords(p)+'" fill="#b8d4f4" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><span>'+name(k)+'</span><span class="points">'+s.n+'枚 '+s.base+'点</span></button>';
  }).join('');
}
function draw(){
  const [x,y,X,Y]=bounds(model.cells.flatMap(c=>c.p)), g=.09;
  board.setAttribute('viewBox',[x-g,y-g,X-x+g*2,Y-y+g*2].join(' '));
  board.innerHTML=model.cells.map((c,i)=>'<polygon class="cell" role="button" data-id="'+i+'" tabindex="'+(i===0?0:-1)+'" aria-label="うえから '+(c.r+1)+' だん、ひだりから '+(c.c+1)+' ばん" points="'+coords(c.p)+'"/>').join('')+
    '<polygon class="last-pick" hidden="" aria-hidden="true"/><g class="marks-cpu" aria-hidden="true"></g><polygon class="marks" hidden="" aria-hidden="true"/><polygon class="marks" hidden="" aria-hidden="true"/>';
  polys=[...board.querySelectorAll('.cell')];effects=[...board.querySelectorAll('.marks')];lastPick=board.querySelector('.last-pick');
  markers=board.querySelector('.marks-cpu');focus=0;
}
function mark(r){
  const {cell,side,color}=r,p=polys[cell],pts=model.cells[cell].p;
  p.dataset.color=color;p.dataset.owner=side;p.setAttribute('aria-disabled','true');
  p.setAttribute('aria-label',p.getAttribute('aria-label')+'、'+who[side]+'、'+palette[color][1]);
  lastPick.setAttribute('points',coords(pts));lastPick.removeAttribute('hidden');
  if(side===CPU){
    const [x,y]=pts.reduce(([a,b],[c,d])=>[a+c/3,b+d/3],[0,0]),z=mode==='right'?.073:.088;
    const d=document.createElementNS('http://www.w3.org/2000/svg','polygon');
    d.setAttribute('points',coords([[x,y-z],[x+z,y],[x,y+z],[x-z,y]]));
    d.setAttribute('class','owner-mark');markers.append(d);
  }
}
function results(){
  const {winner,delta,stats}=game.outcome();
  const other=onlineMode?'相手':'コンピュータ', order=[stats[mySide],stats[1-mySide]];
  $('result-title').textContent=winner===null?'ひきわけです！':winner===mySide?'あなたの 勝ち！':other+'の 勝ち';
  $('result-note').innerHTML=(winner!==null&&winner!==mySide?'次はどこに置くと、ちがう図形ができるかな？<br>':'')+ruby('得点差','とくてんさ')+' '+fmt(Math.abs(delta))+'点'+(onlineMode?'':' ・ '+ruby('難','むずか')+'しさ：'+levelNames[level]);
  $('result-table').innerHTML='<table><thead><tr><th scope="col">きろく</th><th scope="col">あなた</th><th scope="col">'+other+'</th></tr></thead><tbody>'+
    [['得点','とくてん','score','点'],['図形','ずけい','shapes','こ'],['最大','さいだい','maxCombo','コンボ']].map(([w,r,k,u])=>'<tr><th scope="row">'+ruby(w,r)+(k==='maxCombo'?'コンボ':'')+'</th>'+order.map(s=>'<td>'+fmt(s[k])+u+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  $('result').hidden=false;$('result-title').focus();
}
function apply(m){
  const r=game.apply(m);if(!r)return false;
  renderMove(r);return true;
}
function renderMove(r){
  mark(r);refresh();playAudio(r.side,r.results.length);
  if(r.results.length){
    recent=r;const n=r.results.length;
    $('last').innerHTML=who[r.side]+'：'+(n===1?name(r.results[0].kind):n+'コンボ')+'　＋'+fmt(r.total)+'点';
    $('history').innerHTML=r.results.map((s,i)=>'<button data-result="'+i+'">'+who[r.side]+' ／ '+name(s.kind)+'・'+s.n+'枚　＋'+fmt(s.earned)+'点</button>').join('');
    $('latest').hidden=false;animate(r);
  }
  if(r.turn===null)results();
  else if(!onlineMode&&r.turn===CPU)cpuTurn();
}
function initWorker(){
  try{
    worker=new Worker('bot-worker.js');
    worker.onmessage=({data:{token,move}})=>finishCPU(token,move);
    worker.onerror=e=>{e.preventDefault();worker?.terminate();worker=null;if(job)fallback(job.token);};
  }catch{worker=null;}
}
function cancelCPU(){
  revision++;
  if(job){clearTimeout(job.timer);clearTimeout(job.run);job=null;}
}
function cpuTurn(){
  const snap=game.snapshot(),token=++revision;
  job={snap,token,start:performance.now(),resolved:false};
  if(worker){
    try{worker.postMessage({mode,snap,level,token}); job.timer=setTimeout(()=>fallback(token),level==='oni'?630:460);return;}catch{}
  }
  job.timer=setTimeout(()=>fallback(token),26);
}
function fallback(token){
  if(job?.token!==token||job.resolved)return;
  let move;
  try{move=TriangleBot.choose(model,job.snap,level==='oni'?'hard':level);}catch{move=null;}
  finishCPU(token,move);
}
function finishCPU(token,move){
  if(job?.token!==token||job.resolved)return;
  const snap=job.snap;
  if(!game.valid(move)) move=TriangleBot.choose(model,snap,'easy');
  job.resolved=true;clearTimeout(job.timer);
  job.run=setTimeout(()=>{
    if(job?.token!==token||!game||game.turn!==CPU)return;
    job=null;apply(move);
  },Math.max(0,365-(performance.now()-job.start)));
}
function toSetup(focusLevel=false){
  cancelCPU();stopFX();$('game').hidden=true;$('setup').hidden=false;$('mode-caption').hidden=true;
  setTitle('again');
  (focusLevel?settings.querySelector('input[name=level]:checked'):settings.querySelector('button[type=submit]'))?.focus();
}
function beginPlay(){
  active=inkBase();recent=null;buildPalette();draw();guide();refresh();
  $('mode-caption').innerHTML=name(mode);$('mode-caption').hidden=false;
  $('level-caption').textContent=onlineMode?'オンライン':levelNames[level];
  $('last').textContent='ここに できた形が 出ます';
  $('latest').hidden=true;$('latest').open=false;$('history').replaceChildren();$('result').hidden=true;
  $('setup').hidden=true;$('room-wait').hidden=true;$('online-entry').hidden=true;$('game').hidden=false;
  $('color-'+active).focus({preventScroll:true});
}
settings.addEventListener('submit',e=>{
  e.preventDefault();cancelCPU();stopFX();audio();
  const form=new FormData(settings), opening=form.get('opening');
  level=form.get('level');mode=form.get('boardMode');
  const k=onlineMode?'online-':'';
  if(!onlineMode)set('nakanoTriangleCpuLevel',level);
  set(k+'nakanoTriangleCpuOpening',opening);set(k+'nakanoTriangleCpuBoard',mode);
  const first=opening==='first'?0:opening==='second'?1:Math.random()<.5?0:1;
  if(onlineMode){connectRoom('host',{mode,first});return;}
  model=models[mode] ||= catalog(mode);game=create(model,first);
  beginPlay();if(game.turn===CPU)cpuTurn();
});
function buildPalette(){
  const b=inkBase();
  $('stock').innerHTML=palette.slice(b,b+3).map(([label,reading,fill],i)=>'<button id="color-'+(b+i)+'" data-ink="'+(b+i)+'"><span class="dot" style="background:'+fill+'"></span><span>'+ruby(label,reading)+'</span><span class="stock-num"></span></button>').join('');
}
function selectColor(c){if(game&&game.turn!==null&&game.snapshot().stock[c]){active=c;updateStock(game.snapshot());}}
$('stock').onclick=e=>{const p=e.target.closest('[data-ink]');if(p)selectColor(Number(p.dataset.ink));};
function selectCell(id,keyboard=false){
  polys[focus].setAttribute('tabindex','-1');polys[focus].classList.remove('player-focus');
  focus=id;polys[id].setAttribute('tabindex','0');
  if(keyboard){polys[id].focus();polys[id].classList.add('player-focus');}
}
function humanMove(id){
  if(!game||game.turn!==mySide||$('restart-dialog').open)return;
  audio();
  if(onlineMode){if(roomPlaying)session?.play(id,active);return;}
  apply({ply:game.ply,side:HUMAN,cell:id,color:active});
}
board.onclick=e=>{const p=e.target.closest('[data-id]');if(p){const id=Number(p.dataset.id);selectCell(id);humanMove(id);}};
board.onkeydown=e=>{
  const columns=mode==='equi'?15:16,d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
  if(d){e.preventDefault();selectCell(Math.max(0,Math.min(polys.length-1,focus+d)),true);}
  if(['Enter',' '].includes(e.key)&&!e.repeat){e.preventDefault();humanMove(focus);}
};
board.addEventListener('focusout',e=>{if(!board.contains(e.relatedTarget))polys[focus]?.classList.remove('player-focus');});
document.addEventListener('keydown',e=>{if(e.target!==$('combo-speed')&&!$('game').hidden&&['1','2','3'].includes(e.key))selectColor(inkBase()+Number(e.key)-1);});
$('shape-list').onclick=e=>{const k=e.target.closest('[data-shape]')?.dataset.shape;if(k){stopOutlines();outline(model.kinds[k],true);seq.push(setTimeout(stopOutlines,1800));}};
$('history').onclick=e=>{const i=e.target.closest('[data-result]')?.dataset.result;if(i!==undefined&&recent?.results[i]){stopOutlines();outline(recent.results[i],true);seq.push(setTimeout(stopOutlines,1800));}};
$('restart').onclick=()=>{
  if(game?.turn===null||(onlineMode&&!roomPlaying)){if(onlineMode)showOnlineEntry();else toSetup();return;}
  $('restart-dialog').returnValue='no';$('restart-dialog').showModal();
};
$('restart-dialog').addEventListener('close',()=>{if($('restart-dialog').returnValue==='yes'){if(onlineMode)showOnlineEntry();else toSetup();}});
$('again').onclick=()=>onlineMode?showOnlineEntry():toSetup();$('change').onclick=()=>toSetup(true);
for(const v of ['fancy','simple'])$(v).onclick=()=>chooseStyle(v);
chooseStyle(style);
if(onlineMode)initOnline();else initWorker();
function sayNetwork(message){
  $('network-alert').textContent=message;$('network-alert').hidden=!message;
}
function showOnlineEntry(keepLink=false){
  connectSerial++;session?.close();session=null;roomPlaying=false;game=null;
  stopFX();sayNetwork('');
  $('mode-caption').hidden=true;$('game').hidden=true;$('setup').hidden=true;$('room-wait').hidden=true;$('online-entry').hidden=false;
  if(location.hash&&!keepLink)history.replaceState(null,'',location.pathname+'?play=online');
  $('invite-code').value='';
  $('admission').hidden=true;$('verify-guest').hidden=true;
  if(keepLink)fillInvite();
}
function fillInvite(){
  const roomKey=currentInvite();
  if(!roomKey||!window.TriangleOnline)return;
  const code=TriangleOnline.normalize(roomKey);
  if(code){$('invite-code').value=TriangleOnline.display(code);document.querySelector('#join-form button').focus({preventScroll:true});}
  else sayNetwork('部屋番号を読み取れませんでした。相手に6けたを教えてもらってね。');
}
function initOnline(){
  $('versus-title').innerHTML='オンライン'+ruby('対戦','たいせん');
  $('difficulty').hidden=true;$('second-label').textContent='相手から';
  $('begin').innerHTML=ruby('部屋','へや')+'をつくる';
  $('change').hidden=true;$('again').textContent='新しく対戦する';
  $('restart').textContent='対戦をおわる';
  $('restart-dialog').querySelector('h2').textContent='オンライン対戦を おわりますか？';
  $('setup').hidden=true;$('online-entry').hidden=false;
  $('host-pick').onclick=()=>{
    sayNetwork('');$('online-entry').hidden=true;$('setup').hidden=false;
    $('setup-title').innerHTML=ruby('部屋','へや')+'をつくる';
    $('begin').focus({preventScroll:true});
  };
  fillInvite();
  addEventListener('hashchange',()=>{
    if(!currentInvite())return;
    if(game?.turn!=null&&roomPlaying){
      sayNetwork('いまの対戦が終わってから、新しい部屋に入ってね。');return;
    }
    showOnlineEntry(true);
  });
  $('join-form').onsubmit=e=>{
    e.preventDefault();
    const code=window.TriangleOnline?.normalize($('invite-code').value);
    if(!code){sayNetwork('6けたの部屋番号を、もう一度たしかめてね。');return;}
    audio();connectRoom('join',{code});
  };
  $('cancel-room').onclick=()=>showOnlineEntry();
  $('copy-code').onclick=async()=>{
    try{await navigator.clipboard.writeText($('room-code').textContent);$('copy-state').textContent='コピーしました。';}
    catch{$('copy-state').textContent='画面の6けたを相手に伝えてね。';}
  };
  $('approve-peer').onclick=()=>{if(session?.accept())$('admission').hidden=true;};
  $('decline-peer').onclick=()=>{if(session?.decline())$('admission').hidden=true;};
  addEventListener('pagehide',()=>{if(session){session.close();roomPlaying=false;}});
  addEventListener('pageshow',e=>{if(e.persisted&&session)showOnlineEntry();});
}
function connectRoom(role,data){
  const token=++connectSerial;
  session?.close();session=null;roomPlaying=false;sayNetwork('');
  if(!window.TriangleOnline){sayNetwork('オンライン対戦を読み込めません。ページを開き直してね。');return;}
  $('online-entry').hidden=true;$('setup').hidden=true;$('room-wait').hidden=false;
  $('invite-box').hidden=true;$('admission').hidden=true;$('verify-guest').hidden=true;$('copy-state').textContent='';$('room-state').textContent=onlineStatuses.connecting;
  const onEvent=e=>{
    if(token!==connectSerial)return;
    if(e.type==='room'){
      $('invite-box').hidden=false;
      $('room-code').textContent=TriangleOnline.display(e.code);
    }
    if(e.type==='request'){
      $('admission').hidden=false;
      $('verify-host').hidden=!e.verification;$('verify-host-number').textContent=e.verification||'';
    }
    if(e.type==='verify'){
      $('verify-guest').hidden=!e.verification;$('verify-guest-number').textContent=e.verification||'';
    }
    if(e.type==='status'){
      if(e.status!=='approval'){
        $('admission').hidden=true;$('verify-guest').hidden=true;
      }
      $('room-state').textContent=onlineStatuses[e.status]||'接続が 切れました。';
      if(e.status==='disconnected'||e.status==='closed'){
        roomPlaying=false;$('invite-box').hidden=true;
        if(game&&game.turn!==null){refresh();if($('network-alert').hidden)sayNetwork('相手との接続が切れたため、対戦を止めました。');}
      }
    }
    if(e.type==='error'){
      sayNetwork(e.message||'接続できませんでした。部屋をつくり直すか、別の通信環境で試してね。');
      $('invite-box').hidden=true;
    }
    if(e.type==='start'){
      roomPlaying=true;mySide=e.side;mode=e.mode;game=e.game;
      model=models[mode] ||= catalog(mode);
      who[0]=mySide===0?'あなた':'相手';who[1]=mySide===1?'◇ あなた':'◇ 相手';
      $('name-0').textContent=who[0];$('name-1').textContent=who[1];
      $('other-help').textContent=mySide===1?'あなた':'相手';
      $('restart').textContent='対戦をおわる';
      beginPlay();
    }
    if(e.type==='move'&&game){renderMove(e.result);}
  };
  try{session=TriangleOnline[role]({...data,onEvent});}
  catch{onEvent({type:'error',message:'接続を始められません。ページを開き直して試してね。'});}
}
