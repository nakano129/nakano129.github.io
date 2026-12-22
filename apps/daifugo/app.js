(() => {
'use strict';
const E=window.Daifugo, $=id=>document.getElementById(id), text=(id,s)=>$(id).textContent=s;
const options=[
 ['revolution','革命','同じ数字を4枚以上出すと、カードの強さが逆になる。'],
 ['eightCut','8切り（8流し・やぎり）','8の組を出すと場が流れる。'],
 ['joker','ジョーカーを使う','1枚加える。ほかのカードの代わりにも使える。'],
 ['jokerFinish','ジョーカー上がり禁止','ジョーカーを含む最後の手で出し切ると反則。'],
 ['strongestFinish','最強の数字で上がり禁止','通常は2、強さが逆転中は3を含む最後の手が反則。'],
 ['eightFinish','8切りで上がり禁止','最後の手で8切りが発動すると反則。'],
 ['spadeFinish','スペード3単独上がり禁止','♠3を1枚だけ出して上がると反則。'],
 ['spadeCounter','スペ3返し','ジョーカー1枚に、♠3を出して場を流せる。'],
 ['suitLock','マークしばり','同じマークの組が続くと、場が流れるまで同じマークの組だけ。'],
 ['sequences','階段','同じマークで数字が続く3枚以上の組を出せる。'],
 ['sequenceEightCut','階段の8でも流す','8を含む階段にも8切りを適用する。'],
 ['sequenceRevolution','階段革命','同じマークの4枚以上の階段で強さが逆になる。'],
 ['skip5','5飛ばし','出した5の枚数だけ、次の人の番を飛ばす。'],
 ['give7','7渡し','出した7の枚数分、残った手札から次の人に渡す。'],
 ['reverse9','9リバース','9を出すと番の回り方が反対になる。'],
 ['discard10','10捨て','出した10の枚数分、残った手札から選んで捨てる。'],
 ['jackBack','11バック','Jを出すと、その場が流れるまで強さが逆になる。革命と重なると打ち消す。'],
 ['capitalFall','都落ち','前回の1位は、ほかの人が先に上がるとその回から抜ける。'],
 ['gekokujo','下剋上','前回の最下位が1位になると都落ちを止め、次回の階級効果をリセット。'],
 ['exchange','カード交換','2回戦目から、順位に応じて強い札と弱い札を自動で交換する。']
];
const symbols={S:'♠',H:'♥',D:'♦',C:'♣'}, ranks=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const strengths={easy:'かんたん',normal:'ふつう',hard:'むずかしい',hospitality:'チートモード'};
const level=v=>Object.prototype.hasOwnProperty.call(strengths,v)?v:'normal';
const regularLevel=v=>v==='hospitality'?'normal':level(v);
const read=k=>{try{return localStorage.getItem('nakano.daifugo.'+k)}catch{return null}};
const save=(k,v)=>{try{localStorage.setItem('nakano.daifugo.'+k,v)}catch{}};
const mk=(tag,s,cls)=>{const n=document.createElement(tag);if(s!=null)n.textContent=s;if(cls)n.className=cls;return n};
function settingsFromDevice(){try{return JSON.parse(read('setup'))||{}}catch{return {}}}
const stored=settingsFromDevice();
let mode='cpu', room=null, roomInfo=null, state=null, packet=null, live=null, series=null, seat=0,
 selected=new Set(), sort=read('sort')||'low', sound=read('sound')!=='off', ac=null, turnTrack=false, heard='', busy=false,paperBuffer=null,
 pending=0, cpuTimer=0, startedRequest=0, setSerial=0, page='setup', error='';
function show(next){page=next;for(const p of ['setup','lobby','game'])$(p).hidden=p!==next;}
const label=r=>r==='random'?'ランダム':(symbols[r[0]]||'')+'3を持つ人';
function setupRules(r){r=E.normalizeRules(r);$('start-rule').value=r.start;for(const [k] of options)$('r-'+k).checked=!!r[k];dependencies();}
function rawRules(){return Object.assign({start:$('start-rule').value},Object.fromEntries(options.map(([k])=>[k,$('r-'+k).checked])));}
const choosesCheat=()=>mode==='cpu'&&$('cpu-strength').value==='hospitality';
function activeRules(){const r=rawRules();for(const [k] of options)if($('r-'+k).disabled)r[k]=false;if(choosesCheat())r.joker=true;return r;}
let soloHospitality=false, normalStrength=regularLevel(stored.strength);
function dependencies(){
 $('hospitality-option').hidden=mode!=='cpu';$('hospitality-option').disabled=mode!=='cpu';
 $('hospitality-help').hidden=mode!=='cpu'||$('cpu-strength').value!=='hospitality';
 const r=rawRules(), multiple=Number($('rounds').value)>1;
 if(choosesCheat())r.joker=true;
 $('r-joker').closest('label').hidden=choosesCheat();
 for(const [k] of options)$('r-'+k).disabled=(['jokerFinish','spadeCounter'].includes(k)&&!r.joker)||(k==='eightFinish'&&!r.eightCut)||(k==='sequenceEightCut'&&(!r.eightCut||!r.sequences))||(k==='sequenceRevolution'&&!r.sequences)||(['capitalFall','exchange','gekokujo'].includes(k)&&!multiple);
 const max=Number($('seats').value);for(const o of $('humans').options)o.disabled=Number(o.value)>max;
 if(Number($('humans').value)>max)$('humans').value=String(max);
 $('cpu-strength-wrap').hidden=mode==='join'||(mode==='host'&&Number($('humans').value)===max);
}
for(const [id,title,desc] of options){const l=mk('label',null,'rule'), input=mk('input');input.type='checkbox';input.id='r-'+id;const s=mk('span');s.append(mk('strong',title),mk('small',desc));l.append(input,s);$('options').append(l)}
if([2,3,4].includes(stored.seats))$('seats').value=stored.seats;
if([1,2,3,4,5].includes(stored.rounds))$('rounds').value=stored.rounds;
if([2,3,4].includes(stored.humans))$('humans').value=stored.humans;
$('cpu-strength').value=normalStrength;
setupRules(stored.rules||E.DEFAULT_RULES);
function persist(){save('setup',JSON.stringify({seats:Number($('seats').value),rounds:Number($('rounds').value),humans:Number($('humans').value),strength:normalStrength,rules:rawRules()}));}
function preset(value){
 const d=E.DEFAULT_RULES;
 const ps={
  lock:{...d,start:'S3',suitLock:true},
  effects:{...d,start:'D3',skip5:true,give7:true,discard10:true,jackBack:true,reverse9:true},
  ranks:{...d,start:'random',sequences:true,suitLock:true,capitalFall:true,gekokujo:true,exchange:true}
 };
 if(value==='ranks'&&Number($('rounds').value)<2)$('rounds').value='3';
 setupRules(ps[value]||(value==='advanced'?E.ADVANCED_RULES:d));persist();
 text('preset-note',value==='ranks'?' 階級ルールは2回戦目から働きます。':' チェックはこのあと変更できます。');
}
$('preset').onchange=()=>{if($('preset').value)preset($('preset').value)};
$('basic').onclick=()=>{$('preset').value='';preset('basic')};
$('advanced').onclick=()=>{$('preset').value='';preset('advanced')};
$('random').onclick=()=>{
 $('preset').value='';
 const r={start:['S3','D3','H3','C3','random'][Math.floor(Math.random()*5)]};
 for(const [id] of options)r[id]=Math.random()<.5;
 setupRules(r);for(const [k] of options)if($('r-'+k).disabled)$('r-'+k).checked=false;
 persist();text('preset-note',' ランダムで選びました。開始前に変更できます。');
};
$('options').onchange=()=>{dependencies();persist();$('preset').value='';text('preset-note',' 自分でルールを調整中。')};
for(const id of ['seats','humans','rounds','start-rule'])$(id).onchange=()=>{dependencies();persist();};
$('cpu-strength').onchange=()=>{soloHospitality=mode==='cpu'&&$('cpu-strength').value==='hospitality';if(!soloHospitality)normalStrength=regularLevel($('cpu-strength').value);dependencies();persist();};
function setupMenu(next){
 mode=next;$('cpu-strength').value=mode==='cpu'&&soloHospitality?'hospitality':normalStrength;text('setup-message','');
 for(const id of ['cpu','host','join'])$(id+'-mode').setAttribute('aria-pressed',String(mode===id));
 $('nick-wrap').hidden=mode==='cpu';$('humans-wrap').hidden=mode!=='host';
 $('configuration').hidden=mode==='join';$('join-form').hidden=mode!=='join';$('enter').hidden=mode==='join';
 text('enter',mode==='host'?'部屋を作る':'ゲームを始める');dependencies();
}
for(const n of ['cpu','host','join'])$(n+'-mode').onclick=()=>setupMenu(n);
function readyAudio(){
 if(!sound)return;
 try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=ac||new C();ac.resume().catch(()=>{});}catch{}
}
function chime(){
 if(!sound||!ac||ac.state!=='running')return;
 try{const now=ac.currentTime;
  [1046.5,1318.5].forEach((hz,i)=>{const t=now+i*.095;[[1,.065],[2.03,.014]].forEach(([multiple,gain])=>{
   const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=hz*multiple;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.37);
   o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.39);
  });});
 }catch{}
}
// Two short paper transients. No external audio or autoplay.
function rustle(which){
 if(!sound||!ac||ac.state!=='running')return;
 const play=which==='play';
 try{
  if(!paperBuffer){
   const n=Math.round(ac.sampleRate*.13);
   paperBuffer=ac.createBuffer(1,n,ac.sampleRate);
   const data=paperBuffer.getChannelData(0);
   let seed=49979687;
   for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/4294967296)*2-1;}
  }
  const o=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(), t=ac.currentTime;
  o.buffer=paperBuffer; f.type='bandpass'; f.frequency.setValueAtTime(play?1950:2550,t); f.Q.value=.58;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(play?.14:.075,t+.005);
  g.gain.exponentialRampToValueAtTime(play?.025:.0001,t+.025);
  g.gain.exponentialRampToValueAtTime(.0001,t+(play?.106:.049));
  o.connect(f);f.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+(play?.11:.054));
 }catch{}
}
$('sound').onclick=()=>{sound=!sound;save('sound',sound?'on':'off');readyAudio();soundLabel();if(sound)chime();};
function soundLabel(){text('sound','効果音：'+(sound?'オン':'オフ'));$('sound').setAttribute('aria-pressed',String(sound));}
function names(total,human,nicks){
 return Array.from({length:total},(_,i)=>i<human?(nicks[i]||'プレイヤー'+(i+1)):'コンピューター'+(i-human+1));
}
function newSeries(cfg,nicks){
 series={id:++setSerial,round:1,limit:cfg.limit,names:names(cfg.total,cfg.human,nicks),human:cfg.human,strength:cfg.human===1?level(cfg.strength):regularLevel(cfg.strength),lastPaper:null,lastYield:null,rules:cfg.rules,
  points:Array(cfg.total).fill(0),counted:false};
 state=E.create(series.names,series.rules,Math.random,null,!room&&series.human===1&&series.strength==='hospitality');selected.clear();turnTrack=false;heard='';error='';busy=false;refresh();
}
function toNext(){
 if(!series||!state||state.phase!=='done'||(roomInfo&&!roomInfo.ready))return;
 const prev=state;
 if(series.round>=series.limit){
  return newSeries({total:series.names.length,human:series.human,limit:series.limit,strength:series.strength,rules:series.rules},series.names);
 }
 series.round++;series.counted=false;series.lastPaper=null;series.lastYield=null;state=E.create(series.names,series.rules,Math.random,prev,!room&&series.human===1&&series.strength==='hospitality');selected.clear();turnTrack=false;heard='';error='';busy=false;refresh();
}
function wrap(who,msg){return {game:E.view(state,who),set:series.id,round:series.round,limit:series.limit,points:series.points.slice(),human:series.human,strength:series.strength,paper:series.lastPaper,error:msg||''}}
function refresh(){
 if(!state)return;
 if(state.phase==='done'&&!series.counted){
  series.counted=true;state.ranking.forEach((who,i)=>{series.points[who]+=state.players.length-1-i});
 }
 packet=wrap(0);live=packet.game;show('game');render();
 if(room&&roomInfo?.started&&roomInfo.role==='host')room.sendViews(i=>wrap(i));
 scheduleCPU();
}
function notePlay(a){
 if(a.type==='play'||a.type==='give'||a.type==='discard'){
  series.lastPaper=state.version;rustle('play');
 }
}
function scheduleCPU(){
 clearTimeout(cpuTimer);
 if(!state||state.phase==='done'||state.turn<series.human||roomInfo&&!roomInfo.ready)return;
 const expected=state, whom=state.turn, rev=state.version;
 cpuTimer=setTimeout(()=>{
  if(state!==expected||state.version!==rev||roomInfo&&!roomInfo.ready)return;
  const y=!room&&series.human===1&&series.strength==='hospitality';
  const canYield=series.lastYield===null||rev-series.lastYield>2*state.players.length;
  const action=y?E.hospitality(state,whom,0,canYield):E.cpu(state,whom,regularLevel(series.strength));if(!action)return;
  const optionalPass=y&&action.type==='pass'&&E.legalPlays(state,whom).length>0;
  const r=E.dispatch(state,whom,action);
  if(r.ok){if(optionalPass)series.lastYield=rev;notePlay(action);refresh();}else{error='CPUの操作を続けられませんでした。';render();}
 },450);
}
function snapshot(data){
 if(!data||!data.game||!Array.isArray(data.game.hand)||!Array.isArray(data.game.players))return;
 if(!packet||live.version!==data.game.version||(packet.round!==data.round||packet.set!==data.set)||data.error){selected.clear();busy=false;clearTimeout(pending);}
 if(packet&&packet.set===data.set&&packet.round===data.round&&live.version+1===data.game.version&&data.paper===data.game.version&&data.paper!==packet.paper&&!data.error)rustle('play');
 packet=data;live=data.game;error=data.error||'';
 seat=roomInfo?.seat??room?.info().seat??seat;show('game');render();
}
function change(info,request){
 if(request!==startedRequest)return;
 const before=roomInfo;roomInfo=info;seat=info.seat??0;if(!info.ready){busy=false;clearTimeout(pending);}
 if(page==='game'&&state&&info.role==='host'&&info.started&&before?.ready!==info.ready){refresh();return;}
 if(page==='game'){render();return;}
 text('room-code',info.code||'------');text('room-status',(info.message||'')+(info.capacity?' '+info.connected+' / '+info.capacity+'人':''));
 $('room-names').replaceChildren();for(const n of info.names||[])if(n)$('room-names').append(mk('li',n));
 $('begin').hidden=info.role!=='host';$('begin').disabled=!info.ready;
}
function config(){return {total:Number($('seats').value),human:mode==='cpu'?1:Number($('humans').value),limit:Number($('rounds').value),strength:mode==='cpu'?level($('cpu-strength').value):normalStrength,rules:activeRules()}}
function nick(){return Array.from($('nickname').value.trim()).slice(0,16).join('')}
async function enter(which){
 readyAudio();persist();const cfg=config(), request=++startedRequest;
 if(which==='cpu'){seat=0;newSeries(cfg,['あなた']);return;}
 const myName=nick();if(!myName){text('setup-message','対戦で使う名前を入れてください。');$('nickname').focus();return;}
 if(!window.DaifugoNet){text('setup-message','通信を読み込めませんでした。CPU戦は遊べます。');return;}
 show('lobby');text('room-code','------');text('room-status','通信を準備しています…');$('begin').hidden=true;$('room-names').replaceChildren();
 try{
  const instance=which==='host'?await window.DaifugoNet.host({capacity:cfg.human,name:myName,onChange:i=>change(i,request),onIntent:receive})
    :await window.DaifugoNet.join({code:$('room-input').value,name:myName,onChange:i=>change(i,request),onView:v=>{if(request===startedRequest)snapshot(v);}});
  if(request!==startedRequest){instance.close();return;}
  room=instance;change(instance.info(),request);
  $('begin').onclick=()=>{readyAudio();if(!room||!room.start())return;roomInfo=room.info();newSeries(cfg,roomInfo.names||[myName]);};
 }catch(e){if(request!==startedRequest)return;show('setup');text('setup-message',e.message||'通信を開始できませんでした。');}
}
$('enter').onclick=()=>enter(mode);
$('join-form').onsubmit=e=>{e.preventDefault();enter('join');};
$('room-input').oninput=()=>{$('room-input').value=$('room-input').value.replace(/[０-９]/g,x=>String.fromCharCode(x.charCodeAt(0)-65248)).replace(/[^0-9]/g,'').slice(0,6)};
function back(){
 ++startedRequest;clearTimeout(cpuTimer);clearTimeout(pending);const old=room;
 room=null;roomInfo=null;state=null;packet=null;live=null;series=null;seat=0;busy=false;error='';turnTrack=false;heard='';selected.clear();
 if(old)old.close();show('setup');text('setup-message','');
}
$('leave-lobby').onclick=back;
$('leave-game').onclick=()=>{if(live?.phase==='done'||confirm('対戦をやめて設定にもどりますか？'))back()};
function receive(who,envelope){
 if(!state||!roomInfo?.ready||!envelope||typeof envelope!=='object')return;
 if(envelope.set!==series.id||envelope.round!==series.round||envelope.version!==state.version){room.sendView(who,wrap(who,'場が変わりました。もう一度えらび直してください。'));return;}
 const r=E.dispatch(state,who,envelope.action);
 if(r.ok){notePlay(envelope.action);refresh();}else room.sendView(who,wrap(who,r.error||'この操作はできません。'));
}
function action(type){
 if(!canAct())return;
 const a={type,cards:[...selected]}, check=E.check(live,seat,a);
 if(!check.ok){error=check.error;render();return;}
 if(check.foul&&!confirm('これで出すと反則上がりになります。出しますか？'))return;
 if(state){
  const r=E.dispatch(state,seat,a);
  if(r.ok){selected.clear();error='';notePlay(a);refresh();}else{error=r.error;render();}
 }else if(room?.sendIntent({set:packet.set,round:packet.round,version:live.version,action:a})){
  busy=true;error='';render();
  pending=setTimeout(()=>{busy=false;error='対戦相手からの返事を待っています。';render();},2600);
 }else{error='通信がつながるまで待ってください。';render();}
}
function canAct(){return !!(live&&live.turn===seat&&live.phase!=='done'&&!busy&&(!roomInfo||roomInfo.ready));}
$('play').onclick=()=>action(live.phase==='play'?'play':live.phase);
$('pass').onclick=()=>action('pass');
$('clear').onclick=()=>{selected.clear();error='';render()};
$('game-rules').onclick=()=>{$('game-option-list').hidden=!$('game-option-list').hidden;};
$('rematch').onclick=()=>{readyAudio();toNext()};
for(const b of document.querySelectorAll('[data-sort]'))b.onclick=()=>{sort=b.dataset.sort;save('sort',sort);render();};
function strength(c,invert){if(c==='X')return 13;const r=ranks.indexOf(c.slice(1));return invert?12-r:r;}
function card(c,onTable,available=false,possible=false){
 const j=c==='X', mark=j?'★':symbols[c[0]], rank=j?'JOKER':c.slice(1), picked=selected.has(c);
 const b=mk(onTable?'span':'button',null,'card'+(!j&&'HD'.includes(c[0])?' red':'')+(j?' joker':'')+(!onTable&&picked?' on':'')+(!onTable&&available?' can':''));
 b.append(mk('em',mark),mk('span',rank));
 if(!onTable){
  if(available)b.append(mk('span',possible?'組める':'出せる','badge'));
  b.disabled=!canAct();b.setAttribute('aria-pressed',String(picked));b.setAttribute('aria-label',(E.pretty(c)||c)+(available?'、出せます':''));
  b.onclick=()=>{if(!canAct())return;if(picked)selected.delete(c);else selected.add(c);readyAudio();rustle('select');error='';render();for(const ch of $('hand').querySelectorAll('[data-card]'))if(ch.dataset.card===c){ch.focus({preventScroll:true});break;}};
  b.dataset.card=c;
 }
 return b;
}
function render(){
 if(!live||!packet)return;
 for(const x of selected)if(!live.hand.includes(x))selected.delete(x);
 const p=live.players, me=seat, my=canAct(), done=live.phase==='done', holding=!!(roomInfo&&!roomInfo.ready);
 const toneKey=packet.set+':'+packet.round+':'+live.version+':'+live.turn;
 if(my&&!turnTrack&&heard!==toneKey){chime();heard=toneKey;}
 turnTrack=my||(busy&&live.turn===me&&!holding);
 soundLabel();
 text('game-note',packet.round+'／'+packet.limit+'回戦'+(roomInfo?'　部屋 '+roomInfo.code:'　CPU対戦')+(packet.human<p.length?'　CPU：'+strengths[level(packet.strength)]:''));
 $('opponents').replaceChildren();p.forEach((g,i)=>{
  const el=mk('div',null,'seat'+(live.turn===i?' active':''));
  el.append(mk('span',g.name+(i===me&&g.name!=='あなた'?'（あなた）':'')),
   mk('small',g.place?g.place+'位':g.status==='fallen'?'都落ち':g.status==='foul'?'反則上がり':g.count+'枚'+(live.passed.includes(i)?'・パス':'')));
  $('opponents').append(el);
 });
 const revolution=!!live.revolution,flag=$('revolution-flag');
 flag.hidden=!revolution;
 if(revolution)text('revolution-note',live.jackBack?'11バック中は ふつうの強さ':'カードの強さが 逆！');
 const status=[];if(live.jackBack)status.push('11バック');if(live.lockedSuits.length)status.push('しばり '+live.lockedSuits.map(k=>symbols[k]).join(''));if(live.direction===-1)status.push('逆回り');if(live.gekokujou)status.push('下剋上');text('effects',status.join(' ｜ '));
 $('table-cards').replaceChildren(...(live.table.length?live.table.map(c=>card(c,true)):[mk('span','まだカードはありません')]));
 text('turn',holding?(roomInfo?.message||'通信を待っています。'):done?'この回の対戦が終わりました。':live.turn===me?'あなたの番':p[live.turn]?.name+'の番');
 $('turn').classList.toggle('me-turn',my);
 const rr=['最初：'+label(live.rules.start),...options.filter(([k])=>live.rules[k]).map(([,t])=>t)];text('game-option-list',rr.join(' ／ '));
 $('hand-box').hidden=done;$('results').hidden=!done;
 $('rematch').hidden=!!(roomInfo&&roomInfo.role==='guest');$('rematch').disabled=holding;
 text('rematch',packet.round<packet.limit?'次の回を始める':'もう一度遊ぶ');
 if(done){
  const lines=live.ranking.map((i,k)=>mk('li',(k+1)+'位　'+p[i].name+'（今回 '+(p.length-1-k)+'点）'));
  $('ranking').replaceChildren(...lines);
  if(packet.limit>1){
   const ks=packet.points.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]);
   $('ranking').append(mk('li',(packet.round===packet.limit?'最終':'ここまでの')+'合計：'+ks.map(([pt,i])=>p[i].name+' '+pt+'点').join('／')));
  }
  if(live.gekokujou)$('ranking').append(mk('li','下剋上！ 次の回は前の順位による効果をリセットします。'));
  if(roomInfo?.role==='guest'&&packet.round<packet.limit)$('ranking').append(mk('li','部屋を作った人が次の回を始めます。'));
 }
 const reverse=!!live.revolution!==!!live.jackBack;
 const cards=live.hand.slice().sort((a,b)=>{
  const w=strength(a,reverse)-strength(b,reverse), ms='SHDCX'.indexOf(a[0])-'SHDCX'.indexOf(b[0]);
  return sort==='suit'?(ms||strength(a,false)-strength(b,false)):((sort==='high'?-w:w)||ms);
 });
 const play=live.phase==='play';
 const all=my&&play?E.legalPlays(live,me):[];
 const fits=all.filter(g=>[...selected].every(c=>g.includes(c)));
 const avail=new Set(fits.flat()), solo=new Set(fits.filter(g=>g.length===1).flat());
 // Keep consecutive cards of the same rank together when the hand wraps.
 const groups=[];
 for(const c of cards){
  const rank=c==='X'?'X':c.slice(1);
  let group=groups[groups.length-1];
  if(!group||group.dataset.rank!==rank){
   group=mk('div',null,'hand-rank');group.dataset.rank=rank;groups.push(group);
  }
  group.append(card(c,false,avail.has(c),!solo.has(c)));
 }
 $('hand').replaceChildren(...groups);
 for(const b of document.querySelectorAll('[data-sort]'))b.setAttribute('aria-pressed',String(sort===b.dataset.sort));
 const res=my?E.check(live,me,{type:live.phase,cards:[...selected]}):{ok:false};
 $('play').disabled=!my||!res.ok;$('pass').disabled=!my||!play||!live.table.length;
 $('clear').disabled=!my||!selected.size;
 text('play',play?'出す':live.phase==='give'?'わたす':'すてる');
 let hint=error;
 if(!hint&&my){
  if(live.requiredCard)hint='最初は '+E.pretty(live.requiredCard)+' を出します。';
  else if(!play)hint=live.selectCount+'枚 えらんでください。';
  else if(res.foul)hint='この出し方では反則上がりです。';
  else if(selected.size&&!res.ok)hint=res.error;
  else if(all.length)hint='太枠のカードが出せます。「組める」は組み合わせで出せるカードです。';
  else if(live.table.length)hint='出せるカードがありません。パスしてください。';
 }
 text('move-hint',hint);
 $('log').replaceChildren(...live.log.slice(-12).reverse().map(s=>mk('li',s)));
}
setupMenu('cpu');soundLabel();
})();

