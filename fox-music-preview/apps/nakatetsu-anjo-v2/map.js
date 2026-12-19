/* 中野電鉄 安城市特化版 — 北を上にした授業用模式図 */
(function (factory) {
 const map=factory();
 if(typeof module==='object'&&module.exports)module.exports=map;
 else globalThis.NakatetsuMap=map;
})(function(){
 const data=[
  ['sakuramachi','桜町','さくらまち',34.961,137.079,'C'],['anjo','安城','あんじょう',34.960,137.087,'C','rail'],['shinden','新田町','しんでんちょう',34.9684,137.095,'C'],['asahimachi','朝日町','あさひまち',34.956934,137.0906,'C'],['miyukihon','御幸本町','みゆきほんまち',34.9607,137.0838,'C'],['hananoki','花ノ木町','はなのきちょう',34.957,137.082,'C'],['aioi','相生町','あいおいちょう',34.954872,137.086583,'C'],['hinode','日の出町','ひのでちょう',34.953567,137.090744,'C'],['akiba','秋葉公園','あきばこうえん',34.9493,137.085,'C'],['hyakkoku','百石町','ひゃっこくちょう',34.950,137.073,'C'],['yokoyama','横山町','よこやまちょう',34.957224,137.073766,'C'],
  ['mikawaanjo','三河安城','みかわあんじょう',34.9696,137.0603,'W','rail'],['nihongi','二本木町','にほんぎちょう',34.965481,137.050014,'W'],['sasame','篠目町','ささめちょう',34.978,137.0673,'W'],['iguiyama','井杭山町','いぐいやまちょう',34.976153,137.061368,'W'],['sumiyoshi','住吉町','すみよしちょう',34.982,137.079,'W'],['sakuno','作野','さくの',34.9803,137.071,'W'],['fukama','福釜町','ふかまちょう',34.946309,137.051649,'W'],['takatana','高棚町','たかたなちょう',34.946304,137.025113,'W'],['akamatsu','赤松町','あかまつちょう',34.939577,137.06686,'W'],['enokimae','榎前町','えのきまえちょう',34.932127,137.042041,'W'],['izumi','和泉町','いずみちょう',34.921089,137.053451,'W'],
  ['shinanjo','新安城','しんあんじょう',34.9876,137.0853,'N','rail'],['kitaanjo','北安城','きたあんじょう',34.9657,137.090,'N','rail'],['imahon','今本町','いまほんまち',34.99601,137.074083,'N'],['toei','東栄町','とうえいちょう',34.990,137.087,'N'],['sato','里町','さとちょう',34.999937,137.095614,'N'],['hashime','橋目町','はしめちょう',34.988675,137.113123,'N'],['kakisaki','柿碕町','かきさきちょう',34.9755,137.1005,'N'],['ozaki','尾崎町','おざきちょう',34.978658,137.108996,'N'],['utochaya','宇頭茶屋町','うとうちゃやちょう',34.985058,137.107197,'N'],['hamaya','浜屋町','はまやちょう',34.988038,137.102721,'N'],
  ['minamianjo','南安城','みなみあんじょう',34.9517,137.0915,'E','rail'],['hekkaifurui','碧海古井','へきかいふるい',34.938,137.0938,'E','rail'],['horiu','堀内公園','ほりうちこうえん',34.927695,137.089658,'E','rail'],['ansho','安祥','あんしょう',34.947,137.099,'E'],['higashibessho','東別所町','ひがしべっしょちょう',34.966342,137.115468,'E'],['bekku','別郷町','べつごうちょう',34.959763,137.115065,'E'],['kono','河野町','かわのちょう',34.933226,137.112489,'E'],['ooka','大岡町','おおおかちょう',34.959652,137.103616,'E'],['kamijo','上条町','じょうじょうちょう',34.951591,137.103386,'E'],['murataka','村高町','むらだかちょう',34.926241,137.113226,'E'],
  ['sakurai','桜井','さくらい',34.918,137.091,'S','rail'],['minamisakurai','南桜井','みなみさくらい',34.906,137.082,'S','rail'],['denpark','デンパーク','でんぱーく',34.9302,137.0598,'S'],['ogawa','小川町','おがわちょう',34.908158,137.087029,'S'],['himeogawa','姫小川町','ひめおがわちょう',34.914534,137.087629,'S'],['fujii','藤井町','ふじいちょう',34.899509,137.070349,'S'],['negasaki','根崎町','ねさきちょう',34.902945,137.036885,'S'],['higashibata','東端町','ひがしばたちょう',34.91,137.025852,'S'],['ishii','石井町','いしいちょう',34.921018,137.066496,'S'],['kawashima','川島町','かわしまちょう',34.925383,137.104514,'S']
 ];
 const width=1600,height=1135;
 // Compress the north–south aspect and open up dense rail stations for tappable display.
 const xy=(lat,lon)=>[Math.round(156+(lon-137.025)*13000),Math.round(69+(35.0-lat)*9850)];
 const nodes=data.map(([id,name,kana,lat,lon,region,place='place'])=>{
    const [x,y]=xy(lat,lon);return {id,name,kana,x,y,municipality:'安城市',municipalityKana:'あんじょうし',type:'property',region,place};
 });
 const station=Object.fromEntries(nodes.map(n=>[n.id,n]));
 const lineData=[
 ['jr','rail','JR東海道本線','とうかいどうほんせん'],['main','rail','名鉄名古屋本線','なごやほんせん'],['nishio','rail','名鉄西尾線','にしおせん'],
 ['city','bus','まちなかバス（ゲーム路線）','まちなかばす'],['north','bus','北部バス（ゲーム路線）','ほくぶばす'],['west','bus','西部バス（ゲーム路線）','せいぶばす'],['east','bus','東部バス（ゲーム路線）','とうぶばす'],['south','bus','南部バス（ゲーム路線）','なんぶばす']
 ];
 const lines=Object.fromEntries(lineData.map(([id,mode,name,kana])=>[id,{id,mode,name,kana,fictional:mode==='bus'}]));
 // Urban branches are study routes, not a timetable. Rail edges use real station order.
 const legs=[
 ['jr','mikawaanjo','anjo',7,[[840,420]]],
 ['north','shinanjo','hamaya',4,[[1081,201]]],
 ['nishio','shinanjo','kitaanjo',5],['nishio','kitaanjo','minamianjo',5,[[1047,436]]],['nishio','minamianjo','hekkaifurui',5],['nishio','hekkaifurui','horiu',5],['nishio','horiu','sakurai',4],['nishio','sakurai','minamisakurai',6,[[1001,927]]],
 ['city','sakuramachi','miyukihon',3],['city','miyukihon','anjo',2],['city','anjo','asahimachi',3],['city','asahimachi','hinode',2],['city','hinode','aioi',2],['city','aioi','hananoki',2],['city','hananoki','sakuramachi',3],['city','sakuramachi','yokoyama',3],['city','yokoyama','hyakkoku',3],['city','hyakkoku','akiba',4],['city','akiba','aioi',3],['city','anjo','shinden',4],['city','shinden','kitaanjo',2],
 ['west','mikawaanjo','nihongi',4],['west','nihongi','fukama',7],['west','fukama','takatana',8],['west','takatana','enokimae',8],['west','enokimae','fukama',6],['west','fukama','akamatsu',5],['west','akamatsu','hyakkoku',4],['west','akamatsu','izumi',7],['west','enokimae','izumi',6],['west','mikawaanjo','iguiyama',4],['west','iguiyama','sasame',3],['west','sasame','sakuno',3],['west','sakuno','sumiyoshi',3],['west','sumiyoshi','shinanjo',3],['west','iguiyama','nihongi',4],
 ['north','shinanjo','toei',2],['north','toei','imahon',4],['north','imahon','sumiyoshi',5],['north','imahon','sato',7],['north','sato','hamaya',4],['north','hamaya','utochaya',3],['north','utochaya','hashime',4],['north','hashime','ozaki',6],['north','ozaki','kakisaki',3],['north','kakisaki','hamaya',5],['north','kakisaki','shinden',4],['north','utochaya','ozaki',3],
 ['east','asahimachi','ooka',5],['east','ooka','bekku',4],['east','bekku','higashibessho',3],['east','higashibessho','ozaki',4],['east','bekku','kamijo',4],['east','kamijo','ansho',2],['east','ansho','minamianjo',3],['east','ansho','kono',6],['east','kono','murataka',4],['east','murataka','kawashima',5],['east','kawashima','horiu',4],['east','kono','hekkaifurui',5],
 ['south','izumi','higashibata',9],['south','higashibata','negasaki',6],['south','negasaki','fujii',10],['south','fujii','minamisakurai',5],['south','minamisakurai','ogawa',3],['south','ogawa','himeogawa',3],['south','himeogawa','sakurai',3],['south','sakurai','kawashima',6],['south','sakurai','denpark',6],['south','denpark','ishii',2],['south','ishii','izumi',4],['south','denpark','akamatsu',4]
 ];
 function at(pts,t){
    const len=pts.slice(1).map((p,i)=>Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]));
    let d=t*len.reduce((a,b)=>a+b,0);
    for(let i=0;i<len.length;i++)if(d<=len[i]||i===len.length-1){
       const f=Math.min(1,d/len[i]);return [Math.round(pts[i][0]+(pts[i+1][0]-pts[i][0])*f),Math.round(pts[i][1]+(pts[i+1][1]-pts[i][1])*f)];
    }else d-=len[i];
 }
 const inserts=148, base=legs.map(r=>r[3]-1), total=base.reduce((a,b)=>a+b,0), wanted=base.map(n=>n*inserts/total), alloc=wanted.map(Math.floor);
 const order=wanted.map((v,i)=>[v-alloc[i],i]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);
 const rem=inserts-alloc.reduce((a,b)=>a+b,0);
 for(let i=0;i<rem;i++)alloc[order[i][1]]++;
 const edges=[];
 let counter=0;
 legs.forEach(([line,a,b,weight,bends=[]],i)=>{
   const pa=station[a],pb=station[b],seq=[[pa.x,pa.y],...bends,[pb.x,pb.y]],count=alloc[i];
   const {mode,fictional}=lines[line];
   let last=a;
   for(let j=1;j<=count;j++){
      const t=j/(count+1),[x,y]=at(seq,t),id='m'+String(++counter).padStart(3,'0');
      const type=Math.floor(counter*60/148)>Math.floor((counter-1)*60/148)?'card':'plus';
      nodes.push({id,name:type==='card'?'カードマス':'プラスマス',kana:type==='card'?'かーどます':'ぷらすます',municipality:'安城市',municipalityKana:'あんじょうし',x,y,type,region:(t<.5?pa:pb).region,place:'game',line});
      edges.push({a:last,b:id,mode,line,fictional});last=id;
   }
   edges.push({a:last,b,mode,line,fictional});
 });
 const river=[[1488,465],[1472,553],[1439,640],[1410,737],[1380,812],[1353,865],[1321,934],[1240,1002],[1164,1062],[1138,1135]];
 const rivers=[river];
 const geography={width,height,water:[],island:[],river,
    note:'安城市の位置関係をもとにした学習用の略図です。名鉄西尾線とJR東海道本線は実在の駅を簡略化し、新安城は名古屋本線との乗換駅です（名古屋本線の隣駅は市外なので盤面の移動先に含みません）。ゲームのバス路線やマスの距離は実際の経路・距離と異なります。桜町などは学習用の訪問地点で、実在の鉄道駅ではありません。',
    municipalities:[{name:'安城市',kana:'あんじょうし'}],labels:[{name:'矢作川',kana:'やはぎがわ',x:1420,y:846},{name:'北',kana:'きた',x:116,y:102}]
 };
 const sources=[
 {label:'安城市｜鉄道・バス路線図',url:'https://www.city.anjo.aichi.jp/kurasu/dorokotsu/ankurubus/ankuru4.html'},
 {label:'安城市｜都市計画地図情報',url:'https://www.city.anjo.aichi.jp/kurasu/machidukuri/toshikeikaku/toshikeikakuzyouhouetsurann.html'},
 {label:'名古屋鉄道｜西尾線・蒲郡線の駅',url:'https://www.meitetsu.co.jp/train/station_info/line03/index.html'},
 {label:'JR東海｜路線図',url:'https://railway.jr-central.co.jp/route-map/'},
 {label:'安城市｜新田町の南吉の下宿先',url:'https://www.city.anjo.aichi.jp/shisei/nankichi/gesyukusaki.html'},
 {label:'日本郵便｜安城市の町名・読み',url:'https://www.post.japanpost.jp/cgi-zip/zipcode.php?city=1232120&cmp=1&pref=23'},
 {label:'Geolonia｜日本の住所データ（町の代表点を模式図向けに加工、CC BY 4.0）',url:'https://github.com/geolonia/japanese-addresses'},
 {label:'CC BY 4.0｜座標参考資料のライセンス',url:'https://creativecommons.org/licenses/by/4.0/deed.ja'}
 ];
 return {nodes,edges,start:'sakuramachi',width,height,lines,geography,rivers,sources};
});
