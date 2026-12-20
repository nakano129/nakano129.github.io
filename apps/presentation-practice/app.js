(()=>{'use strict';
const $=id=>document.getElementById(id), keys='nakano.poster.drafts.v1', plain=v=>typeof v==='string'?v.trim():'';
const set=(id,value)=>{$(id).textContent=value}, newTag=(tag,txt)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;return n};
const clock=(ms)=>{const sec=Math.floor(Math.max(0,ms)/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')};
const stopped=stream=>{if(stream)for(const tr of stream.getTracks())tr.stop()};
const box=$('script');let photo='', photoSeq=0, run=null, answering=null, pending=0, serial=0, mainAudio='', phase='setup', level=0, q=[], focusPurpose='read', ac=null, textSize=30, zoom=1, reviewJob=null;
const resultNote='録音を聞いて、次に直したいことを一つ見つけよう。';
const safeMatch=(method,...args)=>{try{window.PresentationMatch?.[method]?.(...args)}catch(e){console.warn('Presentation comparison unavailable',e)}};
const schedule=[{ms:150000,n:1},{ms:210000,n:2},{ms:270000,n:3}];
function view(p){phase=p;for(const id of ['setup','practice','result'])$(id).hidden=id!==p;try{window.scrollTo(0,0)}catch{}}
function openDrafts(){
 const panel=$('drafts'), visible=panel.hidden;panel.hidden=!visible;$('open-drafts').setAttribute('aria-expanded',String(visible));
 if(!visible)return;
 panel.replaceChildren();set('draft-status','');let all;
 try{all=JSON.parse(localStorage.getItem(keys)||'[]');if(!Array.isArray(all))throw 0;}catch{set('draft-status','保存された原稿を開けません。入力・はりつけで使えます。');return}
 const drafts=all.filter(x=>x&&x.fields&&Number.isFinite(x.updated)).sort((a,b)=>b.updated-a.updated).slice(0,3);
 if(!drafts.length){set('draft-status','このブラウザーに保存された原稿はありません。');return}
 for(const d of drafts){
  const f=d.fields,b=newTag('button'),title=newTag('strong',plain(f.title)||'タイトルなし'),date=newTag('small',new Date(d.updated).toLocaleString('ja-JP'));b.append(title,date);
  b.onclick=()=>{
   const exact=plain(f.speech),notes=[f.claim,...(Array.isArray(f.sections)?f.sections.map(x=>x&&x.note):[]),f.summarySpeech||f.summary].map(plain).filter(Boolean).join('\n\n');
   const text=exact||notes;
   if(!text){set('draft-status','この作品には、まだ原稿や話すメモがありません。');return}
   if(box.value.trim()&&box.value.trim()!==text&&!confirm('いま入力した原稿を置きかえてよいですか？ 元の保存データは変わりません。'))return;
   box.value=text;set('draft-status',exact?'保存した原稿を読み込みました。':'原稿欄が空だったため、保存した話すメモを読み込みました。');
   panel.hidden=true;$('open-drafts').setAttribute('aria-expanded','false');
  };panel.append(b);
 }
}
$('open-drafts').onclick=openDrafts;
function clearPhoto(){
 photoSeq++;if(photo)URL.revokeObjectURL(photo);photo='';$('preview').removeAttribute('src');$('poster').removeAttribute('src');$('preview').hidden=true;$('remove-photo').hidden=true;
 $('camera-file').value='';$('library-file').value='';
}
async function photoFile(file){
 if(!file)return;
 const gen=++photoSeq;
 set('photo-status','写真を表示しています…');
 if(file.size>36*1024*1024){set('photo-status','写真が大きすぎます。別の写真をえらんでください。');return}
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url});
  if(gen!==photoSeq)return;
  const ratio=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight));if(!ratio||!img.naturalWidth)throw 0;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));
  const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw 0;
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.87));
  c.width=1;c.height=1;if(!blob)throw 0;if(gen!==photoSeq)return;
  const old=photo;photo=URL.createObjectURL(blob);$('preview').src=photo;$('poster').src=photo;
  if(old)URL.revokeObjectURL(old);
  $('preview').hidden=false;$('remove-photo').hidden=false;zoom=1;resizePhoto();
  set('photo-status','写真を表示しました。このページを閉じるとアプリ内の写真は消えます。');
 }catch{if(gen===photoSeq)set('photo-status','この写真を開けません。別の写真か、JPEG・PNGの画像をえらんでください。')}
 finally{URL.revokeObjectURL(url)}
}
for(const [button,input] of [['take-photo','camera-file'],['choose-photo','library-file']]){
 $(button).onclick=()=>$(input).click();$(input).onchange=()=>{const f=$(input).files[0];$(input).value='';photoFile(f)};
}
$('remove-photo').onclick=()=>{clearPhoto();set('photo-status','練習画面から写真をはずしました。元の写真は消していません。')};
function layout(m){
 if(m!=='text'&&!photo)m='text';
 $('stage').dataset.layout=m;$('text-pane').hidden=m==='photo';$('photo-pane').hidden=m==='text';
 document.querySelectorAll('[data-layout]').forEach(b=>{if(b.tagName==='BUTTON'){b.disabled=!photo&&b.dataset.layout!=='text';b.setAttribute('aria-pressed',String(b.dataset.layout===m))}});
}
document.querySelectorAll('button[data-layout]').forEach(b=>b.onclick=()=>layout(b.dataset.layout));
function resizePhoto(){$('poster').style.width=Math.round(zoom*100)+'%'}
function changeText(delta){textSize=Math.max(18,Math.min(56,textSize+delta));$('readable').style.fontSize=textSize+'px'}
$('text-smaller').onclick=()=>changeText(-3);$('text-larger').onclick=()=>changeText(3);
$('zoom-in').onclick=()=>{zoom=Math.min(4,zoom+.25);resizePhoto()};$('zoom-out').onclick=()=>{zoom=Math.max(.5,zoom-.25);resizePhoto()};$('zoom-reset').onclick=()=>{zoom=1;resizePhoto()};
function audioReady(){try{const A=window.AudioContext||window.webkitAudioContext;ac=ac||new A();if(ac.state==='suspended')ac.resume().catch(()=>{});}catch{}}
function bell(n){
 if(!ac||ac.state!=='running'||document.hidden)return;
 const t=ac.currentTime;
 for(let i=0;i<n;i++){
  for(const [hz,gain,tail] of [[1046.5,.13,.45],[1568,.045,.34],[2790,.023,.25]]){
   const at=t+i*.42,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=hz;o.type='sine';
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(gain,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+tail);
   o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+tail+.014);o.onended=()=>{o.disconnect();g.disconnect()};
  }
 }
}
async function mic(){
 if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('unsupported');
 return navigator.mediaDevices.getUserMedia({audio:true,video:false});
}
let pendingMic=null;
function cancelPendingMic(reason){if(pendingMic)pendingMic(reason)}
function requestMic(){
 return new Promise((resolve,reject)=>{
  let active=true;
  const release=(reason)=>{if(!active)return;active=false;clearTimeout(timer);if(pendingMic===release)pendingMic=null;if(reason)reject(Error(reason));};
  const timer=setTimeout(()=>release('mic-timeout'),10000);pendingMic=release;
  mic().then(stream=>{if(!active){stopped(stream);return}release();resolve(stream)},err=>release(err?.name||'mic-error'));
 });
}
function startRecorder(stream,done){
 const chunks=[];let mr;
 for(const mime of ['audio/mp4','audio/webm;codecs=opus','']){
  try{if(mime&&(!MediaRecorder.isTypeSupported||!MediaRecorder.isTypeSupported(mime)))continue;mr=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);break}catch{}
 }
 if(!mr){stopped(stream);throw Error('recorder')}
 mr.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
 mr.onstop=()=>{stopped(stream);done(chunks.length?new Blob(chunks,{type:chunks[0].type||mr.mimeType||'audio/mp4'}):null)};
 mr.onerror=()=>{stopped(stream);done(null)};
 try{mr.start()}catch(e){stopped(stream);throw e}
 return {mr,stream};
}
function endRecorder(record){if(!record)return;try{if(record.mr.state!=='inactive')record.mr.stop();else stopped(record.stream)}catch{stopped(record.stream)}}
function bindAudio(id,url){const el=$(id);try{el.pause()}catch{}if(url)el.src=url;else{el.removeAttribute('src');try{el.load()}catch{}}el.hidden=!url;}
function dropMain(){bindAudio('speech-audio','');if(mainAudio)URL.revokeObjectURL(mainAudio);mainAudio='';$('delete-speech').hidden=true}
function clearAnswers(){for(const x of q)if(x.url)URL.revokeObjectURL(x.url);q=[];bindAudio('answer-audio','')}
function pendingButtons(b){$('start').disabled=b;$('timer-only').textContent=b?'録音せずに始める（許可待ちをやめる）':'録音せずに始める'}
async function start(want){
 if(phase!=='setup'||want&&pending)return;
 if(!box.value.trim()&&!photo){set('start-status','原稿かポスター写真を一つ用意しよう。');return}
 if(mainAudio&&!confirm('新しい発表を始めると、前の録音は消えます。始めますか？'))return;
 audioReady();const token=++serial;if(!want)cancelPendingMic('cancelled');pending=want?token:0;pendingButtons(want);
 const job={token,t0:0,mark:0,record:null,final:false};let notice='';
 if(want){
  set('start-status','マイクの許可を待っています。つながらないときは、約10秒で録音なしに切り替わります。');
  try{
   const stream=await requestMic();if(token!==serial||phase!=='setup'){stopped(stream);return}
   job.record=startRecorder(stream,blob=>{
    if(serial!==job.token||document.visibilityState==='unloaded')return;
    if(blob?.size){mainAudio=URL.createObjectURL(blob);bindAudio('speech-audio',mainAudio);$('delete-speech').hidden=false;set('speech-status','再生ボタンで聞き直せます。録音：'+clock(job.final?job.duration:performance.now()-job.t0));}
    else set('speech-status','録音を保存できませんでした。');
    if(!job.final)set('mic-status','録音は終了しました。タイマーは続いています。');
   });
  }catch(error){notice=error.message==='mic-timeout'?'マイクにつながらなかったので、録音なしで練習します。':'マイクを使えないため、タイマーだけで練習します。'}
 }else notice='録音なしで練習中';
 if(token!==serial||phase!=='setup')return;
 pending=0;pendingButtons(false);dropMain();clearAnswers();
 const previous=reviewJob;reviewJob=null;
 focusPurpose=$('purpose').value;job.reference=focusPurpose==='read'?box.value.trim():'';
 job.t0=performance.now();run=job;
 set('start-status','');set('time','0:00');set('mic-status',job.record?'● 録音中':notice);
 set('readable',box.value.trim()||'原稿はありません。ポスターを見て話そう。');
 $('readable').scrollTop=0;layout(photo?'both':'text');
 view('practice');job.timer=setInterval(tick,95);
 safeMatch('retire',previous);safeMatch('reset');if(job.record)safeMatch('listen',job);
}
function tick(){
 if(!run)return;
 const e=performance.now()-run.t0;
 set('time',clock(Math.min(e,270000)));
 let latest=null;
 while(run.mark<schedule.length&&schedule[run.mark].ms<=e)latest=schedule[run.mark++];
 if(e>=270000){finish(true,270000);if(latest)bell(latest.n);return}
 if(latest)bell(latest.n);
}
function finish(auto,limited){
 const job=run;if(!job)return;run=null;clearInterval(job.timer);job.final=true;
 job.duration=limited??Math.min(270000,performance.now()-job.t0);
 set('elapsed',clock(job.duration));set('stop-reason',auto?'4分30秒になったので、発表を終了しました。':'発表を終了しました。');
 if(!mainAudio)set('speech-status',job.record?'録音を用意しています…':'今回は録音がありません。');
 set('review-note',focusPurpose==='poster'?'原稿と同じ言い方でなくて大丈夫です。時間と、説明が伝わったかを振り返ろう。':resultNote);
 reviewJob=job;safeMatch('finish',job);endRecorder(job.record);
 view('result');initQuestions();
}
$('start').onclick=()=>start(true);$('timer-only').onclick=()=>start(false);$('stop').onclick=()=>finish(false);$('retry').onclick=()=>{set('start-status',mainAudio?'次の発表を始めると、前の録音は消えます。':'');view('setup')};
$('delete-speech').onclick=()=>{if(confirm('発表の録音を消しますか？')){dropMain();set('speech-status','録音を消しました。');const ref=reviewJob?.reference||'';safeMatch('retire',reviewJob);reviewJob=null;safeMatch('reset');safeMatch('finish',{reference:ref})}};
const banks=window.PRACTICE_QUESTIONS, kinds=['発表の内容をたしかめる','理由やわけを説明する','別の立場から考える'];
function pool(i){const type=$('category').value;return banks[i].filter(x=>x[1]==='all'||x[1]===type)}
function pick(i,except){const choices=pool(i).filter(x=>x[0]!==except);const set=choices.length?choices:pool(i);return set[Math.floor(Math.random()*set.length)][0]}
function initQuestions(){q=banks.map((_,i)=>({text:pick(i,''),url:'',rating:null,duration:0}));level=0;renderQ()}
function renderQ(){
 const a=q[level];if(!a)return;
 set('q-kind',kinds[level]);set('question',a.text);
 document.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.level)===level)));
 document.querySelectorAll('[data-rating]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.rating)===a.rating)));
 bindAudio('answer-audio',a.url);$('answer-delete').hidden=!a.url;
 set('answer-status',a.url?'録音：'+clock(a.duration)+'。ボタンを押して聞いてみよう。':'');
}
function guard(){return answering!==null}
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{if(guard())return;level=Number(b.dataset.level);renderQ()});
document.querySelectorAll('[data-rating]').forEach(b=>b.onclick=()=>{if(!q[level])return;q[level].rating=Number(b.dataset.rating);document.querySelectorAll('[data-rating]').forEach(x=>x.setAttribute('aria-pressed',String(Number(x.dataset.rating)===q[level].rating)))});
$('replace-q').onclick=()=>{
 if(guard())return;const a=q[level];if(a.url&&!confirm('質問を変えると、この質問の録音は消えます。変えますか？'))return;
 if(a.url)URL.revokeObjectURL(a.url);const next=pick(level,a.text);q[level]={text:next,url:'',rating:null,duration:0};renderQ();
};
$('read-q').onclick=()=>{
 if(guard())return;
 try{
  const sp=window.speechSynthesis,voice=sp.getVoices().find(v=>v.localService===true&&/^ja\b/i.test(v.lang));
  if(!voice){set('answer-status','この端末では、端末内の日本語読み上げが使えません。画面を見てね。');return}
  const u=new SpeechSynthesisUtterance(q[level].text);u.voice=voice;u.lang='ja-JP';u.rate=.92;sp.cancel();sp.speak(u);
 }catch{set('answer-status','この端末では読み上げを使えません。')}
};
function answerButtons(b){
 $('answer-start').disabled=b;$('answer-stop').hidden=!b;$('retry').disabled=b;
 $('replace-q').disabled=b;$('read-q').disabled=b;$('answer-delete').disabled=b;document.querySelectorAll('[data-level]').forEach(el=>el.disabled=b);
}
$('answer-start').onclick=async()=>{
 if(guard())return;const a=q[level];if(a.url&&!confirm('新しく録音すると前の答えの録音が消えます。始めますか？'))return;
 $('answer-audio').pause();if(window.speechSynthesis)window.speechSynthesis.cancel();
 const job={record:null,dead:false};answering=job;answerButtons(true);set('answer-status','マイクの許可を待っています。');
 try{
  const stream=await requestMic();if(answering!==job||job.dead||phase!=='result'){stopped(stream);return}
  job.record=startRecorder(stream,blob=>{
   if(job.dead||answering!==job)return;
   clearTimeout(job.timer);answering=null;answerButtons(false);
   if(blob?.size){if(a.url)URL.revokeObjectURL(a.url);a.url=URL.createObjectURL(blob);a.duration=performance.now()-job.start;renderQ();}
   else set('answer-status','答えを録音できませんでした。');
  });
  job.start=performance.now();set('answer-status','● 録音中（最長1分）');job.timer=setTimeout(stopAnswer,60000);
 }catch{if(answering===job){answering=null;answerButtons(false);set('answer-status','マイクを使えません。声に出して答え、自分で振り返ろう。')}}
};
function stopAnswer(){if(!answering)return;const job=answering;clearTimeout(job.timer);if(job.record){endRecorder(job.record);set('answer-status','録音を用意しています…');}else{job.dead=true;cancelPendingMic('cancelled');answering=null;answerButtons(false);set('answer-status','録音をやめました。');}}
$('answer-stop').onclick=stopAnswer;
$('answer-delete').onclick=()=>{if(guard()||!q[level]?.url||!confirm('答えの録音を消しますか？'))return;URL.revokeObjectURL(q[level].url);q[level].url='';renderQ();set('answer-status','答えの録音を消しました。')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
window.addEventListener('pagehide',()=>{
 serial++;pending=0;cancelPendingMic('cancelled');pendingButtons(false);
 safeMatch('retire',reviewJob);reviewJob=null;safeMatch('reset');
 if(run){safeMatch('retire',run);clearInterval(run.timer);endRecorder(run.record);stopped(run.record?.stream);run=null}
 if(answering){answering.dead=true;clearTimeout(answering.timer);endRecorder(answering.record);stopped(answering.record?.stream);answering=null}
 if(window.speechSynthesis)window.speechSynthesis.cancel();
 clearPhoto();dropMain();clearAnswers();view('setup');
});
})();
