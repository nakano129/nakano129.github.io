/* NAKANO LAB. Daifugo WebRTC rooms. Load ../net-common/peerjs.min.js first.
   A trusted host runs the rules and calls sendViews(seat => publicViewFor(seat)).
   Online mode does not send the host's full game state to guests. */
(function(root){
'use strict';
const PREFIX='nakano-daifugo-v1-', V=1, HANDSHAKE=11000, KEEP=1500, SILENT=11000;
const statuses={
 'opening':'通信を準備しています…', 'waiting':'友だちが入るのを待っています。', 'ready':'全員そろいました。',
 'playing':'対戦中', 'paused':'友だちの通信が切れました。対戦を止めて待っています。',
 'reconnecting':'通信が切れました。つなぎ直しています…',
 'expired':'部屋につながりませんでした。番号と通信をたしかめてください。',
 'full':'この部屋は満員です。', 'started':'この部屋では対戦が始まっています。',
 'closed':'部屋が閉じられました。', 'network':'通信を始められませんでした。開き直してお試しください。',
 'code':'6けたの部屋番号を入れてください。'
};
function fail(code){const e=new Error(statuses[code]||statuses.network);e.code=code;return e}
function token(){return Array.from(root.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')}
function code6(){const a=new Uint32Array(1),m=900000,lim=Math.floor(0x100000000/m)*m;do{root.crypto.getRandomValues(a)}while(a[0]>=lim);return String(100000+a[0]%m)}
function validToken(s){return typeof s==='string'&&/^[a-f0-9]{32}$/.test(s)}
function socket(peer,c){try{peer&&peer.destroy()}catch{}try{c&&c.close()}catch{}}
function send(c,m){try{if(c&&c.open){c.send(Object.assign({v:V},m));return true}}catch{}return false}
function valid(m){return m&&typeof m==='object'&&!Array.isArray(m)&&m.v===V&&typeof m.k==='string'}
function load(k){try{return root.sessionStorage.getItem(k)||''}catch{return ''}}
function save(k,v){try{v?root.sessionStorage.setItem(k,v):root.sessionStorage.removeItem(k)}catch{}}
function cap(x){return Number.isInteger(x)&&x>=2&&x<=4}
function total(x){return Number.isInteger(x)&&x>=1&&x<=4}
const nameOf=(v,d)=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim()).slice(0,16).join('')||d:d;
const handler=fn=>typeof fn==='function'?fn:()=>{};
function say(fn,info){setTimeout(()=>fn(info()),0)}
function makePeer(id){if(typeof root.Peer!=='function')throw fail('network');return id?new root.Peer(id):new root.Peer()}
function host(options={}){
 const count=Number(options.capacity);
 if(!cap(count))return Promise.reject(new RangeError('capacity must be 2, 3 or 4'));
 return new Promise((resolve,reject)=>{
  let code='',peer=null,opened=false,started=false,closed=false,tries=0,terminal='',timer=null;
  const seats=Array.from({length:count},()=>null), channels=new Set();
  const changed=handler(options.onChange), intent=handler(options.onIntent); 
  function connected(){return 1+seats.slice(1).filter(x=>x&&x.c&&x.c.open&&x.admitted).length}
  function info(){
   const n=connected(),ready=opened&&!closed&&n===count,paused=started&&!ready;
   const status=terminal||(closed?'closed':!opened?'opening':paused?'paused':started?'playing':ready?'ready':'waiting');
   return {role:'host',code,seat:0,capacity:count,connected:closed?0:n,ready,started,paused:!closed&&paused,status,message:statuses[status],names:[nameOf(options.name,'プレイヤー1'),...seats.slice(1).map((x,i)=>x&&x.admitted?x.name:null)]};
  }
  function notify(){say(changed,info)}
  function sendMeta(s){return send(s.c,{k:'room',capacity:count,connected:connected(),started,names:info().names})}
  function announce(){for(const s of seats.slice(1))if(s)sendMeta(s);notify()}
  function finish(reason,announceClose){
   if(closed)return;
   if(announceClose)for(const c of channels)send(c,{k:'closed'});
   closed=true;terminal=reason;clearTimeout(timer);clearInterval(watch);
   for(const s of seats)if(s)clearTimeout(s.release);
   const stop=()=>{for(const c of channels)socket(null,c);channels.clear();socket(peer);};
   if(announceClose)setTimeout(stop,120);else stop();
   notify();if(!opened)reject(fail(reason));
  }
  function detach(c,s,leave){
   channels.delete(c);
   if(!s||s.c!==c)return;
   s.c=null;s.admitted=false;
   clearTimeout(s.release);
   if(!started){
    const release=()=>{if(!s.c&&seats[s.index]===s){seats[s.index]=null;announce()}};
    if(leave)release();else s.release=setTimeout(release,13000);
   }
   if(!closed)announce();
  }
  function deny(c,why){
   send(c,{k:'denied',reason:why});
   setTimeout(()=>{channels.delete(c);socket(null,c)},140);
  }
  function wire(c){
   if(closed||channels.size>10){c.on('open',()=>socket(null,c));return;}
   channels.add(c);let s=null;let timeout=null;
   const end=(leave=false)=>{clearTimeout(timeout);detach(c,s,leave);};
   timeout=setTimeout(()=>{if(!s||!s.admitted){end();socket(null,c)}},HANDSHAKE);
   c.on('close',()=>end());c.on('error',()=>{end();socket(null,c)});
   c.on('data',m=>{
    if(closed||!channels.has(c)||!valid(m))return;
    if(!s){
     if(m.k!=='join')return;
     s=validToken(m.token)?seats.slice(1).find(x=>x&&x.token===m.token):null;
     if(!s){
      if(started){deny(c,'started');return}
      const i=seats.findIndex((x,j)=>j>0&&!x);
      if(i<0){deny(c,'full');return}
      s={index:i,name:nameOf(m.name,'プレイヤー'+(i+1)),token:token(),seq:0,c:null,seen:0,admitted:false,release:null};seats[i]=s;
     }
     clearTimeout(s.release);
     const old=s.c;s.c=c;s.admitted=false;s.seen=Date.now();
     if(old&&old!==c){channels.delete(old);socket(null,old)}
     send(c,{k:'welcome',seat:s.index,token:s.token,seq:s.seq,capacity:count,started});return;
    }
    if(s.c!==c)return;
    if(m.k==='ack'&&!s.admitted){clearTimeout(timeout);s.admitted=true;s.seen=Date.now();announce();return}
    if(!s.admitted)return;
    s.seen=Date.now();
    if(m.k==='bye'){end(true);socket(null,c);return}
    if(m.k!=='intent'||!started||!Number.isSafeInteger(m.seq)||m.seq!==s.seq+1)return;
    if(!m.action||typeof m.action!=='object'||Array.isArray(m.action))return;
    let size=0;try{size=JSON.stringify(m.action).length}catch{return}
    if(size>2048)return;
    s.seq=m.seq;if(connected()===count)intent(s.index,m.action);
   });
  }
  const watch=setInterval(()=>{
   if(closed)return;
   for(const s of seats.slice(1)){
    if(!s||!s.c||!s.admitted)continue;
    if(Date.now()-s.seen>SILENT){const c=s.c;detach(c,s,false);socket(null,c);}
    else send(s.c,{k:'ping'});
   }
   if(peer&&peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
  },KEEP);
  function boot(){
   let p;try{code=code6();p=makePeer(PREFIX+code)}catch{finish('network');return}
   peer=p;
   p.on('open',()=>{if(closed||peer!==p)return;clearTimeout(timer);if(!opened){opened=true;resolve(api)}notify()});
   p.on('connection',wire);
   p.on('close',()=>{if(peer===p&&!closed)finish('closed')});
   p.on('error',e=>{
    if(closed||peer!==p)return;
    if(!opened&&e.type==='unavailable-id'&&++tries<5){peer=null;socket(p);boot();return}
    if(!opened)finish('network');
   });
  }
  const api={info,start(){
   if(!info().ready||started)return false;
   started=true;announce();return true;
  },sendView(seat,view){
   if(closed||!started||!Number.isInteger(seat)||seat<1||seat>=count)return false;
   const s=seats[seat];return !!(s&&s.admitted&&send(s.c,{k:'view',view}));
  },sendViews(factory){
   if(typeof factory!=='function'||closed||!started)return;
   for(const s of seats.slice(1))if(s&&s.admitted&&s.c&&s.c.open)this.sendView(s.index,factory(s.index));
  },close(){finish('closed',true)}};
  timer=setTimeout(()=>{if(!opened)finish('network')},HANDSHAKE);
  boot();
 });
}
function join(options={}){
 const code=String(options.code??'').trim().replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248));
 if(!/^[0-9]{6}$/.test(code))return Promise.reject(fail('code'));
 return new Promise((resolve,reject)=>{
  const key='nakano.daifugo.seat.v1.'+code;
  let ticket=load(key),seat=null,count=0,n=0,names=[],started=false,live=false,closed=false,admitted=false,
   settled=false,peer=null,c=null,seen=0,seq=0,terminal='',connectTimer=null,retry=null,failures=0;
  const changed=handler(options.onChange), view=handler(options.onView);
  function info(){
   const ready=live&&!closed&&n===count&&count>=2,paused=started&&!ready;
   const status=terminal||(closed?'closed':!live?(settled?'reconnecting':'opening'):paused?'paused':started?'playing':ready?'ready':'waiting');
   return {role:'guest',code,seat,capacity:count,connected:live&&!closed?n:0,ready,started,paused:!closed&&paused,status,message:statuses[status],names:names.slice()};
  }
  function notify(){say(changed,info)}
  function finish(reason,forget){
   if(closed)return;
   closed=true;terminal=reason;clearTimeout(connectTimer);clearTimeout(retry);clearInterval(watch);
   const old=c,p=peer;c=null;peer=null;live=false;
   if(forget)save(key,'');
   if(reason==='closed'&&forget&&old&&old.open){send(old,{k:'bye'});setTimeout(()=>socket(p,old),100)}else socket(p,old);
   notify();if(!settled)reject(fail(reason));
  }
  function lost(p){
   if(closed||p!==peer)return;
   const old=c;peer=null;c=null;live=false;admitted=false;clearTimeout(connectTimer);
   socket(p,old);
   if(!settled){finish('expired');return}
   notify();
   failures++;
   retry=setTimeout(boot,Math.min(4000,500*failures));
  }
  function boot(){
   if(closed)return;
   let p;try{p=makePeer()}catch{if(settled){retry=setTimeout(boot,4000);return}finish('network');return}
   peer=p;connectTimer=setTimeout(()=>lost(p),HANDSHAKE);
   p.on('error',e=>{if(!settled&&e.type!=='peer-unavailable'&&p===peer){finish('network');return}lost(p)});
   p.on('close',()=>lost(p));
   p.on('open',()=>{
    if(closed||p!==peer)return;
    let d;try{d=p.connect(PREFIX+code,{reliable:true,serialization:'json'})}catch{lost(p);return}c=d;
    d.on('open',()=>{if(c===d&&!closed)send(d,{k:'join',token:validToken(ticket)?ticket:'',name:nameOf(options.name,'')})});
    d.on('close',()=>lost(p));d.on('error',()=>lost(p));
    d.on('data',m=>{
     if(closed||c!==d||!valid(m))return;
     seen=Date.now();
     if(m.k==='denied'&&!live&&['started','full'].includes(m.reason)){finish(m.reason,settled);return}
     if(m.k==='closed'&&(live||admitted)){finish('closed',true);return}
     if(m.k==='welcome'&&!admitted&&cap(m.capacity)&&Number.isInteger(m.seat)&&m.seat>0&&m.seat<m.capacity&&validToken(m.token)&&Number.isSafeInteger(m.seq)&&m.seq>=0){
      seat=m.seat;count=m.capacity;ticket=m.token;seq=m.seq;started=m.started===true;admitted=true;save(key,ticket);send(d,{k:'ack'});return;
     }
     if(!admitted)return;
     if(m.k==='ping'){send(d,{k:'pong'});return}
     if(m.k==='room'&&m.capacity===count&&total(m.connected)&&m.connected<=count){
      n=m.connected;names=Array.isArray(m.names)?m.names.slice(0,count).map((x,i)=>x==null?null:nameOf(x,'プレイヤー'+(i+1))):[];started=m.started===true;live=true;failures=0;clearTimeout(connectTimer);
      if(!settled){settled=true;resolve(api)}
      notify();return;
     }
     if(m.k==='view'&&live&&started&&m.view&&typeof m.view==='object')setTimeout(()=>{if(!closed&&c===d)view(m.view)},0);
    });
   });
  }
  const watch=setInterval(()=>{
   if(closed||!peer)return;
   if(live&&Date.now()-seen>SILENT)lost(peer);
   else if(peer.disconnected&&!peer.destroyed)try{peer.reconnect()}catch{}
  },KEEP);
  const api={info,sendIntent(action){
   if(!started||!info().ready||!action||typeof action!=='object'||Array.isArray(action))return false;
   let size=0;try{size=JSON.stringify(action).length}catch{return false}
   if(size>2048)return false;
   if(send(c,{k:'intent',seq:seq+1,action})){seq++;return true}return false;
  },close(){finish('closed',true)}};
  boot();
 });
}
root.DaifugoNet={host,join};
})(typeof window!=='undefined'?window:globalThis);

