(()=>{'use strict';
const $=id=>document.getElementById(id), levels=window.STROKE_LEVELS, byId=new Map(levels.map(l=>[l.id,l])), board=$('board');
const key='nakano-one-stroke-v1', read=()=>{try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}};
const seKey='nakano-one-stroke-effects-v103', volumeKey='nakano-one-stroke-volume';
function effectsEnabled(){try{return localStorage.getItem(seKey)!=='off'}catch{return true}}
const old=read(), records={best:old.best||{},program:old.program||{},speed:old.speed||{},se:effectsEnabled()};
function save(){try{localStorage.setItem(key,JSON.stringify(records))}catch{}}
const dirs={U:[0,-1,'↑'],D:[0,1,'↓'],L:[-1,0,'←'],R:[1,0,'→']};
const diff=(kind)=>levels.filter(l=>kind==='easy'?l.id<=30:kind==='normal'?l.id>=31&&l.id<=60:kind==='hard'?l.id>=61:true).map(l=>l.id);
function shuffled(ids){for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}return ids}
const fmt=(ms)=> (ms/1000).toFixed(1)+'秒';
const total=()=>levels.filter(l=>records.best[l.id]!=null||records.program[l.id]!=null).length;
const remain=(l)=>l.n*l.n-l.b.length;
const xy=(i,n)=>[i%n,Math.floor(i/n)];
const adjacent=(a,b,n)=>Math.abs(a%n-b%n)+Math.abs(Math.floor(a/n)-Math.floor(b/n))===1;
function verify(id,p){const l=byId.get(id);return !!l&&Array.isArray(p)&&p.length===remain(l)&&p[0]===l.s&&p[p.length-1]===l.g&&new Set(p).size===p.length&&p.every((x,i)=>Number.isInteger(x)&&x>=0&&x<l.n*l.n&&!l.b.includes(x)&&(!i||adjacent(x,p[i-1],l.n)));}
let game=null, session=null, prog=[], selected=-1, failure=-1, running=false, runToken=0, pickMode='slow', drag=null, netClose=null, endButtons={};
function loadVolume(){try{const n=Number(localStorage.getItem(volumeKey));return Number.isInteger(n)&&n>=1&&n<=10?n:3}catch{return 3}}
let volume=loadVolume(),actx=null,mix=null;
function audioMix(){
 if(mix)return mix;
 const output=actx.createGain();output.gain.value=volume/3;
 if(typeof actx.createDynamicsCompressor==='function'){
  const ceiling=actx.createDynamicsCompressor();
  ceiling.threshold.value=-5;ceiling.knee.value=3;ceiling.ratio.value=12;ceiling.attack.value=.001;ceiling.release.value=.09;
  output.connect(ceiling);ceiling.connect(actx.destination);
 }else output.connect(actx.destination);
 mix=output;return mix;
}
function unlock(){if(!records.se)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();audioMix();if(actx.state==='suspended')actx.resume().catch(()=>{})}catch{}}
function tone(notes,vol=.070,sound='sine'){if(!actx||actx.state!=='running'||document.hidden)return;let t=actx.currentTime;for(const [f,sec] of notes){const o=actx.createOscillator(),a=actx.createGain();o.type=sound;o.frequency.value=f;a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.012);a.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(a).connect(audioMix());o.start(t);o.stop(t+sec+.02);t+=sec;}}
// A short ascending pluck: separate notes keep each step audible during a slide.
function placementSound(){
 if(!actx||actx.state!=='running'||document.hidden)return;
 try{
  const now=actx.currentTime;
  for(const [hz,delay,amp,len] of [[587.33,0,.094,.090],[880,.034,.066,.123],[1760,.034,.012,.050]]){
   const t=now+delay,o=actx.createOscillator(),g=actx.createGain();
   o.type='sine';o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(g);g.connect(audioMix());o.start(t);o.stop(t+len+.012);
   o.onended=()=>{o.disconnect();g.disconnect()};
  }
 }catch{}
}
// Four bright notes, then a soft major chord; no UI delay or external audio.
function clearFanfare(){
 if(!actx||actx.state!=='running'||document.hidden)return;
 const now=actx.currentTime,out=audioMix();
 for(const [hz,delay,length,amp,wave] of [
  [523.25,0,.10,.068,'triangle'],[659.25,.088,.10,.068,'triangle'],
  [783.99,.176,.10,.072,'triangle'],[1046.50,.270,.29,.070,'triangle'],
  [659.25,.270,.245,.027,'sine'],[783.99,.270,.245,.028,'sine']
 ]){
  try{
   const at=now+delay,o=actx.createOscillator(),g=actx.createGain();
   o.type=wave;o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+length);
   o.connect(g);g.connect(out);o.start(at);o.stop(at+length+.015);
   o.onended=()=>{o.disconnect();g.disconnect()};
  }catch{}
 }
}
function sound(kind){if(!records.se)return;if(kind==='step'){placementSound();return;}if(kind==='clear'||kind==='new'){clearFanfare();return;}const cues={undo:[[300,.08]],invalid:[[145,.1]],end:[[392,.12],[523,.12],[659,.21]]};if(cues[kind])tone(cues[kind])}
function audioButtons(){
 $('se').lastChild.textContent='：'+(records.se?'オン':'オフ');$('se').setAttribute('aria-pressed',records.se);
}
$('se').onclick=()=>{records.se=!records.se;try{localStorage.setItem(seKey,records.se?'on':'off')}catch{}unlock();audioButtons();if(records.se&&actx)actx.resume().then(()=>sound('step')).catch(()=>{})};
const slider=$('se-volume'), readout=$('volume-label');
function showVolume(){slider.value=String(volume);readout.value=String(volume);slider.setAttribute('aria-valuetext',volume+' / 10');}
slider.addEventListener('input',()=>{
 volume=Number(slider.value);showVolume();if(mix)mix.gain.value=volume/3;
 try{localStorage.setItem(volumeKey,String(volume))}catch{}
});
slider.addEventListener('change',()=>{
 if(!records.se)return;
 unlock();if(actx)actx.resume().then(()=>sound('step')).catch(()=>{});
});
showVolume();
function screen(id){for(const s of ['home','picker','setup','online','game','finish'])$(s).hidden=s!==id;window.scrollTo(0,0)}
function stop(){runToken++;running=false;drag=null;game=null;session=null}
function goHome(){stop();if(netClose){netClose();netClose=null}const n=total();$('total').textContent='クリアしたコース：'+n+'／80';$('meter').value=n;$('rate').textContent='達成率：'+Math.round(n/80*100)+'％';screen('home')}
document.querySelectorAll('[data-home]').forEach(b=>b.onclick=goHome);
$('slow').onclick=()=>picker('slow');$('program').onclick=()=>picker('program');$('speed').onclick=()=>{speedBest();screen('setup')};
function picker(mode){stop();pickMode=mode;
 $('erase-history').hidden=mode!=='slow';$('erase-history').disabled=!Object.keys(records.best).length;$('history-status').textContent='';$('picker-title').textContent=mode==='program'?'プログラミング':'じっくりモード';const el=$('groups');el.replaceChildren();
 const names=['入門','方向をえらぶ','かべに注意','先を考える','行き止まり','広い盤面','始点と終点','上級'];
 for(let block=0;block<8;block++){const sec=document.createElement('section'),h=document.createElement('h3'),grid=document.createElement('div');h.textContent=names[block]+' ／ '+levels[block*10].n+' × '+levels[block*10].n;grid.className='numbers';sec.append(h,grid);
 for(let id=block*10+1;id<=block*10+10;id++){const b=document.createElement('button'),best=(mode==='program'?records.program:records.best)[id];b.textContent=id+(best!=null?' ✓':'');b.classList.toggle('done',best!=null);b.title=best!=null?'ベスト '+fmt(best):'コース '+id;b.onclick=()=>startSingle(mode,id);grid.append(b)}el.append(sec)}screen('picker')}
