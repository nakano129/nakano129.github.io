const assert=require('node:assert/strict');
const {catalog}=require('./engine.js'), {create,replay}=require('./duel.js'), {choose,evaluate}=require('./bot.js');
const eq=catalog('equi'), rt=catalog('right');
const put=(g,cell,color,side=g.turn,ply=g.ply)=>g.apply({ply,side,cell,color});
let g=create(eq);
assert.equal(put(g,0,4),null);assert.equal(put(g,0,1,0,1),null);
assert.equal(put(g,0,1).total,0);
assert.equal(put(g,1,1),null);
assert.equal(put(g,0,4),null);
assert.equal(put(g,1,4).total,0);
assert.equal(g.stats().reduce((v,s)=>v+s.score,0),0);
g=create(eq);put(g,0,1);put(g,80,4);
assert.equal(put(g,1,2).total,5);
put(g,82,5);
const r=put(g,15,3);
assert.equal(r.results.length,2);assert.equal(r.bonus,5);assert.equal(r.total,20);
assert.equal(put(g,15,4),null);
const t=create(eq,1);put(t,0,4);put(t,82,1);assert.equal(put(t,1,4).total,8);
let tie=create({cells:[{},{}],byCell:[[],[]],shapes:[]},0);
put(tie,0,1);put(tie,1,4);assert.deepEqual(tie.outcome().winner,null);
const custom=Object.assign({},eq,{shapes:[eq.kinds.equi],byCell:eq.cells.map((_,i)=>eq.kinds.equi.ids.includes(i)?[0]:[])});
const snapshot={side:1,ply:6,stock:Uint8Array.of(0,14,14,14,14,14,14),colors:new Uint8Array(eq.cells.length)};
eq.kinds.equi.ids.slice(0,3).forEach((id,i)=>snapshot.colors[id]=i+1);
snapshot.colors[88]=4;
const block=eq.kinds.equi.ids.at(-1),hard=choose(custom,snapshot,'hard',()=>.95);
assert.equal(hard.cell,block);
assert.notEqual(choose(custom,snapshot,'normal',()=>.95).cell,block);
assert.notEqual(choose(custom,snapshot,'easy',()=>.95).cell,block);
const first=rt.kinds.square.ids;
const gs=create(rt,1);put(gs,first[0],4);put(gs,79,1);
assert.equal(choose(rt,gs.snapshot(),'normal',()=>0).color,4);
const seed=n=>()=>{n+=0x6D2B79F5;let z=n;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296;};
const levels=['easy','normal','hard'];
const times=Object.fromEntries(levels.map(k=>[k,[]]));
function match(model,a,b,first,se){
 const g=create(model,first), rand=seed(se), strata=[a,b];
 const n=model.cells.length;
 for(let p=0;p<n;p++){
   const snap=g.snapshot(), lev=strata[snap.side], start=performance.now();
   const m=choose(model,snap,lev,rand);times[lev].push(performance.now()-start);
   assert(g.valid(m));
   if(p%13===0){
     const initial=g.snapshot();assert.deepEqual(snap,initial);
     const possible=evaluate(model,snap).find(c=>c.cell===m.cell);
     const virtual=replay(model,first,g.history());
     for(const color of possible.choices){
        const copy=replay(model,first,virtual.history());
        const expected=copy.apply({...m,color});
        assert.equal(expected.total,possible.best);
     }
   }
   assert(g.apply(m));
 }
 const state=g.snapshot(),out=g.outcome(), history=g.history(), second=replay(model,first,history);
 assert.equal(history.filter(m=>m.side===0).length,n/2);assert.equal(history.filter(m=>m.side===1).length,n/2);
 assert.equal(state.stock.reduce((v,n)=>v+n,0),0);assert(state.colors.every(Boolean));
 assert.deepEqual(second.snapshot(),state);assert.deepEqual(second.outcome(),out);assert(!g.apply(history.at(-1)));
 return out;
}
let summaries=[];
for(const model of [eq,rt]) for(let a=0;a<3;a++)for(let b=a;b<3;b++){
 const n=model===eq?30:12, R={model:model.mode,A:levels[a],B:levels[b],count:2*n,Afirst:{A:0,B:0,tie:0},Bfirst:{A:0,B:0,tie:0},scores:[0,0],max:[0,0]};
 for(let first=0;first<2;first++)for(let i=0;i<n;i++){
   const res=match(model,levels[a],levels[b],first,20261216+i*271);
   const key=first?'Bfirst':'Afirst';R[key][res.winner===null?'tie':res.winner===0?'A':'B']++;
   res.stats.forEach(({score,maxCombo},j)=>{R.scores[j]+=score;R.max[j]=Math.max(R.max[j],maxCombo);});
 }
 R.scores=R.scores.map(s=>+(s/R.count).toFixed(1));summaries.push(R);console.log(R);
}
const performanceRows=Object.fromEntries(Object.entries(times).map(([k,v])=>[k,{mean:+(v.reduce((s,x)=>s+x,0)/v.length).toFixed(3), p95:+v.sort((a,b)=>a-b)[Math.floor(.95*v.length)].toFixed(3),turns:v.length}]));
console.log(performanceRows);
require('node:fs').writeFileSync('duel-stats.json',JSON.stringify({summaries,performanceRows},null,2));
