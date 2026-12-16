/* Deterministic match rules, independent of the UI, clock and CPU. */
'use strict';
(function(root){
  const geom=typeof module==='object'?require('./engine.js'):root.TrianglePuzzle;
  const HUMAN=0, CPU=1;
  const owner=color=>color===0?-1:color<=3?HUMAN:CPU;
  const awarded=(base,mono)=>mono?Math.round(base*1.5):base;
  function create(model, first=HUMAN){
    if(![HUMAN,CPU].includes(first)) throw new Error('Invalid opening player');
    const size=model.cells.length, colors=new Uint8Array(size), moves=[], scored=new Set();
    const h=size/2, a=Math.ceil(h/3), b=Math.ceil((h-a)/2);
    const stock=Uint8Array.of(0,a,b,h-a-b,a,b,h-a-b);
    const tally=[{score:0,shapes:0,maxCombo:0},{score:0,shapes:0,maxCombo:0}];
    let turn=first;
    const valid=m=>!!m&&turn!==null&&m.ply===moves.length&&m.side===turn&&Number.isInteger(m.cell)&&m.cell>=0&&m.cell<size&&colors[m.cell]===0&&Number.isInteger(m.color)&&m.color>=1&&m.color<=6&&owner(m.color)===turn&&stock[m.color]>0;
    return {
      get turn(){return turn}, get ply(){return moves.length},
      stats:()=>tally.map(s=>({...s})),
      snapshot:()=>({colors:colors.slice(),stock:stock.slice(),side:turn,ply:moves.length}),
      history:()=>moves.map(m=>({...m})),
      outcome(){
        if(turn!==null) return null;
        const delta=tally[0].score-tally[1].score;
        return {winner:delta===0?null:delta>0?HUMAN:CPU,delta,stats:tally.map(s=>({...s}))};
      },
      valid,
      apply(m){
        if(!valid(m))return null;
        const {ply,side,cell,color}=m;
        moves.push({ply,side,cell,color});
        colors[cell]=color;stock[color]--;
        const results=[];
        for(const i of model.byCell[cell]){
          if(scored.has(i))continue;
          const s=model.shapes[i];
          if(!s.ids.every(k=>owner(colors[k])===side))continue;
          const mono=s.ids.every(k=>colors[k]===color);
          scored.add(i);results.push({...s,mono,earned:awarded(s.base,mono)});
        }
        results.sort((a,b)=>a.n-b.n||a.kind.localeCompare(b.kind));
        const n=results.length,bonus=geom.combo(n),total=results.reduce((a,s)=>a+s.earned,bonus);
        tally[side].score+=total;tally[side].shapes+=n;tally[side].maxCombo=Math.max(tally[side].maxCombo,n);
        turn=moves.length===size?null:1-side;
        return {side,cell,color,results,bonus,total,turn};
      }
    };
  }
  function replay(model,first,moves){
    const game=create(model,first);
    moves.forEach(m=>{if(!game.apply(m))throw new Error('Illegal move at ply '+game.ply);});
    return game;
  }
  const api={create,replay,owner,awarded,HUMAN,CPU};
  if(typeof module==='object')module.exports=api;else root.TriangleDuel=api;
})(globalThis);