$('erase-history').onclick=()=>{
 if(pickMode!=='slow'||!Object.keys(records.best).length||!confirm('「じっくり」のクリア履歴とベストタイムをすべて消しますか？ スピードの最高記録とプログラミングの記録は残ります。'))return;
 const previous=records.best;records.best={};
 try{localStorage.setItem(key,JSON.stringify(records));}
 catch{records.best=previous;$('history-status').textContent='履歴を消せませんでした。ブラウザーの保存設定を確認してください。';return}
 picker('slow');$('history-status').textContent='「じっくり」の履歴を消しました。';
};
const setupKey=()=> $('seconds').value+':'+$('difficulty').value;
function speedBest(){const best=records.speed[setupKey()];$('speed-best').textContent=best?'最高記録：'+best.count+'コース':'まだ記録はありません'}
$('seconds').onchange=$('difficulty').onchange=speedBest;
$('go-speed').onclick=()=>startSeries('speed',shuffled(diff($('difficulty').value)),Number($('seconds').value),0,null,setupKey());
function startSingle(mode,id){unlock();session={mode,ids:[id],i:0,times:[],startAt:performance.now(),expires:Infinity};openLevel(id)}
function startSeries(mode,ids,seconds,delay,onClear,bestKey){unlock();const at=performance.now()+delay;session={mode,ids,i:0,times:[],startAt:at,expires:seconds?at+seconds*1000:Infinity,onClear,bestKey,seconds};openLevel(ids[0])}
function openLevel(id){
 const level=byId.get(id);if(!level){goHome();return;}
 runToken++;drag=null;running=false;selected=-1;failure=-1;prog=[];
 game={l:level,path:[level.s],start:Math.max(performance.now(),session.startAt),locked:false};
 $('course').textContent='コース '+id+' ・ '+level.n+'×'+level.n;
 $('coding').hidden=session.mode!=='program';$('direct').hidden=session.mode==='program';
 board.setAttribute('viewBox','0 0 '+level.n*100+' '+level.n*100);
 $('status').textContent=session.mode==='program'?'矢印を入力してみよう。':session.startAt>performance.now()?'まもなくスタート！':'S の旗からゴールまでなぞろう。';
 if(session.mode==='program')renderQueue();
 draw();screen('game');tick();
}
function svg(tag,attr){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attr)e.setAttribute(k,attr[k]);return e;}
function draw(){
 const {l,path}=game, {n}=l, visited=new Set(path), frag=document.createDocumentFragment(), pos=path[path.length-1];
 for(let i=0;i<n*n;i++){
 const [x,y]=xy(i,n), blocked=l.b.includes(i);
 frag.append(svg('rect',{x:x*100+3,y:y*100+3,width:94,height:94,rx:14,fill:blocked?'#101419':visited.has(i)?'#c5eee7':i===l.g?'#fde6ae':'#fff',stroke:blocked?'#101419':'#a9c1ca','stroke-width':2,'data-cell':i}));
 }
 if(path.length>1)frag.append(svg('polyline',{points:path.map(i=>{const [x,y]=xy(i,n);return (x*100+50)+','+(y*100+50)}).join(' '),fill:'none',stroke:'#19767b','stroke-width':17,'stroke-linecap':'round','stroke-linejoin':'round'}));
 const [sx,sy]=xy(l.s,n),flag=svg('g',{transform:'translate('+(sx*100)+' '+(sy*100)+')','pointer-events':'none','data-start-flag':''});
 flag.append(svg('path',{d:'M28 80V22',fill:'none',stroke:'#153846','stroke-width':5,'stroke-linecap':'round'}),svg('path',{d:'M30 23H77V59H30Z',fill:'#12645f',stroke:'#153846','stroke-width':2,'stroke-linejoin':'round'}));
 const letter=svg('text',{x:53,y:51,'text-anchor':'middle','font-size':28,'font-weight':900,fill:'#fff'});letter.textContent='S';flag.append(letter);frag.append(flag);
 for(const i of [l.g,...l.b]){
  const [x,y]=xy(i,n), wall=l.b.includes(i),t=svg('text',{x:x*100+50,y:y*100+64,fill:wall?'#a5aeb9':'#153c53','text-anchor':'middle','font-size':wall?38:41,'font-weight':800,'pointer-events':'none'});
  t.textContent=wall?'×':'★';frag.append(t);
 }
 const [x,y]=xy(pos,n);frag.append(svg('circle',{cx:x*100+50,cy:y*100+50,r:pos===l.s||pos===l.g?38:22,fill:pos===l.s||pos===l.g?'none':'#fff',stroke:'#124d5d','stroke-width':6}));
 board.replaceChildren(frag);
 $('count').textContent=path.length+' / '+remain(l)+' マス';
 $('streak').textContent=session.mode==='online'?(session.roundLabel?session.roundLabel+'　':'')+'クリア '+session.times.length:session.mode==='speed'?'クリア '+session.times.length:'';
}
function mayPlay(){return game&&session&&!game.locked&&performance.now()>=session.startAt&&performance.now()<session.expires}
function failureReason(dest,path,l){const cur=path[path.length-1];if(dest<0||dest>=l.n*l.n||!adjacent(cur,dest,l.n))return '上下左右のとなりに進みます。';if(l.b.includes(dest))return 'そこは、かべです。';if(path.includes(dest))return 'そのマスは、すでに通っています。';if(cur===l.g)return 'ゴールには、さいごに着こう。';return ''}
function present(msg){if($('status').textContent!==msg)$('status').textContent=msg}
function move(dest){
 if(!mayPlay()||session.mode==='program')return;
 const {l,path}=game, tail=path[path.length-1];if(dest===tail)return;
 if(path.length>1&&dest===path[path.length-2]){path.pop();draw();present('一つ戻しました。');sound('undo');return}
 const why=failureReason(dest,path,l);if(why){present(why);sound('invalid');return}
 path.push(dest);draw();sound('step');
 if(verify(l.id,path))cleared();
 else present(dest===l.g?'まだ通っていないマスがあります。一つ戻そう。':'線の先から続けよう。');
}
function point(e){const rect=board.getBoundingClientRect(),n=game.l.n;return [(e.clientX-rect.left)/rect.width*n,(e.clientY-rect.top)/rect.height*n]}
function indexAt(p,n){const [x,y]=p.map(Math.floor);return x>=0&&x<n&&y>=0&&y<n?y*n+x:-1}
board.addEventListener('pointerdown',e=>{
 if(!mayPlay()||session.mode==='program'||drag||e.button!==0)return;
 const p=point(e), index=indexAt(p,game.l.n), tail=game.path[game.path.length-1];
 if(index!==tail){present('線の先にふれて、続きからなぞろう。');return}
 unlock();drag={id:e.pointerId,p,cell:index};try{board.setPointerCapture(e.pointerId)}catch{}e.preventDefault();
});
function follow(e){if(!drag||drag.id!==e.pointerId||!mayPlay())return;
 const samples=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[];const events=samples.length?samples.concat(e):[e];
 for(const item of events){
 if(!drag||!mayPlay())return;
 const p=point(item),a=drag.p,n=game.l.n,v=drag,steps=Math.min(150,Math.max(1,Math.ceil(Math.hypot(p[0]-a[0],p[1]-a[1])*12)));
 for(let i=1;i<=steps&&drag===v&&mayPlay();i++){const idx=indexAt([a[0]+(p[0]-a[0])*i/steps,a[1]+(p[1]-a[1])*i/steps],n);if(idx!==v.cell){v.cell=idx;if(idx>=0)move(idx);}}
 if(drag===v)v.p=p;
 }
}
board.addEventListener('pointermove',follow);
board.addEventListener('pointerup',e=>{follow(e);if(drag&&drag.id===e.pointerId)drag=null});
for(const name of ['pointercancel','lostpointercapture'])board.addEventListener(name,e=>{if(drag&&drag.id===e.pointerId)drag=null});
function destFrom(i,d,n){const [x,y]=xy(i,n),[dx,dy]=dirs[d],a=x+dx,b=y+dy;return a>=0&&a<n&&b>=0&&b<n?b*n+a:-1}
$('undo').onclick=()=>{if(mayPlay()&&game.path.length>1)move(game.path[game.path.length-2])};
$('reset').onclick=()=>{if(mayPlay()){game.path=[game.l.s];drag=null;draw();present('スタートから、もう一度。');sound('undo')}};
$('go-back').onclick=()=>{if(!session)return;const mode=session.mode;if(mode==='online'&&!confirm('対戦をやめますか？'))return;if(mode==='speed'||mode==='online')goHome();else picker(mode)};
function renderQueue(){
 const q=$('queue');q.replaceChildren();
 if(!prog.length){q.textContent='まだ命令がありません';return}
 prog.forEach((d,i)=>{const b=document.createElement('button');b.textContent=dirs[d][2];b.setAttribute('aria-label',(i+1)+'番目 '+dirs[d][2]);b.setAttribute('aria-pressed',String(i===selected));b.className=i===failure?'fault':i===selected?'active':'';b.disabled=running;b.onclick=()=>{selected=selected===i?-1:i;renderQueue()};q.append(b)})
}
function command(d){
 if(!mayPlay()||running)return;
 if(selected>=0){prog[selected]=d;selected=-1}else if(prog.length<60)prog.push(d);
 failure=-1;renderQueue()
}
document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>command(b.dataset.dir));
$('pop').onclick=()=>{if(!mayPlay()||running||!prog.length)return;prog.splice(selected>=0?selected:prog.length-1,1);failure=selected=-1;renderQueue();sound('undo')};
$('erase').onclick=()=>{if(!mayPlay()||running)return;prog=[];failure=selected=-1;game.path=[game.l.s];draw();renderQueue()};
$('run').onclick=async()=>{
 if(!mayPlay()||running||!prog.length){if(!prog.length)present('先に矢印を入れよう。');return}
 running=true;failure=selected=-1;renderQueue();const token=++runToken,l=game.l;game.path=[l.s];draw();present('実行中…');
 for(let i=0;i<prog.length;i++){
 await new Promise(r=>setTimeout(r,Math.round(240/Number($('rate-select').value))));
 if(token!==runToken||!mayPlay())return;
 const d=prog[i],dest=destFrom(game.path[game.path.length-1],d,l.n),why=failureReason(dest,game.path,l);
 if(why){failure=selected=i;running=false;renderQueue();present((i+1)+'番目 '+dirs[d][2]+' で止まりました。'+why);sound('invalid');return}
 game.path.push(dest);draw();sound('step');
 }
 running=false;renderQueue();
 if(verify(l.id,game.path)){cleared();return}
 present('命令が終わりました。まだクリアしていません。つづきを考えよう。')
};
document.addEventListener('keydown',e=>{if(!mayPlay()||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('select,input,textarea'))return;const d={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R'}[e.key];if(!d)return;e.preventDefault();if(session.mode==='program')command(d);else move(destFrom(game.path[game.path.length-1],d,game.l.n))});
function dialog(title,details,tag,buttons){$('result-title').textContent=title;$('result-details').textContent=details;$('badge').textContent=tag;endButtons=buttons;$('next').hidden=!buttons.next;$('next').textContent=buttons.nextLabel||'つぎのコースへ';$('retry').hidden=!buttons.retry;screen('finish')}
$('next').onclick=()=>endButtons.next?.();$('retry').onclick=()=>endButtons.retry?.();$('leave').onclick=()=>endButtons.leave?endButtons.leave():goHome();
function cleared(){
 if(!mayPlay())return;
 const s=session,g=game,l=g.l,ms=Math.max(1,performance.now()-g.start);
 g.locked=true;drag=null;s.times.push(ms);
 const before=total();
 let fresh=false,best=0;
 if(s.mode!=='online'){const bucket=s.mode==='program'?records.program:records.best;fresh=bucket[l.id]==null||ms<bucket[l.id];if(fresh){bucket[l.id]=ms;save()}best=bucket[l.id]}
 const n=total();sound(fresh?'new':'clear');
 if(s.mode==='online')s.onClear(l.id,g.path.slice());
 if(s.mode==='online'||s.mode==='speed'){
  if(session!==s||game!==g)return;
  present('クリア！');s.i++;
  if(s.i<s.ids.length){openLevel(s.ids[s.i]);if(s.mode==='speed')present('クリア！ つぎの問題です。')}
  else if(s.mode==='speed')speedFinish();else present('結果を待っています…');
  return;
 }
 const mode=s.mode;
 dialog('クリア！','コース '+l.id+'　'+fmt(ms)+' ／ ベスト '+fmt(best)+'\nクリアしたコース：'+n+'／80',n===80&&before<80?'全80コース クリア！':n>before&&n%10===0?n+'コース 達成！':fresh?'新記録！':'やったね！',{next:l.id<80?()=>startSingle(mode,l.id+1):null,retry:()=>startSingle(mode,l.id),leave:()=>picker(mode)});
}
function speedFinish(){
 const s=session;if(!s||s.mode!=='speed')return;
 const count=s.times.length, sum=s.times.reduce((a,b)=>a+b,0),avg=count?fmt(sum/count):'—', old=records.speed[s.bestKey],fresh=!old||count>old.count||count===old.count&&sum<old.sum;
 if(fresh){records.speed[s.bestKey]={count,sum};save()}
 stop();sound('end');
 dialog('タイムアップ！','クリア数：'+count+'　平均：'+avg+'\n最高記録：'+records.speed[s.bestKey].count+'コース',fresh&&count?'新記録！':'スピードモード',{retry:()=>$('go-speed').click(),leave:()=>{speedBest();screen('setup')}});
}
function tick(){
 if(!game||!session||$('game').hidden)return;
 const now=performance.now(),s=session;
 if(s.startAt>now){$('clock').textContent='開始まで '+Math.ceil((s.startAt-now)/1000)+'秒';return}
 if($('status').textContent==='まもなくスタート！')present('S の旗からなぞろう。');
 if(Number.isFinite(s.expires)){
 const left=Math.max(0,s.expires-now);$('clock').textContent='残り '+Math.ceil(left/1000)+'秒';
 if(left<=0){if(s.mode==='speed')speedFinish();else{game.locked=true;present('タイムアップ。結果を待っています…')}}
 }else $('clock').textContent=fmt(Math.max(0,now-game.start));
}
setInterval(tick,90);
$('versus').onclick=()=>{
 stop();if(netClose)netClose();screen('online');
 if(!window.StrokeNet){$('online').textContent='オンライン対戦を読みこめません。';return}
 netClose=StrokeNet.mount($('online'),{ids:diff,verify,start({ids,seconds,delay,onClear,round,rounds}){startSeries('online',ids,seconds,delay,onClear);session.roundLabel=round+'／'+rounds+'回戦';if(game)draw()},between(title,message){stop();dialog(title,message,'オンライン対戦',{leave:goHome})},end(message){stop();sound('end');dialog('対戦終了',message,'オンライン対戦',{leave:goHome})},back:goHome});
};
audioButtons();goHome();
})();
