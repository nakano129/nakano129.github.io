"use strict";
const $=id=>document.getElementById(id), v=$('video');
let stream=null,rec=null,recorded=[],timer=null,blob=null,url=null,videoName='recording',tf=[],idx=0,a=null,b=null,lastPair=null,markError='',records=[],metadata=null,serial=0,seekSerial=0,seekBusy=false,live=false,recording=false,estimated=false,sourceKind='',previewFPS=null;
function note(s,w=false){$('status').textContent=s;$('status').classList.toggle('warn',w)}
function pause(){v.pause();$('play').textContent='再生'}
function clearMarks(){a=b=null;lastPair=null;markError='';render()}
function stopStream(){if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}live=false;v.srcObject=null}
function clearVideo(){serial++;seekSerial++;clearTimeout(timer);if(rec&&rec.state!=='inactive'){rec.onstop=null;rec.stop()}rec=null;recording=false;recorded=[];stopStream();pause();v.removeAttribute('src');v.load();if(url)URL.revokeObjectURL(url);url=null;blob=null;tf=[];metadata=null;idx=0;seekBusy=false;a=b=null;lastPair=null;markError='';$('placeholder').classList.remove('hide');render()}
function render(){
 const ready=tf.length>0&&!live&&!recording;const canPick=ready&&!seekBusy&&v.paused;
 $('camera').disabled=recording||live;$('file').disabled=recording||live;$('sample').disabled=recording||live;$('record').disabled=!live||recording;$('stop').disabled=!recording;$('save').disabled=!blob||recording;$('discard').disabled=!blob&&!live&&!recording;
 $('seek').disabled=!ready;$('seek').max=Math.max(0,tf.length-1);$('seek').value=idx;
 ['back10','back','next','next10','play'].forEach(id=>$(id).disabled=!ready);
 const hasRoom=records.length<6;
 const expectStart=a===null||b!==null;
 $('startmark').disabled=!canPick||!hasRoom||!expectStart;
 $('endmark').disabled=!canPick||!hasRoom||expectStart;
 $('startmark').dataset.expected=String(!$('startmark').disabled);
 $('endmark').dataset.expected=String(!$('endmark').disabled);
 $('frame').textContent=ready?(seekBusy?'移動中…':'コマ '+(idx+1)+' / '+tf.length):'コマ —';$('position').textContent=ready?tf[idx].toFixed(3)+' 秒':'— 秒';
 $('marks').textContent=!hasRoom?'6回分を記録しました。':a===null?'最初の接地開始を指定してください':b===null?'接地開始：'+(a+1)+' コマ目　次は接地終わりを指定':'接地終わり：'+(b+1)+' コマ目　次の接地開始を指定';
 $('resultContact').textContent=b!==null&&a!==null?(tf[b+1]-tf[a]).toFixed(3)+' 秒':lastPair?lastPair.contact.toFixed(3)+' 秒':'— 秒';
 $('resultFlight').textContent=b===null&&lastPair?lastPair.flight.toFixed(3)+' 秒':'— 秒';
 $('markError').textContent=markError;$('markError').classList.toggle('hide',!markError);
 $('quality').textContent=ready?(estimated?'参考値・録画の時刻未検証':metadata?.fps?metadata.fps.toFixed(1)+' fps相当（動画時刻）':'動画のフレーム時刻'):'—';
 renderRecords();
}
function renderRecords(){let html='';for(let i=0;i<6;i++){const r=records[i];const value=k=>r?(r.est?'約 ':'')+r[k].toFixed(3):'—';html+='<tr><td>'+(i+1)+'</td><td>'+value('contact')+'</td><td>'+value('flight')+'</td><td>'+(r?'<button data-remove="'+i+'" aria-label="'+(i+1)+'回目を削除">消す</button>':'—')+'</td></tr>'}$('rows').innerHTML=html;$('rows').querySelectorAll('button').forEach(btn=>btn.onclick=()=>{const removed=records.splice(Number(btn.dataset.remove),1)[0];if(removed===lastPair)lastPair=null;render()});for(let [key,id] of [['contact','avgC'],['flight','avgF']]){$(id).textContent=records.length?(records.some(r=>r.est)?'約 ':'')+(records.reduce((s,r)=>s+r[key],0)/records.length).toFixed(3)+' 秒':'—'}$('csv').disabled=!records.length}
// A complete cycle is first contact → last contact frame → next contact. The next contact also
// begins the next cycle; moving the playhead backwards is safe, marking is not.
function cycleDuration(times,first,last,next){
 const boundary=last+1;
 if(!(first<last&&boundary<=next&&next<times.length))throw Error('invalid cycle');
 return {contact:times[boundary]-times[first],flight:times[next]-times[boundary],contactFrames:boundary-first,flightFrames:next-boundary};
}
function mark(kind){
 if(seekBusy||!v.paused||!tf.length||records.length>=6)return;
 const previous=b!==null?b:a;
 if(previous!==null&&idx<=previous){markError='エラー：前の指定より後のコマを選んでください。';render();return}
 const expected=a===null||b!==null?'contact':'lift';
 if(kind!==expected){markError=expected==='contact'?'エラー：先に接地開始を指定してください。':'エラー：次は接地終わりを指定してください。';render();return}
 if(kind==='lift'&&idx+1>=tf.length){markError='エラー：最後の動画コマは接地終わりに指定できません。次のコマが必要です。';render();return}
 markError='';
 if(a===null){a=idx;lastPair=null}
 else if(b===null){b=idx;lastPair=null}
 else{const pair={...cycleDuration(tf,a,b,idx),fps:metadata?.fps||null,est:estimated};records.push(pair);lastPair=pair;a=idx;b=null}
 render();
}
$('startmark').onclick=()=>mark('contact');$('endmark').onclick=()=>mark('lift');$('clearMark').onclick=clearMarks;
$('clearRecords').onclick=()=>{if(!records.length||confirm(window.ReadingUI.plain('6回分の計測記録を消しますか？'))){records=[];clearMarks()}};
function download(data,name){const u=URL.createObjectURL(data), el=document.createElement('a');el.href=u;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}
$('csv').onclick=()=>download(new Blob(['\ufeff回,接地時間（秒）,滞空時間（秒）,接地コマ数,滞空コマ数,FPS,参考値\n'+records.map((r,i)=>[i+1,r.contact.toFixed(6),r.flight.toFixed(6),r.contactFrames,r.flightFrames,r.fps??'',r.est?'参考':'動画時刻'].join(',')).join('\n')],{type:'text/csv;charset=utf-8'}),'接地滞空計測.csv');
$('discard').onclick=()=>{clearVideo();note('動画を破棄しました。測定記録は残っています。')};
$('save').onclick=async()=>{if(!blob)return;const ext=blob.type.includes('webm')?'webm':videoName.toLowerCase().endsWith('.mov')?'mov':'mp4';const name='計測動画.'+ext;try{const f=new File([blob],name,{type:blob.type||'video/mp4'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'計測動画'});return}}catch(e){if(e.name==='AbortError')return}download(blob,name)};
function locate(t){let low=0,hi=tf.length-1;while(low<hi){const mid=(low+hi+1)>>1;if(tf[mid]<=t+0.0005)low=mid;else hi=mid-1}return low}
function go(n){if(!tf.length||live)return;pause();idx=Math.min(tf.length-1,Math.max(0,n|0));const token=++seekSerial;seekBusy=true;render();const target=tf[idx]+Math.min(0.001,(tf[idx+1]===undefined?0.002:tf[idx+1]-tf[idx])/4);try{v.currentTime=Math.min(v.duration||target,target)}catch(e){seekBusy=false;render();return}
 const done=()=>{if(token!==seekSerial)return;seekBusy=false;render()};v.addEventListener('seeked',done,{once:true});setTimeout(()=>{if(token===seekSerial&&!v.seeking)done()},1000);
}
$('seek').oninput=e=>go(+e.target.value);for(let [id,delta] of [['back10',-10],['back',-1],['next',1],['next10',10]])$(id).onclick=()=>go(idx+delta);
$('play').onclick=async()=>{if(v.paused){seekBusy=false;try{await v.play();$('play').textContent='停止';render()}catch(e){note('再生できませんでした。コマ送りを試してください。',true)}}else{pause();idx=locate(v.currentTime);render()}};
v.addEventListener('timeupdate',()=>{if(!live&&!v.paused&&tf.length){idx=locate(v.currentTime);$('seek').value=idx;$('frame').textContent='コマ '+(idx+1)+' / '+tf.length;$('position').textContent=tf[idx].toFixed(3)+' 秒'}});
v.addEventListener('ended',()=>{pause();render()});v.addEventListener('error',()=>{if(!live&&blob)note('この端末では動画を再生できません。別の元動画を試してください。',true)});
// ISO BMFF/QuickTime: read movie metadata without sending video anywhere.
// stts defines decode sample intervals; ctts supplies presentation order.
// Reject multi-segment/re-timed edits for precision rather than silently
// treating slowed playback as original capture time.
async function parseTimes(file){
 const read=async(s,n)=>new DataView(await file.slice(s,s+n).arrayBuffer());
 function tag(d,o){return String.fromCharCode(...Array.from({length:4},(_,i)=>d.getUint8(o+i)))}
 async function top(){let p=0;while(p+8<=file.size){let d=await read(p,16),n=d.getUint32(0),h=8,k=tag(d,4);if(n===1){n=d.getUint32(8)*4294967296+d.getUint32(12);h=16}else if(n===0)n=file.size-p;if(n<h||p+n>file.size)throw Error('ファイル構造を確認できません');if(k==='moov'){if(n>24*1024*1024)throw Error('動画情報が大きすぎます');return read(p+h,n-h)}p+=n}throw Error('MOV/MP4の時刻情報なし')}
 const d=await top();function U(p){return d.getUint32(p)}function S(p){return d.getInt32(p)}function I64(p,signed=false){return (signed?S(p):U(p))*4294967296+U(p+4)}
 function boxes(s,e){let out=[];while(s+8<=e){let n=U(s),h=8,k=tag(d,s+4);if(n===1){n=I64(s+8);h=16}else if(n===0)n=e-s;if(n<h||s+n>e)break;out.push({k,p:s+h,e:s+n});s+=n}return out}const children=b=>b?boxes(b.p,b.e):[];const one=(b,k)=>children(b).find(x=>x.k===k);const root={p:0,e:d.byteLength};
 const movie=one(root,'mvhd');const movieScale=movie?U(movie.p+(d.getUint8(movie.p)===1?20:12)):0;
 for(const tr of children(root).filter(x=>x.k==='trak')){
  const mdia=one(tr,'mdia'),hdlr=one(mdia,'hdlr');if(!hdlr||tag(d,hdlr.p+8)!=='vide')continue;
  const mdhd=one(mdia,'mdhd'),scale=mdhd?U(mdhd.p+(d.getUint8(mdhd.p)===1?20:12)):0;if(!scale)throw Error('動画の時間単位が不明');
  const stbl=one(one(mdia,'minf'),'stbl'),stts=one(stbl,'stts'),ctts=one(stbl,'ctts');if(!stts)throw Error('記録時刻を取得できません');
  let t=0,pts=[],intervals=[],cnt=U(stts.p+4);if(!cnt||stts.p+8+cnt*8>stts.e)throw Error('時刻テーブルなし（分割録画等）');
  for(let i=0;i<cnt;i++){let n=U(stts.p+8+i*8),delta=U(stts.p+12+i*8);if(!delta||pts.length+n>200000)throw Error('サンプル数または間隔異常');for(let j=0;j<n;j++){pts.push(t);intervals.push(delta);t+=delta}}
  if(pts.length<2)throw Error('2コマ以上の動画が必要です');
  if(ctts){let n=U(ctts.p+4),v=d.getUint8(ctts.p),p=0;if(ctts.p+8+n*8>ctts.e)throw Error('時刻整合性不明');for(let i=0;i<n;i++){let c=U(ctts.p+8+i*8),off=v===1?S(ctts.p+12+i*8):U(ctts.p+12+i*8);for(let j=0;j<c;j++){if(p>=pts.length)throw Error('時刻整合性不明');pts[p++]+=off}}if(p!==pts.length)throw Error('時刻整合性不明')}
  pts.sort((a,b)=>a-b);
  let offset=pts[0], leading=0; const ed=one(one(tr,'edts'),'elst');
  if(ed){const vers=d.getUint8(ed.p),n=U(ed.p+4),stride=vers===1?20:12,els=[];if(!movieScale||ed.p+8+n*stride>ed.e)throw Error('編集情報不明');for(let i=0;i<n;i++){let p=ed.p+8+i*stride,du=vers===1?I64(p):U(p),mt=vers===1?I64(p+8,true):S(p+4),rate=d.getInt16(p+(vers===1?16:8))+d.getUint16(p+(vers===1?18:10))/65536;els.push({du,mt,rate})}if(els.some(e=>e.rate!==1)||els.filter(e=>e.mt>=0).length!==1)throw Error('スロー再生・複数編集区間：元の撮影時刻を保証できません');const e=els.find(e=>e.mt>=0);offset=e.mt;leading=els[0].mt<0?els[0].du/movieScale:0;pts=pts.filter(p=>p>=offset-0.01&&p<offset+(e.du/movieScale)*scale+0.01)}
  const times=pts.map(p=>Math.max(0,(p-offset)/scale+leading));
  if(times.length<2||times.some((x,i)=>i&&x<=times[i-1]))throw Error('フレーム時刻が重複または不足');
  const dt=times.slice(1).map((x,i)=>x-times[i]);const fps=(times.length-1)/(times[times.length-1]-times[0]);const variable=dt.some(x=>Math.abs(x-1/fps)>Math.max(0.0001,0.02/fps));return {times,fps,variable}
 }
 throw Error('動画トラックが見つかりません');
}
function offerApprox(reason,fps){
 note(reason+'\n正確なコマ時刻は確認できません。参考測定を行う場合のみFPSを選択してください。',true);
 $('status').appendChild(document.createElement('br'));const sel=document.createElement('select');sel.setAttribute('aria-label','参考測定のFPS');sel.style.cssText='margin-top:8px;padding:10px;font-size:16px;max-width:100%';for(const x of [['','参考FPSを選ぶ'],['30','30fps'],['50','50fps'],['60','60fps'],['120','120fps'],['240','240fps']]){let o=document.createElement('option');o.value=x[0];o.textContent=x[1];sel.appendChild(o)}$('status').appendChild(sel);const btn=document.createElement('button');btn.textContent='参考計測で開く';btn.style.marginLeft='8px';$('status').appendChild(btn);btn.disabled=true;sel.onchange=()=>btn.disabled=!sel.value;btn.onclick=()=>{const f=Number(sel.value);if(!f||!isFinite(v.duration)||v.duration>3600)return;tf=Array.from({length:Math.max(1,Math.ceil(v.duration*f))},(_,i)=>i/f);metadata={fps:f};estimated=true;note('参考計測 '+f+'fps（仮定値）。フレームの実時刻・元の撮影速度は未確認です。',true);go(0);render()};if(fps&&[30,50,60,120,240].includes(Math.round(fps))){sel.value=String(Math.round(fps));btn.disabled=false}
}
async function loadVideo(file,kind='file',fpsHint=null){
 clearVideo();let job=serial;blob=file;sourceKind=kind;videoName=file.name||'recording';url=URL.createObjectURL(file);v.src=url;v.muted=true;v.controls=false;$('placeholder').classList.add('hide');note('動画の時刻情報を確認中…');render();
 let parsed=null,err=null;
 const loaded=new Promise((resolve,reject)=>{if(v.readyState>=1)return resolve();v.addEventListener('loadedmetadata',resolve,{once:true});v.addEventListener('error',reject,{once:true});setTimeout(()=>reject(Error('動画の読み込みに時間がかかっています')),10000)});
 try{parsed=await parseTimes(file)}catch(e){err=e.message}
 try{await loaded}catch(e){if(job!==serial)return;note('動画を開けません。対応する短いMOV／MP4をお試しください。',true);render();return}
 if(job!==serial)return;if(!isFinite(v.duration)||v.duration<=0){note('動画の長さを確認できません。',true);return}
 if(parsed){const usable=parsed.times.filter(t=>t<v.duration+0.002);if(usable.length<2){offerApprox('動画の時刻と再生時間の対応が不明です。',fpsHint);return}tf=usable;metadata=parsed;estimated=false;const fps=parsed.fps;note('動画のフレーム時刻：'+fps.toFixed(1)+' fps相当'+(parsed.variable?'（可変間隔）':'')+'。'+(fps<100?'\n120fps推奨：この動画は時間分解能が低いため、細かな差の評価には注意してください。':'')+'\n元の撮影時刻を保持した動画で使用してください。',fps<100||parsed.variable);go(0);render()}
 else offerApprox((err||'フレーム情報が不明')+'。',fpsHint);
}
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadVideo(f)};
$('sample').onclick=async()=>{try{note('サンプルを読み込んでいます…');let r=await fetch('sample.mp4?v=1.0.3');if(!r.ok)throw Error();let f=await r.blob();await loadVideo(f,'sample')}catch(e){note('サンプルを開けませんでした。',true)}};
$('camera').onclick=async()=>{clearVideo();if(!navigator.mediaDevices?.getUserMedia){note('ブラウザーがカメラに対応していません。HTTPSで開くか、動画を読み込んでください。',true);return}let job=serial;note('カメラの許可を確認中…');$('camera').disabled=true;try{let s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:120,max:120},facingMode:{ideal:'environment'}},audio:false});if(job!==serial){s.getTracks().forEach(t=>t.stop());return}stream=s;live=true;v.srcObject=s;v.muted=true;await v.play();$('placeholder').classList.add('hide');const set=s.getVideoTracks()[0].getSettings();previewFPS=set.frameRate||null;note('カメラ設定：'+(set.width||'?')+'×'+(set.height||'?')+' / '+(previewFPS?previewFPS.toFixed(1)+'fps':'FPS不明')+'\n'+(previewFPS&&previewFPS>=100?'撮影開始できます。録画後に時刻情報を再確認します。':'120fpsを取得できていません。高精度が必要なら標準カメラの元動画を読み込んでください。'),!previewFPS||previewFPS<100);render()}catch(e){stopStream();note('カメラが開けませんでした。権限を確認するか、動画を読み込んでください。',true);render()}};
$('record').onclick=()=>{if(!stream||recording)return;if(!window.MediaRecorder){note('このブラウザーは直接録画に対応していません。動画読込をお試しください。',true);return}try{const types=['video/mp4','video/webm;codecs=vp8','video/webm'];let mime=types.find(x=>MediaRecorder.isTypeSupported?.(x));rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:8000000}:{});recorded=[];rec.ondataavailable=e=>{if(e.data.size)recorded.push(e.data)};rec.onerror=()=>{recording=false;clearTimeout(timer);stopStream();note('録画に失敗しました。再試行してください。',true);render()};rec.onstop=()=>{clearTimeout(timer);recording=false;let data=new Blob(recorded,{type:rec.mimeType||mime||'video/mp4'}),hint=previewFPS;recorded=[];stopStream();loadVideo(data,'camera',hint)};rec.start();recording=true;note('録画中（最大20秒）');render();timer=setTimeout(()=>{if(rec&&rec.state==='recording')rec.stop()},20000)}catch(e){note('録画に失敗しました。動画読込を試してください。',true);render()}};
$('stop').onclick=()=>{if(rec&&rec.state==='recording'){rec.stop();note('録画を処理中…');$('stop').disabled=true}};
window.addEventListener('pagehide',()=>{clearTimeout(timer);if(rec&&rec.state!=='inactive'){rec.onstop=null;rec.stop()}stopStream();if(url)URL.revokeObjectURL(url);recorded=[];blob=null;records=[]});
document.addEventListener('keydown',e=>{if(e.target.matches('input,button,select,textarea'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(idx+(e.key==='ArrowLeft'?-1:1))}});
render();
