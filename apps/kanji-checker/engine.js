
(() => {
"use strict";
const dir = new URL("./vendor/dict/", document.currentScript.src).pathname;
const HAN=/[\p{Unified_Ideograph}〇]/u;
const HIRA=/^[ぁ-ゖゝゞー]+$/u;
const hira = s => (s || "").normalize("NFC").replace(/[ァ-ヶヽヾ]/g,c=>String.fromCodePoint(c.codePointAt(0)-96));
const entries=new Map();
for(const row of "しぜん 自然\nかぞく 家族\nこうえん 公園 講演\nべんきょう 勉強\nじかん 時間\nひ 日 火\nつき 月\nたいよう 太陽\nほし 星\nてんき 天気\nはれ 晴れ\nあめ 雨 飴\nゆき 雪\nかぜ 風 風邪\nそら 空\nくも 雲\nにじ 虹\nみず 水\nうみ 海\nかわ 川 皮\nやま 山\nもり 森\nはやし 林\nいけ 池\nいし 石\nすな 砂\nつち 土\nはな 花 鼻\nくさ 草\nき 木\nは 葉 歯\nいぬ 犬\nねこ 猫\nさかな 魚\nとり 鳥\nむし 虫\nうま 馬\nうし 牛\nどうぶつ 動物\nしょくぶつ 植物\nこうちょう 校長\nがっこう 学校\nきょうしつ 教室\nしょうがっこう 小学校\nせんせい 先生\nせいと 生徒\nじどう 児童\nともだち 友達\nゆうじん 友人\nなかま 仲間\nおとうさん お父さん\nおかあさん お母さん\nおにいさん お兄さん\nおねえさん お姉さん\nおとうと 弟\nいもうと 妹\nおじいさん おじいさん\nなまえ 名前\nこども 子ども\nきょうだい 兄弟\nしまい 姉妹\nしゅくだい 宿題\nじゅぎょう 授業\nきょうかしょ 教科書\nかんじ 漢字\nひらがな 平仮名\nさんすう 算数\nこくご 国語\nしゃかい 社会\nりか 理科\nたいいく 体育\nおんがく 音楽\nずこう 図工\nえ 絵\nほん 本\nものがたり 物語\nさくぶん 作文\nにっき 日記\nてがみ 手紙\nしんぶん 新聞\nとしょかん 図書館\nじしょ 辞書\nずかん 図鑑\nけいさん 計算\nもんだい 問題\nこたえ 答え\nがくしゅう 学習\nれんしゅう 練習\nれきし 歴史\nしつもん 質問\nはっぴょう 発表\nせつめい 説明\nかんそう 感想\nしらべもの 調べ物\nきゅうしょく 給食\nそうじ 掃除\nやすみじかん 休み時間\nひるやすみ 昼休み\nほうかご 放課後\nうんどうじょう 運動場\nこうてい 校庭 工程\nたいいくかん 体育館\nうんどう 運動\nうんどうかい 運動会\nしあい 試合\nしょうぶ 勝負\nやきゅう 野球\nたっきゅう 卓球\nすいえい 水泳\nきょうそう 競走 競争\nりょこう 旅行\nえんそく 遠足\nさんぽ 散歩\nでんしゃ 電車\nじてんしゃ 自転車\nじどうしゃ 自動車\nくるま 車\nひこうき 飛行機\nえき 駅\nみち 道\nこうさてん 交差点\nまち 町 街\nちず 地図\nしゃしん 写真\nどうが 動画\nおと 音\nこえ 声\nうた 歌\nはる 春\nなつ 夏\nあき 秋\nふゆ 冬\nきせつ 季節\nあさ 朝\nひる 昼\nよる 夜\nゆうがた 夕方\nきょう 今日\nきのう 昨日\nあした 明日\nまいにち 毎日\nまいあさ 毎朝\nまいばん 毎晩\nしゅうまつ 週末\nらいしゅう 来週\nせんしゅう 先週\nことし 今年\nらいねん 来年\nきょねん 去年\nなつやすみ 夏休み\nはるやすみ 春休み\nふゆやすみ 冬休み\nたんじょうび 誕生日\nおしょうがつ お正月\nまつり 祭り\nおみせ お店\nみせ 店\nにもの 煮物\nやさい 野菜\nくだもの 果物\nごはん ご飯\nおべんとう お弁当\nべんとう 弁当\nりょうり 料理\nかいもの 買い物\nのみもの 飲み物\nたべもの 食べ物\nにく 肉\nこめ 米\nちゃ 茶\nいえ 家\nへや 部屋\nげんかん 玄関\nまど 窓\nとけい 時計\nえんぴつ 鉛筆\nいろ 色\nあか 赤\nあお 青\nしろ 白\nくろ 黒\nきいろ 黄色\nみどり 緑\nて 手\nめ 目\nくち 口\nみみ 耳\nあし 足 脚\nかお 顔\nあたま 頭\nからだ 体\nこころ 心\nちから 力\nびょういん 病院\nびょうき 病気\nくすり 薬\nけが 怪我\nせいかつ 生活\nけいかく 計画\nもくひょう 目標\nやくそく 約束\nあんぜん 安全\nじこ 事故\nちゅうい 注意\nふしぎ 不思議\nとくべつ 特別\nたいせつ 大切\nだいじ 大事\nひつよう 必要\nじゆう 自由\nじぶん 自分\nみなさん 皆さん\nいく 行く\nくる 来る\nかえる 帰る 変える 替える\nはしる 走る\nあるく 歩く\nあそぶ 遊ぶ\nおよぐ 泳ぐ\nとぶ 飛ぶ 跳ぶ\nのる 乗る\nおりる 降りる 下りる\nみる 見る 観る\nきく 聞く 聴く\nはなす 話す\nいう 言う\nよむ 読む\nかく 書く 描く\nおもう 思う\nかんがえる 考える\nしる 知る\nわかる 分かる\nおぼえる 覚える\nならう 習う\nおしえる 教える\nしらべる 調べる\nたつ 立つ\nすわる 座る\nとる 取る 撮る\nもつ 持つ\nつかう 使う\nかう 買う\nうる 売る\nつくる 作る\nたべる 食べる\nのむ 飲む\nうたう 歌う\nわらう 笑う\nなく 泣く 鳴く\nねる 寝る\nおきる 起きる\nはじめる 始める\nおわる 終わる\nやすむ 休む\nあう 会う 合う\nあつまる 集まる\nつづく 続く\nまつ 待つ\nまける 負ける\nかつ 勝つ\nまもる 守る\nさがす 探す\nみつける 見つける\nでる 出る\nはいる 入る\nいれる 入れる\nあける 開ける\nしめる 閉める\nおおきい 大きい\nちいさい 小さい\nあたらしい 新しい\nふるい 古い\nおもしろい 面白い\nたのしい 楽しい\nうれしい 嬉しい\nかなしい 悲しい\nながい 長い\nみじかい 短い\nはやい 早い 速い\nおそい 遅い\nたかい 高い\nひくい 低い\nあつい 暑い 熱い 厚い\nさむい 寒い\nつめたい 冷たい\nあたたかい 暖かい 温かい\nあかるい 明るい\nくらい 暗い\nおおい 多い\nすくない 少ない\nちかい 近い\nとおい 遠い\nつよい 強い\nよわい 弱い\nおもい 重い\nかるい 軽い".split("\n")) {
 const [reading,...words]=row.trim().split(/\s+/);
 entries.set(reading,words.filter(w=>HAN.test(w)));
}
const fixed = {
 "家族":["か","ぞく"],"公園":["こう","えん"],"講演":["こう","えん"],
 "勉強":["べん","きょう"],"時間":["じ","かん"],"学校":["がっ","こう"],
 "先生":["せん","せい"],"漢字":["かん","じ"],"作文":["さく","ぶん"],
 "図書館":["と","しょ","かん"],"小学校":["しょう","がっ","こう"],
 "東京":["とう","きょう"],"愛知":["あい","ち"],"日本":["に","ほん"],
 "今日":["きょう",null],"昨日":["きのう",null],"明日":["あす",null],
 "運動":["うん","どう"],"運動会":["うん","どう","かい"],
 "青空":["あお","ぞら"],"校庭":["こう","てい"],"給食":["きゅう","しょく"],
 "勉強会":["べん","きょう","かい"],"遊園地":["ゆう","えん","ち"],
 "遠足":["えん","そく"],"野球":["や","きゅう"],"動物":["どう","ぶつ"],
 "海岸":["かい","がん"],"家族旅行":["か","ぞく","りょ","こう"]
};
const surfaces=new Map([["薔薇","ばら"],["檸檬","れもん"],["葡萄","ぶどう"]]);
for(const [y,words] of entries) for(const w of words) {
 if(!surfaces.has(w))surfaces.set(w,y);
}
let init;
function ready(){
 if(!init) init=new Promise((resolve,reject)=>{
   if(!window.kuromoji) return reject(new Error("辞書を読み込めませんでした"));
   try { window.kuromoji.builder({dicPath:dir}).build((error,tokenizer)=>error ? reject(error):resolve(tokenizer));}
   catch(error){reject(error);}
 }).catch(e=>{init=null;throw e;});
 return init;
}
function allowedWord(word,allowed){
 return [...word].every(c=>!HAN.test(c)||allowed.has(c));
}
function displayReading(token) {
 if(token.reading && token.reading!=="*") return hira(token.reading);
 return surfaces.get(token.surface_form)||"";
}
function readings(text,reading) {
 const a=[...text], hits=a.map((c,i)=>HAN.test(c)?i:-1).filter(i=>i>=0);
 const raw=fixed[text];
 if(raw && raw.every(Boolean) && raw.join("")===reading && raw.length===a.length) return [...raw];
 if(hits.length!==1 || !reading) return a.map(()=>null);
 const i=hits[0],pre=hira(a.slice(0,i).join("")),post=hira(a.slice(i+1).join(""));
 if(!reading.startsWith(pre)||!reading.endsWith(post)||pre.length+post.length>=reading.length)return a.map(()=>null);
 return a.map((_,j)=>j===i ? reading.slice(pre.length,reading.length-post.length) : null);
}
const productPos=new Set(["名詞","動詞","形容詞","副詞"]);
const infSuffixes={
 "く":["いた","いて","かない","きます","きました","ける","こう","け","き"],
 "ぐ":["いだ","いで","がない","ぎます","ぎました","げる","ごう","ぎ"],
 "す":["した","して","さない","します","しました","せる","そう","し"],
 "む":["んだ","んで","まない","みます","みました","める","もう","み"],
 "ぶ":["んだ","んで","ばない","びます","びました","べる","ぼう","び"],
 "つ":["った","って","たない","ちます","ちました","てる","とう","ち"],
 "う":["った","って","わない","います","いました","える","おう","い"],
 "る":["った","って","らない","ります","りました","れる","ろう","り","た","て","ない","ます","ました","よう","れ"],
 "い":["かった","くて","くない","ければ","く"]
};
const ichidan=new Set("かえる みる かんがえる おぼえる おしえる しらべる たべる ねる おきる はじめる みつける でる いれる あける しめる おりる まける".split(" "));
const inflection=new Map();
for(const [base,words] of entries){
 const last=base.slice(-1),ss=infSuffixes[last];if(!ss)continue;
 for(const word of words){
  if(!word.endsWith(last))continue;
  for(const suffix of ss){
   if(last==="る"){
    const endsIchidan=ichidan.has(base)&&!(base==="かえる"&&word==="帰る");
    if(endsIchidan!==(!/^[っらりれろ]/.test(suffix)))continue;
   }
   const form=base.slice(0,-1)+suffix;
   if(form.length<2)continue;
   if(!inflection.has(form))inflection.set(form,[]);
   inflection.get(form).push({base,word:word.slice(0,-1)+suffix});
  }
 }
}
const schoolWords = new Set(["ひ","つき","は","き","め","て","かう","あう","いく","くる","かぜ","あめ","はな","こうえん"]);
const endings=new Set(["た","て","だ","で","ない","なかっ","ます","まし","ん","う","よ","ば","かっ"]);
function candidatesFor(t,word,next){
 const pos=t.pos,detail=t.pos_detail_1;
 if(!HIRA.test(word)||!productPos.has(pos)||detail==="固有名詞"||detail==="非自立"||detail==="接尾")return [];
 // Single-character tokens are commonly particles, prefixes or auxiliaries. Only
 // show a single-kana noun when syntactically independent and followed by a particle.
 if([...word].length===1 && !(schoolWords.has(word)&&pos==="名詞"&&next?.pos==="助詞"))return [];
 const matches=[...(entries.get(word)||[])];
 if((pos==="動詞"||pos==="形容詞")&&word.length>=2&&endings.has(next?.surface_form)){
   const base=t.basic_form==="*"?"":hira(t.basic_form);
   for(const f of inflection.get(word)||[])
     if(!base||base===f.base||surfaces.get(t.basic_form)===f.base)matches.push(f.word);
 }
 return [...new Set(matches)];
}
async function analyze(text,allowed){
 const tokenizer=await ready(), out=[];
 // Work line by line: the dictionary does not need context across school作文 line breaks.
 for(const m of text.matchAll(/[^\r\n]+/g)){
  const line=m[0];let cursor=0;
  const tokens=tokenizer.tokenize(line);
  for(let j=0;j<tokens.length;j++){
   const token=tokens[j];let word=token.surface_form;
   const i=line.indexOf(word,cursor);
   // A kana spelling can be split by a dictionary trained primarily on kanji
   // spellings. Try only whole adjacent tokens, never a raw substring match.
   let selected=null, merged=word, restore=j;
   if(HIRA.test(word)){
    for(let k=j+1;k<tokens.length&&k<=j+8;k++){
     const q=tokens[k].surface_form;
     if(!HIRA.test(q)||merged.length+q.length>12||tokens[k].pos_detail_1==="固有名詞")break;
     merged+=q;
     if(line.slice(i,i+merged.length)!==merged)break;
     const following=tokens[k+1];
     const boundary=!following||following.pos==="助詞"||following.pos==="助動詞"||following.pos==="記号"||following.pos==="動詞"||!HIRA.test(following.surface_form);
     if(!boundary)continue;
     const forms=(inflection.get(merged)||[]).filter(f=>token.pos==="動詞"||token.pos==="形容詞").filter(f=>!token.basic_form||token.basic_form==="*"||token.basic_form===f.base||surfaces.get(token.basic_form)===f.base);
     const direct=merged.length>=3?(entries.get(merged)||[]):[];
     if(direct.length||forms.length){selected=[...direct,...forms.map(f=>f.word)];restore=k;word=merged}
    }
   } else if(HAN.test(word)) {
    let mergedHan=word;
    for(let k=j+1;k<=j+2&&k<tokens.length;k++){
     const q=tokens[k].surface_form;
     if(!HAN.test(q))break;
     mergedHan+=q;
     if(line.slice(i,i+mergedHan.length)!==mergedHan)break;
     if(surfaces.has(mergedHan)){word=mergedHan;restore=k}
    }
   }
   if(i<0||!word)continue;
   const start=m.index+i, end=start+word.length;cursor=i+word.length;j=restore;
   if(HAN.test(word)){
    const reading=word===token.surface_form?displayReading(token):surfaces.get(word)||"";
    out.push({start,end,text:word,reading,chars:readings(word,reading)});
    continue;
   }
   const options=[...new Set(selected||candidatesFor(token,word,tokens[j+1]))].filter(w=>w!==word&&allowedWord(w,allowed));
   if(options.length)out.push({start,end,text:word,reading:word, candidates:options});
  }
 }
 // Unusual Han characters must be reported even when the tokenizer has no match.
 let used=0;
 for(const m of text.matchAll(/[\p{Unified_Ideograph}〇]/gu)){
   while(used<out.length&&out[used].end<=m.index)used++;
   if(used<out.length&&out[used].start<=m.index)continue;
   out.splice(used,0,{start:m.index,end:m.index+m[0].length,text:m[0],reading:"",chars:[null]});
 }

 // Guarded resegmentation for a frequent school noun: IPADIC can read
 // 「はべん」 as an unrelated verb before 「きょう」. Require a subject/
 // topic particle or lexical boundary, and a particle or する-form after.
 for(const m of text.matchAll(/(^|[はがもをと、。！？\s])べんきょう(?=$|[はがもをとにで、。！？\s]|し(?:た|て|な|ま|よ)|する)/gu)){
  const start=m.index+m[1].length,end=start+5;
  if(allowedWord("勉強",allowed)&&!out.some(x=>x.start<end&&x.end>start&&(!x.candidates||x.start<start||x.end>end))){
    for(let j=out.length-1;j>=0;j--)if(out[j].start>=start&&out[j].end<=end)out.splice(j,1);
    out.push({start,end,text:"べんきょう",reading:"べんきょう",candidates:["勉強"]});
  }
 }
 // These irregular dictionary spellings are inseparable as ruby units.
 for(const m of text.matchAll(/薔薇|檸檬|葡萄/gu)){
  const start=m.index,end=start+m[0].length;
  if(out.some(x=>x.start<end&&x.end>start&&(x.start<start||x.end>end)))continue;
  for(let j=out.length-1;j>=0;j--)if(out[j].start>=start&&out[j].end<=end)out.splice(j,1);
  out.push({start,end,text:m[0],reading:surfaces.get(m[0]),chars:[null,null]});
 }
 return out.sort((a,b)=>a.start-b.start);
}
window.KanjiEngine={grades:window.KANJI_GRADES,ready,analyze};
})();

