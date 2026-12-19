/* Three-seat host-authoritative room for the Western Mikawa edition. */
(() => {
  'use strict';
  const $=id=>document.getElementById(id), ui=window.NakatetsuUI;
  if(!ui?.engine||!$('room-host'))return;
  const mode=$('game-mode'), host=$('room-host'), join=$('room-join'), ready=$('room-ready'), leave=$('room-leave'),
    field=$('room-code-input'), output=$('room-code'), count=$('room-player-count'), status=$('online-status');
  const VERSION=4, prefix='kitsune-west-audio-preview-v1-', names=['青チーム','赤チーム','緑チーム'];
  const digits=v=>String(v).normalize('NFKC').replace(/\D/g,'').slice(0,6);
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const token=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),i=>i.toString(16).padStart(8,'0')).join('');
  const opts={debug:0,...(window.NAKANO_ROOM_TEST_OPTIONS||{})};
  let active=null;
  const send=(c,m)=>{try{if(c?.open){c.send({...m,v:VERSION});return true;}}catch{}return false;};
  function tell(s,msg){status.textContent=msg;if(s?.game)ui.setStatus(msg);}
  function refresh(){
    const s=active;
    for(const e of [host,join,field,count])if(e)e.disabled=!!s;
    ready.disabled=!s||!s.seatKnown||s.localReady||!!s.game;
    leave.hidden=!s;
    output.hidden=!s?.host||!s.open;
    output.textContent=output.hidden?'':s.code;
    status.querySelectorAll('.approve-seat').forEach(e=>e.remove());
  }
  function stop(s,msg=''){
    if(!s||s!==active)return;
    if(!s.host&&!s.game)send(s.conn,{t:'leave'});
    active=null;
    clearInterval(s.tick);
    if(s.peer&&!s.peer.destroyed)s.peer.destroy();
    if(s.game)ui.showSetup();
    refresh();tell(null,msg);
  }
  function gameStatus(s){
    const g=s.game;
    if(!g)return;
    tell(s,g.phase==='end'?'対戦が終わりました。':!s.synced?'通信が切れました。つなぎ直しています。':'部屋 '+s.code+' ｜ '+(g.turn===s.seat?'あなたの番':g.players[g.turn].name+'の番'));
  }
  function update(s,g){
    if(!s.game)ui.enterOnline({seat:s.seat,sendAction:a=>local(s,a),leave:()=>stop(s)});
    s.game=g;ui.setState(g);gameStatus(s);refresh();
  }
  const all=s=>s.slots.length===s.size&&s.slots.every(x=>!!x&&(x.id===0||x.conn?.open));
  const broadcast=(s,m)=>s.slots.slice(1).forEach(x=>send(x?.conn,m));
  function snapshot(s,c){
    const m={t:'state',game:s.game,synced:s.synced};
    if(c)send(c,m);else broadcast(s,m);
  }
  function action(a){
    if(!a||typeof a.type!=='string')return null;
    if(a.type==='move'&&typeof a.to==='string'&&a.to.length<=48)return {type:a.type,to:a.to};
    if(['buy','card'].includes(a.type)&&typeof a.id==='string'&&a.id.length<=64)return {type:a.type,id:a.id};
    return ['roll','end'].includes(a.type)?{type:a.type}:null;
  }
  function apply(s,id,a){
    const g=s.game,clean=action(a);
    if(!s.host||!all(s)||!s.synced||!g||g.turn!==id||g.phase==='end'||!clean)return false;
    let next;try{next=ui.engine.apply(g,clean);}catch{return false;}
    if(!next||next===g||next.serial!==g.serial+1)return false;
    update(s,next);snapshot(s);return true;
  }
  function local(s,a){
    if(s!==active||!s.synced||s.game?.turn!==s.seat)return false;
    if(s.host)return apply(s,0,a);
    if(s.pending)return false;
    const clean=action(a);
    s.pending=!!clean&&send(s.conn,{t:'action',serial:s.game.serial,action:clean});
    if(s.pending)ui.setStatus('操作を相手の端末に送っています。');
    return s.pending;
  }
  function readyCheck(s){
    if(s.game||!all(s)||!s.slots.every(x=>x.ready))return;
    const g=ui.engine.create({seed:random()||1,names:names.slice(0,s.size),playerCount:s.size});
    if(!g||g.players.length!==s.size||!ui.engine.valid(g)){
      tell(s,'対戦を始められません。ページを開き直してください。');return;
    }
    s.synced=true;update(s,g);snapshot(s);
  }
  function waitingList(s){
    refresh();
    if(s.game)return;
    const n=s.slots.filter(Boolean).length;
    tell(s,'部屋 '+s.code+' ｜ '+n+' / '+s.size+'人');
    if(s.host&&s.localReady)status.append(' ｜ ほかの人の準備を待っています。');
    for(const c of s.waiters){
      const button=document.createElement('button');button.type='button';button.className='approve-seat';
      button.textContent='参加を許可';button.addEventListener('click',()=>{
        if(!s.waiters.delete(c)||!c.open)return;
        if(s.slots.filter(Boolean).length>=s.size){send(c,{t:'full'});setTimeout(()=>c.close(),300);waitingList(s);return;}
        const idx=s.slots.findIndex((x,i)=>i>0&&!x),id=idx<0?s.slots.length:idx;
        const member={id,conn:c,key:token(),ready:false};s.slots[id]=member;
        send(c,{t:'seat',size:s.size,id,key:member.key});
        waitingList(s);
      });status.append(' ',button);
    }
  }
  function incoming(s,c){
    if(s!==active||!s.host){c.close();return;}
    let asked=false;
    const closeSoon=()=>setTimeout(()=>c.close(),300);
    c.on('data',m=>{
      if(s!==active||!m||m.v!==VERSION)return;
      const slot=s.slots.find(x=>x?.conn===c);
      if(!slot){
        if(asked||m.t!=='join')return;asked=true;
        const returning=typeof m.key==='string'&&m.key.length===32?s.slots.find(x=>x?.key===m.key):null;
        if(returning&&!returning.conn?.open){
          returning.conn=c;returning.expires=0;send(c,{t:'seat',size:s.size,id:returning.id,key:returning.key});
          if(s.game){s.synced=all(s);gameStatus(s);snapshot(s);}else {waitingList(s);readyCheck(s);}
          return;
        }
        if(s.game||s.slots.filter(Boolean).length+s.waiters.size>=s.size){send(c,{t:'full'});closeSoon();return;}
        s.waiters.add(c);send(c,{t:'pending'});waitingList(s);return;
      }
      if(m.t==='leave'&&!s.game){s.slots[slot.id]=null;c.close();waitingList(s);return;}
      if(m.t==='ready'&&!s.game){slot.ready=true;readyCheck(s);return;}
      if(m.t==='sync'&&s.game){snapshot(s,c);return;}
      if(m.t==='action'&&s.game&&(m.serial!==s.game.serial||!apply(s,slot.id,m.action)))snapshot(s,c);
    });
    c.on('close',()=>{
      if(s!==active)return;
      s.waiters.delete(c);
      const slot=s.slots.find(x=>x?.conn===c);
      if(slot){
        slot.conn=null;
        if(s.game){s.synced=false;gameStatus(s);snapshot(s);}
        else {slot.ready=false;slot.expires=Date.now()+30000;}
      }
      if(!s.game)waitingList(s);
    });
  }
  function dial(s){
    if(s!==active||s.host||s.dialing||s.conn?.open||!s.peer?.open)return;
    const c=s.peer.connect(prefix+s.code,{reliable:true});
    s.conn=c;s.dialing=Date.now();
    c.on('open',()=>{if(s!==active||s.conn!==c){c.close();return;}s.dialing=0;send(c,{t:'join',key:s.key});});
    c.on('data',m=>{
      if(s!==active||s.conn!==c||!m||m.v!==VERSION)return;
      if(m.t==='full'){stop(s,'この部屋は満室か、対戦中です。');return;}
      if(m.t==='pending'){if(!s.game){s.seatKnown=false;s.localReady=false;s.key=null;refresh();}tell(s,'部屋を作った人の許可を待っています。');return;}
      if(m.t==='seat'&&[2,3].includes(m.size)&&Number.isInteger(m.id)&&m.id>0&&m.id<m.size&&typeof m.key==='string'&&m.key.length===32){
        if(s.seatKnown&&(m.key!==s.key||m.id!==s.seat))return;
        s.size=m.size;s.seat=m.id;s.key=m.key;s.seatKnown=true;s.pending=false;
        if(!s.game)tell(s,'部屋 '+s.code+' ｜ 準備ができたら押してください。');
        refresh();if(s.localReady)send(c,{t:'ready'});return;
      }
      const g=m.game;
      if(m.t!=='state'||!s.seatKnown||g?.players?.length!==s.size||typeof m.synced!=='boolean'||!Number.isSafeInteger(g?.serial)||g.serial<(s.game?.serial??0))return;
      let valid=false;try{valid=ui.engine.valid(g);}catch{}if(!valid)return;
      s.pending=false;s.synced=m.synced;update(s,g);
    });
    const down=()=>{
      if(s!==active||s.conn!==c)return;s.conn=null;s.dialing=0;s.synced=false;s.pending=false;
      if(s.game){ui.setState(s.game);gameStatus(s);}
      else if(!s.seatKnown)tell(s,'部屋への接続を確認しています。');
    };
    c.on('close',down);c.on('error',down);
  }
  function start(isHost){
    if(active||mode.value!=='online')return;
    const code=isHost?String(random()%1000000).padStart(6,'0'):digits(field.value);
    if(code.length!==6){tell(null,'部屋番号を6けた入れてください。');return;}
    if(!window.Peer){tell(null,'通信機能を読み込めませんでした。');return;}
    const s={host:isHost,code,seat:0,seatKnown:isHost,open:false,size:count?.value==='3'?3:2,
      slots:[{id:0,ready:false}],waiters:new Set(),started:Date.now(),retries:0};
    active=s;refresh();tell(s,'接続しています。');
    function peer(){
      const p=isHost?new window.Peer(prefix+s.code,opts):new window.Peer(opts);s.peer=p;
      p.on('connection',c=>incoming(s,c));
      p.on('open',()=>{
        if(s!==active||s.peer!==p)return;s.open=true;
        if(isHost)waitingList(s);else dial(s);
      });
      p.on('error',e=>{
        if(s!==active||s.peer!==p)return;
        if(e.type==='unavailable-id'&&isHost&&!s.open&&s.retries++<5){
          p.destroy();s.code=String(random()%1000000).padStart(6,'0');peer();return;
        }
        if(e.type==='peer-unavailable'&&!isHost){s.dialing=0;s.conn?.close();s.conn=null;return;}
        if(!s.game&&!s.open)stop(s,'通信を始められませんでした。');
      });
    }
    try{peer();}catch{stop(s,'通信を始められませんでした。');return;}
    s.tick=setInterval(()=>{
      if(s!==active)return;
      if(!isHost&&!s.seatKnown&&!s.conn?.open&&Date.now()-s.started>18000){stop(s,'部屋を見つけられません。番号を確かめてください。');return;}
      if(s.peer?.disconnected&&!s.peer.destroyed){try{s.peer.reconnect();}catch{}}
      if(s.dialing&&Date.now()-s.dialing>4500){s.conn?.close();s.conn=null;s.dialing=0;}
      if(!isHost)dial(s);
      else if(!s.game){
        let changed=false;
        s.slots.forEach((slot,index)=>{if(slot?.expires&&Date.now()>=slot.expires){s.slots[index]=null;changed=true;}});
        if(changed)waitingList(s);
      }
    },1250);
  }
  host.addEventListener('click',()=>start(true));join.addEventListener('click',()=>start(false));
  leave.addEventListener('click',()=>stop(active));
  ready.addEventListener('click',()=>{
    const s=active;if(!s?.seatKnown||s.localReady)return;
    if(s.host){s.localReady=true;s.slots[0].ready=true;waitingList(s);readyCheck(s);}
    else if(send(s.conn,{t:'ready'})){s.localReady=true;refresh();tell(s,'ほかの人の準備を待っています。');}
  });
  field.addEventListener('input',()=>{field.value=digits(field.value);});
  field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();start(false);}});
  mode.addEventListener('change',()=>{if(mode.value!=='online'&&active)stop(active);});
  refresh();
})();
