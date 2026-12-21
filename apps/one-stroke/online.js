(function(){'use strict';
const PREFIX='nakano-one-stroke-v2-', GRACE=800;
window.StrokeNet={mount(root,hooks){
 let peer, conn, role, dead=false, match=null, offset=0, best=Infinity, pongs=0, timers=[], heart=0, seen=0, series=null;
 root.innerHTML='<h2>オンライン対戦</h2><p><label>遊び方 <select id="net-mode"><option value="race">先着クリア</option><option value="time">タイムアタック</option></select></label> <label>回戦数 <select id="net-rounds">'+Array.from({length:10},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'回戦</option>').join('')+'</select></label> <label>制限時間 <select id="net-time"><option>30</option><option selected>60</option><option>120</option></select></label> <label>難しさ <select id="net-diff"><option value="easy">やさしい</option><option value="normal">ふつう</option><option value="hard">むずかしい</option><option value="all">全部</option></select></label></p><p><button id="net-create">部屋を作る</button></p><p><label>部屋番号 <input id="net-code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6けた" style="border:2px solid #142e47;background:white;color:#142e47;width:9ch;font-size:1.2em"></label> <button id="net-join">部屋に入る</button></p><p id="net-status" aria-live="polite"></p><button id="net-start" hidden>対戦を始める</button> <button id="net-back">もどる</button>';
 const $=k=>root.querySelector('#net-'+k), status=s=>{$('status').textContent=s;};
 const later=(f,t)=>timers.push(setTimeout(()=>{if(!dead)f();},t));
 const send=m=>{try{if(conn&&conn.open)conn.send(m);}catch{}};
 function close(){dead=true;clearInterval(heart);timers.forEach(clearTimeout);try{if(conn)conn.close();if(peer)peer.destroy();}catch{}}
 function fail(s){if(dead)return;const playing=series&&!series.done;close();if(playing)hooks.end(s);else{status(s);$('start').hidden=true;}}
 function wire(c){
  conn=c;
  c.on('open',()=>{if(dead)return;seen=Date.now();clearInterval(heart);heart=setInterval(()=>{if(dead||series?.done)return;if(Date.now()-seen>8000){fail('通信が切れました。もう一度、部屋を作るか入り直してください。');return;}send({k:'keep'});},1200);status('時刻を合わせています…');if(role==='guest')[0,100,200,300].forEach(t=>later(()=>send({k:'ping',t:Date.now()}),t));});
  c.on('close',()=>fail('通信が切れました。部屋に入り直してください。'));
  c.on('error',()=>fail('通信できませんでした。もう一度お試しください。'));
  c.on('data',m=>{
   if(dead||!m||typeof m!=='object')return;seen=Date.now();if(m.k==='keep')return;
   if(role==='host'){
    if(m.k==='ping'&&Number.isFinite(m.t))send({k:'pong',t:m.t,now:Date.now()});
    if(m.k==='ready'&&!series){$('start').hidden=false;status('つながりました。「対戦を始める」を押してください。');}
    if(m.k==='clear'&&match&&m.n===match.n)accept('guest',m.id,m.path,m.elapsed);
   }else{
    if(m.k==='pong'&&Number.isFinite(m.t)&&Number.isFinite(m.now)){
     const now=Date.now(),r=now-m.t;
     if(r>=0&&r<best){best=r;offset=m.now-(m.t+now)/2;}
     if(++pongs>=3&&best<1500)send({k:'ready'});else if(pongs===4)fail('通信が不安定です。部屋に入り直してください。');
    }
    if(m.k==='start'&&(!series||!series.done&&match.done&&m.round===match.round+1&&m.rounds===series.rounds)&&Number.isInteger(m.round)&&Number.isInteger(m.rounds)&&m.round>=1&&m.round<=m.rounds&&m.rounds<=10&&(series||m.round===1)&&Number.isFinite(m.at)&&[0,30,60,120].includes(m.seconds)&&Array.isArray(m.ids)&&m.ids.length&&m.ids.length<=80&&m.ids.every(x=>Number.isInteger(x)&&x>=1&&x<=80))play(m);
    if(m.k==='end'&&match&&!match.done&&m.n===match.n&&['host','guest','tie'].includes(m.winner)&&[m.h,m.g].every(x=>Number.isInteger(x)&&x>=0&&x<=80))result(m);
   }
  });
 }
 function begin(host){
  if(peer||dead)return;
  if(!window.Peer){status('通信を読みこめませんでした。ページを開き直してください。');return;}
  const code=$('code').value;
  if(!host&&!/^\d{6}$/.test(code)){status('6けたの部屋番号を入れてください。');return;}
  role=host?'host':'guest';
  const room=host?String(100000+Math.floor(Math.random()*900000)):code;
  try{peer=host?new window.Peer(PREFIX+room):new window.Peer();}catch{fail('通信を始められませんでした。');return;}
  $('create').disabled=$('join').disabled=true;status('通信を準備しています…');
  peer.on('error',e=>fail(e.type==='peer-unavailable'?'その部屋は見つかりませんでした。番号をたしかめてください。':'通信できませんでした。いったんもどって、もう一度お試しください。'));
  peer.on('disconnected',()=>{if(!conn||!conn.open)fail('接続が切れました。もう一度お試しください。');});
  peer.on('open',()=>{if(dead)return;if(host)status('部屋番号：'+room+'　この番号を友だちに教えてください。');else wire(peer.connect(PREFIX+room,{reliable:true}));});
  if(host)peer.on('connection',c=>{if(conn||dead){c.on('open',()=>c.close());return;}wire(c);});
  else later(()=>{if(!conn||!conn.open)fail('部屋につながりませんでした。番号をたしかめてください。');},15000);
 }
 function start(){
  if(dead||series||!conn||!conn.open)return;
  const ids=Array.from(new Set(hooks.ids($('diff').value))).filter(x=>Number.isInteger(x)&&x>0&&x<=80);
  for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
  if(!ids.length)return;
  const seconds=$('mode').value==='time'?Number($('time').value):0;
  const rounds=Math.min(10,Math.max(1,Number($('rounds').value)||1));
  series={rounds,ids,seconds,host:0,guest:0,tie:0,done:false};
  nextRound(1);
 }
 function nextRound(round){
  const {rounds,ids,seconds}=series;
  const i=(round-1)%ids.length, order=ids.slice(i).concat(ids.slice(0,i));
  const m={k:'start',n:Date.now(),at:Date.now()+2300,ids:seconds?order:order.slice(0,1),seconds,round,rounds};
  send(m);play(m);
 }
 function play(m){
  if(!series)series={rounds:m.rounds,host:0,guest:0,tie:0,done:false};
  const at=m.at-(role==='guest'?offset:0);
  match={n:m.n,round:m.round,at:m.at,ids:m.ids,seconds:m.seconds,host:{count:0,time:0},guest:{count:0,time:0},done:false,pending:false};
  hooks.start({ids:m.ids.slice(),seconds:m.seconds,round:m.round,rounds:m.rounds,delay:Math.max(0,at-Date.now()),onClear(id,path){
   if(dead||!match||match.done)return;
   const elapsed=Math.max(0,Date.now()-at);
   if(role==='host')accept('host',id,path,elapsed);else send({k:'clear',n:m.n,id,path,elapsed});
  }});
  if(role==='host'&&m.seconds)later(()=>{if(match.n===m.n)finish();},Math.max(0,m.at-Date.now())+m.seconds*1000+GRACE);
 }
 function accept(who,id,path,elapsed){
  if(!match||match.done)return;
  const side=match[who],now=Date.now()-match.at;
  if(now<0||match.ids[side.count]!==id||!Array.isArray(path)||path.length>49||!path.every(Number.isInteger)||!Number.isFinite(elapsed)||elapsed<side.time||Math.abs(now-elapsed)>GRACE||(match.seconds&&elapsed>match.seconds*1000)||!hooks.verify(id,path))return;
  side.count++;side.time=elapsed;
  if(!match.seconds&&!match.pending){match.pending=true;later(finish,GRACE);}
  if(match.seconds&&match.host.count===match.ids.length&&match.guest.count===match.ids.length)finish();
 }
 function finish(){
  if(!match||match.done)return;
  const {host:h,guest:g,n}=match;
  const winner=h.count!==g.count?(h.count>g.count?'host':'guest'):h.time===g.time?'tie':h.time<g.time?'host':'guest';
  const m={k:'end',n,winner,h:h.count,g:g.count};send(m);result(m);
 }
 function result(m){
  match.done=true;
  series[m.winner]++;
  const you=series[role], other=series[role==='host'?'guest':'host'];
  const line='クリア数：あなた '+(role==='host'?m.h:m.g)+'／相手 '+(role==='host'?m.g:m.h);
  const score='回戦の結果：'+you+'勝 '+other+'敗 '+series.tie+'分';
  if(match.round===series.rounds){
   series.done=true;
   hooks.end((you===other?'引き分け！':you>other?'勝ち！':'対戦おつかれさま！')+'\u3000'+(series.rounds===1?line:score));
   return;
  }
  hooks.between(match.round+'／'+series.rounds+'回戦 おわり', (m.winner==='tie'?'引き分け':m.winner===role?'この回は勝ち！':'この回は相手の勝ち')+'\n'+line+'\n'+score+'\nまもなく次の回戦が始まります。');
  if(role==='host')later(()=>nextRound(match.round+1),2200);
 }
 $('mode').onchange=()=>{$('time').disabled=$('mode').value==='race';};$('mode').onchange();
 $('code').oninput=e=>{e.target.value=e.target.value.replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248)).replace(/\D/g,'').slice(0,6);};
 $('create').onclick=()=>begin(true);$('join').onclick=()=>begin(false);$('start').onclick=start;$('back').onclick=()=>{close();hooks.back();};return close;
}};
})();
