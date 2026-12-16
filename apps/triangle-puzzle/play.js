'use strict';
const {catalog,newGame}=TrianglePuzzle;
const $=s=>document.getElementById(s);
const board=$('board'), media=matchMedia('(prefers-reduced-motion: reduce)');
const names={equi:['正三角形','せいさんかくけい'],isos:['二等辺三角形','にとうへんさんかくけい'],right:['直角二等辺三角形','ちょっかくにとうへんさんかくけい'],square:['正方形','せいほうけい'],rect:['長方形','ちょうほうけい'],rhomb:['ひし形','ひしがた'],para:['平行四辺形','へいこうしへんけい'],trap:['台形','だいけい'],pent:['五角形','ごかくけい'],hex:['六角形','ろっかくけい'],regular:['正六角形','せいろっかくけい']};
const typeOrder=['rhomb','trap','equi','regular','right','square','rect','para','isos','pent','hex'];
const paint=[null,['赤','あか','--red'],['青','あお','--cyan'],['黄','き','--yellow']];
const ruby=(t,r)=>'<ruby>'+t+'<rt>'+r+'</rt></ruby>';
const name=k=>ruby(...names[k]);
const coords=pts=>pts.map(([x,y])=>x+','+y).join(' ');
const bounds=pts=>{const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]);return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)];};
const fmt=n=>n.toLocaleString('ja-JP');
let options='fancy';
try {if(localStorage.getItem('nakanoTriangleAnimation')==='simple') options='simple';} catch {}
let mode, model, game, stock, current, focus, polys, best, glow, backlog=0, timers=[], shownResults=[], pending;
const cached={};
let ctx;
const voices=new Set();
function soundContext() {
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A) return;
  try {
    ctx ||= new A();
    if(ctx.state!=='running') ctx.resume().catch(()=>{});
  } catch {}
}
function tone(hz,delay,duration,volume,kind='sine') {
  if(!ctx) return;
  try {
    const t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
    o.type=kind;o.frequency.value=hz;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+duration+.015);voices.add(o);
    o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect();};
  } catch {}
}
function playTurn(n) {
  for(const o of voices) {try {o.stop();} catch {}}
  tone(290,0,.065,.045);
  if(n) {
    if(n>=10) [523.25,659.25,783.99,1046.5].forEach((v,i)=>tone(v,.035+.066*i,i===3?.27:.12,.058,'triangle'));
    else {
      const p=[440,493.88,523.25,587.33,659.25,698.46,783.99,880,987.77][n-1];
      tone(p,.035,.13,.06,'triangle');
      if(n>1) tone(p*1.25,.107,.16,.048,'triangle');
    }
  }
}
function after(ms,f) {timers.push(setTimeout(f,ms));}
function outline(shape,sample=false) {
  for(const p of glow){p.setAttribute('points',coords(shape.outline));p.removeAttribute('hidden');}
  glow[0].setAttribute('class','marks '+(sample?'sample-back':'glow-back'));
  glow[1].setAttribute('class','marks '+(sample?'sample-top':'glow'));
}
function clearEffects() {
  timers.forEach(clearTimeout);timers=[];backlog=0;
  glow?.forEach(p=>p.setAttribute('hidden',''));
  $('fx').replaceChildren();
}
function resultBadge(mark,kind='',loud=false) {
  const box=$('fx');box.innerHTML='<div class="badge '+kind+'">'+mark+'</div>';
  if(loud&&!media.matches) for(let i=0;i<9;i++){
    const el=document.createElement('span');el.className='particle';el.textContent=i%3===0?'✦':'•';
    const a=(i/9)*Math.PI*2;
    el.style.setProperty('--dx',Math.round(Math.cos(a)*110)+'px');
    el.style.setProperty('--dy',Math.round(Math.sin(a)*55+27)+'px');box.append(el);
  }
}
function animate(r) {
  const timing=TriangleComboSpeed.clock(), replacing=backlog>0;
  clearEffects();
  const {results,bonus,total}=r,n=results.length;
  if(!n) return;
  if(options==='simple'||media.matches){
    const shape=results.at(-1), short=media.matches||replacing?[shape]:n>3?[...results.slice(0,2),shape]:results;
    backlog=short.length;
    short.forEach((s,i)=>{if(i===0) outline(s); else after(timing(120*i),()=>outline(s));});
    resultBadge(n>1?n+'コンボ　＋'+fmt(total)+'点':name(shape.kind)+'　＋'+fmt(shape.earned)+'点');
    after(timing(120*short.length+320),clearEffects);return;
  }
  // Prefer the new turn over old visual events. Full results are always retained in the side panel.
  const max=replacing?3:7;
  const items=n<=max?results:[...results.slice(0,max-1),results.at(-1)];
  backlog=items.length;
  items.forEach((s,i)=>{
    const show=()=>{
      outline(s);
      resultBadge(name(s.kind)+'　<span class="shine">＋'+fmt(s.earned)+'点</span>',n>=2?'large spark':'large',n>=3&&i===items.length-1);
    };
    if(i===0) show(); else after(timing(135*i),show);
  });
  after(timing(135*items.length),()=>{
    backlog=0;
    glow.forEach(p=>p.setAttribute('hidden',''));
    if(n>1) {
      const cls=n>=5?'rainbow':'shine';
      resultBadge('<span class="'+cls+'">'+(n>=10?'✦ ':'')+n+'コンボ</span>　＋'+fmt(total)+'点<br><span class="bonus">ボーナス ＋'+fmt(bonus)+'点'+(n>items.length?' ／ すべての図形は一覧へ':'')+'</span>','large spark',n>=3);
    }
  });
  after(timing(135*items.length+(n>1?850:420)),clearEffects);
}
function setStyle(v) {
  options=v;
  try {localStorage.setItem('nakanoTriangleAnimation',v);} catch {}
  for(const id of ['fancy','simple']) $(id).setAttribute('aria-pressed',String(v===id));
  clearEffects();
}
function updateStock() {
  for(let c=1;c<=3;c++){
    const el=$('color-'+c);el.disabled=stock[c]===0;
    el.setAttribute('aria-pressed',String(c===current));el.querySelector('.stock-num').textContent=stock[c];
    el.setAttribute('aria-label',paint[c][1]+' のこり '+stock[c]+' まい');
  }
  $('count').innerHTML=game.placed+' / '+model.cells.length+' <span>'+ruby('枚','まい')+'</span>';
}
function updateGuide() {
  $('shape-list').innerHTML=typeOrder.filter(k=>model.kinds[k]).map(k=>{
    const shape=model.kinds[k],p=shape.outline,[x,y,X,Y]=bounds(p),pad=.13;
    return '<button class="shape" data-shape="'+k+'"><svg aria-hidden="true" viewBox="'+[x-pad,y-pad,X-x+pad*2,Y-y+pad*2].join(' ')+'"><polygon points="'+coords(p)+'" fill="#b8d4f4" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><span>'+name(k)+'</span><span class="points">'+shape.n+'枚 '+shape.base+'点</span></button>';
  }).join('');
}
function start(v) {
  clearEffects();
  mode=v; model=cached[mode] ||= catalog(mode);game=newGame(model);
  const n=model.cells.length,a=Math.ceil(n/3);
  stock=[0,a,a,n-2*a];current=1;best=0;focus=0;shownResults=[];
  for(const id of ['equi','right']) $(id).setAttribute('aria-pressed',String(id===v));
  const [x,y,X,Y]=bounds(model.cells.flatMap(c=>c.p)), pad=.09;
  board.setAttribute('viewBox',[x-pad,y-pad,X-x+2*pad,Y-y+2*pad].join(' '));
  board.innerHTML=model.cells.map((c,i)=>{
    const label='うえから '+(c.r+1)+' だん、ひだりから '+(c.c+1)+' ばん';
    return '<polygon class="cell" role="button" data-id="'+i+'" tabindex="'+(i===0?0:-1)+'" aria-label="'+label+'" points="'+coords(c.p)+'"/>';
  }).join('')+'<polygon class="marks" hidden="" aria-hidden="true"/><polygon class="marks" hidden="" aria-hidden="true"/>';
  polys=[...board.querySelectorAll('.cell')];glow=[...board.querySelectorAll('.marks')];
  $('score').textContent='0';$('best').textContent='0';
  $('last').innerHTML='ここに できた'+ruby('図形','ずけい')+'が 出ます';
  $('prompt').textContent='色をえらんで、あいているマスをタップ。';
  $('latest').hidden=true;$('latest').open=false;$('history').replaceChildren();
  updateStock();updateGuide();
}
function choose(c) {if(stock[c]>0){current=c;updateStock();}}
function selectCell(id,toFocus=false) {
  polys[focus].setAttribute('tabindex','-1');
  polys[focus].classList.remove('player-focus');
  focus=id;polys[id].setAttribute('tabindex','0');
  if(toFocus){polys[id].focus();polys[id].classList.add('player-focus');}
}
function place(id) {
  if(!current||!stock[current]||game.colors[id]) return;
  soundContext();
  const color=current, r=game.place(id,color);
  if(!r)return;
  stock[color]--; if(!stock[color]) current=stock.findIndex((n,i)=>i>0&&n>0);
  polys[id].dataset.color=color;
  polys[id].setAttribute('aria-disabled','true');
  polys[id].setAttribute('aria-label',polys[id].getAttribute('aria-label')+'、'+paint[color][1]+'、おきずみ');
  const n=r.results.length;
  if(n) {
    best=Math.max(best,n);
    $('score').textContent=fmt(game.score);$('best').textContent=fmt(best);
    $('last').innerHTML=n>1?n+'コンボ　＋'+fmt(r.total)+'点':name(r.results[0].kind)+'　＋'+fmt(r.total)+'点';
    shownResults=r.results;
    $('history').innerHTML=r.results.map((s,i)=>'<button data-result="'+i+'">'+name(s.kind)+'・'+s.n+'枚　＋'+fmt(s.earned)+'点'+(s.mono?'（おなじ色）':'')+'</button>').join('');
    $('listCount').textContent='('+n+')';
    $('latest').hidden=false;
    animate(r);
  }
  if(game.placed===model.cells.length) {
    $('prompt').innerHTML='ぜんぶ おけました！ '+ruby('合計','ごうけい')+' '+fmt(game.score)+'点。';
  } else $('prompt').innerHTML='あと '+(model.cells.length-game.placed)+' '+ruby('枚','まい')+' おけます。';
  updateStock();
  playTurn(n);
}
function ask(text,cb) {
  if($('confirm').open) return;
  pending=cb;$('question').textContent=text;
  $('confirm').returnValue='no';$('confirm').showModal();
}
$('confirm').addEventListener('close',()=>{if($('confirm').returnValue==='yes') pending?.();pending=null;});
$('stock').innerHTML=paint.slice(1).map((p,i)=>'<button id="color-'+(i+1)+'" data-color="'+(i+1)+'"><span class="dot" style="background:var('+p[2]+')"></span><span>'+ruby(p[0],p[1])+'</span><span class="stock-num"></span></button>').join('');
$('stock').addEventListener('click',e=>{const b=e.target.closest('button[data-color]');if(b) choose(Number(b.dataset.color));});
$('shape-list').addEventListener('click',e=>{
  const k=e.target.closest('[data-shape]')?.dataset.shape;if(!k)return;
  clearEffects();outline(model.kinds[k],true);resultBadge(name(k)+'の'+ruby('見本','みほん'));after(1900,clearEffects);
});
$('history').addEventListener('click',e=>{
  const id=e.target.closest('[data-result]')?.dataset.result;if(id===undefined||!shownResults[id]) return;
  clearEffects();outline(shownResults[id],true);resultBadge(name(shownResults[id].kind)+'　＋'+fmt(shownResults[id].earned)+'点');after(1900,clearEffects);
});
board.addEventListener('click',e=>{const p=e.target.closest('[data-id]');if(!p)return;const i=Number(p.dataset.id);selectCell(i);place(i);});
board.addEventListener('keydown',e=>{
  const columns=mode==='equi'?15:16,d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
  if(d){e.preventDefault();selectCell(Math.max(0,Math.min(polys.length-1,focus+d)),true);}
  if((e.key===' '||e.key==='Enter')&&!e.repeat){e.preventDefault();place(focus);}
});
board.addEventListener('focusout',e=>{if(!board.contains(e.relatedTarget)) polys[focus].classList.remove('player-focus');});
document.addEventListener('keydown',e=>{if(e.target!==$('combo-speed')&&!$('confirm').open&&['1','2','3'].includes(e.key)) choose(Number(e.key));});
for(const id of ['fancy','simple']) $(id).onclick=()=>setStyle(id);
for(const id of ['equi','right']) $(id).onclick=()=>{if(mode!==id){if(game.placed) ask('べつのモードに しますか？',()=>start(id));else start(id);}};
$('reset').onclick=()=>{if(game.placed) ask('はじめから やりなおしますか？',()=>start(mode));};
start('equi');setStyle(options);
