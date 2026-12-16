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
  // 鬼: tactical three-ply beam search on private board copies.
  // All heuristic terms are in approximate points, including changes in each side's
  // prospects for completing the remaining open shapes. The actual scoring rules never change.
  const weights=[0,.33,.15,.068,.033,.017,.009,.005,.0028,.0015];
  function oniTable(model,snap){
    const {colors,stock,side}=snap, n=colors.length, offset=1+3*side;
    const slots=n*3, raw=new Float64Array(slots), payoff=new Float64Array(slots), deny=new Float64Array(n), combos=new Uint16Array(n);
    const free=[];
    for(const {ids,base} of model.shapes){
      let ours=0,theirs=0,ourMono=0,theirMono=0;
      free.length=0;
      for(const id of ids){
        const c=colors[id];
        if(!c)free.push(id);
        else if(owner(c)===side){ours++;ourMono=!ourMono?c:ourMono===c?c:-1;}
        else{theirs++;theirMono=!theirMono?c:theirMono===c?c:-1;}
        if((ours&&theirs)||free.length>=weights.length)break;
      }
      const empties=free.length;
      if(!empties||empties>=weights.length||(ours&&theirs))continue;
      if(theirs){
        const mono=theirMono>0&&stock[theirMono]>=empties;
        const potential=empties===1?awarded(base,mono)+1.65:base*weights[empties]*(mono?1.45:1);
        for(const id of free)deny[id]+=potential;
        continue;
      }
      const before=ours?base*weights[empties]*(ourMono>0&&stock[ourMono]>=empties?1.45:1):0;
      if(empties===1){
        const id=free[0];
        combos[id]++;
        for(let k=0;k<3;k++)payoff[id*3+k]+=awarded(base,ourMono===offset+k);
      }
      for(let k=0;k<3;k++){
        const c=offset+k;if(!stock[c])continue;
        const mono=(ourMono===0||ourMono===c)&&stock[c]>=empties;
        const after=base*weights[empties-1]*(mono?1.45:1)*(ours?1:0.83);
        for(const id of free)raw[id*3+k]+=after-before;
      }
    }
    const adj=geometry(model), moves=[];
    for(let i=0;i<n;i++)if(!colors[i]){
      let friendly=0,opposing=0,vacant=0;
      for(const j of adj[i]){
        const c=colors[j];
        if(!c)vacant++;
        else if(owner(c)===side)friendly++;
        else opposing++;
      }
      const support=.82*friendly+.21*vacant-.10*opposing;
      const variants=[];
      for(let k=0;k<3;k++)if(stock[offset+k]){
        const pts=payoff[i*3+k]+Math.max(0,5*(combos[i]-1));
        const colourReserve=.018*stock[offset+k];
        const gain=pts+1.08*raw[i*3+k]+.76*deny[i]+support+colourReserve;
        variants.push({cell:i,color:offset+k,gain,pts});
      }
      variants.sort((a,b)=>b.gain-a.gain);
      moves.push(...variants);
    }
    return moves.sort((a,b)=>b.gain-a.gain);
  }
  function oniApply(s,m){
    const colors=s.colors.slice(),stock=s.stock.slice();
    colors[m.cell]=m.color;stock[m.color]--;
    return {colors,stock,side:1-s.side,ply:s.ply+1};
  }
  function oniBeam(moves,count){
    const out=[], seen=new Set();
    for(const m of moves){
      if(seen.has(m.cell))continue;
      seen.add(m.cell);
      out.push(m);
      if(out.length>=count)break;
    }
    return out;
  }
  function oniChoose(model,snap,rng){
    const own=oniTable(model,snap);
    if(!own.length)return null;
    const open=snap.colors.length-snap.ply;
    const candidates=oniBeam(own,open<=15?9:7);
    let best=-Infinity, tied=[];
    for(const m of candidates){
      const position=oniApply(snap,m);
      const replies=oniBeam(oniTable(model,position),open<=15?3:2);
      let stop=Infinity;
      for(const reply of replies){
        const next=oniTable(model,oniApply(position,reply))[0];
        stop=Math.min(stop,-.94*reply.gain+.68*(next?.gain||0));
      }
      const value=m.gain+(Number.isFinite(stop)?stop:0);
      if(value>best+1e-8){best=value;tied=[m];}
      else if(Math.abs(value-best)<=1e-8)tied.push(m);
    }
    const result=tied[Math.min(tied.length-1,Math.floor(rng()*tied.length))];
    return {ply:snap.ply,side:snap.side,cell:result.cell,color:result.color};
  }
  function choose(model,snap,level,rng=Math.random){
    const {colors,stock,side,ply}=snap;
    if(side!==0&&side!==1)return null;
    if(level==='oni')return oniChoose(model,snap,rng);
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
