(()=>{'use strict';
const E=window.MathRace,$=id=>document.getElementById(id),set=(id,s)=>{$(id).textContent=s};
const prefix='nakano-mathrace-v1-',NOW=()=>performance.timeOrigin+performance.now(),grace=1800;
const codeValue=s=>s.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/\D/g,'').slice(0,6);
const nick=(n,f)=>typeof n==='string'?n.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,16)||f:f;
const draw=()=>crypto.getRandomValues(new Uint32Array(1))[0],token=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('');
const waitView=(m,canLeave=false)=>{$('wait-result').hidden=false;set('wait-text',m);$('round-leave').hidden=!canLeave};
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
let life=0,side='',code='',peer=null,server=null,peers=new Map(),members=[],next=1,hostPhase='lobby',hostName='',myId=null,myToken='',opts={mode:'add',seconds:60},game=null,board=null,player=null,final=null,tickHandle=0,deadlineHandle=0,dialHandle=0,pingHandle=0,setupHandle=0,rosterHandle=0;
let warningTimer=0;
function clearWarning(){clearTimeout(warningTimer);warningTimer=0;$('rush-warning').hidden=true}
function showWarning(){clearWarning();$('rush-warning').hidden=false;warningTimer=setTimeout(clearWarning,2800)}
let offset=0,bestRTT=Infinity,admitted=false,finishedRound='',watch=false,online=false,localName='';
const send=(c,m)=>{try{if(c?.open){c.send(m);return true}}catch{}return false};
const broadcast=(m)=>{for(const p of members)if(p.conn)send(p.conn,m)};
const namedPlayers=()=>members.map(p=>({id:p.id,name:p.name,online:p.conn===null?p.id===myId:!!p.conn.open}));
const currentOptions=()=>({mode:$('operation').value,seconds:Number($('duration').value)});
const validOpts=(x)=>x&&Object.hasOwnProperty.call(E.modes,x.mode)&&E.durations.includes(x.seconds);
function view(id){for(const x of ['setup','lobby','round','result'])$(x).hidden=x!==id;try{window.scrollTo(0,0)}catch{}}
function failSetup(s){reset();set('setup-message',s)}
function reset(){
 clearWarning();++life;clearInterval(tickHandle);clearInterval(pingHandle);[deadlineHandle,dialHandle,setupHandle,rosterHandle].forEach(clearTimeout);tickHandle=pingHandle=deadlineHandle=dialHandle=setupHandle=rosterHandle=0;
 if(peer){const old=peer;peer=null;try{old.destroy()}catch{}}
 server=null;peers=new Map();members=[];next=1;watch=false;online=false;game=board=player=final=null;myId=null;myToken='';code='';hostPhase='lobby';side='';admitted=false;finishedRound='';offset=0;bestRTT=Infinity;
 $('create').disabled=$('join-btn').disabled=false;set('setup-message','');view('setup')
}
function roomPanel(list,o){
 if(validOpts(o))opts=o;set('room-code',code);set('count',list.filter(p=>p.online).length+' / 40');
 set('lobby-summary','｜ '+E.modes[opts.mode][0]+'・'+opts.seconds+'秒');
 $('room-options').hidden=side!=='host';$('begin').disabled=list.filter(p=>p.online).length<2;
 $('roster').replaceChildren(...list.map(p=>make('li',p.name+(p.id===myId?'（あなた）':'')+(p.online?'':'（接続待ち）'))));view('lobby')
}
function roster(){if(side!=='host'||hostPhase!=='lobby')return;opts=currentOptions();const names=namedPlayers();roomPanel(names,opts);broadcast({t:'roster',names,opts})}
function scheduleRoster(){if(rosterHandle)return;rosterHandle=setTimeout(()=>{rosterHandle=0;roster()},80)}
function cleanJoinConn(c){
 const p=peers.get(c);if(!p)return;peers.delete(c);
 if(p.conn!==c)return;
 p.conn=null;
 if(hostPhase==='lobby'){members=members.filter(x=>x!==p);scheduleRoster()}
}
function hostConn(c){
 const generation=life;
 if(peers.size>=E.LIMIT+8){c.on('open',()=>{send(c,{t:'reject',why:'部屋がいっぱいです。'});setTimeout(()=>c.close(),200)});return}
 peers.set(c,null);
 const close=()=>{if(generation!==life)return;cleanJoinConn(c);peers.delete(c)};
 const helloTimer=setTimeout(()=>{if(!peers.get(c))try{c.close()}catch{}},8000);
 function reject(why){clearTimeout(helloTimer);send(c,{t:'reject',why});setTimeout(()=>{try{c.close()}catch{}},250)}
 c.on('close',()=>{clearTimeout(helloTimer);close()});c.on('error',()=>{clearTimeout(helloTimer);close();try{c.close()}catch{}});
 c.on('data',m=>{
  if(generation!==life||!m||typeof m!=='object')return;
  let p=peers.get(c);
  if(!p){
   if(m.t!=='hello'||typeof m.key!=='string'||!/^[0-9a-f]{32}$/.test(m.key))return;
   clearTimeout(helloTimer);
   p=members.find(x=>x.key===m.key&&x.id!==myId);
   if(p&&p.conn?.open){reject('この端末はもう参加しています。');return}
   if(!p){
    if(hostPhase!=='lobby'){reject('対戦が始まりました。次の対戦まで待ってください。');return}
    if(members.length>=E.LIMIT){reject('部屋がいっぱいです（40人）。');return}
    const id=next++;p={id,key:m.key,name:nick(m.name,'プレイヤー'+id),conn:c};members.push(p);
   }else p.conn=c;
   peers.set(c,p);
   send(c,{t:'welcome',id:p.id,phase:hostPhase,clock:NOW(),opts});
   if(hostPhase==='lobby')scheduleRoster();
   else if(hostPhase==='race')send(c,{t:'round',game,watch:false});
   else if(final)send(c,final);
   return;
  }
  if(p.conn!==c)return;
  if(m.t==='ping'&&Number.isFinite(m.sent))send(c,{t:'pong',sent:m.sent,now:NOW()});
  if(m.t==='answers')saveAnswers(p,m);
 });
}
function connectPeer(id,onReady,attempt=0){
 const generation=life;let opened=false;
 try{if(!window.Peer)throw Error('missing');peer=id?new Peer(id):new Peer()}catch{failSetup('通信を始められませんでした。ページを開き直してください。');return}
 const own=peer;
 clearTimeout(setupHandle);setupHandle=setTimeout(()=>{if(life===generation&&peer===own&&!opened)failSetup('通信サービスにつながりませんでした。SafariやChromeで開き直してください。')},14000);
 if(side==='host')own.on('connection',hostConn);
 own.on('open',()=>{if(life!==generation||peer!==own)return;opened=true;clearTimeout(setupHandle);setupHandle=0;onReady()});
 own.on('disconnected',()=>{if(life===generation&&peer===own){try{own.reconnect()}catch{}}});
 own.on('error',err=>{
  if(life!==generation||peer!==own)return;
  if(!opened&&side==='host'&&err.type==='unavailable-id'&&attempt<5){own.destroy();code=String(100000+draw()%900000);connectPeer(prefix+code,onReady,attempt+1);return}
  if(!opened){failSetup('通信サービスにつながりませんでした。学校のネットワークの設定も確認してください。');return}
  if(side==='guest'&&err.type==='peer-unavailable'){
   if(!admitted)failSetup('この部屋が見つかりません。6けたの番号をたしかめてください。');
   else connectionLost();
  }
 });
}
function busy(text){$('create').disabled=$('join-btn').disabled=true;set('setup-message',text)}
$('create').onclick=()=>{
 if(side)return;side='host';watch=$('watch-only').checked;code=String(100000+draw()%900000);hostName=nick($('host-name').value,'部屋を作った人');busy('部屋を作っています…');
 connectPeer(prefix+code,()=>{if(!watch){myId=0;members.push({id:0,name:hostName,conn:null,key:null})}
 set('room-message',watch?'先生用：出題だけ行います。2人以上そろったら開始できます。':'2人以上そろったら開始できます。開始後はほかの人は入れません。');roster()});
};
$('code').oninput=()=>{$('code').value=codeValue($('code').value)};
$('join').onsubmit=e=>{
 e.preventDefault();if(side)return;code=codeValue($('code').value);if(code.length!==6){set('setup-message','部屋番号を6けた入れてください。');return}
 side='guest';localName=nick($('guest-name').value,'');myToken=token();busy('部屋につないでいます…');connectPeer(null,dial);
};
function connectPing(){if(server?.open)send(server,{t:'ping',sent:NOW()})}
function connectionLost(){
 if(side!=='guest')return;online=false;clearInterval(pingHandle);clearTimeout(setupHandle);clearTimeout(dialHandle);
 const lost=server;server=null;if(lost){try{lost.close()}catch{}}
 if(!admitted){failSetup('部屋につながりませんでした。番号やネット接続をたしかめてください。');return}
 if(hostPhase==='lobby')set('room-message','つなぎ直しています…');
 if(game&&hostPhase==='race'){set('round-note','接続が切れました。この画面のまま答えられます。');$('round-leave').hidden=false}
 if(!final)dialHandle=setTimeout(()=>{if(peer&&!peer.destroyed&&!peer.disconnected)dial();else connectionLost()},2200);
}
function dial(){
 if(side!=='guest'||server?.open)return;
 const generation=life;let c;
 try{c=peer.connect(prefix+code,{reliable:true,serialization:'json'})}catch{connectionLost();return}
 server=c;clearTimeout(setupHandle);setupHandle=setTimeout(()=>{if(life===generation&&server===c&&!online)connectionLost()},10000);
 c.on('open',()=>{if(life!==generation||server!==c)return;send(c,{t:'hello',key:myToken,name:localName})});
 const lost=()=>{if(life===generation&&server===c)connectionLost()};c.on('close',lost);c.on('error',lost);
 c.on('data',m=>{
  if(life!==generation||server!==c||!m||typeof m!=='object')return;
  if(m.t==='reject'){failSetup(String(m.why||'この部屋に入れません。'));return}
  if(m.t==='welcome'){
   clearTimeout(setupHandle);admitted=online=true;myId=m.id;
   if(!game||hostPhase==='lobby'){offset=m.clock-NOW();bestRTT=Infinity}
   set('room-message','部屋を作った人が開始するまで待ちます。');if(!game&&m.phase==='lobby')roomPanel([],m.opts);
   connectPing();clearInterval(pingHandle);pingHandle=setInterval(connectPing,4000);
   if(game&&hostPhase==='race'){set('round-note','');$('round-leave').hidden=true;}
  }else if(m.t==='pong'){
   const now=NOW(),rtt=now-m.sent;
   if((!game||hostPhase==='lobby')&&rtt>=0&&rtt<bestRTT&&Number.isFinite(m.now)){bestRTT=rtt;offset=m.now-(m.sent+now)/2}
  }else if(m.t==='roster'&&Array.isArray(m.names)){
   if(game){clearInterval(tickHandle);game=board=player=final=null;finishedRound='';bestRTT=Infinity;connectPing()}
   hostPhase='lobby';roomPanel(m.names,m.opts);
  }else if(m.t==='round'){
   if(m.game?.id===game?.id){push(true);return}
   const g=m.game;
   if(!g||!validOpts(g)||!Number.isInteger(g.seed)||!Number.isFinite(g.startAt)||typeof g.id!=='string')return;
   enterRound(g,false);
  }else if(m.t==='result'&&Array.isArray(m.rows)){
   if(game&&m.round!==game.id)return;showResult(m);
  }
 });
}
$('operation').onchange=$('duration').onchange=()=>roster();
function member(id){return members.find(x=>x.id===id)}
$('begin').onclick=()=>{
 if(side!=='host'||hostPhase!=='lobby')return;
 members=members.filter(p=>p.id===myId||p.conn?.open);if(members.length<2){roster();return}
 const o=currentOptions();if(!validOpts(o))return;
 for(const p of members){p.answers=Array(E.COUNT).fill(null);p.seq=0;p.done=false;}
 const g={...o,id:token(),seed:draw(),startAt:NOW()+3600};
 enterRound(g,watch);broadcast({t:'round',game:g});deadlineHandle=setTimeout(completeRound,Math.max(0,end()+grace-NOW()));
};
const hostNow=()=>NOW()+(side==='guest'?offset:0);
const end=()=>game.startAt+game.seconds*1000;
function enterRound(g,spectating){
 clearWarning();hostPhase='race';game=g;board=E.board(g.mode,g.seed);finishedRound='';final=null;watch=spectating;
 player=watch?null:{a:Array(E.COUNT).fill(null),i:0,seq:0,sent:0,done:false,dirty:false,rush:E.rushGuard()};
 $('race-play').hidden=true;$('wait-result').hidden=true;set('round-title',E.modes[g.mode][0]+'・'+g.seconds+'秒');set('round-note','');
 if(player){buildTable();paint();}
 view('round');clearInterval(tickHandle);tickHandle=setInterval(tick,80);tick();
}
function buildTable(){
 const t=$('board');t.replaceChildren();
 if(game.mode!=='div'){const h=t.createTHead().insertRow();h.append(make('th',E.modes[game.mode][1]),...board.cols.map(c=>make('th',c)))}
 const b=t.createTBody();
 for(let row=0;row<5;row++){
  const r=b.insertRow();if(game.mode!=='div')r.append(make('th',board.rows[row]));
  for(let j=0;j<10;j++){const d=r.insertCell();d.textContent='\u00a0';d.dataset.q=row*10+j}
 }
}
function paint(){
 if(!player)return;const i=player.i,ready=i===E.COUNT;
 $('board').querySelectorAll('td').forEach((td,j)=>{const val=player.a[j];td.textContent=val===null?'\u00a0':val;td.classList.toggle('answered',val!==null);td.classList.toggle('active',j===i);});
 set('progress',ready?player.a.filter(x=>x!==null).length+' / 50問に解答':(i+1)+' / 50 問目');$('back').disabled=i===0;$('skip').hidden=ready;$('finish').hidden=!ready;$('choices').hidden=ready;
 if(ready){set('expression','答えを出しますか？');return}
 const q=board.problems[i];set('expression',q.a+' '+E.modes[game.mode][1]+' '+q.b+' ＝ ？');
 $('choices').replaceChildren(...q.choices.map((v,j)=>{const b=make('button','');b.type='button';b.className='choice';b.append(make('kbd',j+1),make('strong',v));b.setAttribute('aria-pressed',String(player.a[i]===v));b.onclick=()=>answer(j);return b}));
}
function canAnswer(){return player&&hostPhase==='race'&&!player.done&&hostNow()>=game.startAt&&hostNow()<end()}
function answer(j){
 if(!canAnswer()||player.i===E.COUNT)return;
 const q=board.problems[player.i],choice=q.choices[j];
 if(player.rush(performance.now(),choice===q.answer))showWarning();
 player.a[player.i]=choice;player.i++;player.dirty=true;paint();push();
}
function go(delta){if(!canAnswer())return;player.i=Math.max(0,Math.min(E.COUNT,player.i+delta));paint()}
$('back').onclick=()=>go(-1);$('skip').onclick=()=>go(1);$('finish').onclick=()=>{if(canAnswer())lock();};
document.addEventListener('keydown',e=>{if(!canAnswer()||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!['1','2','3'].includes(e.key))return;e.preventDefault();answer(Number(e.key)-1)});
function lock(){
 if(!player||player.done)return;
 clearWarning();player.done=true;player.dirty=true;$('race-play').hidden=true;
 waitView('答えを送りました。結果を待っています。',side==='guest'&&!online);
 push(true);
}
function push(force=false){
 if(!player||!game||hostPhase!=='race'||(!player.dirty&&!force))return;
 const n=NOW();if(!force&&n-player.sent<750)return;
 const m={t:'answers',round:game.id,seq:++player.seq,done:player.done,a:player.a.slice()};
 const sent=side==='host'?saveAnswers(member(myId),m):send(server,m);
 if(sent){player.sent=n;player.dirty=false}
 if(!sent&&player.done)waitView('接続を待っています。届いた答えまでで集計されることがあります。',true);
}
function saveAnswers(p,m){
 if(!p||hostPhase!=='race'||m.round!==game.id||p.done||NOW()<game.startAt-200||NOW()>end()+grace||!Number.isInteger(m.seq)||m.seq<=p.seq||typeof m.done!=='boolean'||!E.validAnswers(m.a,board))return false;
 p.seq=m.seq;p.answers=m.a;p.done=m.done;
 if(members.every(s=>s.done))completeRound();
 return true;
}
function tick(){
 if(hostPhase!=='race'||!game)return;
 const now=hostNow();
 if(now<game.startAt){set('timer','開始まで '+Math.ceil((game.startAt-now)/1000));return}
 const remain=Math.max(0,end()-now);set('timer','残り '+Math.ceil(remain/1000)+' 秒');
 if(watch){set('round-note',members.filter(p=>p.done).length+' / '+members.length+'人が提出');waitView('対戦中です。この画面を開いたままにしてください。');return}
 if(!player.done){
  if(remain){$('race-play').hidden=false;push()}
  else lock();
 }
}
function completeRound(){
 if(side!=='host'||hostPhase!=='race')return;
 clearTimeout(deadlineHandle);deadlineHandle=0;
 const result={t:'result',round:game.id,rows:E.rankRows(members,board)};
 broadcast(result);showResult(result);
}
const pct=p=>p.answered?(100*p.right/p.answered).toFixed(1).replace(/\.0$/,'')+'％':'—';
function showResult(m){
 if(finishedRound===m.round)return;
 clearWarning();finishedRound=m.round;final=m;hostPhase='result';clearInterval(tickHandle);clearTimeout(dialHandle);set('round-note','');
 const rows=m.rows,own=rows.find(p=>p.id===myId);
 set('my-result',own?'あなた：'+own.rank+'位・'+own.points+'点・正答率 '+pct(own)+(own.partial?'（届いた答えで集計）':''):'全 '+rows.length+' 人の結果');
 $('results').replaceChildren(...rows.map(p=>{
  const tr=document.createElement('tr');if(p.id===myId)tr.className='me';
  const cells=[p.rank+'位',p.name+(p.partial?' ※':''),p.points+'点',pct(p),p.answered+' / 50',p.right,p.wrong];
  tr.append(...cells.map(v=>make('td',v)));return tr;
 }));
 if(rows.some(p=>p.partial))$('results').append(makePartial());
 function makePartial(){const tr=make('tr',''),td=make('td','※ 提出が確認できなかったため、届いた答えで集計');td.colSpan=7;tr.append(td);return tr}
 const wrong=player&&board&&own&&!own.partial?board.problems.flatMap((q,i)=>player.a[i]!=null&&player.a[i]!==q.answer?[make('li',q.a+' '+E.modes[game.mode][1]+' '+q.b+' ＝ '+q.answer+'（えらんだ答え：'+player.a[i]+'）')]:[]):[];
 $('mistakes').replaceChildren(...wrong);$('review').hidden=!wrong.length;$('review').open=false;$('again').hidden=side!=='host';
 view('result');
}
$('again').onclick=()=>{
 if(side!=='host'||hostPhase!=='result')return;
 members=members.filter(p=>p.id===myId||p.conn?.open);game=board=player=final=null;finishedRound='';hostPhase='lobby';set('room-message','次の対戦を開始できます。新しく参加することもできます。');roster();
};
function leave(){if(confirm(side==='host'?'部屋を閉じますか？':'部屋を出ますか？'))reset()}
for(const id of ['leave','result-leave','round-leave'])$(id).onclick=leave;
addEventListener('pagehide',reset);
})();
