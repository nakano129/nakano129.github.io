'use strict';
const assert=require('node:assert/strict');
const {catalog}=require('./engine.js'),{create,replay}=require('./duel.js'),{choose}=require('./bot.js');
const seed=n=>()=>{n+=0x6D2B79F5;let z=n;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296;};
const n=Number(process.argv[2]||12);
const opps=(process.argv[3]||'easy,normal,hard').split(',');
const boards=(process.argv[4]||'equi,right').split(',');
for(const mode of boards){
 const board=catalog(mode);
 for(const opp of opps){
  const w=[0,0,0], timing=[],totals=[0,0], winsByStart=[0,0],diff=[];
  for(let side=0;side<2;side++)for(let k=0;k<n;k++){
    const start=(k+side)%2;
    const g=create(board,start), levels=side===0?['oni',opp]:[opp,'oni'], rng=seed(20261216+(k>>1)*271+side*26509);
    for(let i=0;i<board.cells.length;i++){
      const snap=g.snapshot();
      const t=performance.now();
      const m=choose(board,snap,levels[snap.side],rng);
      if(g.turn===side)timing.push(performance.now()-t);
      assert(g.valid(m),'invalid CPU action');
      if(i%13===0)assert.deepEqual(snap,g.snapshot(),'evaluation mutated the input');
      assert(g.apply(m));
    }
    const out=g.outcome();
    const same=replay(board,start,g.history());
    assert.deepEqual(out,same.outcome());
    const z=out.winner===side?0:out.winner===null?2:1;
    w[z]++;
    if(z===0)winsByStart[side===start?0:1]++;
    totals[0]+=out.stats[side].score;totals[1]+=out.stats[1-side].score;
    diff.push(out.stats[side].score-out.stats[1-side].score);
  }
  timing.sort((a,b)=>a-b);diff.sort((a,b)=>a-b);
  console.log(JSON.stringify({mode,opponent:opp,matches:2*n,win:w[0],loss:w[1],draw:w[2],winsByStart,score:totals.map(x=>Math.round(x/(2*n))),medDiff:diff[n],worstDiff:diff[0],meanMs:+(timing.reduce((a,b)=>a+b,0)/timing.length).toFixed(2),p95Ms:+timing[Math.floor(.95*timing.length)].toFixed(2),maxMs:+timing.at(-1).toFixed(2)}));
 }
}
