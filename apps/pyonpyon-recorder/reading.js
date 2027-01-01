"use strict";
// Explicit readings for this application's vocabulary. No network, no dictionary
// downloads, no image or video changes. Preserve ordinary text as the source.
(function(){
 const raw=`読み仮名|よみがな
読|よ
仮名|がな
文字|もじ
表示設定|ひょうじせってい
表示|ひょうじ
設定|せってい
縄跳|なわと
走動作|そうどうさ
接地時間|せっちじかん
滞空時間|たいくうじかん
接地平均|せっちへいきん
滞空平均|たいくうへいきん
接地滞空計測|せっちたいくうけいそく
接地|せっち
滞空|たいくう
離地|りち
動画破棄|どうがはき
動画情報|どうがじょうほう
動画時刻|どうがじこく
動画読込|どうがよみこみ
計測動画|けいそくどうが
元動画|もとどうが
動画|どうが
端末内|たんまつない
端末|たんまつ
扱|あつか
起動|きどう
撮影開始|さつえいかいし
撮影停止|さつえいていし
撮影速度|さつえいそくど
撮影時刻|さつえいじこく
撮影|さつえい
録画後|ろくがご
録画中|ろくがちゅう
直接録画|ちょくせつろくが
分割録画等|ぶんかつろくがなど
録画|ろくが
再生時間|さいせいじかん
再生用|さいせいよう
再生|さいせい
自動保存|じどうほぞん
保存|ほぞん
共有|きょうゆう
破棄|はき
元|もと
込|こ
開|ひら
推奨|すいしょう
送|おく
選|えら
回|かい
件目|けんめ
件|けん
位置|いち
秒|びょう
戻|もど
進|すす
計測記録|けいそくきろく
計測値|けいそくち
計測|けいそく
測定記録|そくていきろく
測定|そくてい
記録時刻|きろくじこく
記録|きろく
注意|ちゅうい
時刻整合性不明|じこくせいごうせいふめい
時刻未検証|じこくみけんしょう
時刻情報|じこくじょうほう
時刻不明|じこくふめい
実時刻|じつじこく
時刻|じこく
利用|りよう
加工|かこう
復元|ふくげん
場合|ばあい
目視|もくし
再確認|さいかくにん
確認中|かくにんちゅう
確認|かくにん
低下|ていか
低い|ひくい
低|てい
精度検証|せいどけんしょう
高精度|こうせいど
精度|せいど
指定|してい
未指定|みしてい
開始|かいし
終了時|しゅうりょうじ
終了|しゅうりょう
終|お
直|なお
種類|しゅるい
時間分解能|じかんぶんかいのう
時間単位|じかんたんい
時間|じかん
操作|そうさ
消|け
試作版|しさくばん
試作|しさく
最大|さいだい
依存|いぞん
保証|ほしょう
映像|えいぞう
外部送信|がいぶそうしん
内|ない
解放|かいほう
授業|じゅぎょう
練習用|れんしゅうよう
研究|けんきゅう
公式記録|こうしききろく
実機|じっき
必要|ひつよう
移動中|いどうちゅう
目|め
差|さ
参考計測|さんこうけいそく
参考測定|さんこうそくてい
参考値|さんこうち
参考|さんこう
相当|そうとう
約|やく
削除|さくじょ
後|あと
残|のこ
停止|ていし
試|ため
別|べつ
構造|こうぞう
大|おお
不明|ふめい
取得|しゅとく
数|すう
間隔異常|かんかくいじょう
以上|いじょう
編集情報不明|へんしゅうじょうほうふめい
複数編集区間|ふくすうへんしゅうくかん
重複|ちょうふく
不足|ふそく
見|み
正確|せいかく
行|おこな
選択|せんたく
仮定値|かていち
未確認|みかくにん
対応|たいおう
短|みじか
長|なが
可変間隔|かへんかんかく
細|こま
評価|ひょうか
保持|ほじ
使用|しよう
情報|じょうほう
許可|きょか
標準|ひょうじゅん
権限|けんげん
失敗|しっぱい
再試行|さいしこう
処理中|しょりちゅう
普通|ふつう
漢字|かんじ
拡大縮小|かくだいしゅくしょう
拡大中|かくだいちゅう
拡大|かくだい
縮小|しゅくしょう
等倍|とうばい
倍|ばい
調整|ちょうせい
本指|ほんゆび
連続計測|れんぞくけいそく
自動記録|じどうきろく
最初|さいしょ
最後|さいご
瞬間|しゅんかん
直前|ちょくぜん
次|つぎ
前|まえ
分|ぶん
先|さき
回目|かいめ
足|あし
地面|じめん
空中|くうちゅう
平均|へいきん
動|うご
見本|みほん
始|はじ
合計|ごうけい
本当|ほんとう
数字|すうじ
使|つか
撮|と
広|ひろ
小|ちい
速|はや
当|あ
押|お
正|ただ
難|むずか
目安|めやす
同|おな
近|ちか
表|ひょう
中|ちゅう
場所|ばしょ
変|か
少|すく
版|ばん
続|つづ
自動|じどう
走|はし
`;
 const readings=new Map(raw.trim().split('\n').map(l=>l.split('|')));
 const keys=[...readings.keys()].sort((a,b)=>b.length-a.length);
 // Match longest terms first, retain adjacent okurigana; exact vocabulary checks
 // in the test verify that every visible CJK run is covered.
 const matcher=new RegExp(keys.join('|'),'g');
 const base=new WeakMap, attributes=new WeakMap, nativeText=new WeakMap;
 let mode='ruby',easy=false,observer=null,scheduled=false;
 // Plain-language substitutions apply to text only, never to state or CSV data.
 const easyMap=new Map(Object.entries({
 '縄跳び・走動作の接地時間・滞空時間を計測。':'縄跳びや走るときに、足がついている時間と空中にいる時間をはかります。',
 '最初の接地開始を指定してください':'最初に足がついた瞬間でボタンを押してね。',
 '次は接地終わりを指定':'次は足がはなれる直前でボタンを押してね。',
 '次の接地開始を指定':'また足がついた瞬間でボタンを押してね。',
 '先に接地開始を指定してください。':'先に足がついた瞬間を選んでね。',
 '次は接地終わりを指定してください。':'次は足がはなれる直前を選んでね。',
 '接地終わり（接地している最後のコマ）':'足がはなれる直前（足がついている最後のコマ）',
 '接地開始':'足がついた瞬間',
 '接地終わり':'足がはなれる直前',
 '接地時間':'足がついている時間',
 '滞空時間':'空中にいる時間',
 '接地平均':'足がついている時間の平均',
 '滞空平均':'空中にいる時間の平均',
 '接地':'足がつく',
 '離地':'足がはなれる',
 '滞空':'空中にいる',
 '連続計測':'続けてはかる',
 '計測記録':'はかった時間',
 '計測をやり直す':'はかり直す',
 '計測値':'はかった時間',
 '記録CSV':'表をファイルに保存',
 '計測記録を消しますか？':'はかった時間を消しますか？',
 '自動記録します':'自動で記録します',
 '指定してください':'ボタンを押してください',
 'を指定':'のボタンを押す',
 'カメラ起動':'カメラを開く',
 '撮影開始':'撮り始める',
 '撮影停止':'撮り終える',
 '動画を読み込む':'撮った動画を開く',
 'サンプルを開く':'見本の動画を開く',
 '動画を保存・共有':'動画を残す・送る',
 '動画を破棄':'動画を消す',
 '動画・コマ送り':'動画を1コマずつ見る',
 '等倍に戻す':'元の大きさ',
 '拡大 ＋':'大きく ＋',
 '縮小 −':'小さく −',
 '拡大中':'大きくした動画',
 '位置を調整':'見る場所を変える',
 '読み込みと計測の注意':'動画で時間をはかるときの注意',
 '動画の時刻情報を確認中':'動画のコマの時間を確認中',
 'フレーム位置':'コマの場所',
 '移動中':'コマを移動中',
 'エラー：最後の動画コマは接地終わりに指定できません。次のコマが必要です。':'エラー：動画の最後のコマは選べないよ。次のコマが必要です。',
 'エラー：前の指定より後のコマを選んでください。':'エラー：さっき選んだコマより後のコマを選んでね。',
 'エラー：先に':'エラー：先に',
 'フレーム時刻':'コマの時間',
 'フレームレート':'1秒のコマ数',
 '参考値':'時間の目安',
 '参考計測':'目安の時間をはかる',
 '参考測定':'目安の時間をはかる',
 '正確なコマ時刻は確認できません。':'コマの正しい時間がわかりません。',
 '時間分解能が低い':'コマ数が少ない',
 '精度が低下します':'時間がずれることがあります',
 '撮影速度':'1秒に撮るコマ数',
 '未確認':'まだ確認できていません',
 '推奨':'おすすめ',
 '操作':'消す',
 '試作版':'おためし版',
 '計測':'はかる',
 '120fps':'120fps（スローモーション）',
 '240fps':'240fps（スローモーション）',
 'fps':'コマ/秒'
 }));
 const easyKeys=[...easyMap.keys()].sort((a,b)=>b.length-a.length);
 const easyMatcher=new RegExp(easyKeys.join('|'),'g');
 const simplify=s=>String(s).replace(easyMatcher,x=>easyMap.get(x));
 const wording=s=>easy?simplify(s):String(s);
 const styleKey=()=>mode+':'+easy;
 const hasKanji=s=>/[\u3400-\u9fff々]/.test(s);
 function kana(s){return String(s).replace(matcher,x=>readings.get(x))}
 function rubyContents(s){
  const fragment=document.createDocumentFragment();let last=0;
  for(const m of s.matchAll(matcher)){
   if(m.index>last)fragment.append(document.createTextNode(s.slice(last,m.index)));
   const r=document.createElement('ruby'),rt=document.createElement('rt');
   r.append(document.createTextNode(m[0]));rt.textContent=readings.get(m[0]);r.append(rt);fragment.append(r);last=m.index+m[0].length;
  }
  if(last<s.length)fragment.append(document.createTextNode(s.slice(last)));return fragment;
 }
 function displaySpan(span,s){
  s=wording(s);
  if(mode==='ruby')span.replaceChildren(rubyContents(s));
  else span.textContent=mode==='kana'?kana(s):s;
  span.dataset.readingMode=styleKey();
 }
 function apply(){
  scheduled=false;if(observer)observer.disconnect();
  try{
   const root=document.body;if(!root)return;
   root.dataset.reading=mode;root.dataset.easy=String(easy);
   // Re-render previously wrapped text when the selected mode changes.
   root.querySelectorAll('span[data-reading-source]').forEach(span=>{
    if(base.has(span)&&span.dataset.readingMode!==styleKey())displaySpan(span,base.get(span));
   });
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const nodes=[];
   while(walker.nextNode()){
    const node=walker.currentNode,parent=node.parentElement;
    if(!parent||(!hasKanji(node.data)&&simplify(node.data)===node.data)||parent.closest('script,style,textarea,option,select,span[data-reading-source],ruby,rt'))continue;
    nodes.push(node);
   }
   for(const node of nodes){
    const span=document.createElement('span'),s=node.data;span.dataset.readingSource='';base.set(span,s);
    displaySpan(span,s);node.replaceWith(span);
   }
   // Native select options cannot contain ruby. Their reading is shown as plain
   // kana in both accessibility modes, and their underlying value never changes.
   root.querySelectorAll('option').forEach(el=>{
    let x=nativeText.get(el);const now=el.textContent;
    if(!x||now!==x.rendered)x={source:now,rendered:now};
    const rendered=kana(wording(x.source));
    if(now!==rendered){const oldValue=el.value;el.value=oldValue;el.textContent=rendered}
    nativeText.set(el,{source:x.source,rendered});
   });
   root.querySelectorAll('[aria-label],[title]').forEach(el=>{
    const old=attributes.get(el)||{};for(const attr of ['aria-label','title']){
     if(!el.hasAttribute(attr))continue;
     const current=el.getAttribute(attr),prev=old[attr];const source=prev&&prev.rendered===current?prev.source:current;
     const rendered=kana(wording(source));
     if(current!==rendered)el.setAttribute(attr,rendered);
     old[attr]={source,rendered};
    }attributes.set(el,old)
   });
   const easyBtn=document.getElementById('easyMode'),kanaBtn=document.getElementById('readingKana');
   easyBtn?.setAttribute('aria-pressed',String(easy));kanaBtn?.setAttribute('aria-pressed',String(mode==='kana'));
  }finally{observer?.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-label','title']})}
 }
 function setMode(newMode){
  mode=mode===newMode?'ruby':newMode;apply();
 }
 function init(){
  document.getElementById('easyMode')?.addEventListener('click',()=>{easy=!easy;apply()});
  document.getElementById('readingKana')?.addEventListener('click',()=>setMode('kana'));
  observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(apply)}});
  apply();
 }
 window.ReadingUI={plain:s=>kana(wording(s)),convert:kana};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
