/* Delivers messages reliably but does not substitute for real WebRTC testing. */
'use strict';
const assert=require('node:assert/strict'),VM=require('node:vm'),fs=require('node:fs');
const EE=require('node:events'), {webcrypto}=require('node:crypto');
const dir=process.argv[2]||process.cwd();
const file=f=>fs.readFileSync(f,'utf8');
const peers=new Map(), wires=[], defer=fn=>setImmediate(fn);
class Channel extends EE{
  constructor(label){super();this.label=label;this.open=false;this.peerConnection=new EventTarget();}
  send(m){assert(this.open);const c=this.other;defer(()=>{if(c.open)c.emit('data',structuredClone(m));});}
  close(){const c=this.other;if(this.open){this.open=false;c.open=false;defer(()=>{this.emit('close');c.emit('close');});}}
}
class Peer extends EE{
  constructor(id){super();this.id=id;this.channels=[];if(peers.has(id)){defer(()=>this.emit('error',{type:'unavailable-id'}));return;}peers.set(id,this);defer(()=>{if(peers.get(id)===this)this.emit('open');});}
  connect(to,opts){
    const a=new Channel(opts.label),b=new Channel(opts.label), receiver=peers.get(to);
    a.other=b;b.other=a;
    if(receiver){
      wires.push([a,b]);this.channels.push(a);receiver.channels.push(b);
      defer(()=>{receiver.emit('connection',b);a.open=b.open=true;b.emit('open');a.emit('open');});
    }else defer(()=>this.emit('error',{type:'peer-unavailable'}));
    return a;
  }
  disconnect(){if(peers.get(this.id)===this)peers.delete(this.id);}
  destroy(){this.disconnect();this.channels.forEach(c=>c.close());}
}
function window(crypto=webcrypto){
  const events=[];
  const context=VM.createContext({crypto,setTimeout,clearTimeout,URL,isSecureContext:true,RTCPeerConnection:function(){},Peer,location:{href:'https://example.org/puzzle/online.html'}});
  for(const fileName of [dir+'/engine.js',dir+'/duel.js',require('node:path').resolve(__dirname,'../online.js')])VM.runInContext(file(fileName),context);
  return {api:context.TriangleOnline,events,onEvent:e=>events.push(e)};
}
const pause=()=>new Promise(r=>setTimeout(r,5));
const until=async cb=>{for(let i=0;i<200;i++){if(cb())return;await pause();}throw Error('timeout');};
const copy=x=>JSON.parse(JSON.stringify(x));
async function pair(mode,first){
  const h=window(),g=window();
  let hs=h.api.host({mode,first,onEvent:h.onEvent});assert.equal(h.events.length,0);
  await until(()=>h.events.some(e=>e.type==='room'));
  assert.match(hs.code,/^[0-9]{6}$/);
  assert.equal(h.api.normalize(h.api.display(hs.code)),hs.code);
  assert.equal(new URL(h.api.invite(hs.code)).hash,'#room='+hs.code);
  const refused=window(), trial=refused.api.join({code:hs.code,onEvent:refused.onEvent});
  await until(()=>h.events.some(e=>e.type==='request')&&refused.events.some(e=>e.type==='verify'));
  assert(hs.decline());await until(()=>refused.events.some(e=>e.reason==='declined'));
  assert.equal(hs.state().status,'waiting');trial.close();
  const gs=g.api.join({code:h.api.display(hs.code),onEvent:g.onEvent});assert.equal(g.events.length,0);
  await until(()=>h.events.filter(e=>e.type==='request').length===2&&g.events.some(e=>e.type==='verify'));
  assert.equal(hs.state().verification,gs.state().verification);
  assert.equal(hs.state().game,null);assert.equal(gs.state().game,null);
  assert(!gs.accept());assert(!gs.decline());assert(hs.accept());
  await until(()=>h.events.some(e=>e.type==='start')&&g.events.some(e=>e.type==='start'));
  return {h,g,hs,gs};
}
(async()=>{
  for(const [mode,n,first] of [['equi',90,0],['right',80,1]]){
    const {h,g,hs,gs}=await pair(mode,first);
    const bad=window(),obs=bad.api.join({code:hs.code,onEvent:bad.onEvent});await until(()=>bad.events.some(e=>e.reason==='occupied'));obs.close();
    assert.equal(hs.state().side,0);assert.equal(gs.state().side,1);
    assert.equal(hs.state().game.turn,first);assert.equal(gs.state().game.turn,first);
    for(let i=0;i<n;i++){
      const side=(i+first)%2,active=side?gs:hs,passive=side?hs:gs;
      const stock=active.state().game.snapshot().stock,a=side*3+1;
      assert.equal(passive.play(i,side===0?4:1),false);
      assert.equal(active.play(i,side===0?4:1),false);
      if(i)assert.equal(active.play(i-1,a),false);
      assert(active.play(i,[a,a+1,a+2].find(j=>stock[j])));
      await until(()=>passive.state().game.ply===i+1);
      assert.deepEqual(copy(active.state().game.history()),copy(passive.state().game.history()));
      assert.deepEqual(copy(active.state().game.stats()),copy(passive.state().game.stats()));
    }
    assert.equal(hs.state().status,'finished');assert.equal(gs.state().status,'finished');
    assert.deepEqual(copy(hs.state().game.outcome()),copy(gs.state().game.outcome()));
    assert.equal(g.events.filter(e=>e.type==='move'&&e.remote).length,n/2);
    assert.equal(h.events.filter(e=>e.type==='move'&&!e.remote).length,n/2);
    hs.close();await pause();assert.equal(gs.state().status,'finished');gs.close();
    console.log(mode,n,'placements; both recorded identical scores, history and winner; third player rejected');
  }
  let {h,g,hs,gs}=await pair('equi',0);
  gs.close();await until(()=>hs.state().status==='disconnected');assert.equal(hs.play(0,1),false);assert(h.events.some(e=>e.reason==='disconnected'));hs.close();
  ({h,g,hs,gs}=await pair('equi',0));
  const [guestWire]=wires.at(-1);
  guestWire.send({v:2,t:'move',side:0,ply:0,cell:1,color:1,chain:'invalid'});
  await until(()=>hs.state().status==='disconnected');assert.equal(hs.state().game.ply,0);assert.equal(hs.state().game.stats()[0].score,0);
  assert(h.events.some(e=>e.reason==='mismatch'));hs.close();gs.close();
  const w=window(), invalid=w.api.join({code:'aaa',onEvent:w.onEvent});assert.equal(w.events.length,0);
  await until(()=>w.events.some(e=>e.reason==='invalid'));invalid.close();
  const forced=nums=>({getRandomValues(a){if(a.length===1)a[0]=nums.shift();return a;}});
  const c1=window(forced([123])), c2=window(forced([123,456]));
  const s1=c1.api.host({mode:'right',first:0,onEvent:c1.onEvent});
  await until(()=>c1.events.some(e=>e.type==='room'));
  const s2=c2.api.host({mode:'right',first:0,onEvent:c2.onEvent});
  await until(()=>c2.events.some(e=>e.type==='room'));
  assert.equal(s1.code,'000123');assert.equal(s2.code,'000456');
  assert.equal(c2.events.filter(e=>e.type==='room').length,1);
  assert.equal(c2.api.normalize('０００４５６'),'000456');
  s1.close();s2.close();
  console.log('Invalid code, collision retry, leading zero, decline/rejoin, disconnect and invalid foreign move verified.');
})().catch(e=>{console.error(e);process.exitCode=1;});
