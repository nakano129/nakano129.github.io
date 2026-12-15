(()=>{'use strict';
const MODES={
 add:{name:'足し算',symbol:'＋'},sub:{name:'引き算',symbol:'−'},
 mul:{name:'掛け算',symbol:'×'},div:{name:'割り算',symbol:'÷'}
};
const KEYS=Object.keys(MODES), WIDTH=10, HEIGHT=5, COUNT=WIDTH*HEIGHT;
const KEY='nakano-math50-v1', TOTAL=COUNT*KEYS.length, PASS=180;
const $=id=>document.getElementById(id), fmt=ms=>(ms/1000).toFixed(1)+'秒';
const range=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
function shuffle(xs){
 const out=xs.slice();
 for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}
 return out;
}
function makeBoard(mode){
 if(mode==='div'){
  const pairs=range(9,1).flatMap(b=>range(9,1).map(answer=>({a:b*answer,b,answer})));
  return {rows:range(HEIGHT,1),cols:range(WIDTH,1),problems:shuffle(pairs).slice(0,COUNT)};
 }
 const rows=shuffle(mode==='sub'?range(10,9):range(10)).slice(0,HEIGHT),cols=shuffle(range(WIDTH));
 const solve=(a,b)=>mode==='add'?a+b:mode==='sub'?a-b:a*b;
 return {rows,cols,problems:rows.flatMap(a=>cols.map(b=>({a,b,answer:solve(a,b)})))};
}
function makeChoices(mode,p){
 const {a,b,answer}=p, hi=mode==='mul'?81:mode==='div'?12:mode==='sub'?18:20;
 const common=mode==='mul'?[answer+a,answer-a,answer+b,answer-b,a+b]:mode==='div'?[answer+1,answer-1,answer+2,answer-2,b]:[answer+1,answer-1,answer+2,answer-2];
 const usable=x=>Number.isInteger(x)&&x>=0&&x<=hi&&x!==answer;
 const near=shuffle([...new Set(common.filter(usable))]);
 const rest=shuffle(range(hi+1).filter(x=>usable(x)&&!near.includes(x)));
 return shuffle([answer,...near.concat(rest).slice(0,2)]);
}
const cleanRecord=x=>!!x&&Number.isInteger(x.score)&&x.score>=0&&x.score<=COUNT&&Number.isFinite(x.ms)&&x.ms>=0;
function load(){
 let raw={};
 try{raw=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
 const results={},best={};
 for(const k of KEYS){
  if(cleanRecord(raw.results?.[k]))results[k]=raw.results[k];
  if(Number.isFinite(raw.best?.[k])&&raw.best[k]>=0)best[k]=raw.best[k];
 }
 return {results,best};
}
let data=load(),g=null,last=null,timer=0,storageFail=false;
const stats=()=>{const complete=KEYS.filter(k=>cleanRecord(data.results[k]));const sum=complete.reduce((s,k)=>s+data.results[k].score,0);return {count:complete.length,sum,passed:complete.length===KEYS.length&&sum>=PASS};};
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(data));storageFail=false;}
 catch{storageFail=true;}
}
function screen(id,focus){
 for(const x of ['home','play','result','teacher'])$(x).hidden=x!==id;
 if(focus) $(focus).focus({preventScroll:true});
 window.scrollTo(0,0);
}
function home(){
 const s=stats();$('progress-title').textContent=s.count+' / 4 コース完了';
 $('progress-note').textContent=s.count===4?(s.passed?'合計 '+s.sum+' / 200問 正解。先生に見せられます。':'合計 '+s.sum+' / 200問 正解。180問まで、あと'+(PASS-s.sum)+'問。コースをえらんでやり直せます。'):'4コースの合計で180問以上正解したら、先生に見せる画面が出ます。';
 $('show-teacher').hidden=!s.passed;$('new-lesson').hidden=s.count===0;$('storage-note').textContent=storageFail?'このブラウザでは記録を保存できません。ページを閉じずに続けてください。':'';
 const cards=$('courses');cards.replaceChildren();
 for(const [id,mode] of Object.entries(MODES)){
  const b=document.createElement('button');b.type='button';b.className='course';b.dataset.mode=id;
  const r=data.results[id];b.classList.toggle('done',!!r);
  const sym=document.createElement('span');sym.className='symbol';sym.setAttribute('aria-hidden','true');sym.textContent=mode.symbol;
  const name=document.createElement('strong');name.textContent=mode.name;
  const progress=document.createElement('small');progress.textContent=r?'完了：'+r.score+' / 50問':'まだ・50問';
  b.append(sym,name,progress);
  if(data.best[id]!==undefined){const e=document.createElement('small');e.textContent='全問正解ベスト '+fmt(data.best[id]);b.append(e);}
  b.onclick=()=>start(id);cards.append(b);
 }
 screen('home','home-title');
}
function buildTable(board,mode){
 const table=$('board');table.replaceChildren();
 const header=table.createTHead().insertRow();
 const corner=document.createElement('th');corner.textContent=MODES[mode].symbol;corner.setAttribute('aria-label',MODES[mode].name);header.append(corner);
 for(const col of board.cols){const th=document.createElement('th');th.scope='col';th.textContent=col;header.append(th);}
 const body=table.createTBody(),cells=[];
 for(const a of board.rows){
  const row=body.insertRow(),th=document.createElement('th');th.scope='row';th.textContent=a;row.append(th);
  for(let i=0;i<WIDTH;i++){const td=row.insertCell();td.innerHTML='&nbsp;';cells.push(td);}
 }
 table.setAttribute('aria-label',mode==='div'?'割り算の進み具合、50マス':'5行10列の計算表');
 return cells;
}
function start(mode){
 clearInterval(timer);
 const board=makeBoard(mode);
 g={mode,problems:board.problems,cells:buildTable(board,mode),i:0,score:0,started:performance.now(),errors:[],locked:false};
 $('play-title').textContent=MODES[mode].name;$('clock').textContent=fmt(0);
 screen('play','play-title');question();timer=setInterval(()=>{if(g)$('clock').textContent=fmt(performance.now()-g.started);},120);
}
function question(){
 const mode=MODES[g.mode],p=g.problems[g.i];
 g.cells[g.i].classList.add('active');g.cells[g.i].setAttribute('aria-current','step');
 $('progress').textContent=(g.i+1)+' / '+COUNT+' 問';
 $('expression').textContent=p.a+' '+mode.symbol+' '+p.b+' ＝ ？';
 g.options=makeChoices(g.mode,p);
 const list=$('choices');
 if(!list.children.length){
  for(let i=0;i<3;i++){
   const b=document.createElement('button');b.type='button';b.className='choice';b.dataset.choice=i+1;
   b.innerHTML='<kbd aria-hidden="true">'+(i+1)+'</kbd><strong></strong>';
   b.addEventListener('click',()=>choose(i));list.append(b);
  }
 }
 g.options.forEach((value,i)=>{const b=list.children[i];b.lastElementChild.textContent=value;b.setAttribute('aria-label','選択肢'+(i+1)+'、答え '+value);});
}
function choose(i){
 if(!g||g.locked||i<0||i>2)return;
 const q=g.problems[g.i],guess=g.options[i],cell=g.cells[g.i];
 cell.className='answered';cell.removeAttribute('aria-current');cell.textContent=guess;
 if(guess===q.answer)g.score++;
 else g.errors.push({index:g.i+1,question:q.a+' '+MODES[g.mode].symbol+' '+q.b,guess,answer:q.answer});
 if(++g.i===COUNT)finish();else question();
}
function finish(){
 const {mode,score,errors,started}=g,ms=Math.round(performance.now()-started);
 g.locked=true;clearInterval(timer);g=null;last={mode,score,ms,errors};
 data.results[mode]={score,ms};
 if(score===COUNT&&(data.best[mode]===undefined||ms<data.best[mode]))data.best[mode]=ms;
 save();
 if(stats().passed)teacher();else result();
}
function result(){
 if(!last){home();return;}
 const {mode,score,ms,errors}=last,s=stats();
 $('result-title').textContent=MODES[mode].name+' 完了！';$('course-score').textContent=score+' / 50問 正解';$('course-time').textContent=fmt(ms);
 $('result-note').textContent=s.count<4?'あと'+(4-s.count)+'コースです。':s.passed?'4コース合計 '+s.sum+' / 200問 正解。':'4コース合計 '+s.sum+' / 200問 正解。180問まであと'+(PASS-s.sum)+'問です。見直して、やり直せます。';
 const next=KEYS.find(k=>!data.results[k]);$('next-course').hidden=!next;
 if(next)$('next-course').onclick=()=>start(next);
 $('retry').onclick=()=>start(mode);$('review').hidden=errors.length===0;$('review').open=false;$('mistakes').replaceChildren();
 for(const e of errors){const li=document.createElement('li');li.textContent=e.index+'問目　'+e.question+' ＝ '+e.answer+'（えらんだ答え：'+e.guess+'）';$('mistakes').append(li);}
 screen('result','result-title');
}
function teacher(){
 const s=stats();if(!s.passed){home();return;}
 $('teacher-percent').textContent=(s.sum/TOTAL*100).toFixed(1).replace(/\.0$/,'')+'％';
 $('teacher-raw').textContent=s.sum+' / 200問 正解';
 $('teacher-courses').replaceChildren();
 for(const k of KEYS){const li=document.createElement('li');li.textContent=MODES[k].name+' '+data.results[k].score+'/50';$('teacher-courses').append(li);}
 $('last-result').hidden=!last;screen('teacher','teacher-title');
}
$('cancel').onclick=()=>{if(g&&confirm('このコースを中断しますか？ 今のコースの途中結果は記録しません。')){clearInterval(timer);g=null;home();}};
$('new-lesson').onclick=()=>{if(confirm('今回の4コースの記録を消しますか？ 全問正解ベストは残ります。')){data.results={};last=null;save();home();}};
$('show-teacher').onclick=teacher;$('teacher-home').onclick=home;$('result-home').onclick=home;
$('last-result').onclick=result;
document.addEventListener('keydown',e=>{
 if(!g||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!['1','2','3'].includes(e.key))return;
 e.preventDefault();choose(Number(e.key)-1);
});
home();
})();
