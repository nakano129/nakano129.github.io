/* NAKANO LAB. 中鉄 西三河版：確認できた地域事実と架空のゲーム物件を分離する。 */
((root,factory)=>{const result=factory();if(typeof module==='object'&&module.exports)module.exports=result;else root.NakatetsuProperties=result;})(typeof globalThis==='object'?globalThis:this,()=>{
'use strict';
const sourceTable={
 anjoCrop:['安城市「安城市の主な農産物」','https://www.city.anjo.aichi.jp/event/noutikusanbutu.html'],
 anjoSchool:['安城市「ででむし詩碑・安城高等女学校址碑」','https://www.city.anjo.aichi.jp/shisei/nankichi/dedemushi-kojoatohi.html'],
 anjoHouse:['安城市「南吉の下宿先」','https://www.city.anjo.aichi.jp/shisei/nankichi/gesyukusaki.html'],
 anjoArt:['安城市「南吉ウォールペイント」','https://www.city.anjo.aichi.jp/shisei/nankichi/wallpaint.html'],
 anjoFestival:['安城市「安城七夕まつり」','https://www.city.anjo.aichi.jp/tanoshimu/kanko/tanabata.html'],
 anjoKofun:['安城市「桜井古墳群」','https://www.city.anjo.aichi.jp/shisei/shisetsu/kyoikushisetsu/maibun-sakuraikohungun.html'],
 anjoJr:['安城市「安城歴史の散歩道」','https://www.city.anjo.aichi.jp/shisei/shisetsu/kyoikushisetsu/maibun-sanpomichi.html'],
 anjoTrain:['安城市「公共交通活用ガイド」','https://www.city.anjo.aichi.jp/kurasu/dorokotsu/ankurubus/documents/koukyoukouysuukatsuyougaido202512.pdf#page=2'],
 anjoPark:['安城市「堀内公園」','https://www.city.anjo.aichi.jp/tanoshimu/koen/horiuchi.html'],
 anjoDen:['愛知県の公式観光サイト「安城産業文化公園 デンパーク」','https://aichinow.pref.aichi.jp/spots/detail/121/'],
 okaStone:['岡崎市「岡崎石工品」','https://www.city.okazaki.lg.jp/kanko/kanko_sangyo/1014121/1006164.html'],
 okaMiso:['岡崎市観光協会「八丁味噌の産地」','https://okazaki-kanko.jp/feature/hayawakari/miso/'],
 okaMile:['岡崎市観光協会「大平一里塚」','https://okazaki-kanko.jp/point/459'],
 okaRiver:['岡崎市「QURUWA戦略」','https://www.city.okazaki.lg.jp/shisei/machi/1005061/1002967/1002968.html'],
 okaCastle:['岡崎市「岡崎城公園・岡崎城の施設紹介」','https://www.city.okazaki.lg.jp/shisei/machi/1002990/1012419/1003013/1003014.html'],
 okaBridge:['岡崎市「矢作神社絵馬群」','https://www.city.okazaki.lg.jp/bunka/torikumi_bunka/1004568/1004592/1004715/1004724.html'],
 okaFujikawa:['岡崎市観光協会「道の駅 藤川宿」','https://okazaki-kanko.jp/point/566'],
 okaMotojuku:['愛知県歴史観光「間の宿 本宿」','https://rekishi-kanko.pref.aichi.jp/place/honjuku.html'],
 okaIwatsu:['岡崎市観光協会「岩津天満宮」','https://okazaki-kanko.jp/point/507'],
 okaNukata:['岡崎市「岡崎市農林産物ブランド化推進品目」','https://www.city.okazaki.lg.jp/business/sangyo/1005302/1012691/1012688/1005321.html'],
 okaIce:['愛知県「おかざきかき氷街道」','https://www.pref.aichi.jp/site/kaidou/okazaki-ice.html'],
 okaHistory:['岡崎市「市のあゆみ」','https://www.city.okazaki.lg.jp/shisei/introduction/1005797/1005801.html'],
 toyotaCar:['トヨタ自動車「トヨタ会館」','https://www.toyota.co.jp/toyotakaikan/'],
 toyotaTravel:['豊田市公式観光サイト「豊田市ってどんなとこ？」','https://www.tourismtoyota.jp/spots/about/'],
 toyotaUme:['豊田市「梅坪エリア・三河豊田・土橋エリア」','https://www.city.toyota.aichi.jp/_res/projects/default_project/_page_/001/013/457/r0704/02.pdf#page=7'],
 toyotaSanage:['ツーリズムとよた「猿投神社」','https://www.tourismtoyota.jp/spots/detail/244/'],
 toyotaPaper:['ツーリズムとよた「和紙工芸体験館」','https://www.tourismtoyota.jp/spots/detail/122/'],
 toyotaAsuke:['ツーリズムとよた「香嵐渓と足助観光特集」','https://www.tourismtoyota.jp/features/detail/176/'],
 toyotaCraft:['ツーリズムとよた「アート＆フォトジェニックたび」','https://www.tourismtoyota.jp/features/detail/71/'],
 toyotaInabu:['ツーリズムとよた「どんぐり横丁」','https://www.tourismtoyota.jp/spots/detail/195'],
 toyotaFuji:['藤岡観光協会「ふじの回廊」','https://fujioka-kanko.jp/spot/play/fuji/'],
 toyotaRice:['豊田市博物館「田んぼ」','https://hakubutsukan.city.toyota.aichi.jp/guide/labo/base/5'],
 toyotaTakaoka:['豊田市「若林駅周辺地区のまちづくり」','https://www.city.toyota.aichi.jp/shisei/1073254/gyoseikeikaku/toshiseibi/kukakuseibi/1050001.html'],
 toyotaMatsu:['愛知県の公式観光サイト「松平東照宮・松平郷」','https://aichinow.pref.aichi.jp/educations/detail/119/'],
 nishioOverview:['西尾市「西尾市の概要」','https://www.city.nishio.aichi.jp/shisei/shokai/1003109.html'],
 nishioMatcha:['愛知県の公式観光サイト「西尾市で抹茶とグルメを巡る旅」','https://www.aichinow.pref.aichi.jp/modelcourse/detail/122/'],
 nishioPark:['西尾市「八ツ面山公園」','https://www.city.nishio.aichi.jp/shisetsu/koen/1001576/1001656/1004020.html'],
 nishioYonezu:['愛知県の公式観光サイト「西尾・米津の川まつり」','https://www.aichinow.pref.aichi.jp/events/detail/1524/'],
 nishioRiver:['国土交通省「矢作川の歴史」','https://www.mlit.go.jp/river/toukei_chousa/kasen/jiten/nihon_kawa/0507_yahagi/0507_yahagi_01.html'],
 nishioRice:['西尾市「福地地区の協議結果」','https://www.city.nishio.aichi.jp/_res/projects/default_project/_page_/001/010/247/hukuchi1.pdf#page=1'],
 nishioSalt:['西尾市「塩田体験館 吉良饗庭塩の里」','https://www.city.nishio.aichi.jp/shisetsu/bunka/1001579/1004047.html'],
 nishioFood:['愛知県「西尾市の地域資源（施設）」','https://www.pref.aichi.jp/soshiki/nogyo-shinko/nishio-sisetsu.html'],
 nishioIsland:['佐久島公式「佐久島アート」','https://sakushima.com/guide-top/art-top/'],
 nishioIslandSight:['佐久島公式「見どころ」','https://sakushima.com/guide-top/sight/'],
 nishioPlan:['観光庁掲載「西尾市観光基本計画」','https://www.mlit.go.jp/kankocho/content/002000912.pdf#page=9'],
 nishioTera:['西尾市観光協会「寺部海水浴場」','https://nishiokanko.com/list/shop/terabekaisuiyokujyou/'],
 kariyaIndustry:['刈谷市「刈谷駅市街地総合再生基本計画」','https://www.city.kariya.lg.jp/_res/projects/default_project/_page_/001/004/636/kariyaeki_sougousaisei_honpen.pdf#page=7'],
 kariyaCity:['刈谷市「市勢情報」','https://www.city.kariya.lg.jp/shisei/profile/1004361.html'],
 kariyaOga:['刈谷市「小垣江グラウンド」','https://www.city.kariya.lg.jp/shisetsu/sports_park/1005589.html'],
 hekinanCulture:['愛知県「碧南市の地域資源（伝統文化）」','https://www.pref.aichi.jp/soshiki/nogyo-shinko/hekinan-dentoubunka.html'],
 hekinanFood:['碧南市公式観光サイト「グルメ・おみやげ」','https://www.hekinan-kanko.jp/gourmet/'],
 hekinanPark:['碧南市「へきなん公園MAP」','https://www.city.hekinan.lg.jp/soshiki/kaihatsu_suido/toshi_seibi/park_info/6046.html'],
 hekinanTravel:['碧南市公式観光サイト「へきなん観光ナビ」','https://www.hekinan-kanko.jp/'],
 takaKawara:['高浜市観光協会「三州瓦」','https://kankou-takahama.gr.jp/kawara/'],
 takaOnimichi:['高浜市やきものの里 かわら美術館・図書館「鬼みち散策」','https://www.takahama-kawara-museum.com/walk/'],
 takaOni:['高浜市観光協会「巨大鬼瓦」','https://kankou-takahama.gr.jp/kankou/222/'],
 chiryuFest:['知立市「知立の祭り」','https://www.city.chiryu.aichi.jp/soshiki/siminkyodo/chiiki-suishin/gyomu/2/1/1445358955860.html'],
 chiryuHistory:['知立市歴史民俗資料館「知立市文化財マップ」','https://www.city.chiryu.aichi.jp/material/files/group/28/chiryu_bunkazaimap.pdf#page=1'],
 miyoshiCrop:['みよし市「みよしの柿・梨・葡萄」','https://www.city.aichi-miyoshi.lg.jp/soshiki/shiminkeizai/sangyo/nousei/1243.html'],
 miyoshiPark:['みよし市「三好公園」','https://www.city.aichi-miyoshi.lg.jp/soshiki/toshikensetsu/kouen/5/kobetu/402.html'],
 miyoshiForest:['みよし市「三好丘緑地」','https://www.city.aichi-miyoshi.lg.jp/soshiki/toshikensetsu/kouen/5/kobetu/2400.html'],
 kotaCrop:['幸田町「特産物の紹介」','https://www.town.kota.lg.jp/soshiki/13/764.html'],
 kotaRoad:['幸田町観光協会「道の駅 筆柿の里・幸田」','https://www.kota-kanko.jp/archives/spot/%E9%81%93%E3%81%AE%E9%A7%85-%E7%AD%86%E6%9F%BF%E3%81%AE%E9%87%8C%E3%83%BB%E5%B9%B8%E7%94%B0'],
 kotaTemple:['幸田町「あじさいの本光寺」','https://www.town.kota.lg.jp/soshiki/13/720.html'],
};
const entries=Object.create(null);
const cats={F:'食と農業',I:'ものづくり',H:'歴史・文化',N:'自然・観光',T:'交通・くらし'};
const city={A:'安城市',O:'岡崎市',T:'豊田市',N:'西尾市',K:'刈谷市',H:'碧南市',G:'高浜市',C:'知立市',M:'みよし市',S:'幸田町'};
/* 一つの駅の中でも、実在の根拠事実と架空の体験・販売・運営を別フィールドにする。
 * 1件目は買いやすい価格、4件目は高めだが高収益。全駅共通の階層。 */
function add(id,c,groups){
 const props=groups.flatMap(([source,cat,fact,ideas])=>ideas.map(([name,kana])=>({source,cat,fact,name,kana})));
 if(props.length!==4||entries[id])throw Error('invalid properties: '+id);
 const hash=Array.from(id).reduce((a,x)=>(a*31+x.charCodeAt(0))>>>0,0);
 const tiers=[[6,5,8,5],[12,4,11,5],[20,11,14,6],[33,26,19,10]];
 entries[id]=Object.freeze(props.map((p,i)=>{
  const [base,v,r,w]=tiers[i], price=(base+((hash>>>(i*4))%v))*1e6, rate=r+((hash>>>(i*3+1))%w);
  const [sourceTitle,url]=sourceTable[p.source];
  return Object.freeze({id:id+'-'+(i+1),name:p.name,kana:p.kana,municipality:city[c],price,rate,category:cats[p.cat],fact:p.fact,url,sourceTitle,source:p.source,fictional:true,cultural:p.cat==='H'||p.cat==='N'});
 }));
}
const a=(id,c,groups)=>add(id,c,groups);

a("sakuramachi","A",[["anjoSchool","H","新美南吉（にいみ なんきち）は、現在の桜町（さくらまち）にあった安城高等女学校の先生でした。",[["南吉の詩カード","なんきちのしかーど"],["童話の読み聞かせ会","どうわのよみきかせかい"],["ででむし詩碑めぐり企画","ででむししひめぐりきかく"],["桜町の文学さんぽ企画","さくらまちのぶんがくさんぽきかく"]]]]);
a("mikawaanjo","A",[["anjoJr","T","三河安城駅（みかわあんじょうえき）では、東海道新幹線（とうかいどうしんかんせん）と東海道本線（とうかいどうほんせん）を乗りつげます。",[["乗りつぎマップ屋","のりつぎまっぷや"],["新幹線の模型工房","しんかんせんのもけいこうぼう"],["駅のお出かけ案内企画","えきのおでかけあんないきかく"],["駅弁の開発工房","えきべんのかいはつこうぼう"]]]]);
a("anjo","A",[["anjoCrop","F","安城市（あんじょうし）では梨（なし）やいちじくなどが作られています。",[["安城梨の直売店","あんじょうなしのちょくばいてん"],["いちじくジャム工房","いちじくじゃむこうぼう"],["梨と米のセット店","なしとこめのせっとてん"],["いちじくのお菓子工房","いちじくのおかしこうぼう"]]]]);
a("shinanjo","A",[["anjoTrain","T","新安城駅（しんあんじょうえき）は名鉄の名古屋本線と西尾線（にしおせん）の分かれ目にあります。",[["分かれ道マップ店","わかれみちまっぷてん"],["乗りかえ模型工房","のりかえもけいこうぼう"],["駅前まち歩き企画","えきまえまちあるききかく"],["鉄道路線パズル工房","てつどうろせんぱずるこうぼう"]]]]);
a("shinden","A",[["anjoHouse","H","新美南吉（にいみ なんきち）は新田町（しんでんちょう）で下宿し、そこから歩いて学校に通いました。",[["下宿通い道マップ","げしゅくかよいみちまっぷ"],["下宿のくらし紹介企画","げしゅくのくらししょうかいきかく"],["先生時代の読書ノート店","せんせいじだいのどくしょのーとてん"],["南吉と新田町の展示企画","なんきちとしんでんちょうのてんじきかく"]]]]);
a("minamianjo","A",[["anjoArt","H","安城（あんじょう）の中心部では、南吉の童話などを題材にした壁の絵が見られます。",[["童話の絵はがき屋","どうわのえはがきや"],["町なかの壁絵マップ店","まちなかのかべえまっぷてん"],["壁絵の案内活動","かべえのあんないかつどう"],["絵と物語のワークショップ","えとものがたりのわーくしょっぷ"]]]]);
a("sakurai","A",[["anjoKofun","H","桜井（さくらい）の周りには、昔の大きなお墓である古墳（こふん）が集まっています。",[["古墳カード工房","こふんかーどこうぼう"],["古墳の形パズル屋","こふんのかたちぱずるや"],["古墳めぐり案内企画","こふんめぐりあんないきかく"],["古墳の学習展示企画","こふんのがくしゅうてんじきかく"]]]]);
a("horiu","A",[["anjoPark","N","堀内公園（ほりうちこうえん）は花やみどりが楽しめ、乗り物もある公園です。",[["花のかんさつカード屋","はなのかんさつかーどや"],["公園びより絵はがき店","こうえんびよりえはがきてん"],["公園の花めぐり企画","こうえんのはなめぐりきかく"],["のりもの体験案内企画","のりものたいけんあんないきかく"]]]]);
a("denpark","A",[["anjoDen","N","デンパークの名前には、農業がさかんで安城（あんじょう）が「日本デンマーク」と呼ばれた歴史が関係しています。",[["季節の花のしおり屋","きせつのはなのしおりや"],["花と風車の模型工房","はなとふうしゃのもけいこうぼう"],["日本デンマーク学習会","にほんでんまーくがくしゅうかい"],["農業の歴史の展示企画","のうぎょうのれきしのてんじきかく"]]]]);
a("okazaki","O",[["okaStone","I","岡崎市（おかざきし）では、石を加工して灯ろうなどをつくる仕事が受けつがれています。",[["石灯ろう模型店","いしどうろうもけいてん"],["石の彫刻工房","いしのちょうこくこうぼう"]]],["okaMiso","F","岡崎市（おかざきし）の八丁町（はっちょうちょう）には、八丁味噌（はっちょうみそ）をつくる蔵があります。",[["八丁味噌のおでん屋","はっちょうみそのおでんや"],["木おけ味噌工房","きおけみそこうぼう"]]]]);
a("higashiokazaki","O",[["okaRiver","N","岡崎（おかざき）の中心部を流れる乙川（おとがわ）の周りでは、川とまちをつなぐ取り組みがあります。",[["川辺の絵地図屋","かわべのえちずや"],["水辺カフェ台","みずべかふぇだい"],["乙川さんぽ案内企画","おとがわさんぽあんないきかく"],["川辺の自然学習企画","かわべのしぜんがくしゅうきかく"]]]]);
a("okazakikoen","O",[["okaCastle","H","徳川家康（とくがわ いえやす）が生まれた岡崎城（おかざきじょう）は、岡崎城公園にあります。",[["岡崎城の紙模型屋","おかざきじょうのかみもけいや"],["家康の年表カード店","いえやすのねんぴょうかーどてん"],["城あと見学の案内企画","しろあとけんがくのあんないきかく"],["城下町の歴史展示企画","じょうかまちのれきしてんじきかく"]]]]);
a("yahagi","O",[["okaBridge","H","矢作神社（やはぎじんじゃ）には、江戸時代（えどじだい）に矢作橋をかけ直した記念の絵馬が残っています。",[["橋の絵馬カード店","はしのえまかーどてん"],["矢作橋の模型工房","やはぎばしのもけいこうぼう"],["橋の歴史さんぽ企画","はしのれきしさんぽきかく"],["川と橋の展示企画","かわとはしのてんじきかく"]]]]);
a("fujikawa","O",[["okaFujikawa","F","東海道（とうかいどう）の宿場だった藤川宿（ふじかわしゅく）では、むらさき麦が地域の特産品です。",[["むらさき麦のおやつ屋","むらさきむぎのおやつや"],["むらさき麦の小売店","むらさきむぎのこうりてん"],["宿場と麦の体験企画","しゅくばとむぎのたいけんきかく"],["むらさき麦めん工房","むらさきむぎめんこうぼう"]]]]);
a("motojuku","O",[["okaMotojuku","H","本宿（もとじゅく）は東海道の宿場と宿場の間にあった、旅人がひと休みする場所です。",[["街道の旅札店","かいどうのたびふだてん"],["旅人のおやつ屋","たびびとのおやつや"],["代官屋敷の案内企画","だいかんやしきのあんないきかく"],["間の宿歴史展示企画","あいのしゅくれきしてんじきかく"]]]]);
a("iwaa","O",[["okaIwatsu","H","岩津天満宮（いわづてんまんぐう）は、学問の神さまで知られる菅原道真（すがわらのみちざね）をまつっています。",[["学びのおたより店","まなびのおたよりてん"],["岩津の歴史カード屋","いわづのれきしかーどや"],["天満宮の文化案内企画","てんまんぐうのぶんかあんないきかく"],["岩津の昔を学ぶ会","いわづのむかしをまなぶかい"]]]]);
a("nukata","O",[["okaNukata","F","岡崎（おかざき）の山あいにある額田（ぬかた）では、ミネアサヒという米やお茶が作られます。",[["山のお茶屋","やまのおちゃや"],["ミネアサヒのおにぎり店","みねあさひのおにぎりてん"],["額田の米の直売店","ぬかたのこめのちょくばいてん"],["地元茶のお菓子工房","じもとちゃのおかしこうぼう"]]]]);
a("otogawa","O",[["okaMile","H","男川（おとがわ）地区の大平一里塚（おおひらいちりづか）は、江戸時代の旅人に約4キロメートルごとの距離を知らせたしるしです。",[["一里塚カード屋","いちりづかかーどや"],["街道の距離パズル工房","かいどうのきょりぱずるこうぼう"],["大平古道の案内企画","おおひらこどうのあんないきかく"],["旅人と距離の学習展示","たびびとときょりのがくしゅうてんじ"]]]]);
a("toyota","T",[["toyotaCar","I","豊田市（とよたし）には、自動車のしくみやつくり方を学べるトヨタ会館があります。",[["くるまの部品パズル店","くるまのぶひんぱずるてん"],["くるまの模型工房","くるまのもけいこうぼう"],["組み立て体験企画","くみたてたいけんきかく"],["自動車部品の工房","じどうしゃぶひんのこうぼう"]]]]);
a("umetsubo","T",[["toyotaUme","T","梅坪（うめつぼ）には名鉄の「梅坪駅」と、愛知環状鉄道の「愛環梅坪駅」があります。",[["二つの駅マップ店","ふたつのえきまっぷてん"],["乗りつぎメモ工房","のりつぎめもこうぼう"],["梅坪の駅学習企画","うめつぼのえきがくしゅうきかく"],["鉄道の行き先クイズ工房","てつどうのいきさきくいずこうぼう"]]]]);
a("sanage","T",[["toyotaSanage","H","豊田市（とよたし）の猿投山（さなげやま）のふもとには、猿投神社があります。",[["猿投山の絵地図屋","さなげやまのえちずや"],["猿投の歴史ノート店","さなげのれきしのーとてん"],["山と里のさんぽ企画","やまとさとのさんぽきかく"],["猿投の文化紹介展示","さなげのぶんかしょうかいてんじ"]]]]);
a("obara","T",[["toyotaPaper","I","小原（おばら）では、紙をすきながら絵を描く小原和紙の工芸が受けつがれています。",[["小原和紙のはがき屋","おばらわしのはがきや"],["和紙のうちわ工房","わしのうちわこうぼう"],["紙すき体験企画","かみすきたいけんきかく"],["色和紙の絵の工房","いろわしのえのこうぼう"]]]]);
a("asuke","T",[["toyotaAsuke","H","足助（あすけ）の香嵐渓（こうらんけい）は紅葉で知られ、足助の町には昔の町並みが残っています。",[["紅葉のしおり屋","こうようのしおりや"],["足助町並みの絵はがき店","あすけまちなみのえはがきてん"],["足助の商い歴史さんぽ企画","あすけのあきないれきしさんぽきかく"],["香嵐渓の自然学習企画","こうらんけいのしぜんがくしゅうきかく"]]]]);
a("inabu","T",[["toyotaInabu","F","稲武（いなぶ）の道の駅では、地元のお米や野菜などを使った品が売られています。",[["山里野菜の直売店","やまざとやさいのちょくばいてん"],["稲武のお米屋","いなぶのおこめや"],["山里の食の体験企画","やまざとのしょくのたいけんきかく"],["地元米のパン工房","じもとまいのぱんこうぼう"]]]]);
a("fujioka","T",[["toyotaFuji","N","藤岡（ふじおか）には、地域の花であるフジを楽しむ「ふじの回廊」があります。",[["ふじ花カード店","ふじはなかーどてん"],["ふじの絵の小物工房","ふじのえのこものこうぼう"],["花の回廊さんぽ案内","はなのかいろうさんぽあんない"],["ふじの花の季節展示","ふじのはなのきせつてんじ"]]]]);
a("wakabayashi","T",[["toyotaRice","F","若林（わかばやし）のある高岡（たかおか）の辺りには、広い農地があります。田んぼは生き物のすみかにもなります。",[["田んぼの米の直売店","たんぼのこめのちょくばいてん"],["高岡のおにぎり屋","たかおかのおにぎりや"],["田んぼ観察体験企画","たんぼかんさつたいけんきかく"],["高岡の米のお菓子工房","たかおかのこめのおかしこうぼう"]]]]);
a("mikawatoyota","T",[["toyotaCar","I","豊田市のトヨタ会館では、工場で車をつくる技術や、自動車の安全への工夫が紹介されています。",[["安全のしくみカード店","あんぜんのしくみかーどてん"],["車体の部品模型工房","しゃたいのぶひんもけいこうぼう"],["安全装置の見学案内","あんぜんそうちのけんがくあんない"],["組み立て模型工房","くみたてもけいこうぼう"]]]]);
a("matsudaira","T",[["toyotaMatsu","H","松平郷（まつだいらごう）は、徳川家康（とくがわ いえやす）の先祖である松平氏のゆかりの地です。",[["松平郷の散策マップ店","まつだいらごうのさんさくまっぷてん"],["石柱の紙模型屋","せきちゅうのかみもけいや"],["松平の歴史案内企画","まつだいらのれきしあんないきかく"],["武家のくらし展示企画","ぶけのくらしてんじきかく"]]]]);
a("nishio","N",[["nishioMatcha","F","西尾（にしお）の抹茶は地域の特産品です。茶葉を石うすでひく様子を見られる施設もあります。",[["抹茶のおやつ屋","まっちゃのおやつや"],["茶葉と抹茶の小売店","ちゃばとまっちゃのこうりてん"],["茶うす体験企画","ちゃうすたいけんきかく"],["抹茶のお菓子工房","まっちゃのおかしこうぼう"]]]]);
a("sakuramachi_mae","N",[["nishioPark","N","西尾市（にしおし）の八ツ面山公園（やつおもてやまこうえん）は山の地形をいかした公園です。",[["八ツ面山の絵地図店","やつおもてやまのえちずてん"],["山歩きのしおり店","やまあるきのしおりてん"],["山の地形さんぽ企画","やまのちけいさんぽきかく"],["山の自然紹介企画","やまのしぜんしょうかいきかく"]]]]);
a("yonezu","N",[["nishioYonezu","H","矢作川（やはぎがわ）で開かれる「米津の川まつり」は、水の事故などで亡くなった人をしのぶ行事として始まりました。",[["米津の川マップ店","よねづのかわまっぷてん"],["川まつりの絵はがき店","かわまつりのえはがきてん"],["川の安全学習企画","かわのあんぜんがくしゅうきかく"],["川まつりの歴史展示","かわまつりのれきしてんじ"]]]]);
a("fukuchi","N",[["nishioRice","F","福地（ふくち）地区では、地域で協力して田んぼで米、麦、大豆などを作る計画を立てています。",[["福地のお米屋","ふくちのおこめや"],["福地の大豆おやつ店","ふくちのだいずおやつてん"],["麦と大豆の直売店","むぎとだいずのちょくばいてん"],["麦のお菓子工房","むぎのおかしこうぼう"]]]]);
a("kichira","N",[["nishioSalt","H","吉良（きら）で作られた饗庭塩（あいばじお）は、昔、足助（あすけ）を通って山あいにも運ばれました。",[["海の塩カード店","うみのしおかーどてん"],["塩の道マップ屋","しおのみちまっぷや"],["塩田の体験案内企画","えんでんのたいけんあんないきかく"],["塩とくらしの学習展示","しおとくらしのがくしゅうてんじ"]]]]);
a("issiki","N",[["nishioPlan","F","一色（いっしき）は、うなぎやえびせんべい、海の幸などで知られています。",[["えびせんべい屋","えびせんべいや"],["一色の魚介店","いっしきのぎょかいてん"],["うなぎの学習体験","うなぎのがくしゅうたいけん"],["うなぎ料理店","うなぎりょうりてん"]]]]);
a("sakushima","N",[["nishioIsland","N","佐久島（さくしま）は三河湾（みかわわん）にうかぶ島で、島を歩きながら屋外のアートを見られます。",[["島のアートマップ店","しまのあーとまっぷてん"],["島の風景絵はがき屋","しまのふうけいえはがきや"],["島のアートさんぽ案内","しまのあーとさんぽあんない"],["島の自然とアート学習会","しまのしぜんとあーとがくしゅうかい"]]]]);
a("hazu","N",[["nishioPlan","F","幡豆（はず）の三河湾（みかわわん）沿いでは、あさりが知られ、潮干狩りを楽しめる場所もあります。",[["あさり料理屋","あさりりょうりや"],["幡豆の貝の観察カード","はずのかいのかんさつかーど"],["干潟の観察企画","ひがたのかんさつきかく"],["三河湾の海の幸料理店","みかわわんのうみのさちりょうりてん"]]]]);
a("tera","N",[["nishioTera","N","寺部（てらべ）には、三河湾（みかわわん）に面した海水浴場があります。",[["海べさんぽの地図屋","うみべさんぽのちずや"],["浜辺の絵はがき店","はまべのえはがきてん"],["海と浜の観察企画","うみとはまのかんさつきかく"],["海辺の安全学習会","うみべのあんぜんがくしゅうかい"]]]]);
a("kariya","K",[["kariyaIndustry","I","刈谷市（かりやし）は、自動車に関わる工場や会社が集まるまちとして発展しました。",[["自動車の歯車模型屋","じどうしゃのはぐるまもけいや"],["部品のかたち工房","ぶひんのかたちこうぼう"],["工場の学習案内企画","こうじょうのがくしゅうあんないきかく"],["自動車の小部品工場","じどうしゃのしょうぶひんこうじょう"]]]]);
a("kariyashi","K",[["kariyaCity","H","刈谷（かりや）は昔、刈谷城を中心とする城下町として栄えました。",[["城下町のしおり屋","じょうかまちのしおりや"],["刈谷城の紙模型店","かりやじょうのかみもけいてん"],["城下町さんぽ案内","じょうかまちさんぽあんない"],["刈谷の昔のまち展示企画","かりやのむかしのまちてんじきかく"]]]]);
a("higashikariya","K",[["kariyaIndustry","I","刈谷市では東海道本線（とうかいどうほんせん）の開業後、自動車に関わる工業が発展しました。",[["部品のしくみ図鑑屋","ぶひんのしくみずかんや"],["工場のはたらく車模型屋","こうじょうのはたらくくるまもけいや"],["鉄道と工業の学習企画","てつどうとこうぎょうのがくしゅうきかく"],["部品を運ぶ仕組みの工房","ぶひんをはこぶしくみのこうぼう"]]]]);
a("ogakie","K",[["kariyaOga","T","小垣江（おがきえ）の駅前から、刈谷市（かりやし）のコミュニティバス「かりまる」に乗ることができます。",[["地域バスの絵地図屋","ちいきばすのえちずや"],["バスの時刻クイズ店","ばすのじこくくいずてん"],["小垣江まち歩き案内","おがきえまちあるきあんない"],["地域バスの学習展示企画","ちいきばすのがくしゅうてんじきかく"]]]]);
a("hekinan","H",[["hekinanCulture","F","碧南市（へきなんし）の大浜（おおはま）は昔からのみなと町で、市内では白しょうゆやみりんなどがつくられています。",[["白しょうゆ小売店","しろしょうゆこうりてん"],["みりん味のお菓子屋","みりんあじのおかしや"],["蔵見学の案内企画","くらけんがくのあんないきかく"],["白しょうゆの仕こみ工房","しろしょうゆのしこみこうぼう"]]]]);
a("hekinanchuo","H",[["hekinanTravel","F","碧南市（へきなんし）では、にんじんやたまねぎ、かんしょなどが作られています。",[["にんじんの直売店","にんじんのちょくばいてん"],["たまねぎのおかず屋","たまねぎのおかずや"],["畑と食の学習会","はたけとしょくのがくしゅうかい"],["にんじんジュース工房","にんじんじゅーすこうぼう"]]]]);
a("shinkawa","H",[["hekinanTravel","N","碧南市（へきなんし）には遊具や乗り物で遊べる明石公園（あかしこうえん）があります。",[["公園の乗り物カード屋","こうえんののりものかーどや"],["明石公園の絵はがき店","あかしこうえんのえはがきてん"],["公園探検案内企画","こうえんたんけんあんないきかく"],["公園の遊び方学習会","こうえんのあそびかたがくしゅうかい"]]]]);
a("mikawatakahama","G",[["takaKawara","I","高浜（たかはま）では、地域のねん土をいかした三州瓦（さんしゅうがわら）がつくられてきました。",[["やきもの小物工房","やきものこものこうぼう"],["瓦の屋根模型店","かわらのやねもけいてん"],["瓦の仕事見学企画","かわらのしごとけんがくきかく"],["三州瓦づくり工房","さんしゅうがわらづくりこうぼう"]]]]);
a("takahamaminato","G",[["takaOni","N","高浜港駅（たかはまみなとえき）の前には、大きな鬼瓦（おにがわら）があります。",[["鬼瓦の絵はがき店","おにがわらのえはがきてん"],["鬼瓦の小さな模型屋","おにがわらのちいさなもけいや"],["鬼みちの案内企画","おにみちのあんないきかく"],["港と瓦の歴史展示企画","みなととかわらのれきしてんじきかく"]]]]);
a("chiryu","C",[["chiryuFest","H","知立（ちりゅう）の祭りでは、山車（だし）の上で人形浄瑠璃やからくり人形が演じられます。",[["山車の絵カード屋","だしのえかーどや"],["からくり人形の模型屋","からくりにんぎょうのもけいや"],["知立の祭り学習会","ちりゅうのまつりがくしゅうかい"],["山車の歴史の展示企画","だしのれきしのてんじきかく"]]]]);
a("mikawachiryu","C",[["chiryuHistory","H","知立（ちりゅう）には江戸時代の東海道（とうかいどう）の宿場があり、旅人がとまりました。",[["宿場の旅ノート屋","しゅくばのたびのーとや"],["街道の行き先札工房","かいどうのいきさきふだこうぼう"],["旧東海道さんぽ企画","きゅうとうかいどうさんぽきかく"],["知立のくらし歴史展示","ちりゅうのくらしれきしてんじ"]]]]);
a("miyoshi","M",[["miyoshiCrop","F","みよし市では、柿（かき）や梨（なし）、ぶどうが特産です。",[["柿の直売店","かきのちょくばいてん"],["ぶどうのおやつ屋","ぶどうのおやつや"],["梨の育ち方学習会","なしのそだちかたがくしゅうかい"],["くだものジュース工房","くだものじゅーすこうぼう"]]]]);
a("miyoshigaoka","M",[["miyoshiForest","N","みよし市には、三好ヶ丘（みよしがおか）の辺りに緑地があり、身近な自然にふれられます。",[["みどりの観察カード店","みどりのかんさつかーどてん"],["丘のさんぽマップ店","おかのさんぽまっぷてん"],["野鳥観察の案内企画","やちょうかんさつのあんないきかく"],["緑地の自然学習企画","りょくちのしぜんがくしゅうきかく"]]]]);
a("kota","S",[["kotaCrop","F","幸田町（こうたちょう）の筆柿（ふでがき）は、筆の先に似た形の柿です。",[["筆柿の直売店","ふでがきのちょくばいてん"],["幸田のぶどう店","こうたのぶどうてん"],["筆柿のしおりと加工体験","ふでがきのしおりとかこうたいけん"],["筆柿のお菓子工房","ふでがきのおかしこうぼう"]]]]);
a("sangane","S",[["kotaTemple","H","三ケ根駅（さんがねえき）に近い本光寺（ほんこうじ）は、あじさいが見られる寺としても知られます。",[["あじさい絵はがき店","あじさいえはがきてん"],["寺と花の散策マップ店","てらとはなのさんさくまっぷてん"],["本光寺の歴史案内企画","ほんこうじのれきしあんないきかく"],["あじさいと寺の学習展示","あじさいとてらのがくしゅうてんじ"]]]]);
const used=new Set(Object.values(entries).flatMap(a=>a.map(p=>p.source)));
const sources=Object.freeze(Object.entries(sourceTable).filter(([id])=>used.has(id)).map(([id,[title,url]])=>Object.freeze({id,title,url})));
return Object.freeze({byNode:Object.freeze(entries),sources,disclaimer:'ゲームの物件・価格・収益率は架空です。文化財・学校・寺社・公園は売買せず、架空の紹介・学習活動だけを運営します。地域の事実は各項目の出典で確認できます。'});
});
