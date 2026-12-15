'use strict';
const $=id=>document.getElementById(id), el=(tag,str)=>{const x=document.createElement(tag);if(str!=null)x.textContent=str;return x};
const words={
title:['NAKANO かんじチェッカー','NAKANO 漢字チェッカー'],settings:['チェックの せってい','チェックの設定'],grade:['がくねん','学年'],scope:['ならった かんじ','習った漢字'],ruby:['ふりがな','読み仮名'],size:['もじの おおきさ','文字の大きさ'],
prev:['まえの がくねんまで','前学年まで'],curr:['いまの がくねんまで','現在の学年まで'],custom:['ならった かんじを えらぶ','習った漢字を個別に選ぶ'],customhelp:['まえの がくねんの かんじは はいっています。ことし ならった かんじを えらびます。','前学年までの漢字は含まれます。今の学年で習った漢字を選びます。'],all:['ぜんぶ えらぶ','すべて選ぶ'],none:['えらびなおす','すべて外す'],redruby:['まだの かんじだけ','未習漢字だけ'],wordruby:['まだの かんじを ふくむ ことば','未習漢字を含む言葉'],allruby:['ぜんぶの かんじ','すべての漢字'],
essay:['ぶんしょう','作文'],clear:['けす','クリア'],copy:['コピーする','コピーする'],copied:['コピーしました','コピーしました'],copyerr:['ぶんしょうを えらんで、キーボードで コピーしてください。','作文を選択し、キーボードでコピーしてください。'],check:['かんじを チェックする','漢字をチェックする'],again:['もういちど チェックする','もう一度チェックする'],checking:['しらべています…','確認しています…'],result:['チェックの けっか','チェック結果'],legend:['あか・にじゅうせん：まだの かんじ　あお・てんせん：かんじの ヒント。おすと みられます。','赤・二重線：未習漢字　青・破線：漢字のヒント。押すと詳細を見られます。'],done:['チェックが おわりました！','チェックが終わりました！'],notproof:['ぶんしょうが ぜんぶ あっている という いみでは ありません。さいごに じぶんで よみなおしましょう。','作文全体の正しさを保証するものではありません。最後に自分で読み直しましょう。'],
privacy:['さくぶんは この ブラウザーだけに のこります。みんなで つかう ききでは、なまえなどを のこさないように しましょう。','作文はこのブラウザー内だけに保存されます。共用端末では、氏名などの個人情報を残さないようにしてください。'],saved:['ほぞんしました','保存しました'],saveerr:['ほぞんできません。あきが ないか、ほぞんが できない せっていです。ぶんしょうを コピーして ください。','保存できません。空き容量またはブラウザーの保存設定を確認し、作文をコピーして退避してください。'],loaderr:['じしょを よみこめませんでした。ページを ひらきなおしてください。','辞書を読み込めませんでした。ページを開き直してください。'],
history:['まえに かいた ぶんしょう','作文の履歴'],search:['ことばで さがす','キーワードで検索'],erase:['りれきを ぜんぶ けす','履歴を一括削除'],del:['けす','削除'],more:['つぎの 20けんを みる','次の20件を表示'],empty:['ぶんしょうは ありません。','作文はありません。'],working:['さがしています…','検索しています…'],readinglist:['じぶんで なおした よみかた','自分で登録した読み仮名'],hint:['ヒントを みる','ヒントを見る'],candidate:['いみを かんがえて、つかう かんじを えらびましょう。ひらがなの ままでも だいじょうぶです。','文に合う意味かを考えて選びましょう。ひらがなのままでもかまいません。'],keep:['そのままで よい','そのままでよい'],undo:['もういちど みなおす','もう一度見直す'],jump:['ここを じぶんで なおす','作文の該当箇所へ移動'],reading:['ことばの よみかた','語の読み仮名'],missing:['よみかたを たしかめて ください。','読み仮名を確認してください。'],outside:['しょうがっこうの はいとうがい','小学校の配当外'],save:['ほぞん','保存'],cancel:['やめる','戻る'],yes:['けす','消す'],confirm:['ほんとうに けしても いいですか？','本当に消してもいいですか？'],clearhelp:['まえに かいた ぶんしょうは、あとから もういちど みることが できます。','入力した文章は、作文の履歴からもう一度見ることができます。'],deletehelp:['けした りれきは もとに もどせません。','削除した履歴は元に戻せません。'],readhelp:['よみは ひらがなか カタカナで かいて ください。','読みはひらがなかカタカナで入力してください。'],readscope:['まえと あとの もじが おなじ ところで つかいます。じしょの よみと ちがうことが あります。','同じ語と前後の文字が一致する箇所に使います。辞書の読みと異なる場合があります。']
};
let conf={grade:3,scope:'curr',ruby:'red',size:24,custom:{}}, essay=$('essay'), active=null, initialized=false, composition=false, output=null, dismissed=new Set(), readings={}, run=0, checking=false, attempted=false, timer, pending=Promise.resolve(), moreCursor=null, hEpoch=0, hBusy=false, hTimer, modal=$('modal'), focusReturn;
const low=()=>conf.grade<=3,t=k=>words[k][low()?0:1], db=window.KanjiStore;
const chars=s=>Array.from(s), kanji=c=>/\p{Unified_Ideograph}|〇/u.test(c);
function flash(key,error=false){const s=$('saveStatus');s.textContent=t(key);s.dataset.key=key;s.classList.toggle('error',error)}
function enqueue(fn){const p=pending.then(fn);pending=p.catch(()=>{});return p}
function writeMeta(k,v){return enqueue(()=>db.metaSet(k,v)).catch(()=>flash('saveerr',true))}
function selectOptions(id,opts,selected){$(id).replaceChildren(...opts.map(([v,l])=>{const o=el('option',l);o.value=v;return o}));$(id).value=selected}
function labels(){
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
 selectOptions('grade',Array.from({length:6},(_,i)=>[i+1,(i+1)+(low()?'ねんせい':'年生')]),conf.grade);
 selectOptions('scope',['prev','curr','custom'].map(x=>[x,t(x)]),conf.scope);
 selectOptions('rubymode',[['red',t('redruby')],['word',t('wordruby')],['all',t('allruby')]],conf.ruby);
 $('size').value=conf.size;document.documentElement.style.setProperty('--essay-size',conf.size+'px');
 if($('saveStatus').dataset.key) $('saveStatus').textContent=t($('saveStatus').dataset.key);
 customUI(); editorUI(); readingUI();
}
function customUI(){
 const area=$('checks');$('custom').hidden=conf.scope!=='custom';area.replaceChildren();
 if($('custom').hidden||!window.KanjiEngine)return;
 for(const c of KanjiEngine.grades[conf.grade-1]){
  const label=el('label'), box=el('input');box.type='checkbox';box.checked=(conf.custom[conf.grade]||'').includes(c);
  const name=el('span',c);label.append(box,name);box.onchange=()=>{const s=new Set(conf.custom[conf.grade]||'');box.checked?s.add(c):s.delete(c);conf.custom[conf.grade]=[...s].join('');setChanged()};area.append(label);
 }
}
function settings(){return JSON.parse(JSON.stringify(conf))}
function setChanged(){writeMeta('settings',settings());invalidate();}
function editorUI(){
 const n=chars(essay.value).length;$('count').textContent=n+(low()?' もじ':' 字');
 $('check').textContent=t(checking?'checking':attempted?'again':'check');
 $('check').disabled=!initialized||checking||composition||!essay.value.trim();
 $('clear').disabled=!initialized||composition||!essay.value.length;$('copy').disabled=!essay.value;
}
function invalidate(change=true){run++;checking=false;output=null;$('result').hidden=true;if(change)dismissed.clear();editorUI()}
function uid(){return globalThis.crypto?.randomUUID?.()??(Date.now().toString(36)+'-'+Math.random().toString(36).slice(2))}
function snapshot(){
 const value=essay.value;
 if(!active&&value.trim())active={id:uid()};
 return {id:active?.id??null,text:value,updated:Date.now()};
}
async function flush(){
 clearTimeout(timer);timer=null;if(!initialized)return;
 const row=snapshot();
 try{
  await enqueue(()=>db.saveDraft(row));
  if(essay.value===row.text)flash('saved');
 }catch(e){flash('saveerr',true);throw e}
}
function auto(){clearTimeout(timer);timer=setTimeout(()=>{flush().then(()=>refreshHistory()).catch(()=>{})},350)}
function handleInput(){if(composition)return;invalidate();auto()}
essay.addEventListener('compositionstart',()=>{composition=true;clearTimeout(timer);editorUI()});
essay.addEventListener('compositionend',()=>{composition=false;handleInput()});
essay.addEventListener('input',e=>{if(!e.isComposing)handleInput()});
window.addEventListener('pagehide',()=>{if(!composition&&timer)flush().catch(()=>{})});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!composition&&timer)flush().catch(()=>{})});
function showDialog(build,heading){
 if(modal.open)modal.close();
 focusReturn=document.activeElement;
 const b=$('modalBody');b.replaceChildren();const h=el('h2',heading);h.id='dialog-title';modal.setAttribute('aria-labelledby',h.id);b.append(h);build(b);modal.showModal()
}
modal.addEventListener('close',()=>{if(focusReturn?.isConnected&&document.activeElement!==essay)focusReturn.focus({preventScroll:true})});
function button(k,fn){const b=el('button',t(k));b.type='button';b.onclick=fn;return b}
function confirm(key,act){
 showDialog(b=>{b.append(el('p',t(key)));const row=el('div');row.className='row';const cancel=button('cancel',()=>modal.close());cancel.autofocus=true;
 row.append(cancel,button('yes',async()=>{modal.close();try{await act()}catch{flash('saveerr',true)}}));b.append(row)},t('confirm'))
}
$('clear').onclick=()=>confirm('clearhelp',async()=>{
 await flush();clearTimeout(timer);await enqueue(()=>db.metaSet('draft',null));
 active=null;essay.value='';attempted=false;invalidate();refreshHistory()
});
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(essay.value);flash('copied')}catch{essay.focus();essay.select();flash('copyerr',true)}};
$('grade').onchange=()=>{conf.grade=Number($('grade').value);if(modal.open)modal.close();labels();setChanged();refreshHistory()};
$('scope').onchange=()=>{conf.scope=$('scope').value;customUI();setChanged()};
$('all').onclick=()=>{conf.custom[conf.grade]=[...KanjiEngine.grades[conf.grade-1]].join('');customUI();setChanged()};
$('none').onclick=()=>{conf.custom[conf.grade]='';customUI();setChanged()};
$('size').onchange=()=>{conf.size=Number($('size').value);document.documentElement.style.setProperty('--essay-size',conf.size+'px');writeMeta('settings',settings())};
$('rubymode').onchange=()=>{conf.ruby=$('rubymode').value;writeMeta('settings',settings());if(output)render()};
let source='', allow=new Set(), gradeLookup=new Map();
function reindex(){gradeLookup=new Map(KanjiEngine.grades.flatMap((g,i)=>[...g].map(c=>[c,i+1])))}
function scopeSet(){
 const end=conf.scope==='curr'?conf.grade:conf.grade-1;
 const list=KanjiEngine.grades.slice(0,end).flatMap(g=>[...g]);
 if(conf.scope==='custom')list.push(...(conf.custom[conf.grade]||''));
 return new Set(list)
}
const readingKey=(s,x)=>JSON.stringify([s.slice(Math.max(0,x.start-3),x.start),x.text,s.slice(x.end,x.end+3)]);
function withHanMarks(parent,text){
 for(const c of chars(text)){
  if(kanji(c)&&!allow.has(c)){const mark=el('span',c);mark.className='unlearned';parent.append(mark)}
  else parent.append(document.createTextNode(c))
 }
}
const dismissKey=x=>JSON.stringify([x.start,x.end,x.text]);
function annotated(parent,base,reading){
 if(!reading){parent.append(document.createTextNode(base));return}
 const r=el('ruby');r.append(document.createTextNode(base),el('rt',reading));parent.append(r)
}
function readText(x){return readings[readingKey(source,x)]??x.reading??''}
function drawWord(n,x,red){
 const reading=readText(x), custom=Object.hasOwn(readings,readingKey(source,x)), letters=chars(x.text);
 if(conf.ruby==='word'&&red||conf.ruby==='all'&&letters.some(kanji)){
  if(!red){annotated(n,x.text,reading);return}
  if(!reading){withHanMarks(n,x.text);return}
  const r=el('ruby');withHanMarks(r,x.text);r.append(el('rt',reading));n.append(r);return
 }
 if(conf.ruby==='red'&&red){
  const hints=Array.isArray(x.chars)?x.chars:[];
  let single=null;
  if(custom&&letters.filter(kanji).length===1){
   const index=letters.findIndex(kanji),pre=letters.slice(0,index).join(''),post=letters.slice(index+1).join('');
   if(reading.startsWith(pre)&&reading.endsWith(post)&&reading.length>pre.length+post.length)single=reading.slice(pre.length,reading.length-post.length)
  }
  for(let i=0;i<letters.length;i++){
   const c=letters[i];
   if(!kanji(c)||allow.has(c)){n.append(document.createTextNode(c));continue}
   const mark=el('span');mark.className='unlearned';
   annotated(mark,c,letters.length===1?reading:custom?single:hints[i]);n.append(mark)
  }
  return
 }
 if(red)withHanMarks(n,x.text);else n.append(document.createTextNode(x.text))
}
function render(){
 if(!output)return;
 let at=0, red=0, unresolved=0, total=0, unknown=0;
 const part=document.createDocumentFragment();
 for(const x of output){
  if(x.start<at||source.slice(x.start,x.end)!==x.text)continue;
  part.append(document.createTextNode(source.slice(at,x.start)));at=x.end;
  const hs=chars(x.text).filter(kanji), lost=hs.filter(c=>!allow.has(c));
  const cand=(x.candidates||[]).filter(w=>chars(w).every(c=>!kanji(c)||allow.has(c)));
  if(lost.length)red+=lost.length;
  if(hs.length&&!readText(x))unknown++;
  const accepted=dismissed.has(dismissKey(x));
  if(cand.length){total++;if(!accepted)unresolved++}
  if(lost.length||cand.length||hs.length&&conf.ruby==='all'){
   const b=el('button');b.type='button';b.className=lost.length?'red':cand.length?(accepted?'ok':'blue'):'quiet';
   b.setAttribute('aria-label',x.text+' '+(lost.length?(low()?'まだの かんじ':'未習漢字'):cand.length?t('hint'):t('reading')));
   drawWord(b,x,lost.length>0);b.onclick=()=>wordDialog(x,lost,cand,accepted);part.append(b)
  }else drawWord(part,x,false)
 }
 part.append(document.createTextNode(source.slice(at)));$('out').replaceChildren(part);
 $('summary').textContent=low()?'まだの かんじ：'+red+'かしょ ／ かんじの ヒント：'+total+'かしょ（まだ：'+unresolved+'）':'未習漢字：'+red+'箇所 ／ 漢字候補：'+total+'箇所（未確認：'+unresolved+'）';
 if(unknown)$('summary').append(document.createTextNode(low()?'　よみが わからない ことばも あります。':'　読みを確定できない語もあります。'));
 $('done').hidden=red>0||unresolved>0;$('result').hidden=false;
}
function jump(x){
 modal.close();
 if(source!==essay.value||composition)return;
 essay.focus();essay.setSelectionRange(x.start,x.end);essay.scrollIntoView({block:'nearest'})
}
function wordDialog(x,lost,candidates,accepted){
 showDialog(b=>{
  if(lost.length)b.append(el('p',[...new Set(lost)].map(c=>c+'：'+(gradeLookup.get(c)?gradeLookup.get(c)+(low()?'ねんせい':'年生'):t('outside'))).join(' ／ ')));
  if(candidates.length){
   b.append(el('p',t('candidate')));
   const opt=el('div');opt.className='options textbook';b.append(opt,button('hint',e=>{opt.textContent=candidates.join(' ／ ');e.currentTarget?.setAttribute('aria-expanded','true')}));
   b.append(button(accepted?'undo':'keep',()=>{if(accepted)dismissed.delete(dismissKey(x));else dismissed.add(dismissKey(x));modal.close();render()}))
  }
  if(chars(x.text).some(kanji)){
   const k=readingKey(source,x), l=el('label'), inp=el('input');
   l.textContent=t('reading')+' ';inp.type='text';inp.className='textbook';inp.maxLength=100;inp.value=readText(x);inp.spellcheck=false;inp.setAttribute('autocorrect','off');l.append(inp);b.append(l);
   if(!inp.value)b.append(el('p',t('missing')));
   b.append(el('p',t('readscope')),button('save',async()=>{
    const v=inp.value.trim();if(!/^[\p{Script=Hiragana}\p{Script=Katakana}ー・\s]+$/u.test(v)){inp.setCustomValidity(t('readhelp'));inp.reportValidity();return}
    const next={...readings,[k]:v};try{await enqueue(()=>db.metaSet('readings',next));readings=next;modal.close();render();readingUI()}catch{flash('saveerr',true)}
   }));
   inp.oninput=()=>inp.setCustomValidity('');
   if(Object.hasOwn(readings,k))b.append(button('del',()=>deleteReading(k)));
  }
  const row=el('div');row.className='row';row.append(button('jump',()=>jump(x)),button('cancel',()=>modal.close()));b.append(row);
 },x.text);$('modalBody').firstChild.className='textbook'
}
async function deleteReading(k){const next={...readings};delete next[k];try{await enqueue(()=>db.metaSet('readings',next));readings=next;if(modal.open)modal.close();readingUI();if(output)render()}catch{flash('saveerr',true)}}
function readingUI(){
 const area=$('readings');area.replaceChildren();
 for(const [k,v] of Object.entries(readings)){
  const parts=JSON.parse(k),r=el('div');r.className='entry';const content=el('span',parts.join('')+' → '+v);content.className='textbook';r.append(content,button('del',()=>confirm('deletehelp',()=>deleteReading(k))));area.append(r)
 }if(!area.childElementCount)area.append(el('p',t('empty')))
}
$('check').onclick=async()=>{
 if(composition||!essay.value.trim())return;
 const token=++run;checking=true;attempted=true;editorUI();
 const value=essay.value, permitted=scopeSet();
 try{
  await KanjiEngine.ready();const found=await KanjiEngine.analyze(value,permitted);
  if(token!==run||essay.value!==value)return;
  source=value;allow=permitted;output=found;render();$('result-title').focus({preventScroll:true});
  $('result').scrollIntoView({block:'nearest'})
 }catch(e){if(token===run)flash('loaderr',true);console.error(e)}
 finally{if(token===run){checking=false;editorUI()}}
};
function item(row){
 const r=el('div');r.className='entry';const b=el('button');b.className='open';
 const d=new Date(row.updated), dt=el('time',d.toLocaleString('ja-JP'));dt.dateTime=d.toISOString();
 const preview=el('span',row.preview??row.text.slice(0,90));preview.className='snip textbook';
 b.append(dt,preview);b.onclick=async()=>{
  try{
   if(timer)await flush();const value=await db.get(row.id);if(!value)return;
   await enqueue(()=>db.metaSet('draft',{id:value.id,text:value.text,updated:value.updated}));
   active={id:value.id};essay.value=value.text;attempted=false;invalidate();essay.focus()
  }catch{flash('saveerr',true)}
 };
 r.append(b,button('del',()=>confirm('deletehelp',()=>eraseHistory(row.id))));return r
}
async function eraseHistory(id){
 clearTimeout(timer);timer=null;
 if(id&&active?.id!==id&&essay.value.trim())await flush();
 const same=!id||active?.id===id;
 await enqueue(()=>db.eraseDraft(id,same));
 if(same){active=null;essay.value='';attempted=false;invalidate()}
 refreshHistory()
}
function refreshHistory(){
 if(!initialized)return;
 const epoch=++hEpoch;moreCursor=null;hBusy=false;$('more').hidden=true;$('history').replaceChildren(el('p',t('working')));
 return paginate(epoch,true)
}
async function paginate(epoch=hEpoch,first=false){
 if(hBusy||!first&&!moreCursor)return;
 hBusy=true;
 try{
  const page=await db.page({before:first?undefined:moreCursor,query:$('search').value,limit:20});
  if(epoch!==hEpoch)return;
  const h=$('history');
  if(first){h.replaceChildren();h.scrollTop=0}
  for(const row of page.rows)h.append(item(row));
  if(first&&!page.rows.length)h.append(el('p',t('empty')));
  moreCursor=page.next;$('more').hidden=!moreCursor;$('erase').disabled=!$('search').value&&first&&!page.rows.length
 }catch{if(epoch===hEpoch){flash('saveerr',true);$('history').replaceChildren()}}
 finally{if(epoch===hEpoch)hBusy=false}
}
$('more').onclick=()=>paginate();
$('history').addEventListener('scroll',()=>{const h=$('history');if(h.scrollHeight-h.scrollTop-h.clientHeight<90)paginate()},{passive:true});
$('search').oninput=()=>{clearTimeout(hTimer);hTimer=setTimeout(refreshHistory,180)};
$('erase').onclick=()=>confirm('deletehelp',()=>eraseHistory());
(async()=>{
 labels();essay.disabled=true;
 try{
  await db.init();
  const [saved,draft,rd]=await Promise.all(['settings','draft','readings'].map(k=>db.metaGet(k)));
  if(saved)conf={...conf,...saved};if(draft){active=draft.id?{id:draft.id}:null;essay.value=draft.text||''}if(rd)readings=rd;
  initialized=true;reindex();labels();refreshHistory()
 }catch(e){
  console.error(e);initialized=true;if(window.KanjiEngine)reindex();labels();flash(window.KanjiEngine?'saveerr':'loaderr',true)
 }finally{essay.disabled=false;editorUI()}
})();
