/* NAKATETSU: shared authoritative rules for CPU and online play, no DOM. */
(function (scope,factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else scope.NakatetsuEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION=4, MONTHS=12, INITIAL=100_000_000, UNIT=300_000, MAX=1_000_000_000_000, YEN_MAN=10_000;
const CARDS=Object.freeze({
  boost2:Object.freeze({id:'boost2',name:'2マスプラス',delta:2}),
  boost3:Object.freeze({id:'boost3',name:'3マスプラス',delta:3}),
  brake2:Object.freeze({id:'brake2',name:'2マス手前',delta:-2})
});
const STRATEGIES=Object.freeze({asset:'資産重視型',distance:'長距離移動型',regions:'多地域訪問型',income:'高収益物件重視型',cards:'カード活用型',random:'ランダム行動型'});
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const safeInt=Number.isSafeInteger;
const nextRng=x=>{x|=0;x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)||0x9e3779b9;};
const nonce=(x,y)=>nextRng((x^Math.imul(y+1,0x9e3779b1))>>>0);
const month=r=>((r+3)%12)+1;
const nf=new Intl.NumberFormat('ja-JP');
function formatYen(v,mode='units'){
  if(mode==='digits')return nf.format(v)+'円';
  const a=Math.abs(v),oku=Math.floor(a/100_000_000),man=Math.floor(a/10_000)%10_000,rest=a%10_000,sign=v<0?'−':'';
  return a?sign+(oku?oku+'億':'')+(man?man+'万':'')+(rest?rest:'')+'円':'0円';
}
function metricScore(v,scheme='balanced'){
  const asset=(v.wealth-INITIAL)/2_500_000, earn=v.annualIncome/1_000_000;
  if(scheme==='asset')return Math.round(v.wealth/(UNIT/10));
  const gain=Math.min(asset,35)+Math.max(0,Math.min(asset-35,35))*.45+Math.max(0,asset-70)*.23;
  const reach=Math.min(v.maxDistance,28)+Math.max(0,v.maxDistance-28)*.48;
  if(scheme==='medals')return Math.round(100*(.50*gain+.46*earn+2.2*reach+5.2*v.townCount+1.4*v.stationCount));
  if(scheme!=='balanced')throw new Error('Unknown rank scheme');
  const nearReach=Math.min(v.maxDistance,14)+Math.max(0,v.maxDistance-14)*.70;
  return Math.round(100*(.10*gain+.40*earn+1.65*nearReach+10.5*v.townCount+1.0*v.stationCount));
}
function createEngine(map,input={},options={}){
  if(!map||!Array.isArray(map.nodes)||!Array.isArray(map.edges))throw new TypeError('マップを読み込めません。');
  const dict=Object.create(null), adjacent=Object.create(null), props=Object.create(null), locations=Object.create(null);
  const nodes=map.nodes.slice();
  for(const n of nodes){
    if(!n||typeof n.id!=='string'||!n.id||has(dict,n.id)||!['property','plus','card'].includes(n.type))throw new Error('Invalid map node');
    dict[n.id]=n;adjacent[n.id]=[];locations[n.id]=[];
  }
  const start=map.start;if(!has(dict,start)||dict[start].type!=='property')throw new Error('The starting tile must be a property station');
  const links=new Set();
  for(const {a,b,mode} of map.edges){
    if(!has(dict,a)||!has(dict,b)||a===b||!['rail','bus','boat'].includes(mode))throw new Error('Invalid map edge');
    const key=[a,b].sort().join('\u0000');if(links.has(key))throw new Error('Duplicate map edge: '+a+' / '+b);
    links.add(key);adjacent[a].push(b);adjacent[b].push(a);
  }
  const distance=Object.create(null), q=[start];distance[start]=0;
  for(let i=0;i<q.length;i++)for(const b of adjacent[q[i]])if(!has(distance,b)){distance[b]=distance[q[i]]+1;q.push(b);}
  if(q.length!==nodes.length)throw new Error('Disconnected map');
  const inputByNode=input.byNode||input;
  for(const [node,list] of Object.entries(inputByNode)){
    if(!dict[node]||dict[node].type!=='property'||!Array.isArray(list))throw new Error('Unknown property station: '+node);
    for(const p of list){
      if(!p||typeof p.id!=='string'||!p.id||has(props,p.id)||!safeInt(p.price)||p.price<0||!Number.isFinite(p.rate)||p.rate<0||p.rate>100)throw new Error('Invalid property: '+node);
      const price=Math.round(p.price/YEN_MAN)*YEN_MAN;
      const record=Object.freeze({...p,node,price,income:Math.round(price*p.rate/100/YEN_MAN)*YEN_MAN});
      props[p.id]=record;locations[node].push(record);
    }
  }
  for(const id of Object.keys(adjacent)){Object.freeze(adjacent[id]);Object.freeze(locations[id]);}
  Object.freeze(dict);Object.freeze(adjacent);Object.freeze(distance);Object.freeze(props);Object.freeze(locations);
  const scoring=options.scoring||'balanced';
  const plusMultiplier=options.plusMultiplier??10;
  if(![10,30,100].includes(plusMultiplier))throw new RangeError('Invalid plus multiplier');
  // Only an optional return at the beginning of a roll, or a necessary return
  // at a terminus. The player cannot artificially burn movement by toggling.
  function nextEdges(at,prev,first){
    const ar=adjacent[at];return first||ar.length<=1?ar:ar.filter(x=>x!==prev);
  }
  // The city edition scores visits to five teaching regions, not municipalities.
  const cityOf=id=>['C','N','E','S','W'].includes(dict[id].region)?dict[id].region:'';
  const picked=new WeakMap();
  function owned(s){
    let o=picked.get(s);if(o)return o;
    o=Object.create(null);s.players.forEach((p,i)=>p.assets.forEach(id=>{o[id]=i;}));Object.freeze(o);
    picked.set(s,o);return o;
  }
  function create({seed=0x29b972cf,names=['プレイヤー1','プレイヤー2']}={}){
    if(!safeInt(seed)||!Array.isArray(names)||![2,3].includes(names.length))throw new TypeError('Invalid game settings');
    const players=names.map((n,i)=>({
      name:String(n||'プレイヤー'+(i+1)).slice(0,16),node:start,prev:null,cash:INITIAL,
      assets:[],visits:[start],towns:cityOf(start)?[cityOf(start)]:[],maxDistance:0,cards:[],annualIncome:0,moved:0
    }));
    const last={type:'start',actor:0,text:dict[start].name+'から出発！'};
    return {version:VERSION,phase:'roll',round:0,turn:0,remaining:0,die:null,step:0,cardUsed:false,
      rng:(seed>>>0)||0x9e3779b9,serial:0,players,last,log:[last]};
  }
  function legal(s){
    if(s.phase==='end')return [];
    const p=s.players[s.turn], list=[];
    if(s.phase==='roll')return [{type:'roll'}];
    if(s.phase==='move'){
      for(const to of nextEdges(p.node,p.prev,s.step===0)) list.push({type:'move',to});
      if(!s.cardUsed&&!s.step)for(const id of new Set(p.cards))if(CARDS[id]&&s.remaining+CARDS[id].delta>=1)list.push({type:'card',id});
    }
    if(s.phase==='settle'){
      const o=owned(s);
      for(const x of locations[p.node])if(x.price<=p.cash&&!has(o,x.id))list.push({type:'buy',id:x.id});
      list.push({type:'end'});
    }
    return list;
  }
  const actionKey=a=>a.type+'\u0000'+(a.type==='move'?a.to:a.type==='buy'||a.type==='card'?a.id:'');
  const payout=id=>{const d=distance[id], region=dict[id].region;return (6+Math.min(5,Math.floor(d/8))+(region==='C'?0:1))*UNIT*plusMultiplier;};
  function apply(state,action){
    if(!action||typeof action!=='object'||(!['roll','move','end','buy','card'].includes(action.type))||
       (has(action,'actor')&&action.actor!==state.turn)||
       !legal(state).some(a=>actionKey(a)===actionKey(action)))throw new Error('今はその操作はできません。');
    const turn=state.turn, s={...state,players:state.players.slice(),serial:state.serial+1}, u=state.players[turn];
    const p={...u};s.players[turn]=p;
    const event=(type,text,ex={})=>({type,actor:turn,text,...ex});
    let e, addLog=true;
    if(action.type==='roll'){
      s.rng=nextRng(s.rng);
      s.die=(s.rng%12)+1;s.remaining=s.die;s.phase='move';s.step=0;s.cardUsed=false;
      e=event('roll',p.name+'：サイコロは '+s.die+'！',{die:s.die});
    }else if(action.type==='card'){
      const card=CARDS[action.id]; s.remaining+=card.delta;s.cardUsed=true;
      p.cards=p.cards.slice();p.cards.splice(p.cards.indexOf(card.id),1);
      e=event('card',p.name+'：'+card.name+'のカードを使った。',{id:card.id,delta:card.delta});
    }else if(action.type==='move'){
      const to=action.to;p.prev=p.node;p.node=to;p.moved++;
      p.maxDistance=Math.max(p.maxDistance,distance[to]);s.step++;s.remaining--;
      const n=dict[to];
      if(s.remaining>0){e=event('move',n.name||'通過',{node:to});addLog=false;}
      else{
        s.phase='settle';let prize=0,card=null;
        if(n.type==='property'&&!p.visits.includes(to))p.visits=p.visits.concat(to);
        const city=cityOf(to);if(city&&!p.towns.includes(city))p.towns=p.towns.concat(city);
        if(n.type==='plus'){prize=payout(to);p.cash+=prize;}
        if(n.type==='card'){
          s.rng=nextRng(s.rng);
          card=['boost2','boost2','boost3','brake2'][s.rng%4];
          p.cards=p.cards.length>=3?p.cards.slice(1).concat(card):p.cards.concat(card);
        }
        e=event('arrive',p.name+'：'+(n.name||'到着')+(prize?'で '+formatYen(prize)+' を受け取った。':card?'で「'+CARDS[card].name+'」をもらった。':'に着いた。'),{node:to,prize,card});
      }
    }else if(action.type==='buy'){
      const x=props[action.id];p.cash-=x.price;p.assets=p.assets.concat(x.id);p.annualIncome+=x.income;
      e=event('buy',p.name+'：「'+x.name+'」を '+formatYen(x.price)+' で取得。',{id:x.id,price:x.price,income:x.income});
    }else {
      if(s.round===MONTHS-1&&turn===s.players.length-1){
        s.phase='end';s.players=s.players.map(x=>({...x,cash:x.cash+x.annualIncome}));s.die=null;s.cardUsed=false;
        e=event('results','3月の決算！ 物件の年間収益を加えました。');
      }else{
        s.turn=(turn+1)%s.players.length;if(s.turn===0)s.round++;
        s.phase='roll';s.die=null;s.cardUsed=false;s.step=0;
        e=event('end',month(s.round)+'月：'+s.players[s.turn].name+'の番。');
        addLog=false;
      }
    }
    s.last=e;if(addLog)s.log=[e,...state.log].slice(0,18);
    return s;
  }
  const score=(v,scheme=scoring)=>metricScore(v,scheme);
  function view(s,scheme=scoring){
    const standings=s.players.map((p,player)=>{
      const assetsValue=p.assets.reduce((a,id)=>a+props[id].price,0);
      const line={player,name:p.name,cash:p.cash,assetsValue,wealth:p.cash+assetsValue,annualIncome:p.annualIncome,maxDistance:p.maxDistance,stationCount:p.visits.length,townCount:p.towns.length};
      line.score=score(line,scheme);return line;
    });
    const rankings=standings.slice().sort((a,b)=>b.score-a.score||b.wealth-a.wealth||a.player-b.player);
    rankings.forEach((v,i)=>{v.rank=i&&v.score===rankings[i-1].score&&v.wealth===rankings[i-1].wealth?rankings[i-1].rank:i+1;});
    return {month:month(s.round),owned:owned(s),rankings,standings};
  }
  function valid(s){
    if(!s||s.version!==VERSION||!['roll','move','settle','end'].includes(s.phase)||!safeInt(s.rng)||s.rng<=0||s.rng>0xffffffff||
      !safeInt(s.serial)||s.serial<0||!safeInt(s.turn)||s.turn<0||s.turn>=3||!safeInt(s.round)||s.round<0||s.round>=MONTHS||
      !safeInt(s.remaining)||s.remaining<0||s.remaining>15||!safeInt(s.step)||s.step<0||s.step>15||typeof s.cardUsed!=='boolean'||
      (s.die!==null&&(!safeInt(s.die)||s.die<1||s.die>12))||!Array.isArray(s.log)||s.log.length>18||
      (s.phase==='move' ? s.remaining===0||s.die===null : s.remaining!==0)||
      !Array.isArray(s.players)||![2,3].includes(s.players.length)||s.turn>=s.players.length)return false;
    const unique=new Set();
    return s.players.every(p=>p&&has(dict,p.node)&&(p.prev===null||adjacent[p.node].includes(p.prev))&&
      typeof p.name==='string'&&p.name.length<=16&&safeInt(p.cash)&&p.cash>=0&&p.cash<=MAX&&p.cash%YEN_MAN===0&&safeInt(p.annualIncome)&&p.annualIncome%YEN_MAN===0&&safeInt(p.moved)&&p.moved>=0&&
      safeInt(p.maxDistance)&&p.maxDistance>=distance[p.node]&&p.maxDistance<=nodes.length&&
      Array.isArray(p.assets)&&p.assets.every(id=>has(props,id)&&!unique.has(id)&&unique.add(id))&&
      p.annualIncome===p.assets.reduce((x,id)=>x+props[id].income,0)&&
      Array.isArray(p.visits)&&p.visits.every(id=>dict[id]?.type==='property')&&Array.isArray(p.towns)&&p.towns.length<=5&&new Set(p.towns).size===p.towns.length&&p.towns.every(x=>['C','N','E','S','W'].includes(x))&&
      Array.isArray(p.cards)&&p.cards.length<=3&&p.cards.every(id=>has(CARDS,id)));
  }
  const preferences={
    asset:[1,.38,2.1,1.0,0.65],
    income:[.53,1.15,1.75,1.1,.55],
    distance:[.31,.37,.92,.90,3.5],
    regions:[.40,.42,3.4,.80,1.0],
    cards:[.52,.48,1.85,1.75,1.35]
  };
  function cpu(s,kind='asset',planner={}){
    const ar=legal(s);if(!ar.length)return null;
    if(ar.length===1)return ar[0];
    const h=nonce(s.rng,s.serial+s.turn*1009);
    if(kind==='random')return ar[(h>>>14)%ar.length];
    const p=s.players[s.turn], w=kind==='distance'&&p.maxDistance>=24?[.34,.48,2.15,.80,2.75]:preferences[kind]||preferences.asset, o=owned(s);
    if(s.phase==='settle'){
      const affordable=ar.filter(x=>x.type==='buy');
      if(!affordable.length)return ar.at(-1);
      const keep=kind==='income'?0:kind==='asset'?5*UNIT:kind==='cards'?12*UNIT:9*UNIT;
      const metric=x=>{const y=props[x.id];return (y.income*(kind==='income'?1.5:1)-(kind==='income'?.04:.07)*y.price);};
      const filtered=affordable.filter(x=>p.cash-props[x.id].price>=keep||s.round>=10||props[x.id].rate>=24);
      return filtered.sort((a,b)=>metric(b)-metric(a)||a.id.localeCompare(b.id))[0]||ar.at(-1);
    }
    if(s.phase!=='move')return ar[0];
    const affordValue=Object.create(null), seen=new Set(p.visits), towns=new Set(p.towns);
    function stop(at){
      const n=dict[at], City=cityOf(at);
      let cash=0, inc=0, discover=City&&!towns.has(City)?1:0;
      if(n.type==='plus')cash=Math.min(30,payout(at)/2_000_000)*Math.max(.12,1-p.cash/170_000_000);
      if(n.type==='property'){
        if(!has(affordValue,at)){
          let left=p.cash,y=0;
          const av=locations[at].filter(x=>!has(o,x.id)).sort((a,b)=>b.income-a.income);
          for(const v of av)if(v.price<=left){left-=v.price;y+=v.income/UNIT;}
          affordValue[at]=Math.min(y,32);
        }
        inc=affordValue[at];
      }
      const card=n.type==='card'&&s.round<11?(p.cards.length>=3?.25:kind==='cards'&&p.cards.length>0?.68:1):0;
      const explore=w[4]*(Math.max(0,distance[at]-p.maxDistance)*1.4+(s.round<7?distance[at]*(kind==='distance'?.36:.20):0));
      return .70*w[0]*cash+.86*w[1]*inc+5.0*w[2]*discover+(n.type==='property'&&!seen.has(at)?3.7:0)+4.0*w[3]*card+explore;
    }
    const cap=Number.isFinite(planner.maxDistance)?planner.maxDistance:Infinity;
    const memo=new Map();
    function future(at,prev,left){
      if(distance[at]>cap)return -Infinity;
      const key=at+'\u0000'+prev+'\u0000'+left;
      if(memo.has(key))return memo.get(key);
      let v;if(!left)v=stop(at);else{
        v=-Infinity;for(const to of nextEdges(at,prev,false))v=Math.max(v,future(to,at,left-1));
      }
      memo.set(key,v);return v;
    }
    let best=ar[0], value=-Infinity;
    ar.forEach((a,index)=>{
      let v;
      if(a.type==='move')v=future(a.to,p.node,s.remaining-1);
      else {
        const delta=CARDS[a.id].delta;
        v=-Infinity;for(const to of nextEdges(p.node,p.prev,true))v=Math.max(v,future(to,p.node,s.remaining+delta-1));
        v-=kind==='cards'?.55:1.60;
        v+=kind==='distance'&&delta>0?.7:0;
      }
      v+=(nonce(h,index)%1000)*.0004;
      if(v>value){best=a;value=v;}
    });
    return value===-Infinity&&cap<Infinity?cpu(s,kind):best;
  }
  return Object.freeze({create,apply,legal,view,cpu,valid,score,strategies:STRATEGIES,cards:CARDS,distance,nodes:Object.freeze(nodes),byNode:locations,properties:props,neighbors:adjacent,start,months:MONTHS,initial:INITIAL,maximum:MAX,plusMultiplier,formatYen});
}
return Object.freeze({createEngine,metricScore,strategies:STRATEGIES,cards:CARDS,version:VERSION});
});
