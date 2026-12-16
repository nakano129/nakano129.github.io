/* Browser-direct online play. No access to cameras, microphones or storage. */
'use strict';
(function(root){
  const PROTOCOL=2, PREFIX='nakano-tri-v2-', LABEL='nakano-tri-v2';
  const alphabet='0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const normal=v=>{
    if(typeof v!=='string'||v.length>40)return null;
    const n=v.normalize('NFKC').replace(/[\s-]+/g,'');
    return /^[0-9]{6}$/.test(n)?n:null;
  };
  const display=v=>normal(v)??'';
  const validMode=v=>v==='equi'||v==='right';
  const validSide=v=>v===0||v===1;
  const safeCallback=f=>typeof f==='function'?f:()=>{};
  function randomDigits(range,width){
    const bind=2**32-(2**32%range), sample=new Uint32Array(1);
    do{root.crypto.getRandomValues(sample);}while(sample[0]>=bind);
    return String(sample[0]%range).padStart(width,'0');
  }
  function makePeerId(){
    const bytes=root.crypto.getRandomValues(new Uint8Array(20));
    return Array.from(bytes,n=>alphabet[n&31]).join('');
  }
  function invite(code,base=root.location.href){
    const c=normal(code);if(!c)return '';
    const url=new URL(base,root.location.href);
    url.hash='room='+c;return url.href;
  }
  function hash(...args){
    let h=2166136261;
    for(const c of args.join('|')){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
    return (h>>>0).toString(36);
  }
  let models={};
  function model(mode){return models[mode]||=root.TrianglePuzzle.catalog(mode);}
  function rules(mode){
    const m=model(mode);
    return hash(mode,m.cells.length,m.shapes.map(s=>s.kind+' '+s.base+' '+s.ids.join(',')).join(';'));
  }
  const errors={
    invalid:'部屋コードを確認してください。',
    config:'盤面と先攻を選び直してください。',
    unsupported:'この環境ではオンライン対戦を開けません。SafariやChromeの通常のタブでお試しください。',
    connection:'通信を始められませんでした。ネットワークを確認して、もう一度お試しください。',
    timeout:'相手につながりませんでした。同じコードで、両方が対戦ページを開いていることを確認してください。',
    expired:'部屋の待ち時間が終わりました。新しい部屋を作ってください。',
    version:'相手と同じ版で開き直してください。いったんページを再読み込みすると直る場合があります。',
    mismatch:'盤面の内容が一致しないため、対戦を終了しました。',
    occupied:'部屋が見つからないか、すでに対戦中です。部屋番号を確認してください。',
    declined:'部屋をつくった人が、今回の参加を見送りました。',
    busy:'別の人の参加を確認しています。' ,
    disconnected:'相手との通信が切れました。続ける場合は新しい部屋を作ってください。'
  };
  function session(host,opts={}){
    const broadcast=safeCallback(opts.onEvent), side=host?0:1;
    let code=null, mode=host?opts.mode:null, first=host?opts.first:null, game=null, chain=null, ruleId=null, status='connecting';
    let peer=null, conn=null, timer=null, dropTimer=null, stage='open', ended=false, waitDeadline=0, approved=false, verification=null;
    const emit=(type,args={})=>broadcast({type,...args});
    function change(s){
      if(status===s)return;
      status=s;emit('status',{status:s,code,side});
    }
    function arm(ms,reason,onTimer=fail){
      clearTimeout(timer);timer=setTimeout(()=>onTimer(reason),Math.max(0,ms));
    }
    function park(){
      if(waitDeadline<=Date.now()){fail('expired');return;}
      stage='open';approved=false;verification=null;change('waiting');
      arm(waitDeadline-Date.now(),'expired');
    }
    function returnToRoom(reason){
      if(!host||approved||!conn){fail(reason);return;}
      const c=conn;conn=null;clearTimeout(dropTimer);dropTimer=null;
      try{if(c.open)c.send({v:PROTOCOL,t:'reject',reason});}catch{}
      setTimeout(()=>{try{c.close();}catch{}},150);
      park();
    }
    function decline(){
      if(!host||ended||stage!=='approval')return false;
      returnToRoom('declined');return true;
    }
    function accept(){
      if(!host||ended||stage!=='approval'||!conn?.open)return false;
      approved=true;stage='ready';change('handshake');arm(12000,'timeout');
      ruleId=rules(mode);initialize();
      return send('config',{code,mode,first,ruleId});
    }
    function cleanup(){
      clearTimeout(timer);clearTimeout(dropTimer);dropTimer=null;
      const c=conn,p=peer;conn=null;peer=null;
      try{c?.close();}catch{}
      try{p?.destroy();}catch{}
    }
    function fail(reason){
      if(ended)return;
      // Once a game is over, closing its connection must not erase the result.
      if(status==='finished'){cleanup();return;}
      ended=true;cleanup();
      emit('error',{reason,message:errors[reason]||errors.connection,code,side});
      change('disconnected');
    }
    function close(){
      if(ended)return;
      ended=true;cleanup();change('closed');
    }
    function send(type,content={}){
      if(!conn?.open){fail('disconnected');return false;}
      try{conn.send({v:PROTOCOL,t:type,...content});return true;}
      catch{fail('connection');return false;}
    }
    function initialize(){
      game=root.TriangleDuel.create(model(mode),first);
      chain=hash(code,mode,first,ruleId);
    }
    function start(){
      stage='play';clearTimeout(timer);
      // Stop accepting offers after the two devices have authenticated the same room and rules.
      try{peer?.disconnect();}catch{}
      change('playing');
      emit('start',{mode,first,side,code,game});
    }
    function apply(move,remote){
      if(!game?.valid(move)){if(remote)fail('mismatch');return false;}
      const result=game.apply(move);
      chain=hash(chain,move.ply,move.side,move.cell,move.color,result.total);
      emit('move',{move,result,game,remote});
      if(game.turn===null){stage='finished';change('finished');}
      return true;
    }
    function receive(d){
      if(ended||stage==='finished')return;
      if(!d||typeof d!=='object'||Array.isArray(d)||d.v!==PROTOCOL){fail('version');return;}
      if(!host&&d.t==='reject'&&stage!=='play'){
        fail(['declined','busy','timeout'].includes(d.reason)?d.reason:'occupied');return;
      }
      if(stage==='hello'&&host&&d.t==='hello'&&d.code===code){
        verification=randomDigits(10000,4);stage='approval';
        if(!send('verify',{verification}))return;
        change('approval');
        arm(Math.min(45000,waitDeadline-Date.now()),'timeout',returnToRoom);
        emit('request',{code,side,verification});return;
      }
      if(stage==='verify'&&!host&&d.t==='verify'&&typeof d.verification==='string'&&/^[0-9]{4}$/.test(d.verification)){
        verification=d.verification;stage='approval';
        change('approval');arm(49000,'timeout');
        emit('verify',{code,side,verification});return;
      }
      if(stage==='approval'&&!host&&d.t==='config'&&d.code===code&&validMode(d.mode)&&validSide(d.first)){
        change('handshake');arm(12000,'timeout');
        mode=d.mode;first=d.first;ruleId=rules(mode);
        if(d.ruleId!==ruleId){fail('version');return;}
        initialize();stage='begin';send('ready',{code,chain});return;
      }
      if(stage==='ready'&&host&&d.t==='ready'&&d.code===code&&d.chain===chain){
        if(send('begin',{chain}))start();return;
      }
      if(stage==='begin'&&!host&&d.t==='begin'&&d.chain===chain){start();return;}
      if(stage==='play'&&d.t==='move'&&d.chain===chain&&d.side===1-side){
        apply({ply:d.ply,side:d.side,cell:d.cell,color:d.color},true);return;
      }
      if(host&&!approved)returnToRoom('mismatch');else fail('mismatch');
    }
    function wire(c){
      if(!c){fail('connection');return;}
      if(ended||conn||stage==='finished'||c.label!==LABEL){
        if(conn&&!ended&&c.label===LABEL)c.on('open',()=>{
          try{c.send({v:PROTOCOL,t:'reject',reason:'busy'});}catch{}
          setTimeout(()=>{try{c.close();}catch{}},150);
        });
        else try{c.close();}catch{}
        return;
      }
      conn=c;
      const endedCandidate=reason=>host&&!approved?returnToRoom(reason):fail(reason);
      change('handshake');arm(host?Math.min(18000,waitDeadline-Date.now()):18000,'timeout',endedCandidate);
      c.on('open',()=>{
        if(ended||conn!==c)return;
        change('handshake');arm(host?Math.min(12000,waitDeadline-Date.now()):12000,'timeout',endedCandidate);
        const rtc=c.peerConnection;
        const quality=()=>{
          if(conn!==c)return;
          const states=[rtc?.connectionState,rtc?.iceConnectionState];
          if(states.some(s=>s==='failed'||s==='closed')){endedCandidate('disconnected');return;}
          if(states.includes('disconnected')){
            if(dropTimer===null)dropTimer=setTimeout(()=>{dropTimer=null;endedCandidate('disconnected');},8000);
          }else if(dropTimer!==null){clearTimeout(dropTimer);dropTimer=null;}
        };
        rtc?.addEventListener('connectionstatechange',quality);
        rtc?.addEventListener('iceconnectionstatechange',quality);
        if(host)stage='hello';
        else {stage='verify';send('hello',{code});}
      });
      c.on('data',d=>{if(conn===c)receive(d);});
      c.on('close',()=>{if(conn===c)endedCandidate('disconnected');});
      c.on('error',()=>{if(conn===c)endedCandidate('connection');});
    }
    function play(cell,color){
      if(ended||stage!=='play'||game?.turn!==side)return false;
      const move={ply:game.ply,side,cell,color};
      if(!game.valid(move)||!send('move',{chain,...move}))return false;
      return apply(move,false);
    }
    setTimeout(()=>{
      if(ended)return;
      const Peer=root.Peer;
      if(typeof Peer!=='function'||!root.isSecureContext||!root.RTCPeerConnection){fail('unsupported');return;}
      if(host&&!validMode(mode)||host&&!validSide(first)){fail('config');return;}
      try{
        if(!host){code=normal(opts.code);if(!code){fail('invalid');return;}}
        // Public PeerServer handles discovery and signaling only. No bundled TURN credentials or media access.
        const options=opts.peerOptions||{secure:true,host:'0.peerjs.com',port:443,path:'/',key:'peerjs',debug:0,
          config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}],sdpSemantics:'unified-plan'}};
        function connectSignal(attempt=0){
          if(ended)return;
          if(host)code=randomDigits(1000000,6);
          const p=new Peer(PREFIX+(host?code:makePeerId()),options);
          peer=p;
          if(host)p.on('connection',c=>{if(peer===p)wire(c);});
          p.on('open',()=>{
            if(ended||peer!==p)return;
            if(host){waitDeadline=Date.now()+300000;park();emit('room',{code,side,mode,first});}
            else try{wire(p.connect(PREFIX+code,{label:LABEL,serialization:'json',reliable:true}));}catch{fail('connection');}
          });
          p.on('error',e=>{
            if(peer!==p||ended)return;
            if(host&&e?.type==='unavailable-id'&&waitDeadline===0&&attempt<6){
              peer=null;try{p.destroy();}catch{}
              setTimeout(()=>{try{connectSignal(attempt+1);}catch{fail('connection');}},70);return;
            }
            if(e?.type==='peer-unavailable'){fail('occupied');return;}
            if(e?.type==='disconnected'&&(stage==='play'||stage==='finished'))return;
            fail('connection');
          });
        }
        connectSignal();
        arm(24500,'timeout');
      }catch{fail('connection');}
    },0);
    return {close,play,accept,decline,get code(){return code;},state:()=>({status,mode,first,side,code,game,verification})};
  }
  root.TriangleOnline={host:o=>session(true,o),join:o=>session(false,o),normalize:normal,display,invite};
})(globalThis);
