/* Original pixel motifs; not copied game assets. Schematic scenery only. */
(window.NakatetsuScenery=(()=>{'use strict';
  const ns='http://www.w3.org/2000/svg';
  const color={d:'#28453d',g:'#3a7050',G:'#609d58',l:'#91ba60',y:'#f2d575',b:'#87543a',w:'#fff1c9',a:'#549dc3',s:'#245f89',p:'#e27e9f',P:'#f4b2c3',r:'#b94b42',o:'#ebaa58'};
  const art={
    oak:['...gg...','..gllg..','.gGllGg.','gGGlGGGg','.ggggg.','...bb...'],
    pine:['...g...','..gGg..','..gGg..','.gglgg.','.gGlGg.','ggGlGgg','.ggggg.','...b...'],
    blossom:['..pp.P..','.PPpPPp.','pPPPPpPP','.pPPPPP.','..pPpp..','...bb...','...bb...'],
    pear:['.....g..','...gg...','...yy...','..yyyy..','..yyyy..','.yyyyyo.','yyyyyyoo','yyyyyooo','.oooooo.'],
    castle:['....b....','...ddd...','..daaad..','...www...','..ddddd..','.daaawad.','..wddww..','ddddddddd','.wdddwww.','bbbbbbbbb'],
    car:['..........','..rrrrrr..','.rsaaaasr.','rrrrrrrrrr','rorrrrrror','.dddddddd.','..dd..dd..'],
    paper:['..wwwpp.','.wwwwpP.','wwwwpPP.','wwwppPP.','wwpPPPP.','wpPPPPP.','pPPPPP..','.ppPP...'],
    tea:['.gggggg.','glGlGlGg','gGlGlGgg','.gggggg.','..dddd..','...dd...'],
    sauce:['...www...','...bbb...','..bbbbb..','.bbyywbb.','.bywwyob.','.bywwyob.','.bbyyobb.','..bbbbb..'],
    ferry:['....w....','...www...','..wsaww..','wwwwwwwww','.rrwwrrr.','..sssss..','.aaaaaa..'],
    hills:['...GG..g....','..GllGggg...','.GllllGGlG..','GlllGGGGlGG.','GGGGGGgggggg']
  };
  return function backdrop(bg,nodes,edges){
    const gp=document.createElementNS(ns,'g');gp.setAttribute('shape-rendering','crispEdges');gp.setAttribute('aria-hidden','true');gp.setAttribute('pointer-events','none');
    const paths={},segments=edges.map(e=>[nodes[e.a],nodes[e.b]]);
    const all=Object.values(nodes), x0=Math.min(...all.map(n=>n.x)), y0=Math.min(...all.map(n=>n.y));
    const w0=Math.max(...all.map(n=>n.x))-x0, h0=Math.max(...all.map(n=>n.y))-y0;
    const free=(x,y,r)=>segments.every(([a,b])=>{
      const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)>r;
    });
    function sprite(name,x,y,q){
      const s=art[name],w=Math.max(...s.map(row=>row.length)),h=s.length;
      const X=Math.round(x-w*q/2),Y=Math.round(y-h*q/2);
      for(let i=0;i<h;i++){
        const row=s[i];
        for(let j=0;j<row.length;){
          const k=row[j];let n=1;while(row[j+n]===k)n++;
          if(k!=='.'){const width=n*q;paths[k]=(paths[k]||'')+'M'+(X+j*q)+' '+(Y+i*q)+'h'+width+'v'+q+'h-'+width+'Z';}
          j+=n;
        }
      }
    }
    let count=0;
    for(let i=0;i<190&&count<58;i++){
      const x=x0+((i*131%941)/940)*w0,y=y0+((i*97%883)/882)*h0;
      if(!free(x,y,25))continue;
      sprite(y<y0+.33*h0&&i%7===0?'hills':i%3?'pine':'oak',x,y,i%6===0?5:3);count++;
    }
    const icons=[['blossom','sakuramachi',-26,-38],['pear','shinden',32,-33],['blossom','denpark',55,31],['car','mikawaanjo',47,30],['hills','horiu',53,22]];
    for(const [k,id,dx,dy] of icons){
      const n=nodes[id];if(!n)continue;
      for(const [x,y] of [[n.x+dx,n.y+dy],[n.x+dx,n.y-dy],[n.x-dx,n.y+dy],[n.x-dx,n.y-dy],[n.x+63,n.y+37]]){
        if(x>x0-20&&x<x0+w0+20&&y>y0-20&&y<y0+h0+20&&free(x,y,24)){sprite(k,x,y,6);break;}
      }
    }
    for(const [k,d] of Object.entries(paths)){const part=document.createElementNS(ns,'path');part.setAttribute('d',d);part.setAttribute('fill',color[k]);gp.append(part);}
    bg.append(gp);
  };
})());
