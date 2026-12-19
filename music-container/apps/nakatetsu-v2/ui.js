(() => {
  'use strict';
  const $=id=>document.getElementById(id), X='http://www.w3.org/2000/svg';
  const html=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
  const svg=(tag,attrs={})=>{const e=document.createElementNS(X,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const button=(label,fn,cls)=>{const b=html('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;};
  const ruby=(word,reading)=>{if(!reading||reading===word)return document.createTextNode(word);const r=html('ruby',word);r.append(html('rt',reading));return r;};
  const townKana={安城市:'あんじょうし',岡崎市:'おかざきし',碧南市:'へきなんし',刈谷市:'かりやし',豊田市:'とよたし',西尾市:'にしおし',知立市:'ちりゅうし',高浜市:'たかはまし',みよし市:'みよしし',幸田町:'こうたちょう'};
  const regions=Object.fromEntries(Object.entries(townKana).map(([name,kana])=>[name,[name,kana]]));
  const types={property:'物件駅',plus:'プラス駅',card:'カード駅'}, modes={rail:'鉄道',bus:'バス',boat:'船'};
  const agents={asset:'資産重視型',distance:'長距離移動型',regions:'多地域訪問型',income:'高収益物件重視型',cards:'カード活用型',random:'ランダム行動型'};
  const map=window.NakatetsuMap, propertyData=window.NakatetsuProperties;
  let engine;
  try{engine=window.NakatetsuEngine.createEngine(map,propertyData?.byNode??propertyData);}catch(e){$('cpu-start').disabled=true;$('room-host').disabled=true;$('room-join').disabled=true;const msg=html('p','路線図やゲームのデータを読めませんでした。ページを開き直してください。');msg.setAttribute('role','alert');$('setup').append(msg);console.error(e);return;}
  const nodes=Object.fromEntries(map.nodes.map(n=>[n.id,n])), edgeModes=new Map(), marks=new Map();
  const key=(a,b)=>[a,b].sort().join('|');
  const coord=n=>[+n.x,+n.y];
  const dirs={
    up:{symbol:'↑',label:'上',key:'ArrowUp'},right:{symbol:'→',label:'右',key:'ArrowRight'},
    down:{symbol:'↓',label:'下',key:'ArrowDown'},left:{symbol:'←',label:'左',key:'ArrowLeft'}
  };
  const links=new Map(map.nodes.map(n=>[n.id,[]]));
  for(const {a,b} of map.edges){links.get(a).push(b);links.get(b).push(a);}
  function direction(a,b){
    const dx=b.x-a.x,dy=b.y-a.y;
    return Math.abs(dx)>=Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
  }
  function nextStation(from,to){
    let prev=from,here=to;
    const seen=new Set([from]);
    while(!seen.has(here)){
      seen.add(here);
      if(nodes[here].type==='property')return nodes[here];
      const next=links.get(here).filter(x=>x!==prev);
      if(next.length!==1)break;
      prev=here;here=next[0];
    }
    return nodes[to];
  }
  function moveOptions(from,legal){
    const groups={up:[],right:[],down:[],left:[]};
    for(const a of legal)if(a.type==='move')groups[direction(from,nodes[a.to])].push(a);
    return groups;
  }
  const readings=new Map(Object.entries(townKana));
  for(const [word,kana] of Object.values(regions))readings.set(word,kana);
  for(const n of map.nodes)if(n.type==='property'&&n.kana&&n.name!==n.kana)readings.set(n.name,n.kana);
  const placeRe=new RegExp(Array.from(readings.keys()).sort((a,b)=>b.length-a.length).join('|'),'g');
  function withPlaces(e,txt){
    txt=String(txt);
    let i=0;for(const a of txt.matchAll(placeRe)){if(a.index<i)continue;e.append(document.createTextNode(txt.slice(i,a.index)),ruby(a[0],readings.get(a[0])));i=a.index+a[0].length;const follows=txt.slice(i).match(/^（([ぁ-ゖァ-ヺー・ ]+)）/);if(follows&&follows[1]===readings.get(a[0]))i+=follows[0].length;}
    e.append(document.createTextNode(txt.slice(i)));return e;
  }
  function withFact(e,txt){
    let i=0;for(const a of txt.matchAll(/([一-龯々〆ヶヵ]+)（([ぁ-ゖァ-ヺー・ ]+)）/g)){
      withPlaces(e,txt.slice(i,a.index));e.append(ruby(a[1],a[2]));i=a.index+a[0].length;
    }return withPlaces(e,txt.slice(i));
  }
  const mapEl=$('map'), bg=svg('g'), lines=svg('g'), stops=svg('g'), overlay=svg('g');
  const bounds=(ns)=>[Math.min(...ns.map(n=>n.x)),Math.min(...ns.map(n=>n.y)),Math.max(...ns.map(n=>n.x)),Math.max(...ns.map(n=>n.y))];
  const [minX,minY,maxX,maxY]=bounds(map.nodes), spanX=maxX-minX,spanY=maxY-minY;
  let state=null, net=null, timer=0, zoom='follow', inspected=null, waiting=false, networkText='', resultSerial=-1;
  const fx=window.NakatetsuEffects;
  let mascotOrigin=null, chosenDirection=null, reachMode=false, trip=null, camera=null, previewFrame=null, arrivalFrame=null;
  let reachCache=null,catalogMode="all",catalogStation=null;
  // Retain one deterministic legal route for each exact-step destination.
  function destinations(){
    if(!state||state.phase!=='move'||!isMine()||waiting)return new Map();
    if(reachCache?.state===state)return reachCache.values;
    const active=state.players[state.turn], result=new Map(), seen=new Set();
    function walk(at,prev,left,path){
      if(!left){if(!result.has(at))result.set(at,path);return;}
      const token=at+'|'+prev+'|'+left;
      if(seen.has(token))return;seen.add(token);
      const ar=links.get(at), allowReturn=!path.length&&state.step===0;
      for(const to of ar)if(allowReturn||ar.length<=1||to!==prev)walk(to,at,left-1,[...path,to]);
    }
    walk(active.node,active.prev,state.remaining,[]);
    reachCache={state,values:result};
    return result;
  }
  function toggleReach(){
    if(!state||state.phase!=='move'||!isMine()||waiting||trip)return;
    chosenDirection=null;reachMode=!reachMode;previewFrame=null;arrivalFrame=null;render();queue();
  }
  function beginTrip(id){
    if(trip||!reachMode)return;
    const route=destinations().get(id);if(!route?.length)return;
    trip={destination:id,path:route.slice(),pending:null,frame:previewFrame??fitFrame(nodes[state.players[state.turn].node],route)};
    arrivalFrame=null;previewFrame=null;
    reachMode=false;chosenDirection=null;
    render();queue();
  }
  const settings=$('settings-menu');
  $('title-audio').addEventListener('click',()=>settings.showModal());
  $('settings-open').addEventListener('click',()=>settings.showModal());
  $('settings-close').addEventListener('click',()=>settings.close());
  const moneyFormat=$('money-format'),quickRivals=$('quick-rivals');
  try{
    const saved=localStorage.getItem('fox-west.money');
    if(['units','digits','both'].includes(saved))moneyFormat.value=saved;
    quickRivals.checked=localStorage.getItem('fox-west.quickRivals')!=='off';
  }catch{}
  function amount(y,sign=''){
    const el=html('span',null,'money'+(moneyFormat.value==='both'?'':' single'));
    if(moneyFormat.value!=='digits')el.append(html('span',sign+engine.formatYen(y,'units'),'caption'));
    if(moneyFormat.value!=='units'&&(moneyFormat.value==='digits'||y!==0))el.append(html('span',sign+engine.formatYen(y,'digits'),'figures'));
    return el;
  }
  moneyFormat.addEventListener('change',()=>{try{localStorage.setItem('fox-west.money',moneyFormat.value);}catch{}
    resultSerial=-1;render();});
  quickRivals.addEventListener('change',()=>{try{localStorage.setItem('fox-west.quickRivals',quickRivals.checked?'on':'off');}catch{}});
  function moneyLine(label,value,sign=''){
    const line=html('div',null,'money-line');line.append(html('span',label),amount(value,sign));return line;
  }
  function named(n){return ruby(n.name,n.kana||n.reading||n.name);}
  function mapName(n,cl='maptext',size=14,yshift=-13){
    const t=svg('text',{x:n.x,y:n.y+yshift,class:cl,'font-size':size,'aria-hidden':'true'});
    const kana=n.kana||n.reading;if(kana&&kana!==n.name){const a=svg('tspan',{x:n.x,dy:-Math.round(size*.97),class:'reading'});a.textContent=kana;t.append(a);const b=svg('tspan',{x:n.x,dy:Math.round(size*.97)});b.textContent=n.name;t.append(b);}else t.textContent=n.name;
    return t;
  }
  function polygon(points,fill){return svg('polygon',{points,fill,'shape-rendering':'crispEdges'});}
  function tileShape(n,large=false){
    const fill={property:'#ffe08b',plus:'#95cbf1',card:'#bc9fe1'}[n.type]||'#f0eed1';
    const common={fill,stroke:'#284646','stroke-width':large?1.6:(n.type==='property'?2.5:1.4),class:large?'reach-shape':'mapmark'};
    return n.type==='property'?svg('rect',{x:-9,y:-9,width:18,height:18,rx:2.5,...common}):n.type==='card'?svg('path',{d:'M 0 -8 L 8 0 L 0 8 L -8 0 Z',...common}):svg('circle',{r:6,...common});
  }
  function baseMap(){
    const [w,h]=[spanX+160,spanY+160];
    bg.append(svg('rect',{x:minX-80,y:minY-80,width:w,height:h,fill:'#bcd8a8'}));
    const xy=(x,y)=>[Math.round(minX+spanX*x),Math.round(minY+spanY*y)].join(',');
    // An original schematic shore and terraced hills. They are backdrop, not a navigational map.
    const coast=[[minX-100,900],[135,900],[135,925],[255,925],[255,934],[300,934],[300,965],[475,965],[475,1016],[622,1016],[622,1033],[850,1033],[850,1011],[950,1011],[950,1038],[minX+spanX+130,1038],[minX+spanX+130,maxY+130],[minX-100,maxY+130]];
    bg.append(polygon(coast.map(t=>t.join(',')).join(' '),'#acd5e0'));
    const island=nodes.sakushima;
    if(island){const {x,y}=island;bg.append(polygon([[x-26,y-10],[x-17,y-10],[x-17,y-16],[x+15,y-16],[x+15,y-10],[x+30,y-10],[x+30,y+8],[x+15,y+8],[x+15,y+13],[x-17,y+13],[x-17,y+8],[x-26,y+8]].map(t=>t.join(',')).join(' '),'#c4dbac'));}
    bg.append(polygon([[-.14,-.15],[1.15,-.15],[1.15,.44],[.91,.44],[.91,.29],[.73,.29],[.73,.21],[.58,.21],[.58,.16],[.41,.16],[.41,.10],[.25,.10],[.25,.03],[-.14,.03]].map(([x,y])=>xy(x,y)).join(' '),'#a7c794'));
    for(let i=0;i<65;i++){
      const x=minX+(i*73%101)/100*spanX,y=minY+(i*43%80)/100*spanY;
      const s=i%3===0?13:8;
      bg.append(polygon([[x,y],[x+s,y],[x+s,y+5],[x+s+4,y+5],[x+s+4,y+10],[x-4,y+10],[x-4,y+5],[x,y+5]].map(t=>t.join(',')).join(' '),i%5===0?'#afca87':'#a8c792'));
    }
    window.NakatetsuScenery?.(bg,nodes,map.edges);
    for(const e of map.edges){
      const n=nodes[e.a],m=nodes[e.b];if(!n||!m)continue;
      edgeModes.set(key(e.a,e.b),e.mode);
      const [x1,y1]=coord(n),[x2,y2]=coord(m);
      const a={x1,y1,x2,y2,'stroke-linecap':'round'};
      if(e.mode==='rail'){
        lines.append(svg('line',{...a,stroke:'#283e43','stroke-width':6}),svg('line',{...a,stroke:'#f2e5b1','stroke-width':2}));
      }else{
        const boat=e.mode==='boat';
        lines.append(svg('line',{...a,stroke:boat?'#17678a':'#9b4b20','stroke-width':boat?5:4,'stroke-dasharray':boat?'2 9':'8 5'}));
      }
    }
    for(const n of map.nodes){
      const g=svg('g',{transform:`translate(${n.x} ${n.y})`});
      const glyph=tileShape(n);
      const title=svg('title');title.textContent=n.name+(n.kana&&n.kana!==n.name?'（'+n.kana+'）':'');g.append(glyph,title);
      if(n.type==='property'){
        const click=svg('circle',{r:21,fill:'transparent',class:'clickmark','data-tile':n.id,'aria-hidden':'true'});
        click.addEventListener('click',()=>tileTap(n.id));g.append(click);
      }
      stops.append(g);marks.set(n.id,g);
    }
    mapEl.append(bg,lines,stops,overlay);
  }
  function tileTap(id){
    if(!state||trip)return;
    if(reachMode){beginTrip(id);return;}
    const legal=engine.legal(state), act=legal.find(a=>a.type==='move'&&a.to===id);
    if(isMine()&&act){run(act);return;}
    inspected=id;render();
  }
  const isMine=()=>!!state&&(net?state.turn===net.seat:state.turn===0);
  function makeFrame(anchor,cx,cy,w,h){
    return {anchor,view:[cx-w/2,cy-h/2,w,h],bounds:[cx-w/2,cy-h/2,cx+w/2,cy+h/2]};
  }
  function nearFrame(p){
    return makeFrame(p,p.x+18,p.y+12,Math.min(spanX+150,Math.max(480,spanX*.40)),
      Math.min(spanY+145,Math.max(352,spanY*.42)));
  }
  function fitFrame(p,ids){
    const [l,t,r,b]=bounds([p,...ids.map(id=>nodes[id])]);
    return makeFrame(p,(l+r)/2,(t+b)/2,Math.max(520,r-l+145),Math.max(380,b-t+125));
  }
  function setCamera(){
    const p=nodes[state?.players[state.turn]?.node??engine.start];
    if(!camera)camera=nearFrame(p);
    let display;
    if(zoom==='all'){
      display=makeFrame(camera.anchor,(minX+maxX)/2,(minY+maxY)/2,spanX+150,spanY+145);
    }else{
      if(reachMode&&!previewFrame){
        previewFrame=fitFrame(p,[...new Set(Array.from(destinations().values()).flat())]);
      }
      display=trip?.frame||arrivalFrame||(reachMode?previewFrame:null)||camera;
    }
    const viewBox=display.view.join(' ');
    if(mapEl.getAttribute('viewBox')!==viewBox)mapEl.setAttribute('viewBox',viewBox);
    $('zoom-all').setAttribute('aria-pressed',String(zoom==='all'));$('zoom-player').setAttribute('aria-pressed',String(zoom==='follow'));
    return {...display};
  }
  function mascotPosition(player,i){
    const n=nodes[player.node];
    // Each player's offset is constant, even when sharing a spot.
    return [n.x+([-15,15,0][i]||0),n.y+(i===2?-18:20)];
  }
  function drawMap(legal){
    const displayed=setCamera(),win=displayed.bounds, p=nodes[state.players[state.turn].node], g=svg('g');
    const can=new Set(isMine()&&!waiting&&!reachMode&&!trip?legal.filter(a=>a.type==='move').map(a=>a.to):[]);
    const anchor=displayed.anchor??p;
    const important=[anchor.id];if(inspected)important.push(inspected);
    for(const id of ['sakuramachi','anjo','mikawaanjo','shinanjo','shinden','sakurai','denpark','minamianjo']){
      const n=nodes[id];if(n&&n.x>win[0]+22&&n.x<win[2]-32&&n.y>win[1]+30&&n.y<win[3]-18&&!important.includes(id))important.push(id);
    }
    const selection=[];
    const candidates=map.nodes.filter(n=>n.type==='property'&&n.x>win[0]+14&&n.x<win[2]-14&&n.y>win[1]+26&&n.y<win[3]-12).sort((a,b)=>Math.hypot(a.x-anchor.x,a.y-anchor.y)-Math.hypot(b.x-anchor.x,b.y-anchor.y));
    for(const id of important){const n=nodes[id];if(n&&!selection.includes(n))selection.push(n);}
    for(const n of candidates){if(selection.length>=(zoom==='follow'?13:22))break;if(selection.every(m=>Math.abs(n.x-m.x)>92||Math.abs(n.y-m.y)>34))selection.push(n);}
    // Generic card/plus labels overlap the route markers at dense junctions.
    for(const n of selection)if(n.type==='property')g.append(mapName(n));
    const routes=moveOptions(p,legal);
    for(const [dir,acts] of Object.entries(routes)){
      for(const [idx,a] of acts.entries()){
        const n=nodes[a.to];if(!can.has(n.id))continue;
        const dx=n.x-p.x,dy=n.y-p.y,dist=Math.hypot(dx,dy);
        if(!dist)continue;
        const group=svg('g',{'class':'move-route'+(chosenDirection&&chosenDirection!==dir?' subdued':''),'data-route':a.to,'data-direction':dir,'aria-hidden':'true'});
        const l={x1:p.x,y1:p.y,x2:n.x,y2:n.y};
        group.append(svg('line',{...l,class:'move-outline'}),svg('line',{...l,class:'move-ray'}));
        const angle=Math.atan2(dy,dx)*180/Math.PI;
        const af=Math.min(.75,35/dist),ax=p.x+af*dx,ay=p.y+af*dy;
        group.append(svg('path',{d:'M -8 -8 L 2 0 L -8 8 M 0 -8 L 10 0 L 0 8',class:'move-arrow',transform:`translate(${ax} ${ay}) rotate(${angle})`}));
        group.append(svg('circle',{cx:n.x,cy:n.y,r:acts.length>1?10:8,class:'move-dot'}));
        if(acts.length>1){
          const t=svg('text',{x:n.x,y:n.y+4,class:'move-number'});t.textContent=idx+1;group.append(t);
        }
        g.append(group);
      }
    }
    for(const id of can){
      const n=nodes[id],hit=svg('circle',{cx:n.x,cy:n.y,r:21,fill:'transparent',class:'clickmark','aria-hidden':'true'});
      hit.addEventListener('click',()=>tileTap(id));g.append(hit);
    }
    state.players.forEach((player,i)=>{
      const [x,y]=mascotPosition(player,i);
      const t=svg('g',{transform:`translate(${x} ${y})`,'aria-hidden':'true','pointer-events':'none',class:'mascot','data-player':i});
      const shape=svg('g',{class:'mascot-motion'}), fur=['#82c8e0','#ef9552','#a5d39e'][i], scarf=['#155d84','#a6401d','#2a613b'][i], outline='#243830';
      const inner=svg('g',{transform:'scale(1.12)'});
      const feet=[-6,6].map(cx=>svg('ellipse',{cx,cy:13,rx:4.3,ry:3.1,fill:outline,class:'mascot-foot'}));
      const body=svg('g',{class:'mascot-body'});
      body.append(svg('path',{d:'M 7 5 Q 14 0 20 2 Q 19 11 9 11 Z',fill:fur,stroke:outline,'stroke-width':1.3}));
      body.append(svg('path',{d:'M 15 2 Q 17 1 20 2 Q 20 5 18 7 L 15 6 Z',fill:'#fff2d4'}));
      body.append(svg('ellipse',{cx:0,cy:8,rx:9,ry:7,fill:fur,stroke:outline,'stroke-width':1.3}));
      body.append(svg('path',{d:'M -11 -4 L -10 -18 L -3 -13 Q 0 -14 3 -13 L 10 -18 L 11 -4 Q 10 4 0 5 Q -10 4 -11 -4Z',fill:fur,stroke:outline,'stroke-width':1.5,'stroke-linejoin':'round'}));
      body.append(svg('path',{d:'M -8 -4 Q -4 -4 0 1 Q 4 -4 8 -4 Q 7 2 0 4 Q -7 2 -8 -4Z',fill:'#fff2d4'}));
      body.append(svg('path',{d:'M -7 -13 L -6 -9 L -4 -10Z M 7 -13 L 6 -9 L 4 -10Z',fill:'#fff2d4'}));
      body.append(svg('circle',{cx:-4.3,cy:-5,r:1.25,fill:outline}),svg('circle',{cx:4.3,cy:-5,r:1.25,fill:outline}),svg('circle',{cx:0,cy:0,r:1.45,fill:outline}));
      body.append(svg('circle',{cx:0,cy:8.5,r:5.5,fill:scarf,stroke:'#fff6e0','stroke-width':.7}));
      const num=svg('text',{x:0,y:11.5,class:'mascot-id'});num.textContent=i+1;body.append(num);
      inner.append(...feet,body);shape.append(inner);t.append(shape);g.append(t);
      const old=mascotOrigin?.[i];if(old&&(!quickRivals.checked||i===(net?.seat??0)))fx?.animateMascot(shape,body,feet,old[0]-x,old[1]-y);
    });
    if(reachMode){
      for(const [id] of destinations()){
        const n=nodes[id],target=svg('g',{class:'reach-target','data-destination':id,'data-tile-type':n.type,transform:`translate(${n.x} ${n.y})`});
        const tip=svg('title');tip.textContent=n.name+'（'+types[n.type]+'）へ進む';
        const shape=svg('g',{class:'reach-face',transform:'scale(2.4)'});
        shape.append(tileShape(n,true));
        const icon={plus:'M -3 0 H 3 M 0 -3 V 3',card:'M -2.7 -2.3 H 2.7 V 2.3 H -2.7 Z M -1 0 H 1',property:'M -4 4 V -1 L 0 -4 L 4 -1 V 4 M -5 4 H 5 M -1.4 4 V 1 H 1.4 V 4'}[n.type];
        if(icon)shape.append(svg('path',{d:icon,class:'reach-type-icon'}));
        target.append(tip,svg('circle',{r:n.type==='property'?22:17,class:'reach-hit'}),shape);
        target.addEventListener('click',()=>beginTrip(id));g.append(target);
      }
    }
    mascotOrigin=null;
    overlay.replaceChildren(g);
  }
  function flag(text){const div=html('div',text,'quiet');return div;}
  function propertyCards(node,legal,where,readonly=false,showFacts=true,shopView=false){
    const list=engine.byNode[node.id]||[], wrap=html('div',null,'property-list'), own=engine.view(state).owned;
    if(!list.length)return;
    const buy=new Set(legal.filter(x=>x.type==='buy').map(x=>x.id));
    for(const p of list){
      const item=html('article',null,'property'), name=html('strong');name.append(ruby(p.name,p.kana||p.reading));item.append(name);
      const row=html('div',null,'value-row');row.append(amount(p.price),html('span','収益率 '+p.rate+'%'));item.append(row);
      const cash=state.players[net?.seat??0].cash;
      if(shopView){
        const bill=html('div',null,'shop-bill');
        bill.append(moneyLine('年間の収益見込み',p.income,'＋'));
        if(!Object.prototype.hasOwnProperty.call(own,p.id)){
          if(cash>=p.price)bill.append(moneyLine('買ったあとの所持金',cash-p.price));
          else bill.append(moneyLine('足りない金額',p.price-cash));
        }
        item.append(bill);
      }
      if(showFacts&&(p.fact||p.description))item.append(withFact(html('p'),p.fact||p.description));
      const u=p.url||p.sourceUrl||p.sourceURL||(typeof p.source==='string'?p.source:p.source?.url);
      if(showFacts&&typeof u==='string'&&/^https:\/\//i.test(u)){const a=html('a','地域の資料 ↗');a.href=u;a.target='_blank';a.rel='noopener noreferrer';if(p.sourceTitle)a.title=p.sourceTitle;item.append(a);}
      if(Object.prototype.hasOwnProperty.call(own,p.id))item.append(flag(own[p.id]===(net?.seat??0)?'あなたが取得ずみ':'相手が取得ずみ'));
      else if(readonly)item.append(flag(cash>=p.price?'まだ買えます':'未取得・持ち金が足りません'));
      else if(!readonly) {
        const b=button(p.cultural||p.kind==='culture'||p.kind==='public'?'支援する':'買う',()=>run({type:'buy',id:p.id}),'full');
        b.dataset.property=p.id;
        b.disabled=!isMine()||!buy.has(p.id)||waiting;
        if(!buy.has(p.id)&&isMine()&&p.price>state.players[state.turn].cash)b.title='持ち金が足りません';
        item.append(b);
      }
      wrap.append(item);
    }where.append(wrap);
  }
  const rollDialog=$('roll-dialog'), rollStop=$('roll-stop'), rollFace=$('roll-center-face');
  const rollSeq=[4,11,2,9,6,12,8,3,10,5,7,1];
  const rollReduced=matchMedia('(prefers-reduced-motion: reduce)');
  const rollLabel=$('roll-label');
  let pendingRoll=null,rollFrame=0,rollHold=0,rollLocked=false;
  function closeRoll(){
    pendingRoll=null;cancelAnimationFrame(rollFrame);rollFrame=0;
    clearTimeout(rollHold);rollHold=0;rollLocked=false;
    rollStop.removeAttribute('aria-disabled');rollFace.classList.remove('still');
    rollLabel.textContent='タップで止める';
    if(rollDialog.open)rollDialog.close();
  }
  function startRoll(){
    if(!isMine()||waiting||state.phase!=='roll'||pendingRoll!==null)return;
    pendingRoll=state.serial;
    const start=performance.now();rollFace.textContent=rollReduced.matches?'✦':String(rollSeq[0]);
    rollDialog.showModal();rollStop.focus({preventScroll:true});fx?.beginRoll();
    function spin(now){
      if(pendingRoll===null||rollLocked)return;
      rollFace.textContent=rollReduced.matches?'✦':String(rollSeq[Math.floor((now-start)/73)%rollSeq.length]);
      rollFrame=requestAnimationFrame(spin);
    }
    rollFrame=requestAnimationFrame(spin);
  }
  rollDialog.addEventListener('cancel',e=>e.preventDefault());
  rollStop.addEventListener('keydown',e=>{if(e.repeat)e.preventDefault();});
  rollStop.addEventListener('click',()=>{
    const serial=pendingRoll;
    if(serial===null||rollLocked||!isMine()||waiting||state.phase!=='roll'||state.serial!==serial)return;
    rollLocked=true;cancelAnimationFrame(rollFrame);rollFrame=0;
    rollStop.setAttribute('aria-disabled','true');rollFace.classList.add('still');
    rollFace.textContent='…';rollLabel.textContent='出目を確認中';
    if(!run({type:'roll'})){closeRoll();$('actions').querySelector('button')?.focus({preventScroll:true});}
  });
  function showRollResult(next){
    rollFace.textContent=String(next.die);rollLabel.textContent='出た目：'+next.die;
    fx?.playResult();
    rollHold=setTimeout(()=>{
      closeRoll();if(state)fx?.update(null,state);
      $('map-dpad').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
    },1000);
  }
  const catalog=$('catalog');
  function drawCatalog(){
    if(!catalog.open||!state)return;
    const reach=trip?new Map():destinations();
    const all=map.nodes.filter(n=>n.type==='property'), reachable=all.filter(n=>reach.has(n.id)), able=state.phase==='move'&&isMine()&&!waiting&&!trip;
    const choices=catalogMode==='reachable'?reachable:all;
    const select=$('catalog-station'), body=$('catalog-body');
    $('catalog-reachable').disabled=!able;
    $('catalog-reachable').textContent='行ける物件駅'+(able?'（'+reachable.length+'）':'');
    $('catalog-reachable').setAttribute('aria-pressed',String(catalogMode==='reachable'));
    $('catalog-all').setAttribute('aria-pressed',String(catalogMode==='all'));
    if(!choices.some(n=>n.id===catalogStation))catalogStation=choices.find(n=>n.id===state.players[net?.seat??0].node)?.id??choices[0]?.id??null;
    select.disabled=!choices.length;
    select.replaceChildren();
    for(const [key,[label]] of Object.entries(regions)){
      const list=choices.filter(n=>n.municipality===key);if(!list.length)continue;
      const group=html('optgroup');group.label=label;
      for(const n of list){const o=html('option',n.name);o.value=n.id;group.append(o);}select.append(group);
    }
    if(catalogStation)select.value=catalogStation;
    body.replaceChildren();
    if(!catalogStation){body.append(html('p',able?'この目で止まれる物件駅はありません。':'自分の番でサイコロを振ると、行ける物件駅を見られます。'));return;}
    const station=nodes[catalogStation],heading=html('h3');heading.append(named(station));body.append(heading);
    if(able&&reach.has(station.id)){
      body.append(button('ここへ進む',()=>{catalog.close();reachMode=true;beginTrip(station.id);},'primary full'));
    }
    const info=engine.byNode[station.id]?.[0];
    if(info?.fact){
      const note=withFact(html('p',null,'catalog-local'),info.fact);
      if(/^https:\/\//i.test(info.url||'')){
        const a=html('a','地域の資料 ↗');a.href=info.url;a.target='_blank';a.rel='noopener noreferrer';note.append(document.createTextNode(' '),a);
      }
      body.append(note);
    }
    propertyCards(station,[],body,true,false);
  }
  $('catalog-open').addEventListener('click',()=>{
    if(!state||trip)return;
    catalogMode=(state.phase==='move'&&isMine()&&Array.from(destinations().keys()).some(id=>nodes[id].type==='property'))?'reachable':'all';
    catalogStation=state.players[net?.seat??0].node;
    catalog.showModal();drawCatalog();queue();
  });
  $('catalog-close').addEventListener('click',()=>catalog.close());
  $('catalog-all').addEventListener('click',()=>{catalogMode='all';drawCatalog();});
  $('catalog-reachable').addEventListener('click',()=>{catalogMode='reachable';drawCatalog();});
  $('catalog-station').addEventListener('change',e=>{catalogStation=e.target.value;drawCatalog();});
  catalog.addEventListener('close',queue);
  const shop=$('shop');let purchase=null,purchaseSerial=-1,receiptDrawn=-1;
  function renderShop(current,legal){
    if(!shop.open)return;
    if(!isMine()||state.phase!=='settle'||current.type!=='property'){shop.close();return;}
    const list=$('shop-list'),scroll=list.scrollTop,focused=document.activeElement?.dataset?.property;
    $('shop-title').replaceChildren(named(current));
    const p=engine.view(state).standings[state.turn];
    $('shop-cash').replaceChildren(moneyLine('いまの所持金',p.cash),moneyLine('いまの総資産',p.wealth));
    const box=$('purchase-result');box.hidden=!purchase;
    if(purchase){
      const x=purchase,head=html('h3');head.append(ruby(x.name,x.kana||x.reading),document.createTextNode(' を取得！'));
      box.replaceChildren(head,moneyLine('所持金',x.price,'−'),moneyLine('物件資産',x.price,'＋'),moneyLine('購入直後の総資産',0,'±'),moneyLine('年間の収益見込み',x.income,'＋'));
    }
    list.replaceChildren();propertyCards(current,legal,list,false,true,true);list.scrollTop=scroll;
    if(purchase&&purchaseSerial!==receiptDrawn){shop.scrollTop=0;receiptDrawn=purchaseSerial;}
    $('shop-done').disabled=waiting;
    if(focused)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.property===focused&&!b.disabled)?.focus({preventScroll:true});
  }
  function showShop(){
    if(!isMine()||state.phase!=='settle'||nodes[state.players[state.turn].node].type!=='property'||shop.open)return;
    if(catalog.open)catalog.close();shop.showModal();renderShop(nodes[state.players[state.turn].node],engine.legal(state));
  }
  $('shop-back').addEventListener('click',()=>shop.close());
  $('shop-done').addEventListener('click',()=>run({type:'end'}));
  function endPanel(){
    const r=$('result');if(resultSerial===state.serial&&!r.hidden)return;
    resultSerial=state.serial;r.replaceChildren();const v=engine.view(state);
    r.append(html('h2','3月の決算'),html('p','1位：'+v.rankings.filter(z=>z.rank===1).map(z=>z.name).join('・')));
    const cards=html('div',null,'rankcards');
    for(const z of v.rankings){
      const card=html('section');card.append(html('h3',z.rank+'位 '+z.name),moneyLine('決算で増えた総資産',z.annualIncome,'＋'));const dl=html('dl');
      for(const [name,value] of [['総合点',z.score+'点'],['総資産',amount(z.wealth)],['年間収益',amount(z.annualIncome)],['桜町から最も遠い場所',z.maxDistance+'マス'],['訪問した物件駅',z.stationCount+'駅'],['訪問した市町',z.townCount+'市町']]){
        const dd=html('dd');dd.append(value);dl.append(withPlaces(html('dt'),name),dd);
      }card.append(dl);cards.append(card);
    }r.append(cards,html('p','総合点には、資産・収益と、遠さ・訪問駅数・市町数を合わせます。同点の場合は総資産で比べます。','quiet'));r.hidden=false;
  }
  function render(){
    if(!state)return;
    let legal;try{legal=engine.legal(state);}catch(e){$('turn-label').textContent='試合の状態を読めませんでした。';return;}
    const v=engine.view(state), active=state.players[state.turn], current=nodes[active.node];
    const traveled=new Set(state.players[net?.seat??0].towns);
    $('region-passport').replaceChildren(html('strong','あなたの旅：'),...Object.entries(regions).map(([r,reading])=>{
      const visited=traveled.has(r), pill=html('span',null,visited?'visited':'unvisited');
      pill.append(document.createTextNode(visited?'✓ ':'○ '),ruby(...reading));
      pill.setAttribute('aria-label',reading[0]+(visited?'：訪問済み':'：まだ'));
      return pill;
    }));
    $('month').textContent=v.month+'月';$('progress').textContent=(state.round+1)+' / 12 か月';
    $('players').replaceChildren(...state.players.map((p,i)=>{
      const c=html('div',null,'player');c.dataset.current=String(state.turn===i&&state.phase!=='end');
      c.dataset.seat=String(i);
      const name=html('div',null,'name'),at=html('div',null,'player-place');
      const rank=v.rankings.find(z=>z.player===i).rank;name.append(html('span',String(i+1),'train-label'),document.createTextNode(p.name+' ｜ '+rank+'位'));
      at.append(named(nodes[p.node]));
      c.append(name,at,moneyLine('所持金',p.cash),moneyLine('総資産',v.standings[i].wealth));return c;
    }));
    const can=isMine()&&!waiting, stage=$('actions'), station=$('station-info'), dock=$('map-dpad'), branch=$('map-branch');
    stage.replaceChildren();station.replaceChildren();dock.replaceChildren();dock.hidden=true;branch.replaceChildren();branch.hidden=true;
    if(current){
      const line=html('strong');line.append(named(current));station.append(line);
      if(regions[current.municipality])station.append(document.createTextNode(' ｜ '),ruby(...regions[current.municipality]),document.createTextNode(' ｜ '+types[current.type]));
    }
    const lbl=$('turn-label');lbl.textContent=state.phase==='end'?'1年間の旅が終わりました。':active.name+'の番'+(state.phase==='move'?' ｜ 残り '+state.remaining+' マス':'');
    drawMap(legal);
    $('catalog-open').disabled=!!trip;
    if(catalog.open)drawCatalog();
    $('log').replaceChildren(...state.log.slice(0,8).map(e=>{
      const raw=typeof e==='string'?e:e.text, quantity=e?.prize||e?.price;
      if(!quantity)return withPlaces(html('li'),raw);
      const notation=engine.formatYen(quantity,'units'),i=raw.indexOf(notation);
      if(i<0)return withPlaces(html('li'),raw);
      const li=withPlaces(html('li'),raw.slice(0,i));li.append(amount(quantity));return withPlaces(li,raw.slice(i+notation.length));
    }));
    const earnings=$('earnings'),last=state.last;
    earnings.hidden=!(state.phase==='settle'&&last?.type==='arrive'&&last.prize);
    if(!earnings.hidden)earnings.replaceChildren(html('strong','プラス駅の収入'),amount(last.prize,'＋'),moneyLine('現在の所持金',active.cash));
    if(shop.open)renderShop(current,legal);
    if(state.phase==='end'){endPanel();return;}$('result').hidden=true;
    if(!isMine())stage.append(flag(net?'相手の操作を待っています。':'コンピュータが進んでいます。'));
    if(state.phase==='roll'&&can)stage.append(button('12面サイコロをふる',startRoll,'primary full'));
    if(state.phase==='move'&&trip){
      const text=html('p',null,'trip-state');text.append(named(nodes[trip.destination]),document.createTextNode('へ移動中…'));stage.append(text);
    }
    if(state.phase==='move'&&can&&!trip){
      const m=button(reachMode?'十字キーにもどる':'行けるマスを見る',toggleReach,'full reach-toggle');
      m.setAttribute('aria-pressed',String(reachMode));stage.append(m);
      if(reachMode){
        const spots=destinations();
        stage.append(html('p','あと '+state.remaining+' マスで止まれる場所：'+spots.size+' か所。大きくなったマスをタップ。','reach-help'));
        const fallback=html('details',null,'reach-list');fallback.append(html('summary','行けるマスを一覧で見る'));
        const grid=html('div',null,'path-buttons');
        for(const [id] of spots){
          const n=nodes[id],b=button(null,()=>beginTrip(id));b.dataset.destination=id;
          b.append(named(n),html('small',types[n.type]));
          if(n.type!=='property'){
            const dir=dirs[direction(current,n)];b.append(html('small',dir.symbol+' '+dir.label+' ｜ '+id.replace(/^m/,'マス ')));
          }
          grid.append(b);
        }
        fallback.append(grid);stage.append(fallback);
      }else{
      const groups=moveOptions(current,legal);
      const actionCount=Object.values(groups).flat().length;
      const ctl=html('section',null,'move-control');
      ctl.append(html('strong','進める方向'));
      const tip=html('p',actionCount===1&&!net&&state.step>0&&legal.length===1?'一本道は自動で進みます。':'黄色の矢印をタップ。地図上の矢印の先もタップできます。','move-tip');
      ctl.append(tip);
      const pad=html('div',null,'direction-pad');pad.setAttribute('role','group');pad.setAttribute('aria-label','進む方向の十字キー');
      const core=html('span','進む','direction-core');core.setAttribute('aria-hidden','true');
      function choose(dir,focus=false){
        const choices=groups[dir];if(!choices?.length)return false;
        if(choices.length===1){run(choices[0]);if(focus)restoreDirectionFocus(dir);return true;}
        chosenDirection=chosenDirection===dir?null:dir;
        render();
        if(focus&&chosenDirection)document.querySelector('#branch-choices button')?.focus();
        else if(focus)restoreDirectionFocus(dir);
        return true;
      }
      for(const [dir,info] of Object.entries(dirs)){
        const choices=groups[dir],k=button(null,e=>choose(dir,e.detail===0),'direction-key');
        k.dataset.direction=dir;k.disabled=!choices.length;
        k.setAttribute('aria-label',info.label+'へ進む'+(choices.length>1?'（'+choices.length+'本）':''));
        k.append(html('span',info.symbol,'direction-symbol'));
        if(choices.length>1){
          k.append(html('span',String(choices.length),'direction-count'));
          k.setAttribute('aria-expanded',String(chosenDirection===dir));
        }
        pad.append(k);
      }
      dock.append(pad);dock.hidden=false;pad.append(core);stage.append(ctl);
      if(chosenDirection&&groups[chosenDirection]?.length>1){
        const info=dirs[chosenDirection],list=html('div',null,'path-buttons');list.id='branch-choices';
        list.setAttribute('role','group');list.setAttribute('aria-label',info.label+'に進む道を選ぶ');
        branch.append(html('p',info.symbol+' '+info.label+'に進む道をえらぼう。','branch-title'),list);branch.hidden=false;
        for(const [j,a] of groups[chosenDirection].entries()){
          const n=nodes[a.to],goal=nextStation(current.id,n.id),b=button(null,e=>{const f=e.detail===0;run(a);if(f)restoreDirectionFocus();});
          b.append(html('span',String(j+1),'branch-no'),named(goal));
          const mode=modes[edgeModes.get(key(current.id,n.id))]||'移動';
          b.append(html('small',mode+' ｜ 次のマス：'+types[n.type]));
          list.append(b);
        }
      }
      }
      for(const a of legal.filter(x=>x.type==='card'))stage.append(button('カード：'+engine.cards[a.id].name,()=>run(a),'full next'));
    }
    if(state.phase==='settle'){
      if(state.last?.type==='arrive'&&state.last.card)stage.append(html('p','カード「'+engine.cards[state.last.card]?.name+'」を手に入れました。'));
      if(isMine()){const b=button('手番を終える',()=>run({type:'end'}),'primary full');b.disabled=!can;stage.append(b);}
      if(isMine()&&current?.type==='property')stage.append(button('物件購入をひらく',showShop,'full'));
    }
    if(inspected&&inspected!==current?.id){
      const n=nodes[inspected];if(n){
        const box=html('details');box.open=true;
        const s=html('summary');s.append(named(n),document.createTextNode(' の学習情報'));box.append(s);
        box.append(button('閉じる',()=>{inspected=null;render();}));
        if(n.type==='property')propertyCards(n,[],box,true);
        stage.append(box);
      }
    }
  }
  function restoreDirectionFocus(dir){
    const pad=document.querySelector('.direction-pad');
    (pad?.querySelector(`button[data-direction="${dir}"]:not(:disabled)`)||pad?.querySelector('button:not(:disabled)')||document.querySelector('#actions button:not(:disabled)'))?.focus({preventScroll:true});
  }
  function directFromKeyboard(e){
    const dir=Object.keys(dirs).find(k=>dirs[k].key===e.key);
    if(!dir||e.altKey||e.ctrlKey||e.metaKey||e.repeat||!e.target.closest('.direction-pad,.move-control,.map-branch'))return;
    const btn=document.querySelector(`.direction-pad button[data-direction="${dir}"]:not(:disabled)`);
    if(!btn)return;e.preventDefault();btn.click();
  }
  $('actions').addEventListener('keydown',directFromKeyboard);
  $('map-dpad').addEventListener('keydown',directFromKeyboard);
  $('map-branch').addEventListener('keydown',directFromKeyboard);
  function queue(){
    clearTimeout(timer);
    if(!state||state.phase==='end'||waiting)return;
    if(trip){
      if(trip.pending||!isMine())return;
      const serial=state.serial;
      timer=setTimeout(()=>{
        if(!trip||state?.serial!==serial||waiting)return;
        const to=trip.path[0], a=engine.legal(state).find(x=>x.type==='move'&&x.to===to);
        trip.pending=to;
        if(!a||!run(a)){trip=null;reachMode=true;render();queue();}
      },(state.last?.type==='roll'?(fx?.rollDelay()??0):0)+(fx?.delay(235)??235));
      return;
    }
    if(reachMode||(catalog.open&&isMine()))return;
    if(!net&&state.turn===1){
      const serial=state.serial;
      timer=setTimeout(()=>{if(state?.serial===serial&&!net){const a=engine.cpu(state,$('cpu-strategy').value);if(a)run(a,true);}},state.last?.type==='roll'?(fx?.rollDelay()??0)+(fx?.delay(140)??140):state.phase==='move'?(fx?.delay(180)??180):(fx?.delay(480)??480));return;
    }
    if(!net&&isMine()&&state.phase==='move'&&state.step>0){
      const legal=engine.legal(state);
      if(legal.length===1&&legal[0].type==='move'){
        const serial=state.serial;
        timer=setTimeout(()=>{if(state?.serial===serial&&!net)run(legal[0]);},(state.last?.type==='roll'?(fx?.rollDelay()??0):0)+(fx?.delay(225)??225));
      }
    }
  }
  function run(action,cpu=false){
    if(!state||waiting||(!cpu&&!isMine())||(cpu&&net))return false;
    if(net){
      const at=state.serial;
      const accepted=net.sendAction(action);
      if(accepted&&state.serial===at){waiting=true;render();}return accepted;
    }
    try{setState(engine.apply(state,action));return true;}catch(e){console.warn(e.message);return false;}
  }
  function setState(next){
    if(!next||typeof next!=='object')return false;
    if(pendingRoll!==null){
      if(!rollHold&&rollLocked&&next.serial===pendingRoll+1&&next.last?.type==='roll'&&Number.isInteger(next.die))showRollResult(next);
      else if((rollHold&&next.serial!==pendingRoll+1)||(!rollHold&&(next.serial!==pendingRoll||next.phase!=='roll')))closeRoll();
    }
    if(next.phase==='end'&&state?.phase!=='end')requestAnimationFrame(()=>$('result').scrollIntoView({block:'nearest'}));
    if(state&&next.serial>state.serial&&['move','arrive'].includes(next.last?.type)){
      mascotOrigin=state.players.map((p,i)=>p.node!==next.players[i].node?mascotPosition(p,i):null);
    }
    if(!rollHold)fx?.update(state,next);
    if(trip&&state&&next.serial>state.serial){
      if(trip.pending===next.players[state.turn]?.node&&next.serial===state.serial+1&&next.step===state.step+1){
        trip.path.shift();trip.pending=null;
        if(!trip.path.length){arrivalFrame=trip.frame;trip=null;}
      }else trip=null;
    }
    if(!state||next.turn!==state.turn||next.round!==state.round){
      camera=null;previewFrame=null;arrivalFrame=null;
    }else if(!trip&&!arrivalFrame&&camera&&next.step>state.step&&zoom==='follow'){
      // Keep zoom and camera still while the piece remains comfortably in view.
      // Recenter only when a manually moved piece is about to leave the map.
      const p=nodes[next.players[next.turn].node],[l,t,r,b]=camera.bounds;
      if(p.x<l+30||p.x>r-35||p.y<t+30||p.y>b-35)camera=nearFrame(p);
    }
    if(next.remaining!==state?.remaining&&reachMode)previewFrame=null;
    if(next.phase!=='move'||next.turn!==state?.turn){reachMode=false;previewFrame=null;trip=null;}
    if(next.serial!==state?.serial||next.turn!==state?.turn||next.phase!==state?.phase)chosenDirection=null;
    const beginShop=next.phase==='settle'&&nodes[next.players[next.turn].node].type==='property'&&
      (!state||state.phase!=='settle'||next.turn!==state.turn||next.round!==state.round);
    if(next.phase!=='settle'||next.turn!==state?.turn||next.round!==state?.round)purchase=null;
    if(next.last?.type==='buy'&&next.serial>=(state?.serial??-1)&&next.last.actor===(net?.seat??0)){purchase=engine.properties[next.last.id]||null;purchaseSerial=next.serial;}
    waiting=false;state=next;inspected=null;
    $('setup').hidden=true;$('game').hidden=false;
    render();if(beginShop&&isMine())showShop();queue();return true;
  }
  function showSetup(){
    closeRoll();
    if(settings.open)settings.close();
    if(catalog.open)catalog.close();
    if(shop.open)shop.close();purchase=null;
    camera=null;previewFrame=null;arrivalFrame=null;clearTimeout(timer);fx?.reset();state=null;net=null;waiting=false;networkText='';inspected=null;chosenDirection=null;reachMode=false;trip=null;reachCache=null;resultSerial=-1;
    $('setup').hidden=false;$('game').hidden=true;$('result').hidden=true;$('online-game-status').textContent='';$('cpu-start').focus();
  }
  function showMode(){
    const netMode=$('game-mode').value==='online';$('online-setup').hidden=!netMode;$('cpu-setup').hidden=netMode;
  }
  $('game-mode').addEventListener('change',showMode);showMode();
  $('cpu-start').addEventListener('click',()=>{zoom='follow';net=null;resultSerial=-1;
    const seed=crypto.getRandomValues(new Uint32Array(1))[0]||1;
    setState(engine.create({seed,names:['あなた','コンピュータ']}));
  });
  $('exit').addEventListener('click',()=>{if(state?.phase!=='end'&&!confirm('いまの試合を終わって、最初の画面にもどりますか？'))return;if(net?.leave)net.leave();else showSetup();});
  $('zoom-all').addEventListener('click',()=>{if(zoom==='all')return;zoom='all';camera=null;if(state)drawMap(engine.legal(state));});
  $('zoom-player').addEventListener('click',()=>{zoom='follow';camera=null;previewFrame=null;arrivalFrame=null;if(state)drawMap(engine.legal(state));});
  document.addEventListener('nakatetsu-speed',queue);
  for(const k of Object.keys(engine.strategies||{})){const opt=Array.from($('cpu-strategy').options).find(n=>n.value===k);if(opt)opt.textContent=engine.strategies[k]||agents[k];}
  const sources=Array.isArray(map.sources)?map.sources:[];
  if(sources.length){$('map-sources').append(html('strong','路線図の主な資料：'));for(const s of sources){if(s?.url&&/^https:\/\//.test(s.url)){const a=html('a',s.label||s.title||s.name||'公式資料');a.href=s.url;a.rel='noopener noreferrer';a.target='_blank';$('map-sources').append(a);}}}
  for(const [region,[label,kana]] of Object.entries(regions)){
    const group=html('section',null,'station-index-group'), h=html('h4'), links=html('ul',null,'station-index-list');
    h.append(ruby(label,kana));group.append(h,links);
    for(const n of map.nodes.filter(x=>x.type==='property'&&x.municipality===region)){
      const li=html('li'), go=button(null,()=>{if(!state){$('cpu-start').scrollIntoView({block:'nearest'});return;}
        inspected=n.id;zoom='all';camera=null;render();$('game').scrollIntoView({block:'start'});});
      go.append(named(n));go.title=n.place==='rail'?'実在の鉄道駅':'ゲーム上の物件駅';li.append(go);links.append(li);
    }$('station-index').append(group);
  }
  baseMap();
  window.NakatetsuUI=Object.freeze({
    engine,
    enterOnline({seat,sendAction,leave}){closeRoll();clearTimeout(timer);camera=null;previewFrame=null;arrivalFrame=null;net={seat,sendAction,leave};zoom='follow';resultSerial=-1;waiting=false;chosenDirection=null;reachMode=false;trip=null;reachCache=null;},
    setState,getState:()=>state,showSetup,
    setStatus(s){
      networkText=String(s||'');$('online-game-status').textContent=networkText;
      if(pendingRoll!==null&&/通信が切れ|部屋を出ました/.test(networkText)){closeRoll();if(state)fx?.update(null,state);}
      if(trip&&/通信が切れ|部屋を出ました/.test(networkText)){trip=null;reachMode=false;clearTimeout(timer);if(state)render();}
    }
  });
})();
