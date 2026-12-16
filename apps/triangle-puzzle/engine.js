/* Integer-lattice geometry. No browser dependencies. */
'use strict';
(function (root) {
  const sub = (a,b) => [a[0]-b[0],a[1]-b[1]];
  const det = (a,b) => a[0]*b[1]-a[1]*b[0];
  const key = p => p.join(',');
  const twiceArea = p => p.reduce((s,v,i)=>s+det(v,p[(i+1)%p.length]),0);
  function classify(poly, mode) {
    const n=poly.length, w=mode==='equi'?3:1;
    const dot=(a,b)=>a[0]*b[0]+w*a[1]*b[1];
    const e=poly.map((p,i)=>sub(poly[(i+1)%n],p));
    const q=e.map(v=>dot(v,v)), all=q.every(v=>v===q[0]);
    if(n===3) {
      if(all) return 'equi';
      if(new Set(q).size===2) return e.some((v,i)=>dot(v,e[(i+1)%n])===0)?'right':'isos';
      return null;
    }
    if(n===4) {
      const pairs=Number(det(e[0],e[2])===0)+Number(det(e[1],e[3])===0);
      if(pairs===2) return dot(e[0],e[1])===0?(all?'square':'rect'):(all?'rhomb':'para');
      return pairs===1?'trap':null;
    }
    if(n===5) return 'pent';
    if(n===6) return all&&e.every((v,i)=>2*dot(v,e[(i+1)%n])===q[0])?'regular':'hex';
    return null;
  }
  function makeCells(mode) {
    const cells=[], add=(r,c,p)=>cells.push({r,c,p,cx:p.reduce((s,v)=>s+v[0],0),cy:p.reduce((s,v)=>s+v[1],0)});
    if(mode==='equi') {
      for(let r=0;r<6;r++) for(let c=0;c<15;c++) {
        const x=c+r%2;
        add(r,c,c%2===0?[[x,r],[x+2,r],[x+1,r+1]]:[[x+1,r],[x+2,r+1],[x,r+1]]);
      }
    } else {
      for(let y=0;y<5;y++) for(let x=0;x<8;x++) {
        const a=[x,y],b=[x+1,y],c=[x+1,y+1],d=[x,y+1];
        const pp=(x+y)%2===0?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]];
        pp.forEach((p,i)=>add(y,2*x+i,p));
      }
    }
    return cells;
  }
  const bonuses={equi:0,right:4,isos:4,square:5,rect:4,rhomb:0,para:2,trap:0,pent:6,hex:6,regular:5};
  const points=(kind,n)=>5*(n-1)+bonuses[kind];
  const combo=n=>Math.max(0,5*(n-1));
  // Enumerate closed convex polygons using increasing edge directions and exact integer lengths.
  // Every eligible shape has a unique starting edge (its lowest direction).
  function catalog(mode) {
    const e=mode==='equi', max=e?5:4, tileArea=e?2:1, maxTiles=e?16:18;
    const dirs=e?[[2,0],[1,1],[-1,1],[-2,0],[-1,-1],[1,-1]]:
      [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
    const cells=makeCells(mode), lookup=new Map(), verts=new Map();
    const sig=p=>p.map(key).sort().join(';');
    cells.forEach((v,i)=>{v.p.forEach(p=>verts.set(key(p),p)); lookup.set(sig(v.p),i);});
    const shapes=[], used=new Set();
    const byCell=cells.map(()=>[]), kinds={};
    const scaled=(x,y)=>[x*(e?0.5:1),y*(e?Math.sqrt(3)/2:1)];
    function template(p,n,kind) {
      const xs=p.map(v=>v[0]), ys=p.map(v=>v[1]), l=Math.min(...xs), r=Math.max(...xs), t=Math.min(...ys), b=Math.max(...ys);
      const edges=p.map((v,i)=>sub(p[(i+1)%p.length],v));
      const inside=v=>p.every((o,i)=>det(edges[i],sub(v,o))>=0);
      for(let parity=0;parity<(e?1:2);parity++) {
        const tiles=[];
        for(let y=t;y<b;y++) for(let x=l;x<r;x++) {
          if(e&&(x+y)%2!==0) continue;
          const candidates=e?[[[x,y],[x+2,y],[x+1,y+1]],[[x+2,y],[x+3,y+1],[x+1,y+1]]]:
            (x+y+parity)%2===0?[[[x,y],[x+1,y],[x+1,y+1]],[[x,y],[x+1,y+1],[x,y+1]]]:
            [[[x,y],[x+1,y],[x,y+1]],[[x+1,y],[x+1,y+1],[x,y+1]]];
          for(const tile of candidates) if(tile.every(inside)) tiles.push(tile);
        }
        if(e) { // Inverted triangle straddles each top vertex, including the leftmost one.
          for(let y=t;y<b;y++) {
            const x=(l+y)%2===0?l:l+1;
            const tile=[[x,y],[x+1,y+1],[x-1,y+1]];
            if(tile.every(inside)) tiles.push(tile);
          }
        }
        if(tiles.length!==n) continue; // Counts exactly the polygon area; excludes untileable outlines.
        for(const [dx,dy] of verts.values()) {
          if(!e&&(dx+dy)%2!==parity) continue;
          const ids=[];
          for(const tile of tiles) {
            const id=lookup.get(sig(tile.map(([x,y])=>[x+dx,y+dy])));
            if(id===undefined) break;
            ids.push(id);
          }
          if(ids.length!==n) continue;
          ids.sort((a,b)=>a-b);
          const hash=ids.join(',');
          if(used.has(hash)) continue;
          used.add(hash);
          const shape={ids,kind,n,base:points(kind,n),outline:p.map(([x,y])=>scaled(x+dx,y+dy))};
          ids.forEach(id=>byCell[id].push(shapes.length));
          shapes.push(shape);
          if(!kinds[kind]||n<kinds[kind].n) kinds[kind]=shape;
        }
      }
    }
    function search(first,last,p) {
      const [x,y]=p.at(-1);
      for(let j=last+1;j<dirs.length;j++) {
        if(det(dirs[last],dirs[j])<=0) break;
        const [a,b]=dirs[j];
        if(p.length>=3&&det(dirs[j],dirs[first])>0&&det([a,b],[-x,-y])===0) {
          const z=a?-x/a:-y/b;
          if(Number.isInteger(z)&&z>=1&&z<=max) {
            const n=twiceArea(p)/tileArea;
            if(n>=2&&n<=maxTiles&&Number.isInteger(n)) {
              const name=classify(p,mode);
              if(name) template(p,n,name);
            }
          }
        }
        if(p.length<6) for(let k=1;k<=max;k++) {
          const q=[x+k*a,y+k*b];
          if(q[0]===0&&q[1]===0) continue;
          const candidate=[...p,q];
          if(twiceArea(candidate)<=maxTiles*tileArea) search(first,j,candidate);
        }
      }
    }
    dirs.forEach(([x,y],i)=>{for(let k=1;k<=max;k++) search(i,i,[[0,0],[x*k,y*k]]);});
    return {cells:cells.map(c=>({...c,p:c.p.map(([x,y])=>scaled(x,y))})),shapes,byCell,kinds,mode,maxTiles};
  }
  function newGame(board) {
    const colors=Array(board.cells.length).fill(0), hits=new Set();
    let score=0, placed=0;
    return {colors,hits,get score(){return score},get placed(){return placed},
      place(id,color){
        if(!Number.isInteger(id)||id<0||id>=colors.length||colors[id]||!Number.isInteger(color)||color<1||color>3) return null;
        colors[id]=color; placed++;
        const results=[];
        for(const i of board.byCell[id]) {
          const s=board.shapes[i];
          if(hits.has(i)||!s.ids.every(j=>colors[j])) continue;
          hits.add(i);
          const mono=s.ids.every(j=>colors[j]===color);
          results.push({...s,mono,earned:mono?Math.round(s.base*1.5):s.base});
        }
        results.sort((a,b)=>a.n-b.n||a.kind.localeCompare(b.kind));
        const bonus=combo(results.length), total=results.reduce((sum,s)=>sum+s.earned,bonus);
        score+=total;
        return {results,bonus,total};
      }};
  }
  const lib={catalog,newGame,makeCells,classify,points,combo};
  if(typeof module==='object') module.exports=lib; else root.TrianglePuzzle=lib;
})(globalThis);
