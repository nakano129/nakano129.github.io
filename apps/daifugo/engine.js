/* NAKANO LAB. Daifugo: authoritative rules and CPU. No DOM or network. */
(function(root,factory){'use strict';var e=factory();if(typeof module==='object'&&module.exports)module.exports=e;else root.Daifugo=e;})(typeof globalThis==='object'?globalThis:this,function(){'use strict';
const R=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const U=['S','H','D','C'];
const ALL=U.flatMap(s=>R.map(r=>s+r));
const DEFAULT_RULES=Object.freeze({start:'S3',revolution:true,eightCut:true,sequenceEightCut:false,joker:true,jokerFinish:true,strongestFinish:false,eightFinish:false,spadeFinish:false,spadeCounter:true,suitLock:false,sequences:false,skip5:false,give7:false,discard10:false,jackBack:false,capitalFall:false,gekokujo:false,exchange:false,reverse9:false,sequenceRevolution:false});
const ADVANCED_RULES=Object.freeze(Object.assign({},DEFAULT_RULES,{suitLock:true,sequences:true,strongestFinish:true,eightFinish:true,spadeFinish:true,jackBack:true,skip5:true,give7:true,discard10:true}));
const starts=['S3','H3','D3','C3','random'];
const rank=c=>c==='X'?13:R.indexOf(c.slice(1));
const suit=c=>c==='X'?null:c[0];
const sort=(a,b)=>rank(a)-rank(b)||U.indexOf(suit(a))-U.indexOf(suit(b));
const inverted=s=>s.revolution!==s.jackBack;
const weight=(c,rev)=>c===13?13:(rev?12-c:c);
const countRank=(a,r)=>a.filter(c=>c!=='X'&&c.slice(1)===r).length;
const fail=error=>({ok:false,error});
const out=o=>({ok:true,...o});
const clone=a=>a.slice();
function normalizeRules(r){const o={...DEFAULT_RULES};if(r&&typeof r==='object'){if(starts.includes(r.start))o.start=r.start;for(const k of Object.keys(o))if(k!=='start'&&typeof r[k]==='boolean')o[k]=r[k];}return o;}
// Apply only to a solo cheat deal, after any rank exchange and before the opening seat is chosen.
function favorDeal(hands,deck,seat,start){
 const targets=[[3,c=>rank(c)===5],[1,c=>rank(c)===11],[1,c=>rank(c)===12],[1,c=>c==='X']];
 for(const [needed,match] of targets){
  for(let n=hands[seat].filter(match).length;n<needed;n++){
   const incoming=deck.find(c=>match(c)&&!hands[seat].includes(c));
   const donor=hands.findIndex(h=>h.includes(incoming));
   const kept=new Set([start,...targets.flatMap(([minimum,hasRank])=>hands[seat].filter(hasRank).slice(0,minimum))]);
   const position=hands[seat].findIndex(c=>!kept.has(c));
   if(donor<0||position<0)throw new Error('Cannot complete the cheat deal');
   const outgoing=hands[seat][position];
   hands[seat][position]=incoming;
   hands[donor][hands[donor].indexOf(incoming)]=outgoing;
  }
 }
 hands.forEach(h=>h.sort(sort));
}
const triggersRevolution=(rules,p)=>p.n>=4&&(p.kind==='group'&&rules.revolution||p.kind==='sequence'&&rules.sequenceRevolution);
function create(players,rules,rng=Math.random,previous=null,soloCheat=false){
 let names=Array.isArray(players)?players.map((p,i)=>typeof p==='string'&&p.trim()?p.trim().slice(0,24):'プレイヤー'+(i+1)):Array.from({length:players},(_,i)=>'プレイヤー'+(i+1));
 if(names.length<2||names.length>4)throw new RangeError('2–4 seats required');
 rules=normalizeRules(rules);
 if(soloCheat===true)rules.joker=true;
 const deck=ALL.slice();if(rules.joker)deck.push('X');
 for(let i=deck.length-1;i>0;i--){let j=Math.min(i,Math.max(0,Math.floor(rng()*(i+1))));[deck[i],deck[j]]=[deck[j],deck[i]];}
 const hands=names.map(()=>[]);
 // Randomize which seat receives the first card, so the extra card(s) are not always assigned to seat zero.
 const offset=Math.min(names.length-1,Math.max(0,Math.floor(rng()*names.length)));
 deck.forEach((c,i)=>hands[(i+offset)%names.length].push(c));hands.forEach(h=>h.sort(sort));
 const order=previous&&!(previous.gekokujou||previous.gekokujo)&&Array.isArray(previous.ranking)&&previous.ranking.length===names.length&&new Set(previous.ranking).size===names.length&&previous.ranking.every(i=>Number.isInteger(i)&&i>=0&&i<names.length)?previous.ranking:null;
 const exchanges=[];
 if(rules.exchange&&order){
   const exchange=(top,bottom,n)=>{
    // App variant: automated simultaneous exchange of weakest against strongest.
    const up=hands[top].slice(0,n), down=hands[bottom].slice(-n);
    hands[top]=hands[top].slice(n).concat(down).sort(sort);
    hands[bottom]=hands[bottom].slice(0,-n).concat(up).sort(sort);
    exchanges.push(names[top]+' ↔ '+names[bottom]+'：'+n+'枚交換');
   };
   exchange(order[0],order[order.length-1],names.length===4?2:1);
   if(names.length===4)exchange(order[1],order[2],1);
 }else if(previous&&(previous.gekokujou||previous.gekokujo))exchanges.push('下剋上のため、前の順位をリセット');
 if(soloCheat===true)favorDeal(hands,deck,0,rules.start);
 const requiredCard=rules.start==='random'?null:rules.start,turn=requiredCard?hands.findIndex(h=>h.includes(requiredCard)):offset;
 return {rules,...(soloCheat===true?{cheatSeat:0}:{}),players:names.map((name,i)=>({name,count:hands[i].length,status:'playing',place:null})),hands,table:[],tablePattern:null,lastSeat:null,turn,phase:'play',selectCount:0,requiredCard,revolution:false,jackBack:false,lockedSuits:[],passed:[],ranking:[],finished:[],fouled:[],log:[names[turn]+'からスタート',...exchanges],version:0,pending:null,previousTop:order?order[0]:null,previousBottom:order?order[order.length-1]:null,gekokujo:false,gekokujou:false,fallen:[],direction:1};
}
function patterns(cards,rules){
 const n=cards.length,raw=cards.filter(c=>c!=='X'), rs=raw.map(rank).sort((a,b)=>a-b), patternSuits=raw.map(suit).sort(), hasJoker=raw.length!==n;
 if(n===1)return [{kind:'single',rank:rank(cards[0]),suits:patternSuits,joker:hasJoker,n}];
 const a=[];
 if(n<=5&&rs.length&&rs.every(x=>x===rs[0]))a.push({kind:'group',rank:rs[0],suits:patternSuits,joker:hasJoker,n});
 if(rules.sequences&&n>=3&&n<=13&&raw.length&&new Set(patternSuits).size===1&&new Set(rs).size===rs.length){
  for(let i=Math.max(0,rs[rs.length-1]-n+1);i<=Math.min(rs[0],13-n);i++)
   a.push({kind:'sequence',rank:i,suits:Array(n).fill(patternSuits[0]),joker:hasJoker,n});
 }
 return a;
}
function matchesLock(p,lock){
 if(!lock.length)return true;
 const remaining=lock.slice();
 for(const suit of p.suits){const i=remaining.indexOf(suit);if(i<0)return false;remaining.splice(i,1);}
 return remaining.length===0||p.joker&&remaining.length===1;
}
function check(s,seat,action){
 if(!s||!s.players||!Number.isInteger(seat)||seat<0||seat>=s.players.length||!action||typeof action!=='object')return fail('操作が見つかりません。');
 if(seat!==s.turn||s.phase==='done'||s.players[seat].status!=='playing')return fail('あなたの番ではありません。');
 const hand=s.hands?s.hands[seat]:s.hand;
 if(!Array.isArray(hand))return fail('手札が見つかりません。');
 if(action.type==='pass')return s.phase==='play'&&s.table.length?out({}):fail('場が空のときはパスできません。');
 if((s.phase==='play'&&action.type!=='play')||(s.phase!=='play'&&action.type!==s.phase))return fail('今はこの操作ができません。');
 const cards=action.cards;
 if(!Array.isArray(cards)||!cards.length||cards.length>hand.length||new Set(cards).size!==cards.length||cards.some(c=>typeof c!=='string'||!hand.includes(c)))return fail('手札からカードを選んでください。');
 if(s.phase!=='play')return cards.length===s.selectCount?out({}):fail(s.selectCount+'枚えらんでください。');
 if(s.requiredCard&&!cards.includes(s.requiredCard))return fail('最初の手には '+pretty(s.requiredCard)+' を入れてください。');
 const table=s.tablePattern,rev=inverted(s);
 const counter=s.rules.spadeCounter&&table&&table.kind==='single'&&table.rank===13&&cards.length===1&&cards[0]==='S3';
 const all=patterns(cards,s.rules);
 if(!all.length)return fail('同じ数字の組か、設定で使える階段を選んでください。');
 const matching=all.filter(p=>counter||(!table||p.kind===table.kind&&p.n===table.n&&weight(p.rank,rev)>weight(table.rank,rev))&&matchesLock(p,s.lockedSuits));
 if(!matching.length)return fail('場に合う、より強いカードを出してください。');
 matching.sort((a,b)=>weight(a.rank,rev)-weight(b.rank,rev));
 const p=matching[0];
 if(Number.isInteger(s.cheatSeat)&&seat!==s.cheatSeat&&triggersRevolution(s.rules,p))return fail('チートモードではCPUは革命を起こせません。');
 const cuts=s.rules.eightCut&&(p.kind==='sequence'?s.rules.sequenceEightCut&&p.rank<=5&&p.rank+p.n>5:p.rank===5);
 // Finish evaluated using order BEFORE the cards' revolution or jack-back effects.
 const foul=cards.length===hand.length&&(s.rules.jokerFinish&&cards.includes('X')||
  s.rules.strongestFinish&&(cards.some(c=>c!=='X'&&rank(c)===(rev?0:12))||p.kind==='sequence'&&(rev?p.rank===0:p.rank+p.n===13))||
  s.rules.eightFinish&&cuts||s.rules.spadeFinish&&cards.length===1&&cards[0]==='S3');
 return out({pattern:p,counter:!!counter,cuts:!!cuts,foul:!!foul});
}
const active=(s,i)=>s.players[i].status==='playing';
function next(s,i,predicate){for(let k=1;k<=s.players.length;k++){let j=(i+s.direction*k+s.players.length)%s.players.length;if(predicate(j))return j;}return null;}
function log(s,t){s.log=[t,...s.log].slice(0,8);}
function pretty(c){return c==='X'?'ジョーカー':({S:'♠',H:'♥',D:'♦',C:'♣'}[suit(c)]+c.slice(1));}
function mark(s,i,foul){
 s.players[i].status=foul?'foul':'out';
 if(foul){s.fouled.push(i);return;}
 s.finished.push(i);s.players[i].place=s.finished.length;
 if(s.finished.length===1){
  if(s.rules.gekokujo&&i===s.previousBottom){s.gekokujo=s.gekokujou=true;log(s,'下剋上！ 前の最下位が1位になりました');}
  else if(s.rules.capitalFall&&s.previousTop!==null&&i!==s.previousTop&&active(s,s.previousTop)){
   s.players[s.previousTop].status='fallen';s.fallen.push(s.previousTop);
   log(s,s.players[s.previousTop].name+'：都落ち');
  }
 }
}
function end(s){
 const left=s.players.map((_,i)=>i).filter(i=>active(s,i));
 if(left.length>1)return false;
 if(left.length){const i=left[0];s.players[i].status='out';}
 s.ranking=[...s.finished,...left,...s.fallen,...s.fouled.slice().reverse()];
 s.ranking.forEach((i,n)=>s.players[i].place=n+1);
 s.phase='done';s.turn=null;s.selectCount=0;s.pending=null;log(s,'勝負がおわりました');return true;
}
function clear(s,from){s.table=[];s.tablePattern=null;s.lastSeat=null;s.passed=[];s.lockedSuits=[];s.jackBack=false;s.turn=active(s,from)?from:next(s,from,i=>active(s,i));}
function advance(s,actor,cut,skip=0){
 s.phase='play';s.selectCount=0;s.pending=null;
 if(end(s))return;
 if(cut){clear(s,actor);return;}
 const eligible=i=>active(s,i)&&!s.passed.includes(i);
 let i=actor;
 for(let k=0;k<=skip;k++){
   i=next(s,i,eligible);
   if(i===null||i===s.lastSeat||i===actor){clear(s,s.lastSeat===null?actor:s.lastSeat);return;}
 }
 s.turn=i;
}
function take(s,seat,cards){s.hands[seat]=s.hands[seat].filter(c=>!cards.includes(c));s.players[seat].count=s.hands[seat].length;}
function dispatch(s,seat,action){
 if(!s||!s.hands)return fail('対戦を更新できません。');
 const t=check(s,seat,action);if(!t.ok)return t;
 s.version++;
 const name=s.players[seat].name;
 if(action.type==='pass'){s.passed.push(seat);log(s,name+'：パス');advance(s,seat,false);return out({});}
 const cards=action.cards.slice().sort(sort);
 take(s,seat,cards);
 if(action.type==='give'||action.type==='discard'){
  const p=s.pending;
  if(action.type==='give'){
   const target=p.target;s.hands[target].push(...cards);s.hands[target].sort(sort);s.players[target].count=s.hands[target].length;
   log(s,name+'：'+cards.length+'枚を '+s.players[target].name+' に渡した');
  }else log(s,name+'：'+cards.map(pretty).join(' ')+' を捨てた');
  if(!s.hands[seat].length){mark(s,seat,false);log(s,name+'：上がり！');}
  else if(action.type==='give'&&p.discard){s.phase='discard';s.selectCount=Math.min(s.hands[seat].length,p.discard);s.pending={...p,discard:0};return out({});}
  advance(s,seat,p.cut,p.skip);return out({});
 }
 const previous=s.tablePattern,p=t.pattern,r=s.rules;
 s.table=cards;s.tablePattern=p;s.lastSeat=seat;s.requiredCard=null;
 log(s,name+'：'+cards.map(pretty).join(' '));
 if(r.suitLock&&!t.counter&&!s.lockedSuits.length&&previous&&previous.suits.length===previous.n&&p.suits.length===p.n&&previous.suits.join()===p.suits.join()){
  s.lockedSuits=p.suits.slice();log(s,'マークしばり');
 }
 if(triggersRevolution(r,p)){s.revolution=!s.revolution;log(s,s.revolution?'革命！':'革命返し！');}
 if(r.jackBack&&countRank(cards,'J')){s.jackBack=!s.jackBack;log(s,'11バック！');}
 if(r.reverse9&&countRank(cards,'9')){s.direction=-s.direction;log(s,'9リバース！');}
 if(t.counter)log(s,'スペ3返し！');
 if(t.cuts)log(s,'8切り！');
 if(!s.hands[seat].length){mark(s,seat,t.foul);log(s,name+(t.foul?'：反則上がり':'：上がり！'));}
 const cut=t.cuts||t.counter,skip=r.skip5?countRank(cards,'5'):0;
 if(end(s))return out({});
 // When a sequence contains both a 7 and a 10, give first then discard; an exhausted
 // hand cannot perform another effect. See help for this app-specific resolution.
 const equips=s.hands[seat].length;
 const give=r.give7?countRank(cards,'7'):0, discard=r.discard10?countRank(cards,'10'):0;
 if(equips&&(give||discard)){
  s.phase=give?'give':'discard';s.selectCount=Math.min(equips,give||discard);
  s.pending={cut,skip,target:give?next(s,seat,i=>i!==seat&&active(s,i)):null,discard:give?discard:0};
 }else advance(s,seat,cut,skip);
 return out({});
}
function view(s,seat){return {
 rules:{...s.rules},...(Number.isInteger(s.cheatSeat)?{cheatSeat:s.cheatSeat}:{}),players:s.players.map(p=>({...p})),hand:Number.isInteger(seat)&&s.hands[seat]?clone(s.hands[seat]):[],
 table:clone(s.table),tablePattern:s.tablePattern?{...s.tablePattern,suits:clone(s.tablePattern.suits)}:null,
 lastSeat:s.lastSeat,turn:s.turn,phase:s.phase,selectCount:s.selectCount,requiredCard:s.requiredCard,
 revolution:s.revolution,jackBack:s.jackBack,lockedSuits:clone(s.lockedSuits),passed:clone(s.passed),ranking:clone(s.ranking),log:clone(s.log),version:s.version,gekokujo:s.gekokujo,gekokujou:s.gekokujo,direction:s.direction,
};}
function combinations(a,n,fn){let tmp=[];function go(i){if(tmp.length===n){fn(tmp.slice());return;}for(let j=i;j<=a.length-n+tmp.length;j++){tmp.push(a[j]);go(j+1);tmp.pop();}}go(0);}
function enumerate(v,seat,visitor){
 if(v.turn!==seat||v.phase!=='play'||!v.hand.length)return;
 const hand=v.hand,seen=new Set();
 const record=cards=>{const id=cards.slice().sort().join();if(seen.has(id))return;seen.add(id);
  const action={type:'play',cards},x=check(v,seat,action);if(x.ok)visitor(action,x);
 }; const size=v.table.length, joker=hand.includes('X');
 if(size<2)hand.forEach(c=>record([c]));
 if(size!==1){
  for(let r=0;r<13;r++){
   const group=hand.filter(c=>rank(c)===r);if(joker)group.push('X');
   for(let n=size||2;n<=(size||group.length);n++)if(n<=group.length)combinations(group,n,record);
  }
  if(v.rules.sequences){
   for(const u of U)for(let n=size||3;n<=(size||13);n++)if(n>=3)for(let i=0;i+n<=13;i++){
    const cards=R.slice(i,i+n).map(r=>u+r);const missing=cards.filter(c=>!hand.includes(c));
    if(!missing.length){record(cards);if(joker)for(const c of cards)record(cards.filter(x=>x!==c).concat('X'));}
    else if(missing.length===1&&joker)record(cards.filter(c=>c!==missing[0]).concat('X'));
   }
  }
 }
}
function legalPlays(s,seat){
 const v=s.hands?view(s,seat):s, legal=[],fouls=[];
 enumerate(v,seat,(a,x)=>(x.foul?fouls:legal).push(a.cards));
 return legal.length||v.table.length?legal:fouls;
}
function cpu(s,seat,difficulty='normal'){
 const v=s.hands?view(s,seat):s,hand=v.hand,rev=inverted(v);if(v.turn!==seat||!hand.length||v.phase==='done')return null;
 if(v.phase!=='play'){
  const cards=hand.slice().sort((a,b)=>weight(rank(a),rev)-weight(rank(b),rev)).slice(0,v.selectCount);
  return {type:v.phase,cards};
 }
 let score=-Infinity,best=null;
 enumerate(v,seat,(a,x)=>{
  const cards=a.cards;let score1=x.foul?-10000:cards.length===hand.length?10000:cards.length*15-weight(x.pattern.rank,rev)*1.35-(cards.includes('X')?18:0)+(x.counter?12:0)+(x.cuts?4:0);
  if(!x.foul&&cards.length<hand.length&&difficulty==='easy'){
   // Prefer simple single cards and do not conserve the joker strategically.
   score1=12-cards.length*8-weight(x.pattern.rank,rev)*0.45;
  }
  if(!x.foul&&cards.length<hand.length&&difficulty==='hard'){
   const rem=hand.filter(c=>!cards.includes(c)),sizes=R.map((_,i)=>rem.filter(c=>rank(c)===i).length);
   const threats=v.players.filter((p,i)=>i!==seat&&p.status==='playing'&&!v.passed.includes(i));
   const danger=threats.some(p=>p.count<=2);
   const clears=x.counter||x.cuts;
   const strength=weight(x.pattern.rank,rev);
   // Value control cards more during an immediate threat or when they secure a final lead.
   const opening={...v,hand:rem,table:[],tablePattern:null,lockedSuits:[],requiredCard:null,jackBack:false};
   const follow=rem.length<=7&&check(opening,seat,{type:'play',cards:rem});
   const couldFinish=follow&&follow.ok&&!follow.foul;
   const singletonPenalty=sizes.reduce((sum,n,i)=>sum+(n===1&&weight(i,rev)<10?1:0),0);
   score1+=clears?(couldFinish?120:(danger?28:12)):0;
   score1+=danger?strength*2.25:0;
   score1+=couldFinish?12+(strength>=11?17:0):0;
   score1-=singletonPenalty*2.5;
   if(cards.includes('X')&&!clears&&!danger&&!couldFinish)score1-=9;
  }
  if(score1>score){score=score1;best=a;}
 });
 return best&&(!v.table.length||score>-10000)?best:{type:'pass'};
}


/* Solo cheat mode: play normally early; search legal routes to a player win in the endgame. */
function hospitality(s,seat,human=0,mayYield=true){
 if(!s.hands||s.turn!==seat||seat===human||!active(s,human))return cpu(s,seat,'easy');
 const choices=(a,i)=>{
  const h=a.hands[i],moves=[];
  if(a.phase==='play'){
   enumerate(view(a,i),i,(move,rule)=>moves.push({move,rule}));
   const clean=moves.filter(x=>!x.rule.foul);
   if(clean.length)return clean;
   return a.table.length?[{move:{type:'pass'}}]:moves;
  }
  const down=h.slice().sort((x,y)=>weight(rank(x),inverted(a))-weight(rank(y),inverted(a)));
  const low=down.slice(0,a.selectCount),high=down.slice(-a.selectCount);
  moves.push({move:{type:a.phase,cards:low}});
  if(low.join()!==high.join())moves.push({move:{type:a.phase,cards:high}});
  if(a.selectCount===1)for(const c of down.slice(1,-1))moves.push({move:{type:a.phase,cards:[c]}});
  return moves;
 };
 const simulate=(a,i,move)=>{
  const b={...a,hands:a.hands.map(clone),players:a.players.map(p=>({...p})),passed:clone(a.passed),
   finished:clone(a.finished),fouled:clone(a.fouled),fallen:clone(a.fallen)};
  return dispatch(b,i,move).ok?b:null;
 };
 const analysis=a=>{
  let cheapest=Infinity,most=0;
  if(a.turn===human&&a.phase==='play'){
   enumerate(view(a,human),human,(m,x)=>{
    if(!x.foul){most=Math.max(most,m.cards.length);cheapest=Math.min(cheapest,weight(x.pattern.rank,inverted(a)));}
   });
  }
  return {cheapest,most};
 };
 const score=a=>{
  const p=a.players[human],n=a.hands[human].length;
  if(p.status==='foul'||p.status==='fallen')return -8000;
  if(a.ranking.length||p.place!==null){const place=p.place||a.ranking.indexOf(human)+1;return place===1?9000:2400-480*(place-2);}
  let value=-22*n-190*a.finished.length;
  if(a.passed.includes(human))value-=10;
  if(a.turn===human){
   value+=a.table.length?6:22;
   if(a.phase==='play'){
    const {most,cheapest}=analysis(a);
    value+=most?most*9-Math.min(cheapest,12):-24;
    if(n>0&&most===n)value+=625;
   }
  }
  return value;
 };
 const nextAlly=(a,i)=>{
  const h=a.hands[i],n=a.hands[human].length;
  if(a.phase!=='play')return cpu(a,i,'normal');
  let best=null,high=-Infinity;
  for(const {move,rule} of choices(a,i)){
   const cards=move.cards||[];
   let value=cards.length*12;
   if(rule){
    value-=weight(rule.pattern.rank,inverted(a))*1.55+(cards.includes('X')?13:0);
    if(rule.foul)value-=550;
    if(cards.length===h.length)value-=n<=5?290:115;
    if(rule.cuts||rule.counter)value+=n>6?8:-14;
   }
   if(value>high){high=value;best=move;}
  }
  return best;
 };
 const playerCards=s.hands[human].length, ownCards=s.hands[seat].length;
 const options=choices(s,seat);
 const endgame=playerCards<=8||ownCards<=5;
 const winningMove=(move,i,a)=>Array.isArray(move.cards)&&move.cards.length===a.hands[i].length;
 const holdWin=ownCards<=4&&options.every(({move})=>winningMove(move,seat,s));
 const pace=playerCards>7&&ownCards>5?10:4;
 if(mayYield&&s.phase==='play'&&s.table.length&&options.length&&options[0].move.type!=='pass'){
  const pass={type:'pass'},b=simulate(s,seat,pass);
  const allPowerful=options.every(({move,rule})=>move.cards.includes('X')||rule.counter||weight(rule.pattern.rank,inverted(s))>=12);
  const direct=b&&b.turn===human&&analysis(b).most===playerCards;
  if(direct||playerCards<=6&&allPowerful||holdWin)options.push({move:pass});
 }
 // Compare the standard reply with a plausible alternative. Prefer wins along
 // the standard line, and discount paths that need an unusual player reply.
 const branch=(a,actor,primary)=>{
  const moves=[];
  if(primary)moves.push(primary);
  const ranked=choices(a,actor).filter(({move,rule})=>!rule?.foul&&(!primary||move.type!==primary.type||String(move.cards)!==String(primary.cards)))
    .map(({move,rule})=>{
     const b=simulate(a,actor,move);if(!b)return null;
     const cards=move.cards?.length||0,won=b.players[human].place===1;
     const strengths=rule?weight(rule.pattern.rank,inverted(a)):0;
     const v=actor===human?
       (won?4000:0)+cards*17-strengths*1.4+(rule?.cuts?9:0)+(b.turn===human?12:0):
       (won?4000:0)+cards*6-strengths-(b.players[actor].place!==null&&active(b,human)?120:0)
       +(b.turn===human?(b.table.length?8:20):0);
     return {move,v};
    }).filter(Boolean).sort((x,y)=>y.v-x.v);
  if(ranked.length)moves.push(ranked[0].move);
  return moves;
 };
 const deeper=(start)=>{
  let frontier=[{a:start,margin:0}],best=-Infinity,primaryEnds=null;
  for(let ply=0;ply<11&&frontier.length;ply++){
   const next=[];
   for(const {a,margin} of frontier){
    if(a.phase==='done'||!active(a,human)){
     const v=score(a)-margin-ply*22;best=Math.max(best,v);if(margin===0)primaryEnds=v;continue;
    }
    const actor=a.turn,guess=actor===human?cpu(a,actor,'hard'):nextAlly(a,actor);
    const turns=(ply<7&&a.hands[actor].length<=8)?branch(a,actor,guess):(guess?[guess]:[]);
    turns.forEach((m,i)=>{
     const b=simulate(a,actor,m);if(!b)return;
     const nextMargin=margin+(i===0?0:actor===human?340:85);
     const v=score(b)-nextMargin;
     if(b.players[human].place===1){best=Math.max(best,v-ply*22);if(nextMargin===0)primaryEnds=v-ply*22;}
     else next.push({a:b,margin:nextMargin,v});
    });
   }
   next.sort((x,y)=>y.v-x.v);
   const first=next.find(x=>x.margin===0);
   frontier=first&&next[0]!==first?[first,next[0]]:next.slice(0,2);
   if(primaryEnds>=8250)break;
  }
  for(const x of frontier)best=Math.max(best,x.v||score(x.a));
  return best===-Infinity?score(start):best+(primaryEnds>=8250?310:0);
 };
 const quick=options.map(({move,rule})=>{
  const a=simulate(s,seat,move);if(!a)return null;
  const cards=move.cards||[], played=ownCards-a.hands[seat].length;
  const finished=a.players[seat].status==='out';
  let tempo=Math.min(played,4)*pace-(finished?430:0);
  if(move.type==='pass')tempo-=25;
  if(rule){
   tempo-=weight(rule.pattern.rank,inverted(s))*1.25+(cards.includes('X')?9:0);
   if(rule.cuts||rule.counter)tempo+=playerCards>7?11:-9;
   if(rule.foul)tempo-=170;
  }
  return {move,a,tempo,fast:score(a)+tempo};
 }).filter(Boolean).sort((x,y)=>y.fast-x.fast);
 let best=quick[0]?.move||cpu(s,seat,'easy'),high=-Infinity;
 const shortlist=quick.slice(0,endgame?6:8);
 for(const candidate of shortlist){
  if(endgame){
   const outlook=deeper(candidate.a);
   const total=.65*outlook+.35*(candidate.fast-candidate.tempo)+candidate.tempo;
   if(total>high){high=total;best=candidate.move;}
   continue;
  }
  let a=candidate.a;
  for(let ply=0;ply<7&&a.phase!=='done'&&active(a,human);ply++){
   // Forecast legal replies on copies; the player remains free to choose.
   const actor=a.turn,move=actor===human?cpu(a,actor,'hard'):nextAlly(a,actor);
   if(!move)break;
   const b=simulate(a,actor,move);if(!b)break;
   a=b;
  }
  const total=.53*score(a)+.47*(candidate.fast-candidate.tempo)+candidate.tempo;
  if(total>high){high=total;best=candidate.move;}
 }
 return best;
}
return {create,dispatch,view,check,cpu,hospitality,legalPlays,normalizeRules,DEFAULT_RULES,ADVANCED_RULES,pretty};
});
