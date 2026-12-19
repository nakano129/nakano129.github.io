/* NAKANO LAB. Shared two-player WebRTC room transport. PeerJS provides signaling;
 * game messages are delivered only over an approved, authenticated data channel. */
(function (root) {
  'use strict';
  const randomWord = () => crypto.getRandomValues(new Uint32Array(1))[0];
  const digits = n => String(randomWord() % (10 ** n)).padStart(n, '0');
  const secret = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), n=>n.toString(16).padStart(2,'0')).join('');
  const normalized = x => String(x || '').normalize('NFKC').trim();
  const safe = fn => { try { fn(); } catch (e) { console.error('Room callback:', e); } };
  function dialog({verificationCode,accept,reject}) {
    const box=document.createElement('div'), title=document.createElement('p'), no=document.createElement('button'), yes=document.createElement('button');
    box.setAttribute('role','dialog'); box.setAttribute('aria-label','相手の確認');
    box.style.cssText='position:fixed;z-index:2147483640;inset:auto 1rem 1rem auto;background:#fff;color:#152638;border:2px solid #152638;border-radius:12px;padding:12px;max-width:calc(100vw - 2rem);box-shadow:0 4px 20px #0004;font:16px system-ui';
    title.textContent='相手の画面の確認番号が「'+verificationCode+'」なら、参加を許可してください。';
    no.type=yes.type='button';no.textContent='ことわる';yes.textContent='参加を許可';
    for(const b of [no,yes]) b.style.cssText='min-height:44px;margin-right:8px;padding:6px 12px;border:1px solid #152638;background:#fff;color:#152638;border-radius:7px';
    no.onclick=reject;yes.onclick=accept;box.append(title,no,yes);document.body.append(box);
    return ()=>box.remove();
  }
  function create(cfg = {}) {
    const namespace=String(cfg.namespace || '');
    if(!/^[a-z0-9-]{1,32}$/.test(namespace))throw new TypeError('Invalid room namespace');
    let peer=null,ch=null,pending=null,signaling=false,hostSide=false,room='',handshake=false,
      userReady=false,otherReady=false,paired=false,reconnected=false,ever=false,current=false,
      guestKey='',hostKey='',expectedGuest='',expectedHost='',tx=0,rx=0,attempt=0,epoch=0,
      ticker=0,retry=0,setupTimeout=0,waitTimeout=0,last=0,offset=0,probes=[],rtts=[],network=false;
    let phase='idle';
    const status=(s)=>safe(()=>cfg.onStatus?.(s));
    const peerId=()=> 'nakano-school-'+namespace+'-v1-'+room;
    const time=()=>Date.now();
    const verify=(key)=>/^[0-9a-f]{48}$/.test(key);
    function raw(c,data){
      if(!c?.open)return false;
      try{const encoded=JSON.stringify(data);if(encoded.length>60000)return false;const q=c.dataChannel?.bufferedAmount||0;if(q>262144 && data.t==='game')return false;c.send(encoded);return true;}catch{return false;}
    }
    function clearPending(c){
      if(!pending||pending.c!==c)return;
      clearTimeout(pending.timer); pending.unmount?.();pending=null;
    }
    function reset(silent=false,finalStatus='',drain=false) {
      const was=current;epoch++;clearInterval(ticker);clearTimeout(retry);clearTimeout(setupTimeout);clearTimeout(waitTimeout);
      ticker=retry=setupTimeout=waitTimeout=0;
      if(pending){const p=pending.c;clearPending(p);p.close();}
      const c=ch,p=peer; ch=peer=null; current=handshake=signaling=network=false;
      phase='idle'; room='';userReady=otherReady=paired=ever=reconnected=false;expectedGuest=expectedHost=guestKey=hostKey='';
      offset=0;rtts=[];probes=[]; tx=rx=attempt=0;
      const cleanup=()=>{c?.close();p?.destroy();};
      if(drain)setTimeout(cleanup,280);else cleanup();
      if(was&&!silent)safe(()=>cfg.onDisconnected?.({recovering:false}));
      if(finalStatus)status(finalStatus);
    }
    function readyCheck(){
      if(!current||!userReady||!otherReady||paired||(!hostSide&&!rtts.length))return;
      paired=true;status('ふたりの準備ができました。'); safe(()=>cfg.onReady?.({reconnecting:reconnected}));
    }
    function activate(c,afterHandshake) {
      clearTimeout(setupTimeout);clearTimeout(waitTimeout);
      reconnected=ever;ever=current=handshake=true;paired=false;otherReady=false;last=time();phase='connected';
      offset=0;probes=[];rtts=[];
      if(afterHandshake)afterHandshake();
      status(reconnected?'つなぎ直しました。':'つながりました。ふたりとも準備完了を押してください。');
      safe(()=>cfg.onConnected?.({reconnecting:reconnected}));
      raw(c,{t:'ready',v:userReady});
      if(!hostSide){pulse();const e=epoch;[160,520].forEach(ms=>setTimeout(()=>{if(epoch===e&&current&&ch===c)pulse();},ms));}
    }
    function lost(c) {
      if(ch!==c)return;
      ch=null;handshake=false;clearTimeout(waitTimeout);
      const was=current;current=paired=otherReady=false;c?.close();
      if(was){phase='recover';status('通信が切れました。つなぎ直しています。');safe(()=>cfg.onDisconnected?.({recovering:true}));}
      if(!hostSide&&phase!=='idle') {
        if(ever)scheduleRetry();
        else reset(false,'部屋につながりませんでした。部屋番号と通信をたしかめてください。');
      } else if(!ever && phase!=='idle') {phase='waiting';status('部屋番号：'+room+'。相手を待っています。');}
    }
    function pulse(){
      if(!current)return;
      const now=time();if(now-last>8500){lost(ch);return;}
      probes=probes.filter(t=>now-t<8500);probes.push(now);raw(ch,{t:'ping',at:now});
    }
    function receive(c,wire){
      if(typeof wire!=='string'||wire.length>60000)return;
      let m;try{m=JSON.parse(wire);}catch{return;}if(!m||typeof m.t!=='string')return;
      if(hostSide&&pending?.c===c&&c!==ch){
        if(m.t!=='hello'||!verify(m.key)||pending.hello)return;
        pending.hello=true;
        if(expectedGuest){
          if(m.key!==expectedGuest){reject(c,'満室です。別の部屋番号を使ってください。');return;}
          accept(c,m.key);return;
        }
        if(!/^\d{4}$/.test(m.check)){reject(c,'確認番号をたしかめてください。');return;}
        raw(c,{t:'waiting'});
        clearTimeout(pending.timer);
        pending.timer=setTimeout(()=>reject(c,'確認が間に合いませんでした。もう一度入ってください。'),45000);
        status('相手の確認番号：'+m.check+'。相手の画面と同じ番号かたしかめてください。');
        const options={verificationCode:m.check,accept:()=>accept(c,m.key),reject:()=>reject(c,'参加は許可されませんでした。')};
        if(cfg.onAdmission)safe(()=>cfg.onAdmission(options));else pending.unmount=dialog(options);
        return;
      }
      if(c!==ch)return;
      if(!handshake){
        if(hostSide)return;
        if(m.t==='accept'&&verify(m.key)){
          if(expectedHost&&m.key!==expectedHost){reset(false,'前の部屋が見つかりません。新しい部屋を作ってください。');return;}
          expectedHost=m.key;activate(c);return;
        }
        if(m.t==='reject'&&typeof m.message==='string'){reset(false,m.message.slice(0,100));return;}
        if(m.t==='retry'&&ever){lost(c);return;}
        if(m.t==='waiting'){clearTimeout(waitTimeout);waitTimeout=setTimeout(()=>lost(c),47000);}
        return;
      }
      last=time();
      if(m.t==='ping'&&Number.isFinite(m.at))raw(ch,{t:'pong',at:m.at,remote:last});
      if(m.t==='pong'&&Number.isFinite(m.at)&&Number.isFinite(m.remote)&&probes.includes(m.at)){
        probes=probes.filter(t=>t!==m.at);const rtt=Math.max(0,last-m.at);
        if(rtt<3000) {
          if(!hostSide){rtts.push({rtt,offset:m.remote-(m.at+last)/2});rtts=rtts.slice(-7);offset=rtts.reduce((a,b)=>a.rtt<=b.rtt?a:b).offset;}
          safe(()=>cfg.onPing?.({rtt,offset}));readyCheck();
        }
      }
      if(m.t==='ready'&&typeof m.v==='boolean'){otherReady=m.v;readyCheck();}
      if(m.t==='bye'){reset(false,'相手が部屋を出ました。');return;}
      if(m.t==='game'&&Number.isSafeInteger(m.n)&&m.n>rx&&m.body&&typeof m.body==='object'&&!Array.isArray(m.body)){
        rx=m.n;safe(()=>cfg.onMessage?.(m.body));
      }
    }
    function reject(c,message){
      clearPending(c);raw(c,{t:'reject',message});setTimeout(()=>c.close(),250);
      if(!expectedGuest)status('部屋番号：'+room+'。相手を待っています。');
    }
    function accept(c,key){
      if(pending?.c!==c||(!key)||(expectedGuest&&key!==expectedGuest))return;
      if(current){current=paired=otherReady=false;safe(()=>cfg.onDisconnected?.({recovering:true}));}
      if(ch&&ch!==c){const old=ch;ch=null;old.close();}
      clearPending(c);ch=c;expectedGuest=key;
      activate(c,()=>raw(c,{t:'accept',key:hostKey}));
    }
    function incoming(c){
      if(!hostSide){c.close();return;}
      c.on('data',m=>receive(c,m));
      c.on('close',()=>{clearPending(c);lost(c);});
      c.on('error',()=>{clearPending(c);lost(c);});
      if(pending&&!expectedGuest) {
        c.on('open',()=>{raw(c,{t:'reject',message:'満室です。別の部屋番号を使ってください。'});setTimeout(()=>c.close(),250);});
        return;
      }
      if(pending){c.on('open',()=>{raw(c,{t:'retry'});setTimeout(()=>c.close(),250);});return;}
      pending={c,hello:false,timer:setTimeout(()=>reject(c,'相手の応答がありませんでした。'),6500)};
    }
    function dial(){
      if(hostSide||!peer||!signaling||ch||phase==='idle')return;
      const c=peer.connect(peerId(),{reliable:true,serialization:'binary'});
      if(!c){scheduleRetry();return;}
      ch=c;phase=ever?'recover':'dial';
      const check=digits(4);
      waitTimeout=setTimeout(()=>lost(c),11000);
      c.on('open',()=>{
        if(ch!==c)return;
        if(!ever)status('確認番号：'+check+'。相手の許可を待っています。');
        raw(c,{t:'hello',key:guestKey,check});
      });
      c.on('data',m=>receive(c,m));c.on('close',()=>lost(c));c.on('error',()=>lost(c));
    }
    function scheduleRetry(){
      if(retry||phase==='idle')return;
      retry=setTimeout(()=>{
        retry=0;
        if(!peer||peer.destroyed){startPeer();return;}
        if(!signaling){if(peer.disconnected){try{peer.reconnect();}catch{}}scheduleRetry();return;}
        if(!hostSide&&!ch)dial();
      },1000+Math.floor(Math.random()*400));
    }
    function startPeer(){
      const opts={...(cfg.peerOptions||root.NAKANO_ROOM_TEST_OPTIONS||{})};
      if(!opts.config)opts.config={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
      const THIS=epoch;
      const p=hostSide?new root.Peer(peerId(),opts):new root.Peer(opts);
      peer=p;
      p.on('connection',c=>{if(peer===p)incoming(c);else c.close();});
      p.on('open',()=>{
        if(epoch!==THIS||peer!==p)return;signaling=true;network=true;
        clearTimeout(setupTimeout);setupTimeout=0;
        if(hostSide&&!current){phase=ever?'recover':'waiting';status(ever?'相手がつなぎ直すのを待っています。':'部屋番号：'+room+'。相手を待っています。');}
        if(!hostSide&&!current)dial();
      });
      p.on('disconnected',()=>{if(peer===p){signaling=false;scheduleRetry();}});
      p.on('close',()=>{if(peer===p){signaling=false;if(ever)scheduleRetry();}});
      p.on('error',e=>{
        if(peer!==p)return;
        if(e.type==='unavailable-id'&&hostSide&&!network&&attempt++<6){peer=null;p.destroy();room=digits(6);startPeer();return;}
        if(e.type==='peer-unavailable'&&!hostSide){
          if(ever){if(ch)lost(ch);else scheduleRetry();}
          else reset(false,'その部屋は見つかりません。6けたの番号をたしかめてください。');
        } else if(!current&&(e.type==='network'||e.type==='socket-error'||e.type==='socket-closed'||e.type==='server-error')) {
          if(ever){signaling=false;scheduleRetry();}
          else reset(false,'通信サービスにつながりません。通信をたしかめてください。');
        } else if(!current&&e.type==='browser-incompatible')reset(false,'このブラウザーでは対戦通信が使えません。');
      });
    }
    function begin(isH,code){
      reset(true);hostSide=isH;room=code;phase='startup';hostKey=secret();guestKey=secret();
      if(typeof root.Peer!=='function'){reset(false,'通信機能を読み込めませんでした。ページを開き直してください。');return false;}
      status(isH?'部屋を作っています。':'部屋を探しています。');
      startPeer();ticker=setInterval(()=>{
        if(current)pulse();else if(ever&&!signaling)scheduleRetry();
      },1800);
      setupTimeout=setTimeout(()=>{if(!signaling&&!ever)reset(false,'通信サービスにつながりません。通信をたしかめてください。');},11000);
      return true;
    }
    return Object.freeze({
      host(){return begin(true,digits(6));},
      join(input){const code=normalized(input);if(!/^\d{6}$/.test(code)){status('6けたの部屋番号を入力してください。');return false;}return begin(false,code);},
      ready(value=true){if(phase==='idle')return false;userReady=!!value;if(current)raw(ch,{t:'ready',v:userReady});readyCheck();return userReady;},
      send(body){return current&&body&&typeof body==='object'&&!Array.isArray(body)?raw(ch,{t:'game',n:++tx,body}):false;},
      close(){const drain=current&&raw(ch,{t:'bye'});reset(true,'',drain);},
      now(){return time()+(hostSide?0:offset);},
      get isHost(){return hostSide;},get code(){return room;},get connected(){return current;}
    });
  }
  root.NakanoRoom=Object.freeze({create});
})(window);
