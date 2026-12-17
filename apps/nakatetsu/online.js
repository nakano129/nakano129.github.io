/* 中鉄 two-player bridge. Relay only actions from the guest, not scores,
   movement, purchases, RNG, or role claims. The host is authoritative. */
(() => {
  'use strict';
  const ui=window.NakatetsuUI;
  const el=id=>document.getElementById(id);
  if(!ui?.engine||!el('room-host'))return;
  const gameMode=el('game-mode'), status=el('online-status'), hostBtn=el('room-host'), joinBtn=el('room-join'),
    readyBtn=el('room-ready'), codeIn=el('room-code-input'), codeOut=el('room-code'), leaveBtn=el('room-leave');
  const PROTOCOL=2,NAMESPACE='nakatetsu-nishimikawa-v11';
  const names=['青チーム','赤チーム'];
  const cleanCode=v=>String(v).normalize('NFKC').replace(/\D/g,'').slice(0,6);
  let session=null;
  const text=s=>{status.textContent=s;if(session?.game)ui.setStatus(s);};
  const setDisabled=(node,disabled)=>{if(node)node.disabled=!!disabled;};
  function lobby(){
    const s=session, pending=!!s?.room.code||!!s?.opening;
    setDisabled(hostBtn,pending);setDisabled(joinBtn,pending);setDisabled(codeIn,pending);
    setDisabled(readyBtn,!s?.room.connected||!s?.compat||s.ready||!!s.game);
    if(codeOut){const code=s?.isHost?s?.room.code:'';codeOut.textContent=code||'';codeOut.hidden=!code;}
    if(leaveBtn)leaveBtn.hidden=!pending;
  }
  function exit(silent=false) {
    const s=session;session=null;s?.room.close();
    if(!silent)text('');
    lobby();if(s?.game)ui.showSetup();
  }
  const validState=g=>{
    if(!g||!Array.isArray(g.players)||g.players.length!==2||![0,1].includes(g.turn)||!['roll','move','settle','end'].includes(g.phase))return false;
    return ui.engine.valid(g)&&g.players.every(p=>p&&Array.isArray(p.assets)&&Array.isArray(p.cards)&&Array.isArray(p.visits)&&Array.isArray(p.towns)&&Number.isSafeInteger(p.cash)&&typeof p.node==='string');
  };
  function renderState(s,g) {
    const initial=!s.inGame;s.game=g;
    if(initial){
      s.inGame=true;
      ui.enterOnline({seat:s.isHost?0:1,sendAction:a=>action(s,a),leave:()=>exit()});
    }
    ui.setState(g);
    const n=s.isHost?0:1;
    ui.setStatus(g.phase==='end'?'対戦が終わりました。':!s.synced?'通信が切れました。つなぎ直しています。':'部屋 '+s.room.code+' ｜ '+(g.turn===n?'あなたの番':'相手の番'));
  }
  function snapshot(s,why) {
    if(!s.isHost||!s.game||!s.compat||!s.room.connected)return false;
    return s.room.send({t:'state',v:PROTOCOL,revision:s.revision,game:s.game,why});
  }
  function validateAction(action){
    if(!action||typeof action.type!=='string')return null;
    if(action.type==='move'&&typeof action.to==='string'&&action.to.length<=48)return {type:'move',to:action.to};
    if(['buy','card'].includes(action.type)&&typeof action.id==='string'&&action.id.length<=64)return {type:action.type,id:action.id};
    if(action.type==='roll'||action.type==='end')return {type:action.type};
    return null;
  }
  function apply(s,seat,a) {
    if(!s.isHost||!s.game||!s.synced||!s.room.connected||s.game.turn!==seat||s.game.phase==='end')return false;
    const clean=validateAction(a);
    if(!clean)return false;
    let next;try{next=ui.engine.apply(s.game,clean);}catch{return false;}
    if(!next||next===s.game)return false;
    s.revision++;
    renderState(s,next);snapshot(s,'action');return true;
  }
  function action(s,a) {
    if(session!==s||!s.game||!s.synced||!s.room.connected||s.game.phase==='end')return false;
    if(s.isHost)return apply(s,0,a);
    const clean=validateAction(a);
    if(!clean||s.game.turn!==1||s.sending)return false;
    s.sending=s.room.send({t:'action',v:PROTOCOL,revision:s.revision,n:++s.serial,action:clean});
    if(s.sending)ui.setStatus('操作を相手の端末に送っています。');
    return s.sending;
  }
  function newGame(s) {
    if(!s.isHost||!s.compat||!s.transportReady||s.game)return;
    const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
    const g=ui.engine.create({seed,names});
    if(!validState(g)){text('試合を始められません。ページを開き直してください。');return;}
    s.synced=true;renderState(s,g);snapshot(s,'start');
  }
  function receive(s,m) {
    if(session!==s||!s.room.connected||!m||typeof m.t!=='string')return;
    if(m.v!==PROTOCOL){
      if(m.t==='hello'){text('ゲームの版が違います。両方のページを開き直してください。');exit(true);}
      return;
    }
    if(m.t==='hello'){
      s.compat=true;lobby();if(s.isHost&&s.game){s.synced=true;renderState(s,s.game);snapshot(s,'reconnect');}
      newGame(s);return;
    }
    if(!s.compat)return;
    if(s.isHost){
      if(m.t==='sync'){snapshot(s,'requested');return;}
      if(m.t!=='action'||!Number.isSafeInteger(m.n)||m.n<=s.remoteSerial)return;
      s.remoteSerial=m.n;
      if(m.revision!==s.revision||!apply(s,1,m.action))snapshot(s,'retry');
      return;
    }
    if(m.t==='state'&&Number.isSafeInteger(m.revision)&&m.revision>=s.revision&&validState(m.game)){
      s.revision=m.revision;s.synced=true;s.sending=false;renderState(s,m.game);
    }
  }
  function open(isHost) {
    if(session||gameMode.value!=='online')return;
    const code=cleanCode(codeIn.value);
    if(!isHost&&!/^\d{6}$/.test(code)){text('部屋番号を6けた入れてください。');return;}
    if(!window.NakanoRoom){text('通信機能を読み込めませんでした。ページを開き直してください。');return;}
    const s={isHost,compat:false,ready:false,transportReady:false,opening:true,inGame:false,
      synced:false,sending:false,revision:0,serial:0,remoteSerial:0,game:null,room:null};
    session=s;
    s.room=window.NakanoRoom.create({namespace:NAMESPACE,
      onStatus(m){
        if(session!==s)return;
        if(!s.room.code&&!s.room.connected){s.opening=false;if(!s.game){session=null;s.room.close();}}
        text(m);lobby();
      },
      onConnected(){
        if(session!==s)return;
        s.opening=false;s.compat=false;s.sending=false;s.synced=false;
        s.room.send({t:'hello',v:PROTOCOL});lobby();
      },
      onReady(){
        if(session!==s)return;
        s.transportReady=true;
        if(s.game&&s.synced){const n=s.isHost?0:1;ui.setStatus(s.game.phase==='end'?'対戦が終わりました。':'部屋 '+s.room.code+' ｜ '+(s.game.turn===n?'あなたの番':'相手の番'));}
        else newGame(s);
      },
      onDisconnected(info){
        if(session!==s)return;
        s.synced=false;s.compat=false;s.sending=false;
        if(s.game){
          renderState(s,s.game);
          ui.setStatus(info?.recovering===false?'相手が部屋を出ました。':'通信が切れました。つなぎ直しています。');
        }
        lobby();
      },
      onMessage:m=>receive(s,m)
    });
    try{isHost?s.room.host():s.room.join(code);lobby();}catch{exit(true);text('通信を始められませんでした。ページを開き直してください。');}
  }
  hostBtn.addEventListener('click',()=>open(true));joinBtn.addEventListener('click',()=>open(false));
  leaveBtn?.addEventListener('click',()=>exit());
  readyBtn.addEventListener('click',()=>{
    if(!session?.room.connected||!session.compat||session.ready)return;
    session.ready=true;session.room.ready();lobby();if(!session.game)text('相手の準備を待っています。');
  });
  codeIn.addEventListener('input',()=>{codeIn.value=cleanCode(codeIn.value);});
  codeIn.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();open(false);}});
  gameMode.addEventListener('change',()=>{if(gameMode.value!=='online'&&session)exit();});
  lobby();
})();
