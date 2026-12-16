/* Public-board evaluation. Never mutates the supplied position. */
'use strict';
(function(root){
  const duel=typeof module==='object'?require('./duel.js'):root.TriangleDuel;
  const {owner,awarded}=duel;
  const bots=new WeakMap();
  function geometry(model){
    if(bots.has(model))return bots.get(model);
    const neighbors=model.cells.map(()=>[]), lines=new Map();
    model.cells.forEach(({p},i)=>p.forEach((a,j)=>{
      const b=p[(j+1)%3], k=[a.join(','),b.join(',')].sort().join(';');
      if(lines.has(k)){const m=lines.get(k);neighbors[i].push(m);neighbors[m].push(i);}
      else lines.set(k,i);
    }));
    bots.set(model,neighbors);return neighbors;
  }
  function evaluate(model,snap){
    const {colors,stock,side}=snap,n=colors.length,offset=1+3*side,enemyOffset=1+3*(1-side);
    const adj=geometry(model), ownReady=Array.from({length:n},()=>[]), oppReady=Array.from({length:n},()=>[]);
    const future=new Float64Array(n), enemyFuture=new Float64Array(n);
    for(const shape of model.shapes){
      let a=0,b=0,mine=0,theirs=0;
      const empties=[];
      for(const id of shape.ids){
        const c=colors[id],who=owner(c);
        if(who===side){a++;mine=mine===0?c:mine===c?c:-1;}
        else if(who>=0){b++;theirs=theirs===0?c:theirs===c?c:-1;}
        else empties.push(id);
        if((a&&b)||empties.length>5) break;
      }
      if(a&&b)continue;
      const e=empties.length;
      if(!e||e>5)continue;
      if(e===1){
        if(a)ownReady[empties[0]].push([shape.base,mine]);
        if(b)oppReady[empties[0]].push([shape.base,theirs]);
      } else {
        const scale=shape.base/(e*e*e);
        if(!b) for(const x of empties) future[x]+=scale*(a?1+.13*a:.14);
        if(!a&&b) for(const x of empties) enemyFuture[x]+=scale*(1+.13*b);
      }
    }
    const immediate=(list,c)=>list.reduce((v,[base,mono])=>v+awarded(base,mono===c),Math.max(0,(list.length-1)*5));
    const cells=[];
    for(let cell=0;cell<n;cell++){
      if(colors[cell])continue;
      let choices=[], best=-1, threat=0, friendly=0, vacant=0, rival=0;
      for(let c=offset;c<offset+3;c++)if(stock[c]){
        const points=immediate(ownReady[cell],c);
        if(points>best){best=points;choices=[c];}else if(points===best)choices.push(c);
      }
      for(let c=enemyOffset;c<enemyOffset+3;c++)if(stock[c])threat=Math.max(threat,immediate(oppReady[cell],c));
      for(const i of adj[cell]){
        const s=owner(colors[i]);if(s===side)friendly++;else if(s<0)vacant++;else rival++;
      }
      if(choices.length)cells.push({cell,choices,best,threat,block:threat+.24*enemyFuture[cell],future:future[cell],grow:Math.max(0,.58*vacant+.42*friendly-.23*rival),friendly,vacant});
    }
    return cells;
  }
  function choose(model,snap,level,rng=Math.random){
    const {colors,stock,side,ply}=snap;
    if(side!==0&&side!==1)return null;
    const pick=xs=>xs[Math.min(xs.length-1,Math.floor(rng()*xs.length))];
    if(level==='easy'){
      const cells=[];colors.forEach((v,i)=>{if(!v)cells.push(i);});
      const palette=[1+3*side,2+3*side,3+3*side].filter(c=>stock[c]);
      return cells.length&&palette.length?{ply,side,cell:pick(cells),color:pick(palette)}:null;
    }
    const moves=evaluate(model,snap);
    if(!moves.length)return null;
    if(level==='hard'){
      // Normalize each feature by the best available position this turn (zero feature => zero contribution).
      const keys=['best','block','future','grow'], w=[.40,.30,.20,.10];
      const max=keys.map(k=>Math.max(0,...moves.map(m=>m[k])));
      for(const m of moves)m.value=keys.reduce((s,k,i)=>s+(max[i]?w[i]*m[k]/max[i]:0),0);
    }else{
      for(const m of moves)m.value=m.best>0?m.best:m.friendly*.23+m.vacant*.015;
    }
    const v=Math.max(...moves.map(m=>m.value));
    const m=pick(moves.filter(m=>v-m.value<=(level==='hard'?.022:1e-9)));
    return {ply,side,cell:m.cell,color:pick(m.choices)};
  }
  const api={choose,evaluate};
  if(typeof module==='object')module.exports=api;else root.TriangleBot=api;
})(globalThis);
