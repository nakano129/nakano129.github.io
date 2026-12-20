(()=>{'use strict';
const $=id=>document.getElementById(id);
const base=new URL('../kanji-checker/vendor/',document.currentScript.src);
const HAN=/[\p{Unified_Ideograph}々〆〇]/u;
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[ァ-ヶヽヾ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/[^\p{L}\p{N}々〆〇ー]/gu,'');
const max=3200;
let script='',revision=0,dictionary;
function result(text){$('match-status').textContent=text;$('match-diff').hidden=true;for(const id of ['match-script','match-heard'])$(id).replaceChildren()}
function reset(value=''){revision++;script=value;$('compare-panel').hidden=true;$('match-input').value='';result('')}
function show(job){
 if(!job.reference)return;
 script=job.reference;$('compare-panel').hidden=false;
 result(job.recognizer?'聞き取ったことばをまとめています…':'録音を聞いて、話したことばを入力・はりつけすると比べられます。');
}
function load(){
 if(!dictionary)dictionary=new Promise((resolve,reject)=>{
  const init=()=>window.kuromoji.builder({dicPath:new URL('dict/',base).pathname}).build((err,t)=>err?reject(err):resolve(t));
  if(window.kuromoji){init();return}
  const js=document.createElement('script');js.src=new URL('kuromoji.js',base).href;js.onload=()=>{try{init()}catch(e){reject(e)}};js.onerror=reject;document.head.append(js);
 }).catch(e=>{dictionary=null;throw e});
 return dictionary;
}
function pronunciation(t,s){
 // Preserve word boundaries and punctuation while looking up pronunciations.
 return t.tokenize(s.normalize('NFKC')).map(x=>{
  if(!HAN.test(x.surface_form))return clean(x.surface_form);
  if(!x.reading||x.reading==='*')throw Error('reading');
  if(x.pos_detail_1==='固有名詞'&&x.word_type!=='KNOWN')throw Error('reading');
  return clean(x.reading);
 }).join('');
}
function edit(a,b){
 a=Array.from(a);b=Array.from(b);if(!a.length||!b.length||a.length>max||b.length>max)return null;
 const row=b.length+1,dir=new Uint8Array((a.length+1)*row);
 let prev=new Uint16Array(row),next=new Uint16Array(row);
 for(let j=1;j<row;j++){prev[j]=j;dir[j]=3}
 for(let i=1;i<=a.length;i++){
  next[0]=i;dir[i*row]=2;
  for(let j=1;j<row;j++){
   const same=a[i-1]===b[j-1], sub=prev[j-1]+(same?0:1), del=prev[j]+1, ins=next[j-1]+1;
   if(sub<=del&&sub<=ins){next[j]=sub;dir[i*row+j]=same?0:1}
   else if(del<=ins){next[j]=del;dir[i*row+j]=2}
   else{next[j]=ins;dir[i*row+j]=3}
  }
  [prev,next]=[next,prev];
 }
 const parts=[[],[]];
 for(let i=a.length,j=b.length;i||j;){
  const d=dir[i*row+j];
  if(d!==3)parts[0].push([a[--i],d!==0]);
  if(d!==2)parts[1].push([b[--j],d!==0]);
 }
 return {distance:prev[b.length],score:Math.max(0,100*(1-prev[b.length]/a.length)),parts:parts.map(p=>p.reverse())};
}
function render(id,parts){
 const dst=$(id);let text='',isMark=false;
 function flush(){if(!text)return;if(isMark){const m=document.createElement('mark');m.textContent=text;dst.append(m)}else dst.append(document.createTextNode(text));text=''}
 for(const [ch,marked] of parts){if(marked!==isMark){flush();isMark=marked}text+=ch}
 flush();
}
async function compare(){
 if($('compare-panel').hidden)return;
 const version=++revision,raw=$('match-input').value,normalized=clean(script),other=clean(raw);
 if(!other||!normalized){result('比べるには、原稿と話したことばが必要です。');return}
 if(Array.from(normalized).length>max||Array.from(other).length>max){result('文が長すぎます。3200字までの短い原稿で試してください。');return}
 let a=normalized,b=other,reading=false;const needs=(a!==b&&HAN.test(a+b));
 if(needs){
  result('漢字の読み方をたしかめています…');
  try{const t=await load();if(version!==revision)return;a=pronunciation(t,script);b=pronunciation(t,raw);reading=true;}
  catch{if(version===revision)result('漢字の読みを決められないため、一致率は出しません。原稿と話したことばをひらがなで試すか、録音を聞き直してください。');return}
 }
 const m=edit(a,b);
 if(!m){result('読み方に直した文が長すぎるか、比べられる文字がありません。');return}
 result('原稿との一致率（参考）：'+(m.distance===0?'100':Math.min(99.9,Math.round(m.score*10)/10))+'％');
 if(m.distance){$('match-diff-label').textContent=reading?'読み方のちがい（色と下線）':'文字のちがい（色と下線）';render('match-script',m.parts[0]);render('match-heard',m.parts[1]);$('match-diff').hidden=false}
}
$('match-run').onclick=compare;
$('match-input').addEventListener('input',()=>{revision++;result('')});
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let available=false;
try{if(Recognition&&Recognition.prototype&&typeof Recognition.available==='function'&&'processLocally' in Recognition.prototype){
 const toggle=$('local-recognition'),notice=$('local-recognition-status');$('local-recognition-option').hidden=false;
 toggle.onclick=async()=>{
  if(available){available=false;toggle.textContent='端末内の音声認識を使う';notice.textContent='';return}
  toggle.disabled=true;
  try{available=await Recognition.available({langs:['ja-JP'],processLocally:true})==='available'}
  catch{available=false}
  finally{toggle.disabled=false}
  if(available){toggle.textContent='端末内の音声認識をやめる';notice.textContent='原稿を読む練習で使えます。'}
  else notice.textContent='端末内の日本語音声認識は使えません。練習のあとに文字を入れてくらべられます。';
 };
}
}catch{}
const stopLocal=job=>{
 if(!job.recognizer||job.recognitionEnded)return;
 try{job.recognizer.stop()}catch{job.recognitionEnded=true}
};
function deliver(job){
 if(!job.final||job.retired||job.delivered||!job.recognitionEnded||$('compare-panel').hidden)return;
 job.delivered=true;
 if($('match-input').value.trim()){return}
 const parts=(job.speech||[]),joined=parts.map(p=>p.text).join('');
 if(job.recognitionFailed||!parts.length||parts.some(p=>!p.final||(p.confidence>0&&p.confidence<.25))||clean(joined).length<Math.min(4,clean(job.reference).length)){
  result('うまく聞き取れませんでした。一致率は出しません。録音を聞くか、話したことばを入力してください。');return;
 }
 $('match-input').value=joined;compare();
}
function listen(job){
 if(!job.reference||!available)return;
 try{
  const rec=new Recognition();rec.processLocally=true;if(rec.processLocally!==true)return;
  rec.lang='ja-JP';rec.continuous=true;rec.interimResults=true;job.speech=[];
  rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const x=e.results[i];job.speech[i]={text:x[0].transcript,confidence:x[0].confidence,final:x.isFinal}}job.speech.length=e.results.length};
  rec.onerror=()=>{job.recognitionFailed=true};
  rec.onend=()=>{job.recognitionEnded=true;if(!job.final)job.recognitionFailed=true;clearTimeout(job.recognitionTimer);deliver(job)};
  job.recognizer=rec;rec.start();
 }catch{job.recognitionFailed=true;job.recognitionEnded=true}
}
function finish(job){
 show(job);
 if(!job.recognizer)return;
 if(job.recognitionEnded){deliver(job);return}
 stopLocal(job);
 if(job.recognitionEnded){deliver(job);return}
 job.recognitionTimer=setTimeout(()=>{job.recognitionFailed=true;job.recognitionEnded=true;try{job.recognizer.abort()}catch{}deliver(job)},2200);
}
function retire(job){if(!job)return;job.retired=true;job.speech=null;clearTimeout(job.recognitionTimer);if(job.recognizer){job.recognizer.onresult=null;job.recognizer.onend=null;try{job.recognizer.abort()}catch{}}}
window.PresentationMatch={reset,listen,finish,retire};
})();
