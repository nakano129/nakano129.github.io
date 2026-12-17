/* 中鉄 西三河盤面. Original schematic coordinates, not navigation data. */
(function (factory) {
  const data = factory();
  if (typeof module === 'object' && module.exports) module.exports = data;
  else globalThis.NakatetsuMap = data;
})(function () {
  'use strict';
  const cities = [
    ['安城市','あんじょうし'], ['岡崎市','おかざきし'], ['豊田市','とよたし'], ['西尾市','にしおし'],
    ['刈谷市','かりやし'], ['碧南市','へきなんし'], ['高浜市','たかはまし'], ['知立市','ちりゅうし'],
    ['みよし市','みよしし'], ['幸田町','こうたちょう']
  ];
  // Map north is up; mark the schematic-only stations as subjects, not stops of real operators.
  // [id, name, kana, municipality index, x, y, quadrant, transport/place type]
  const stationData = [
    ['sakuramachi','桜町','さくらまち',0,565,548,'C','place'],
    ['mikawaanjo','三河安城','みかわあんじょう',0,460,568,'W','rail'],
    ['anjo','安城','あんじょう',0,637,550,'C','rail'],
    ['shinanjo','新安城','しんあんじょう',0,592,447,'C','rail'],
    ['shinden','新田町','しんでんちょう',0,707,496,'C','place'],
    ['minamianjo','南安城','みなみあんじょう',0,654,609,'C','rail'],
    ['sakurai','桜井','さくらい',0,680,731,'S','rail'],
    ['horiu','堀内公園','ほりうちこうえん',0,672,686,'S','rail'],
    ['denpark','デンパーク','でんぱーく',0,536,696,'S','place'],
    ['okazaki','岡崎','おかざき',1,927,641,'E','rail'],
    ['higashiokazaki','東岡崎','ひがしおかざき',1,977,547,'E','rail'],
    ['okazakikoen','岡崎公園前','おかざきこうえんまえ',1,904,535,'E','rail'],
    ['yahagi','矢作橋','やはぎばし',1,825,509,'E','rail'],
    ['fujikawa','藤川','ふじかわ',1,1122,647,'E','rail'],
    ['motojuku','本宿','もとじゅく',1,1296,692,'E','rail'],
    ['iwaa','岩津','いわづ',1,919,387,'E','place'],
    ['nukata','額田','ぬかた',1,1337,582,'E','place'],
    ['otogawa','男川','おとがわ',1,1044,597,'E','rail'],
    ['toyota','豊田市','とよたし',2,787,275,'N','rail'],
    ['umetsubo','梅坪','うめつぼ',2,810,220,'N','rail'],
    ['sanage','猿投','さなげ',2,857,174,'N','rail'],
    ['obara','小原','おばら',2,1035,62,'N','place'],
    ['asuke','足助','あすけ',2,1198,271,'N','place'],
    ['inabu','稲武','いなぶ',2,1490,108,'N','place'],
    ['fujioka','藤岡','ふじおか',2,913,96,'N','place'],
    ['wakabayashi','若林','わかばやし',2,650,350,'N','rail'],
    ['mikawatoyota','三河豊田','みかわとよた',2,767,343,'N','rail'],
    ['matsudaira','松平','まつだいら',2,1044,367,'N','place'],
    ['nishio','西尾','にしお',3,691,895,'S','rail'],
    ['sakuramachi_mae','桜町前','さくらまちまえ',3,708,848,'S','rail'],
    ['yonezu','米津','よねづ',3,676,811,'S','rail'],
    ['fukuchi','福地','ふくち',3,663,934,'S','rail'],
    ['kichira','吉良吉田','きらよしだ',3,809,989,'S','rail'],
    ['issiki','一色','いっしき',3,578,988,'S','port'],
    ['sakushima','佐久島','さくしま',3,709,1060,'S','port'],
    ['hazu','幡豆','はず',3,930,978,'S','place'],
    ['tera','寺部','てらべ',3,1017,1012,'S','place'],
    ['kariya','刈谷','かりや',4,258,578,'W','rail'],
    ['kariyashi','刈谷市','かりやし',4,191,615,'W','rail'],
    ['higashikariya','東刈谷','ひがしかりや',4,374,567,'W','rail'],
    ['ogakie','小垣江','おがきえ',4,214,692,'W','rail'],
    ['hekinan','碧南','へきなん',5,276,896,'W','rail'],
    ['hekinanchuo','碧南中央','へきなんちゅうおう',5,289,844,'W','rail'],
    ['shinkawa','新川町','しんかわまち',5,282,808,'W','rail'],
    ['mikawatakahama','三河高浜','みかわたかはま',6,269,748,'W','rail'],
    ['takahamaminato','高浜港','たかはまみなと',6,274,776,'W','rail'],
    ['chiryu','知立','ちりゅう',7,420,445,'W','rail'],
    ['mikawachiryu','三河知立','みかわちりゅう',7,487,402,'W','rail'],
    ['miyoshi','三好','みよし',8,445,242,'N','place'],
    ['miyoshigaoka','三好ケ丘','みよしがおか',8,521,177,'N','rail'],
    ['kota','幸田','こうだ',9,1008,793,'E','rail'],
    ['sangane','三ケ根','さんがね',9,1048,865,'E','rail']
  ];
  const station = Object.fromEntries(stationData.map(([id,name,kana,m,x,y,region,place])=>[id,{
    id,name,kana,municipality:cities[m][0],municipalityKana:cities[m][1],x,y,region,type:'property',place
  }]));
  // One entry per corridor between two named property stations. A point tagged in
  // intermediate[] refers to a real stop (not necessarily a property location).
  // Edges abstract existing alignment; all bus legs include separate schematic tags when planned.
  const lines = [
    ['jr','rail','JR東海道本線','じぇいあーるとうかいどうほんせん',false],
    ['main','rail','名鉄名古屋本線','めいてつなごやほんせん',false],
    ['nishio','rail','名鉄西尾線','めいてつにしおせん',false],
    ['gama','rail','名鉄蒲郡線','めいてつがまごおりせん',false],
    ['mikawa','rail','名鉄三河線','めいてつみかわせん',false],
    ['toyota','rail','名鉄豊田線','めいてつとよたせん',false],
    ['aikan','rail','愛知環状鉄道','あいちかんじょうてつどう',false],
    ['bus-local','bus','まちバス（ゲーム路線）','まちばす',true],
    ['bus-north','bus','山里バス（ゲーム路線）','やまざとばす',true],
    ['bus-east','bus','岡崎・幸田バス（ゲーム路線）','おかざき・こうたばす',true],
    ['bus-south','bus','海辺バス（ゲーム路線）','うみべばす',true],
    ['sakushima','boat','佐久島行船','さくしまいきせん',false]
  ];
  const lineInfo=Object.fromEntries(lines.map(([id,mode,name,kana,fictional])=>[id,{id,mode,name,kana,fictional}]));
  // [line, start, end, hops, optional bend points, optional real stop(s) on that leg].
  // Hop count is gameplay distance, not geographic length.
  const corridors = [
    ['jr','kariya','higashikariya',4,[[321,560]],[['野田新町','のだしんまち',1,4]]],
    ['jr','higashikariya','mikawaanjo',4],
    ['jr','mikawaanjo','anjo',7,[[518,585],[598,579]]],
    ['jr','anjo','okazaki',9,[[759,575],[867,617]],[['西岡崎','にしおかざき',5,9]]],
    ['jr','okazaki','kota',7,[[961,700]],[['相見','あいみ',3,7]]],
    ['jr','kota','sangane',4],
    ['main','chiryu','shinanjo',6,[[509,454]],[['牛田','うしだ',3,6]]],
    ['main','shinanjo','yahagi',8,[[659,450],[768,480]],[['宇頭','うとう',5,8]]],
    ['main','yahagi','okazakikoen',4],
    ['main','okazakikoen','higashiokazaki',3],
    ['main','higashiokazaki','otogawa',4],
    ['main','otogawa','fujikawa',4],
    ['main','fujikawa','motojuku',6,[[1171,661],[1248,660]],[['名電山中','めいでんやまなか',3,6]]],
    ['nishio','shinanjo','minamianjo',7,[[617,493],[624,529],[619,599]],[['北安城','きたあんじょう',3,7]]],
    ['nishio','minamianjo','horiu',4,[[680,653]],[['碧海古井','へっかいふるい',2,4]]],
    ['nishio','horiu','sakurai',3],
    ['nishio','sakurai','yonezu',4,[[673,771]],[['南桜井','みなみさくらい',2,4]]],
    ['nishio','yonezu','sakuramachi_mae',3],
    ['nishio','sakuramachi_mae','nishio',3,[[717,877]],[['西尾口','にしおぐち',2,3]]],
    ['nishio','nishio','fukuchi',3],
    ['nishio','fukuchi','kichira',6,[[730,966]],[['上横須賀','かみよこすか',3,6]]],
    ['gama','kichira','hazu',5,[[859,993],[892,977]],[['三河鳥羽','みかわとば',2,5]]],
    ['mikawa','hekinan','hekinanchuo',3],
    ['mikawa','hekinanchuo','shinkawa',3],
    ['mikawa','shinkawa','takahamaminato',3,[],[['北新川','きたしんかわ',1,3]]],
    ['mikawa','takahamaminato','mikawatakahama',2],
    ['mikawa','mikawatakahama','ogakie',4,[[250,708]],[['吉浜','よしはま',2,4]]],
    ['mikawa','ogakie','kariyashi',4,[[192,665]]],
    ['mikawa','kariyashi','kariya',4,[[228,609]]],
    ['mikawa','kariya','chiryu',6,[[306,507],[363,473]],[['重原','しげはら',2,6]]],
    ['mikawa','chiryu','mikawachiryu',4],
    ['mikawa','mikawachiryu','wakabayashi',6,[[558,381]],[['三河八橋','みかわやつはし',3,6]]],
    ['mikawa','wakabayashi','toyota',8,[[674,310],[722,283]],[['竹村','たけむら',2,8],['土橋','つちはし',4,8],['上挙母','うわごろも',6,8]]],
    ['mikawa','toyota','umetsubo',3],
    ['mikawa','umetsubo','sanage',4,[[839,199]],[['平戸橋','ひらとばし',2,4]]],
    ['toyota','umetsubo','miyoshigaoka',8,[[709,196],[615,171]],[['上豊田','かみとよた',2,8],['浄水','じょうすい',5,8]]],
    ['aikan','okazaki','okazakikoen',5,[[879,592]],[['六名','むつな',2,5]]],
    ['aikan','okazakikoen','mikawatoyota',10,[[868,460],[812,402]],[['北岡崎','きたおかざき',2,10],['大門','だいもん',3,10],['三河上郷','みかわかみごう',6,10],['末野原','すえのはら',8,10]]],
    ['aikan','mikawatoyota','toyota',4,[[749,307]],[['新上挙母','しんうわごろも',2,4]]],
    ['bus-local','mikawaanjo','sakuramachi',5,[[503,536]]],
    ['bus-local','sakuramachi','anjo',3],
    ['bus-local','sakuramachi','shinanjo',5,[[547,489]]],
    ['bus-local','sakuramachi','denpark',6,[[532,612],[514,662]]],
    ['bus-local','anjo','shinden',4,[[674,527]]],
    ['bus-local','shinden','shinanjo',6,[[664,470]]],
    ['bus-local','denpark','sakurai',5,[[572,738],[616,755]]],
    ['bus-local','denpark','hekinanchuo',10,[[465,733],[407,791],[343,823]]],
    ['bus-north','mikawachiryu','miyoshi',8,[[445,348],[430,291]]],
    ['bus-north','miyoshi','miyoshigaoka',4,[[474,200]]],
    ['bus-north','sanage','fujioka',7,[[860,119]]],
    ['bus-north','fujioka','obara',7,[[972,86]]],
    ['bus-north','obara','inabu',14,[[1172,75],[1330,64]]],
    ['bus-north','toyota','asuke',13,[[917,259],[1042,249]]],
    ['bus-north','asuke','inabu',12,[[1280,213],[1373,164]]],
    ['bus-north','mikawatoyota','matsudaira',9,[[890,330],[975,345]]],
    ['bus-north','matsudaira','asuke',7,[[1106,322]]],
    ['bus-east','iwaa','higashiokazaki',7,[[943,448]]],
    ['bus-east','iwaa','matsudaira',7,[[966,373]]],
    ['bus-east','matsudaira','nukata',12,[[1198,405],[1284,479]]],
    ['bus-east','higashiokazaki','nukata',14,[[1121,513],[1253,544]]],
    ['bus-east','motojuku','nukata',5,[[1313,636]]],
    ['bus-east','sangane','hazu',6,[[1024,929]]],
    ['bus-south','hekinan','issiki',13,[[361,923],[466,951]]],
    ['bus-south','nishio','issiki',7,[[634,908],[608,947]]],
    ['bus-south','issiki','kichira',7,[[654,999],[738,1012]]],
    ['bus-south','hazu','tera',4,[[968,987]]],
    ['sakushima','issiki','sakushima',8,[[573,1005],[624,1048]],[['佐久島西港','さくしまにしこう',7,8]]]
  ];
  // Calibrated 148 connector squares. See tune.cjs for the comparison at 78 average moves.
  const defaultDistance = [1,1,1,4,2,1,2,3,2,3,1,1,1,2,1,1,1,0,1,1,1,1,5,1,1,0,1,1,0,1,1,3,3,0,2,3,3,4,2,1,2,4,5,1,1,1,8,2,1,1,1,5,3,7,2,2,1,2,5,7,1,1,9,1,1,1,9];
  const n=defaultDistance;
  const specialCity = {'西岡崎':1,'相見':9,'宇頭':1,'北新川':5,'吉浜':6,'三河八橋':2,'北岡崎':1,'大門':1,'三河上郷':2,'末野原':2};
  const nodes=Object.values(station), edges=[];
  // Balanced cyclic spacing; a card roughly once every 2–3 non-property squares.
  let cellIndex=0;
  function lerpPath(points,t) {
    const d=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
    let v=t*d.reduce((a,b)=>a+b,0);
    for(let i=0;i<d.length;i++){
      if(v<=d[i]||i===d.length-1){const s=Math.max(0,Math.min(1,v/d[i]));return [Math.round(points[i][0]+(points[i+1][0]-points[i][0])*s),Math.round(points[i][1]+(points[i+1][1]-points[i][1])*s)];}
      v-=d[i];
    }
  }
  corridors.forEach(([line,a,b,hop,via=[],named=[]],i)=>{
    const p=station[a],q=station[b],l=lineInfo[line],count=n[i],points=[[p.x,p.y],...via,[q.x,q.y]],names={};
    let position=0;
    named.forEach(([name,kana,fraction,den],j)=>{
      const wanted=Math.round(fraction/den*(count+1));position=Math.max(position+1,Math.min(count-(named.length-1-j),wanted));names[position]=[name,kana];
    });
    let previous=a;
    for(let j=1;j<=count;j++) {
      const id='m'+String(++cellIndex).padStart(3,'0'), side=j*2<=count+1?p:q;
      const [x,y]=lerpPath(points,j/(count+1));
      // Integer floor-difference assignment guarantees 60 card squares across 148 intermediates.
      const type=Math.floor(cellIndex*60/148)>Math.floor((cellIndex-1)*60/148)?'card':'plus';
      const [name,kana]=names[j]||[type==='card'?'カードマス':'プラスマス',type==='card'?'かーどます':'ぷらすます'];
      const municipality=Object.prototype.hasOwnProperty.call(specialCity,name)?cities[specialCity[name]][0]:side.municipality;
      nodes.push({id,name,kana,municipality,municipalityKana:cities.find(c=>c[0]===municipality)[1],x,y,region:side.region,type,place:names[j]?'rail-or-port':'game',line});
      edges.push({a:previous,b:id,mode:l.mode,line,fictional:l.fictional});previous=id;
    }
    edges.push({a:previous,b:b,mode:l.mode,line,fictional:l.fictional});
  });
  const geography={
    width:1600,height:1135,
    note:'この盤面は西三河の位置関係を示す学習用の略図です。桜町・新田町などの「物件駅」はゲーム上の訪問地点で、実在の鉄道駅とは限りません。鉄道は実在の路線を簡略化し、近くの乗換駅を同じマスにまとめた場所があります。幡豆は西幡豆駅の周辺を、物件駅の一色は一色港周辺を表します。バスの結び方やマスの距離はゲーム用です。佐久島へは一色港から船で渡ります。',
    municipalities:cities.map(([name,kana])=>({name,kana})),
    water:[[0,634],[91,666],[148,718],[170,816],[204,918],[275,932],[363,963],[451,1019],[530,998],[569,999],[623,1022],[666,1008],[727,1004],[792,1023],[887,1022],[1011,1033],[1087,979],[1193,960],[1310,985],[1600,1059],[1600,1135],[0,1135]],
    island:[[674,1049],[693,1045],[708,1050],[728,1042],[739,1056],[731,1071],[704,1077],[683,1069]],
    river:[[1330,0],[1259,113],[1183,203],[1115,300],[1012,340],[959,412],[901,460],[834,502],[807,577],[756,619],[730,706],[689,774],[620,831],[529,881],[454,909],[379,970]],
    labels:[
      {name:'三河湾',kana:'みかわわん',x:425,y:1053},
      {name:'矢作川',kana:'やはぎがわ',x:755,y:709},
      {name:'北',kana:'きた',x:145,y:82}
    ]
  };
  const sources=[
    {label:'愛知県｜西三河地域（9市1町）',url:'https://www.pref.aichi.jp/soshiki/nishimikawa/0000010243.html'},
    {label:'名古屋鉄道｜鉄道路線図',url:'https://www.meitetsu.co.jp/train/station_info/rosenzu.pdf'},
    {label:'JR東海｜路線図',url:'https://railway.jr-central.co.jp/route-map/'},
    {label:'愛知環状鉄道｜路線図',url:'https://www.aikanrailway.co.jp/station/routemap.html'},
    {label:'西尾市｜一色・佐久島航路',url:'https://www.city.nishio.aichi.jp/sportskanko/kanko/1005621/1002618.html'},
    {label:'安城市｜桜町と新田町・新美南吉の下宿先',url:'https://www.city.anjo.aichi.jp/shisei/nankichi/gesyukusaki.html'},
    {label:'安城市｜市内の鉄道・バス路線図',url:'https://www.city.anjo.aichi.jp/kurasu/dorokotsu/ankurubus/ankuru4.html'},
    {label:'豊田市｜おいでんバス・地域バス',url:'https://www.city.toyota.aichi.jp/sumaikankyo/dorokotsu/1073632/bus/index.html'},
    {label:'地理院地図｜西三河の地理',url:'https://maps.gsi.go.jp/#10/34.963595/137.134781/&base=std&ls=std&disp=1'}
  ];
  return {nodes,edges,start:'sakuramachi',width:geography.width,height:geography.height,lines:lineInfo,geography,sources};
});
