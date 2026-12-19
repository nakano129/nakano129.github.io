(function(root,factory){const data=factory();if(typeof module==='object'&&module.exports)module.exports=data;else root.NakatetsuProperties=data;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const city='https://www.city.anjo.aichi.jp/';
const cultural='shisei/shisetsu/kyoikushisetsu/';
const sources=Object.fromEntries(Object.entries({
n:['南吉の下宿先','shisei/nankichi/gesyukusaki.html'],
hana:['花ノ木公園','shisei/nankichi/nankichinomatidukurihananokikouen.html'],
record:['新編安城市史総目次','https://www.library.city.anjo.aichi.jp/book/shiryo/kyodo3/sisi-top.html'],
index:['新編安城市史１ 索引','https://www.library.city.anjo.aichi.jp/book/shiryo/kyodo3/sakuin/sa01.html'],
event:['埋蔵文化財センター 催し物案内',cultural+'maibun-event.html'],
bosai:['自主防災組織','kurasu/bosaibohan/chiiki/jisyubosai.html'],
fujii:['長先遺跡の発掘調査',cultural+'maibun-chousa-h28.html'],
kite:['安城凧あげ大会','photo/2025/0126.html'],
somen:['安城市観光協会のおみやげ','https://kanko.anjo-tanabata.jp/miyage/'],
aisin:['アイシンの拠点一覧','https://www.aisin.com/jp/profile/factory/'],
enofac:['安城工場の移転開設','https://www.aisin.com/jp/news/2024/006190.html'],
parkstreet:['街区公園','tanoshimu/koen/itiran/gaiku/index.html'],
nn:['新美南吉のまちづくり','shisei/nankichi/nankichinomachidukuri.html'],
walk:['安城歴史の散歩道',cultural+'maibun-sanpomichi.html'],
old:['歴史的建造物',cultural+'maibun-structure.html'],
site:['遺跡・史跡紹介',cultural+'maibun-sites.html'],
book:['埋蔵文化財センター 刊行物',cultural+'books-top.html'],
school:['小中学校区一覧（町別）','manabu/gakko/kyoikushisetsu/gakku.html'],
addr:['住居表示の届出','kurasu/todokede/jusyoido/jyukyohyoji2.html'],
ag:['安城市の主な農産物','event/noutikusanbutu.html'],
festival:['安城七夕まつり','tanoshimu/kanko/tanabata.html'],
anfore:['アンフォーレ','shisei/anforet.html'],
parks:['公園の利用について','tanoshimu/koen/koenriyou.html'],
hori:['堀内公園','tanoshimu/koen/horiuchi.html'],
den:['デンパーク','tanoshimu/kanko/denpark.html'],
culture:['安祥文化のさとまつり',cultural+'maibun-satomaturi.html'],
gallery:['市民ギャラリー', 'tanoshimu/bunka/bunkashinkoujigyou/news.html'],
hyak:['安祥文化のさとまつりの自由研究発表',cultural+'maibun-satomaturi29.html'],
west:['福釜松平氏と高棚の歴史散歩',cultural+'documents/hukamamatudairatominowa-takatanashaji.pdf'],
mika:['三河安城駅周辺の歴史散歩',cultural+'documents/mikawaanjo.pdf'],
farm:['旧榎前農業協同組合関連施設',cultural+'maibun-nokyo-enokimae.html'],
wash:['ウォーキングコース','kurasu/kenko/kenkounomiti.html'],
air:['明治航空基地と東端・根崎・城久の歴史散歩',cultural+'documents/meijikokukiti.pdf'],
road:['東海道と鎌倉街道めぐり',cultural+'documents/2tokaidotokamakurakaido.pdf'],
hon:['史跡 本證寺境内',cultural+'maibun-honshojikeidai.html'],
arch:['桜井古墳群の立地環境',cultural+'documents/2sakuraikohungunnorittikankyou.pdf'],
econ:['安城の農業','zigyo/nogyo/documents/r6anjonogyo.pdf'],
north:['安城北部土地区画整理事業区域図','kurasu/machidukuri/kukakuseiri/documents/hokubuzu.pdf'],
list:['町内会等一覧','kurasu/machidukuri/chonaikai/ichiran.html'],
child:['児童遊園','kurasu/kosodate/kosodateshisetsu/jidoyuen.html'],
recycle:['EMボカシの配付','kurasu/gomi/recycl/embokashi.html']
}).map(([k,[title,path]])=>[k,{title:(title.startsWith('アイシン')||path.includes('aisin.com')?'アイシン｜':path.includes('anjo-tanabata.jp')?'安城市観光協会｜':'安城市｜')+title,url:path.startsWith("https:")?path:city+path}]));
// id | place and reading | official-source key | kid-facing verified observation | fictional themes
const content=`
sakuramachi|桜町:さくらまち|n|「ごんぎつね」の作者・新美南吉が先生をしていた学校は、今の桜町にありました。|南吉童話:なんきちどうわ,ごんの絵本:ごんのえほん,ことばの朗読:ことばのろうどく,桜町ものがたり:さくらまちものがたり
anjo|安城:あんじょう|ag|明治時代から市内に広がった梨づくり。「安城梨」として親しまれています。|梨の食べ比べ:なしのたべくらべ,いちじくジャム:いちじくじゃむ,安城のお米:あんじょうのおこめ,旬の青果:しゅんのせいか
shinden|新田町:しんでんちょう|n|新美南吉は今の新田町に下宿し、桜町の学校へ歩いて通いました。|南吉の通勤路:なんきちのつうきんろ,下宿の記録:げしゅくのきろく,物語の手紙:ものがたりのてがみ,ランプの工作:らんぷのこうさく
asahimachi|朝日町:あさひまち|addr|朝日町は、安城市が案内するJR安城地域の一つです。|朝の町地図:あさのまちちず,駅前スケッチ:えきまえすけっち,町の道しるべ:まちのみちしるべ,駅前の人の流れ:えきまえのひとのながれ
miyukihon|御幸本町:みゆきほんまち|anfore|御幸本町のアンフォーレには、図書情報館やイベントができる広場があります。|広場イベント:ひろばいべんと,調べ学習キット:しらべがくしゅうきっと,本の紹介:ほんのしょうかい,図書ナビ:としょなび
hananoki|花ノ木町:はなのきちょう|hana|花ノ木町は南吉の童話「花のき村と盗人たち」のヒントになったといわれます。|花のき村絵本:はなのきむらえほん,花ノ木文学散歩:はなのきぶんがくさんぽ,童話クイズ:どうわくいず,物語案内地図:ものがたりあんないちず
aioi|相生町:あいおいちょう|festival|安城七夕まつりでは、願いを書いた短冊や竹飾りがまちを彩ります。|竹飾り:たけかざり,願いごと短冊:ねがいごとたんざく,七夕キャンドル:たなばたきゃんどる,祭り案内:まつりあんない
hinode|日の出町:ひのでちょう|addr|日の出町は、安城市が案内するJR安城地域の一つです。|日の出まち歩き:ひのでまちあるき,小さな道案内:ちいさなみちあんない,商店通り絵地図:しょうてんどおりえちず,駅まち観察:えきまちかんさつ
akiba|秋葉公園:あきばこうえん|parks|秋葉公園にはテニスコートがあります。公園の使い方は場所ごとに決まっています。|コート用具:こーとようぐ,親子テニス:おやこてにす,公園ルール:こうえんるーる,運動広場案内:うんどうひろばあんない
hyakkoku|百石町:ひゃっこくちょう|hyak|百石町の明徳稲荷神社は、地元の中学生の歴史の自由研究にも取り上げられました。|自由研究ノート:じゆうけんきゅうのーと,神社の見どころ:じんじゃのみどころ,町の昔写真:まちのむかししゃしん,聞き取り体験:ききとりたいけん
yokoyama|横山町:よこやまちょう|parkstreet|横山公園は町の人が身近に使う街区公園の一つです。|広場の遊び帳:ひろばのあそびちょう,公園の面積学習:こうえんのめんせきがくしゅう,緑の地図記号:みどりのちずきごう,横山散歩:よこやまさんぽ
mikawaanjo|三河安城:みかわあんじょう|mika|市の歴史の散歩道では、三河安城駅周辺の用水や昔の町のようすを紹介しています。|駅前散歩地図:えきまえさんぽちず,用水見学ガイド:ようすいけんがくがいど,駅まち模型:えきまちもけい,旅のおみやげ:たびのおみやげ
nihongi|二本木町:にほんぎちょう|recycle|市は二本木の農協支店を、生ごみをたい肥にする「EMボカシ」の配付先の一つとして案内しています。|たい肥工作:たいひこうさく,生ごみ資源:なまごみしげん,土の観察:つちのかんさつ,野菜とたい肥:やさいとたいひ
sasame|篠目町:ささめちょう|mika|篠目町の明治用水の緑道では、春に桜が見られます。|桜並木地図:さくらなみきちず,用水パネル:ようすいぱねる,緑道ノート:りょくどうのーと,桜の散歩:さくらのさんぽ
iguiyama|井杭山町:いぐいやまちょう|farm|井杭山の旧農業倉庫では、共同で農産物を集める仕事も行われました。|米の集荷模型:こめのしゅうかもけい,倉庫ガイド:そうこがいど,倉庫の窓:そうこのまど,昔の運搬:むかしのうんぱん
sumiyoshi|住吉町:すみよしちょう|addr|住吉町の一部は、市が示す北部・新安城地域の住居表示区域です。|住所読み取り:じゅうしょよみとり,丁目カード:ちょうめかーど,住吉道案内:すみよしみちあんない,北部ルート:ほくぶるーと
sakuno|作野:さくの|wash|安城市のウォーキング案内では、作野小学校周辺の遊歩道を歩くコースが紹介されています。|歩幅ものさし:ほはばものさし,遊歩道スケッチ:ゆうほどうすけっち,散歩スタンプ:さんぽすたんぷ,道順カード:みちじゅんかーど
fukama|福釜町:ふかまちょう|west|福釜松平氏の里では、昔の城やお寺にまつわる話が伝わっています。|お城の地形:おしろのちけい,福釜歴史地図:ふかまれきしちず,昔の学び舎:むかしのまなびや,松平の道案内:まつだいらのみちあんない
takatana|高棚町:たかたなちょう|old|市の埋蔵文化財センターは「高棚町の薬師座」を歴史的な建物として紹介しています。|屋根のかたち:やねのかたち,高棚たてもの帳:たかたなたてものちょう,木組み観察:きぐみかんさつ,建物の保全:たてもののほぜん
akamatsu|赤松町:あかまつちょう|den|赤松町にはデンパークと道の駅があります。道の駅にはいちじくを使った食品も並びます。|いちじく菓子:いちじくがし,赤松花だより:あかまつはなだより,道の駅案内:みちのえきあんない,農と花の見学:のうとはなのけんがく
enokimae|榎前町:えのきまえちょう|farm|榎前の農家は明治時代から、農産物の販売などを助け合う組合をつくりました。|助け合い新聞:たすけあいしんぶん,農産物の値札:のうさんぶつのねふだ,販売のしくみ:はんばいのしくみ,自動車工場の学習:じどうしゃこうじょうのがくしゅう
izumi|和泉町:いずみちょう|walk|和泉町出身の都築弥厚は、碧海台地の田畑に水を引く計画を立てました。|弥厚の水路図:やこうのすいろず,台地の実験:だいちのじっけん,水路づくり体験:すいろづくりたいけん,和泉そうめん:いずみそうめん
shinanjo|新安城:しんあんじょう|addr|市の北部・新安城地域には、今池町・今本町・住吉町・東栄町の一部が含まれます。|北の町カード:きたのまちかーど,新安城駅前地図:しんあんじょうえきまえちず,町名の見分け:ちょうめいのみわけ,北部の乗り換え:ほくぶののりかえ
kitaanjo|北安城:きたあんじょう|walk|安城の中心部をめぐる歴史の散歩では、農業や南吉にかかわる歴史を調べられます。|北安城探検地図:きたあんじょうたんけんちず,古写真くらべ:こしゃしんくらべ,地域の聞き書き:ちいきのききがき,北の歴史散歩:きたのれきしさんぽ
imahon|今本町:いまほんまち|old|今本町の今村公会堂は、市が紹介する歴史的建造物の一つです。|公会堂の昔写真:こうかいどうのむかししゃしん,町の集会ノート:まちのしゅうかいのーと,公会堂たてもの模型:こうかいどうたてものもけい,今村記録展:いまむらきろくてん
toei|東栄町:とうえいちょう|north|安城北部のまちづくりの地図には、東栄町や浜屋町の町の境が描かれています。|町境ぬり絵:まちざかいぬりえ,道の地図記号:みちのちずきごう,今昔地図:こんじゃくちず,まちづくり模型:まちづくりもけい
sato|里町:さとちょう|walk|昔の東海道は、今の安城市内では里町から山崎町までの区間を通っていました。|東海道歩き:とうかいどうあるき,旅人すごろく:たびびとすごろく,昔の旅支度:むかしのたびじたく,街道地図:かいどうちず
hashime|橋目町:はしめちょう|event|橋目町・尾崎町にある岡崎航空基地の記念碑は、戦争中の地域の歴史を伝えています。|平和学習ノート:へいわがくしゅうのーと,記念碑地図:きねんひちず,橋目の歴史記録:はしめのれきしきろく,地域の平和資料:ちいきのへいわしりょう
kakisaki|柿碕町:かきさきちょう|school|柿碕町は安城市の志貴小学校区に入ります。|志貴の道地図:しきのみちちず,町名読みクイズ:ちょうめいよみくいず,柿碕聞き取り:かきさきききとり,志貴学区ガイド:しきがっくがいど
ozaki|尾崎町:おざきちょう|bosai|安城市は尾崎町自主防災会を、地域で災害に備える組織の一つとして紹介しています。|防災カード:ぼうさいかーど,避難経路地図:ひなんけいろちず,水と非常食:みずとひじょうしょく,町内防災訓練:ちょうないぼうさいくんれん
utochaya|宇頭茶屋町:うとうちゃやちょう|school|市の学校区一覧によると、宇頭茶屋町は志貴小学校区・東山中学校区です。|茶屋町地名札:ちゃやちょうちめいふだ,志貴東山地図:しきひがしやまちず,宇頭茶屋の道調べ:うとうちゃやのみちしらべ,町名ずかんづくり:ちょうめいずかんづくり
hamaya|浜屋町:はまやちょう|north|北部のまちづくりの地図では、浜屋町が東栄町や里町の近くにあることを確かめられます。|浜屋町境パズル:はまやまちざかいぱずる,北の地形模型:きたのちけいもけい,道の長さ調べ:みちのながさしらべ,北部地図ラボ:ほくぶちずらぼ
minamianjo|南安城:みなみあんじょう|walk|安城には「日本デンマーク」と呼ばれた農業の歴史があり、市の歴史散歩で学べます。|南の農業史地図:みなみののうぎょうしちず,昔の農具体験:むかしののうぐたいけん,農業学校の資料:のうぎょうがっこうのしりょう,農都ミニ展示:のうとみにてんじ
hekkaifurui|碧海古井:へっかいふるい|site|古井町には、下橋下遺跡や、桜井町にもまたがる彼岸田遺跡があります。|古井土器パズル:ふるいどきぱずる,地面の断面図:じめんのだんめんず,発掘体験道具:はっくつたいけんどうぐ,古井遺跡マップ:ふるいいせきまっぷ
horiu|堀内公園:ほりうちこうえん|hori|堀内公園には、メルヘン号という汽車の遊具や観覧車があります。|汽車ペーパークラフト:きしゃぺーぱーくらふと,観覧車の算数:かんらんしゃのさんすう,公園の地図:こうえんのちず,遊具のしくみ:ゆうぐのしくみ
ansho|安祥:あんしょう|gallery|安祥文化のさとには、歴史博物館や市民ギャラリー、安祥城址公園などがあります。|安祥城の復元図:あんしょうじょうのふくげんず,博物館の見学帳:はくぶつかんのけんがくちょう, 子ども学芸員:こどもがくげいいん,城跡散歩ガイド:しろあとさんぽがいど
higashibessho|東別所町:ひがしべっしょちょう|book|市の発掘調査報告書には、東別所屋敷遺跡の調査がまとめられています。|屋敷跡の見取り図:やしきあとのみとりず,発掘カード:はっくつかーど,東別所石ころ観察:ひがしべっしょいしころかんさつ,発掘調査ノート:はっくつちょうさのーと
bekku|別郷町:べつごうちょう|book|安城市の発掘調査報告書では、昔のお寺の跡である別郷廃寺も扱われています。|寺跡の地図:てらあとのちず,遺跡クエスト:いせきくえすと,別郷の資料読み:べつごうのしりょうよみ,別郷歴史展示:べつごうれきしてんじ
kono|河野町:かわのちょう|book|市の文化財の刊行物には、旧河野共同集荷場の資料があります。|共同集荷クイズ:きょうどうしゅうかくいず,野菜運び算数:やさいはこびさんすう,集荷場の復元模型:しゅうかじょうのふくげんもけい,農業物流の学習:のうぎょうぶつりゅうのがくしゅう
ooka|大岡町:おおおかちょう|recycle|市のたい肥づくりの案内には、大岡町にある安城東の農協支店が掲載されています。|土と水の実験:つちとみずのじっけん,畑の観察帳:はたけのかんさつちょう,大岡の地図:おおおかのちず,野菜の行き先:やさいのいきさき
kamijo|上条町:じょうじょうちょう|index|安城市の歴史を調べる資料に、上条町の小藪遺跡が載っています。|小藪の遺跡地図:こやぶのいせきちず,上条の地名パズル:じょうじょうのちめいぱずる,遺跡地図の読み方:いせきちずのよみかた,発掘めぐり:はっくつめぐり
murataka|村高町:むらだかちょう|record|市史では、村高町から川島町にかけての矢作川右岸を観察するコースが紹介されています。|川原の石ずかん:かわらのいしずかん,川の右岸と左岸:かわのうがんとさがん,村高川辺地図:むらだかかわべちず,川の自然観察:かわのしぜんかんさつ
sakurai|桜井:さくらい|arch|桜井町の二子古墳は、前側も後ろ側も四角い「前方後方墳」です。|二子古墳パズル:ふたごこふんぱずる,古墳の形くらべ:こふんのかたちくらべ,桜井古墳模型:さくらいこふんもけい, 桜井凧づくり:さくらいだこづくり
minamisakurai|南桜井:みなみさくらい|hon|安城市南部の野寺町にある本證寺境内は国の史跡です。|本證寺の地図:ほんしょうじのちず,寺内まち歩き:じないまちあるき,南部史跡の絵葉書:なんぶしせきのえはがき,境内の昔模型:けいだいのむかしもけい
denpark|デンパーク:でんぱーく|den|安城がかつて「日本デンマーク」と呼ばれたことにちなんでつくられた、花と緑の公園です。|季節の花苗:きせつのはななえ,温室の花ずかん:おんしつのはなずかん,花の案内:はなのあんない,庭づくり模型:にわづくりもけい
ogawa|小川町:おがわちょう|site|小川町には下懸遺跡や加美遺跡などがあります。|加美の歴史地図:かみのれきしちず,遺跡の土見本:いせきのつちみほん,小川発掘メモ:おがわはっくつめも,昔のくらし絵地図:むかしのくらしえちず
himeogawa|姫小川町:ひめおがわちょう|site|姫小川古墳は、安城市の「遺跡・史跡紹介」で見られます。|姫小川の古墳地図:ひめおがわのこふんちず,古墳スケッチ:こふんすけっち,古墳観察シート:こふんかんさつしーと,古墳保存入門:こふんほぞんにゅうもん
fujii|藤井町:ふじいちょう|fujii|藤井町の長先遺跡の調査で、この地域では古代から人々が暮らしていたと分かりました。|長先の発掘ノート:ちょうせんのはっくつのーと,藤井町の昔地図:ふじいちょうのむかしちず,古代の生活模型:こだいのせいかつもけい,藤井のものづくり:ふじいのものづくり
negasaki|根崎町:ねさきちょう|old|根崎町の八幡神社の本殿は、市の指定文化財です。|根崎の木組み模型:ねさきのきぐみもけい,本殿の歴史ノート:ほんでんのれきしのーと,神社スケッチ:じんじゃすけっち,根崎たてものガイド:ねさきたてものがいど
higashibata|東端町:ひがしばたちょう|air|東端町には東端城の跡があり、安城市の歴史散歩で紹介されています。|東端城跡地図:ひがしばたじょうあとちず,土塁の断面模型:どるいのだんめんもけい,歴史の道しるべ:れきしのみちしるべ,東端の古地図:ひがしばたのこちず
ishii|石井町:いしいちょう|school|市の一覧では、石井町は丈山小学校区・安城南中学校区です。|丈山学区マップ:じょうざんがっくまっぷ,石井道探検:いしいみちたんけん,南中学区の地図:なんちゅうがっくのちず,石井まちカード:いしいまちかーど
kawashima|川島町:かわしまちょう|record|川島町は、市史に載っている矢作川の右岸の観察コースに含まれます。|川辺の草ずかん:かわべのくさずかん, 川島堤防スケッチ:かわしまていぼうすけっち,地図記号で川歩き:ちずきごうでかわあるき,川島見学案内:かわしまけんがくあんない
`;
const type={
bosai:'防災',ag:'農産・食',recycle:'農業・資源',den:'花・農産',econ:'農業史',addr:'まち調べ',school:'まち調べ',north:'まち調べ',wash:'まち歩き',list:'まち調べ',child:'暮らし'
};
const suffix=[['教材店','きょうざいてん'],['工房','こうぼう'],['教室','きょうしつ'],['企画社','きかくしゃ']];
const byNode={};
content.trim().split('\n').forEach((line,i)=>{
  const [id,place,key,fact,ideas]=line.split('|');
  const source=sources[key];
  if(!source||byNode[id])throw Error('Invalid Anjo station: '+line);
  const category=type[key]||'文化・歴史';
  const specials=new Set(['den','hori','parks','anfore','gallery','old','site','arch','hon','culture','n','nn','walk','book','farm','west','mika','road','air','hyak','festival','hana','event','index','fujii','kite','parkstreet']);
  const prices=[6000000+(i%5)*1000000,14000000+(i%6)*1000000,25000000+((i*3)%9)*1000000,44000000+((i*5)%15)*1000000];
  const rates=[8+i%4,12+i%5,17+i%5,23+i%6];
  byNode[id]=ideas.split(',').map((idea,j)=>{
    const [name,kana]=idea.trim().split(':');
    const overrides={
      sakurai:['kite','桜井凧には、左右に袖が広がる形のものがあります。','伝統文化'],
      izumi:['somen','和泉町の手延べそうめんは、安城市観光協会が紹介するおみやげの一つです。','特産・食'],
      enokimae:['enofac','榎前町には、自動車部品メーカーのアイシンの工場があります。','ものづくり'],
      fujii:['aisin','藤井町には自動車部品メーカー、アイシンの第1・第2工場があります。','ものづくり']
    };
    const pick=j===3&&overrides[id];
    const chosen=pick?sources[pick[0]]:source;
    return {id:'anjo-'+id+'-'+(j+1),name:name+suffix[j][0],kana:kana+suffix[j][1],
      municipality:'安城市',price:prices[j],rate:rates[j],category:pick?pick[2]:category,
      fact:pick?pick[1]:fact,url:chosen.url,sourceTitle:chosen.title,source:pick?pick[0]:key,
      fictional:true,cultural:pick?pick[2]==='伝統文化':specials.has(key),stationLabel:place.split(':')[0]};
  });
});
const used=new Set(Object.values(byNode).flat().map(p=>p.source));
for(const key of Object.keys(sources))if(!used.has(key))delete sources[key];
return {byNode,sources,disclaimer:'物件名・価格・収益率はゲーム用の架空設定です。実在する学校・公共施設・史跡などは買えません。町や資料の紹介と、架空の出資先は区別しています。'};
});
