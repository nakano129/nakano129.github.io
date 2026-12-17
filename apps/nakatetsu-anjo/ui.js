(() => {
  'use strict';
  const $=id=>document.getElementById(id), X='http://www.w3.org/2000/svg';
  const html=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;};
  const svg=(tag,attrs={})=>{const e=document.createElementNS(X,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;};
  const button=(label,fn,cls)=>{const b=html('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;};
  const ruby=(word,reading)=>{if(!reading||reading===word)return document.createTextNode(word);const r=html('ruby',word);r.append(html('rt',reading));return r;};
  const townKana={安城市:'あんじょうし'};
  const routeInk={jr:'#2c679b',main:'#a33c4b',nishio:'#53642d'};
  const regions={C:['中心部','ちゅうしんぶ'],N:['北部','ほくぶ'],E:['東部','とうぶ'],S:['南部','なんぶ'],W:['西部','せいぶ']};
  const types={property:'物件駅',plus:'プラス駅',card:'カード駅'}, modes={rail:'鉄道',bus:'バス',boat:'船'};
  const agents={asset:'資産重視型',distance:'長距離移動型',regions:'多地域訪問型',income:'高収益物件重視型',cards:'カード活用型',random:'ランダム行動型'};
  const map=window.NakatetsuMap, propertyData=window.NakatetsuProperties;
  let engine;
  try{engine=window.NakatetsuEngine.createEngine(map,propertyData?.byNode??propertyData);}catch(e){$('cpu-start').disabled=true;$('room-host').disabled=true;$('room-join').disabled=true;const msg=html('p','路線図やゲームのデータを読めませんでした。ページを開き直してください。');msg.setAttribute('role','alert');$('setup').append(msg);console.error(e);return;}
  const nodes=Object.fromEntries(map.nodes.map(n=>[n.id,n])), edgeModes=new Map(), marks=new Map();
  const key=(a,b)=>[a,b].sort().join('|');
  const coord=n=>[+n.x,+n.y];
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
  let trainOrigin=null;
  function amount(y){return html('span',engine.formatYen(y),'money single');}
  function named(n){return ruby(n.name,n.kana||n.reading||n.name);}
  function mapName(n,cl='maptext',size=14,yshift=-13){
    const t=svg('text',{x:n.x,y:n.y+yshift,class:cl,'font-size':size,'aria-hidden':'true'});
    const kana=n.kana||n.reading;if(kana&&kana!==n.name){const a=svg('tspan',{x:n.x,dy:-Math.round(size*.97),class:'reading'});a.textContent=kana;t.append(a);const b=svg('tspan',{x:n.x,dy:Math.round(size*.97)});b.textContent=n.name;t.append(b);}else t.textContent=n.name;
    return t;
  }
  function polygon(points,fill){return svg('polygon',{points,fill,'shape-rendering':'crispEdges'});}
  function baseMap(){
    const [w,h]=[spanX+160,spanY+160];
    bg.append(svg('rect',{x:minX-80,y:minY-80,width:w,height:h,fill:'#bcd8a8'}));
    const xy=(x,y)=>[Math.round(minX+spanX*x),Math.round(minY+spanY*y)].join(',');
    for(const river of map.rivers||(map.geography?.river?[map.geography.river]:[])) {
      if(Array.isArray(river)&&river.length>1)bg.append(svg('polyline',{points:river.map(t=>t.join(',')).join(' '),fill:'none',stroke:'#a1ccda','stroke-width':18,'stroke-linejoin':'round'}));
    }
    bg.append(polygon([[-.14,-.15],[1.15,-.15],[1.15,.44],[.91,.44],[.91,.29],[.73,.29],[.73,.21],[.58,.21],[.58,.16],[.41,.16],[.41,.10],[.25,.10],[.25,.03],[-.14,.03]].map(([x,y])=>xy(x,y)).join(' '),'#a7c794'));
    for(let i=0;i<65;i++){
      const x=minX+(i*73%101)/100*spanX,y=minY+(i*43%80)/100*spanY;
      const s=i%3===0?13:8;
      bg.append(polygon([[x,y],[x+s,y],[x+s,y+5],[x+s+4,y+5],[x+s+4,y+10],[x-4,y+10],[x-4,y+5],[x,y+5]].map(t=>t.join(',')).join(' '),i%5===0?'#afca87':'#a8c792'));
    }
    window.NakatetsuScenery?.(bg,nodes,map.edges);
    for(const label of map.geography?.labels||[]) {
      if (/川/.test(label.name))bg.append(mapName(label,'maptext river-label',12,0));
    }
    for(const e of map.edges){
      const n=nodes[e.a],m=nodes[e.b];if(!n||!m)continue;
      edgeModes.set(key(e.a,e.b),e.mode);
      const [x1,y1]=coord(n),[x2,y2]=coord(m);
      const a={x1,y1,x2,y2,'stroke-linecap':'round'};
      if(e.mode==='rail'){
        lines.append(svg('line',{...a,stroke:routeInk[e.line]||'#283e43','stroke-width':6}),svg('line',{...a,stroke:'#f2e5b1','stroke-width':2}));
      }else{
        const boat=e.mode==='boat';
        lines.append(svg('line',{...a,stroke:boat?'#17678a':'#9b4b20','stroke-width':boat?5:4,'stroke-dasharray':boat?'2 9':'8 5'}));
      }
    }
    for(const n of map.nodes){
      const g=svg('g',{transform:`translate(${n.x} ${n.y})`});
      const fill={property:'#ffe08b',plus:'#95cbf1',card:'#bc9fe1'}[n.type]||'#f0eed1';
      const common={fill,stroke:'#284646','stroke-width':n.type==='property'?2.5:1.4,class:'mapmark'};
      const glyph=n.type==='property'?svg('rect',{x:-6,y:-6,width:12,height:12,rx:2,...common}):n.type==='card'?svg('path',{d:'M 0 -5 L 5 0 L 0 5 L -5 0 Z',...common}):svg('circle',{r:4,...common});
      const title=svg('title');title.textContent=n.name+(n.kana&&n.kana!==n.name?'（'+n.kana+'）':'');g.append(glyph,title);
      if(n.type==='property'){
        const click=svg('circle',{r:15,fill:'transparent',class:'clickmark','data-tile':n.id,'aria-hidden':'true'});
        click.addEventListener('click',()=>tileTap(n.id));g.append(click);
      }
      stops.append(g);marks.set(n.id,g);
    }
    mapEl.append(bg,lines,stops,overlay);
  }
  function tileTap(id){
    if(!state)return;
    const legal=engine.legal(state), act=legal.find(a=>a.type==='move'&&a.to===id);
    if(isMine()&&act){run(act);return;}
    inspected=id;render();
  }
  const isMine=()=>!!state&&(net?state.turn===net.seat:state.turn===0);
  function setCamera(){
    const p=nodes[state?.players[state.turn]?.node??engine.start];
    let w,h,cx,cy;
    if(zoom==='all'||!p){
      w=spanX+135;h=spanY+110;cx=(minX+maxX)/2;cy=(minY+maxY)/2;
    }else{
      w=Math.min(spanX+120,Math.max(470,spanX*.51));h=Math.min(spanY+90,Math.max(350,spanY*.52));cx=p.x;cy=p.y;
    }
    const center=(v,low,high,extent)=>Math.max(low-45+extent/2,Math.min(high+45-extent/2,v));
    if(zoom!=='all'){cx=center(cx,minX,maxX,w);cy=center(cy,minY,maxY,h);}
    mapEl.setAttribute('viewBox',`${cx-w/2} ${cy-h/2} ${w} ${h}`);
    $('zoom-all').setAttribute('aria-pressed',String(zoom==='all'));$('zoom-player').setAttribute('aria-pressed',String(zoom==='follow'));
    return [cx-w/2,cy-h/2,cx+w/2,cy+h/2];
  }
  function drawMap(legal){
    const win=setCamera(), p=nodes[state.players[state.turn].node], g=svg('g');
    const can=new Set(isMine()&&!waiting?legal.filter(a=>a.type==='move').map(a=>a.to):[]);
    const important=[p.id,...can];if(inspected)important.push(inspected);
    for(const id of ['sakuramachi','anjo','mikawaanjo','shinanjo','shinden','sakurai','denpark','minamianjo']){
      const n=nodes[id];if(n&&n.x>win[0]+22&&n.x<win[2]-32&&n.y>win[1]+30&&n.y<win[3]-18&&!important.includes(id))important.push(id);
    }
    const selection=[];
    const candidates=map.nodes.filter(n=>n.type==='property'&&n.x>win[0]+14&&n.x<win[2]-14&&n.y>win[1]+26&&n.y<win[3]-12).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y));
    for(const id of important){const n=nodes[id];if(n&&!selection.includes(n))selection.push(n);}
    for(const n of candidates){if(selection.length>=(zoom==='follow'?13:22))break;if(selection.every(m=>Math.abs(n.x-m.x)>92||Math.abs(n.y-m.y)>34))selection.push(n);}
    for(const n of selection)g.append(mapName(n));
    for(const id of can){
      const n=nodes[id];g.append(svg('circle',{cx:n.x,cy:n.y,r:9,class:'halo'}));
      const click=svg('circle',{cx:n.x,cy:n.y,r:17,fill:'transparent',class:'clickmark','aria-hidden':'true'});
      click.addEventListener('click',()=>tileTap(id));g.append(click);
    }
    state.players.forEach((player,i)=>{
      const n=nodes[player.node],shared=state.players.every(q=>q.node===player.node);
      const x=n.x+(shared?i*29-14.5:0), y=n.y+8;
      const t=svg('g',{transform:`translate(${x} ${y})`,'aria-hidden':'true','pointer-events':'none'});
      const shape=svg('g'),fill=i?'#a6401d':'#155d84';
      const inside=svg('g',{transform:'scale(1.65)'});
      inside.append(svg('rect',{x:-10,y:0,width:20,height:16,rx:2,fill,stroke:'#fff7df','stroke-width':1.5}));
      inside.append(svg('rect',{x:-8,y:14,width:4,height:4,fill:'#24383a'}),svg('rect',{x:4,y:14,width:4,height:4,fill:'#24383a'}));
      const n0=svg('text',{x:0,y:12,class:'train-id'});n0.textContent=i+1;inside.append(n0);
      shape.append(inside);t.append(shape);g.append(t);
      const old=trainOrigin?.[i];if(old)fx?.animateTrain(shape,old[0]-x,old[1]-y);
    });
    trainOrigin=null;
    overlay.replaceChildren(g);
  }
  function flag(text){const div=html('div',text,'quiet');return div;}
  function propertyCards(node,legal,where,readonly=false){
    const list=engine.byNode[node.id]||[], wrap=html('div',null,'property-list'), own=engine.view(state).owned;
    if(!list.length)return;
    const buy=new Set(legal.filter(x=>x.type==='buy').map(x=>x.id));
    for(const p of list){
      const item=html('article',null,'property'), name=html('strong');name.append(ruby(p.name,p.kana||p.reading));item.append(name);
      const row=html('div',null,'value-row');row.append(amount(p.price),html('span','収益率 '+p.rate+'%'));item.append(row);
      if(p.fact||p.description)item.append(withFact(html('p'),p.fact||p.description));
      const u=p.url||p.sourceUrl||p.sourceURL||(typeof p.source==='string'?p.source:p.source?.url);
      if(typeof u==='string'&&/^https:\/\//i.test(u)){const a=html('a','地域の資料 ↗');a.href=u;a.target='_blank';a.rel='noopener noreferrer';if(p.sourceTitle)a.title=p.sourceTitle;item.append(a);}
      if(Object.prototype.hasOwnProperty.call(own,p.id))item.append(flag(own[p.id]===state.turn?'取得ずみ':'相手が取得しました'));
      else if(!readonly) {
        const b=button(p.cultural||p.kind==='culture'||p.kind==='public'?'支援する':'買う',()=>run({type:'buy',id:p.id}),'full');
        b.disabled=!isMine()||!buy.has(p.id)||waiting;
        if(!buy.has(p.id)&&isMine()&&p.price>state.players[state.turn].cash)b.title='持ち金が足りません';
        item.append(b);
      }
      wrap.append(item);
    }where.append(wrap);
  }
  function endPanel(){
    const r=$('result');if(resultSerial===state.serial&&!r.hidden)return;
    resultSerial=state.serial;r.replaceChildren();const v=engine.view(state);
    r.append(html('h2','3月の決算'),html('p',v.rankings[0].rank===v.rankings[1].rank?'引き分けです！':'1位：'+v.rankings[0].name));
    const cards=html('div',null,'rankcards');
    for(const z of v.rankings){
      const card=html('section');card.append(html('h3',z.rank+'位 '+z.name));const dl=html('dl');
      for(const [name,value] of [['総合点',z.score+'点'],['総資産',amount(z.wealth)],['年間収益',amount(z.annualIncome)],['桜町から最も遠い場所',z.maxDistance+'マス'],['訪問した物件駅',z.stationCount+'駅'],['訪問した地域',z.townCount+'地域']]){
        const dd=html('dd');dd.append(value);dl.append(withPlaces(html('dt'),name),dd);
      }card.append(dl);cards.append(card);
    }r.append(cards,html('p','総合点には、資産・収益と、遠さ・訪問駅数・地域数を合わせます。同点の場合は総資産で比べます。','quiet'));r.hidden=false;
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
      const name=html('div',null,'name');name.append(html('span',String(i+1),'train-label'),document.createTextNode(p.name));c.append(name,amount(p.cash));return c;
    }));
    const can=isMine()&&!waiting, stage=$('actions'), station=$('station-info');stage.replaceChildren();station.replaceChildren();
    if(current){
      const line=html('strong');line.append(named(current));station.append(line);
      if(regions[current.region])station.append(document.createTextNode(' ｜ '),ruby(...regions[current.region]),document.createTextNode(' ｜ '+types[current.type]));
    }
    const lbl=$('turn-label');lbl.textContent=state.phase==='end'?'1年間の旅が終わりました。':active.name+'の番'+(state.phase==='move'?' ｜ 残り '+state.remaining+' マス':'');
    drawMap(legal);
    $('log').replaceChildren(...state.log.slice(0,8).map(e=>withPlaces(html('li'),typeof e==='string'?e:e.text)));
    if(state.phase==='end'){endPanel();return;}$('result').hidden=true;
    if(!isMine())stage.append(flag(net?'相手の操作を待っています。':'コンピュータが進んでいます。'));
    if(state.phase==='roll'&&can)stage.append(button('12面サイコロをふる',()=>run({type:'roll'}),'primary full'));
    if(state.phase==='move'&&can){
      const routes=html('div',null,'path-buttons');
      const move=legal.filter(x=>x.type==='move');
      for(const a of move){const n=nodes[a.to], b=button(null,()=>run(a),move.length===1?'primary':'');b.append(named(n),html('small',(modes[edgeModes.get(key(current.id,n.id))]||'移動')+' ｜ '+types[n.type]));routes.append(b);}
      stage.append(routes);
      for(const a of legal.filter(x=>x.type==='card'))stage.append(button('カード：'+engine.cards[a.id].name,()=>run(a),'full next'));
    }
    if(state.phase==='settle'){
      if(state.last?.type==='arrive'&&state.last.prize){const p=html('p','この駅でもらった金額：');p.append(amount(state.last.prize));stage.append(p);}
      if(state.last?.type==='arrive'&&state.last.card)stage.append(html('p','カード「'+engine.cards[state.last.card]?.name+'」を手に入れました。'));
      if(isMine()){const b=button('手番を終える',()=>run({type:'end'}),'primary full');b.disabled=!can;stage.append(b);}
      if(current?.type==='property')propertyCards(current,legal,stage,!isMine());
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
  function queue(){
    clearTimeout(timer);
    if(!state||state.phase==='end'||waiting)return;
    if(!net&&state.turn===1){
      const serial=state.serial;
      timer=setTimeout(()=>{if(state?.serial===serial&&!net){const a=engine.cpu(state,$('cpu-strategy').value);if(a)run(a,true);}},state.last?.type==='roll'?(fx?.rollDelay()??0)+(fx?.delay(140)??140):state.phase==='move'?(fx?.delay(180)??180):(fx?.delay(480)??480));return;
    }
    if(!net&&isMine()&&state.phase==='move'){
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
    if(next.phase==='end'&&state?.phase!=='end')requestAnimationFrame(()=>$('result').scrollIntoView({block:'nearest'}));
    if(state&&next.serial>state.serial&&['move','arrive'].includes(next.last?.type)){
      trainOrigin=state.players.map((p,i)=>{const n=nodes[p.node];return [n.x+(state.players.every(q=>q.node===p.node)?i*29-14.5:0),n.y+8];});
    }
    fx?.update(state,next);
    waiting=false;state=next;inspected=null;
    $('setup').hidden=true;$('game').hidden=false;
    render();queue();return true;
  }
  function showSetup(){
    clearTimeout(timer);fx?.reset();state=null;net=null;waiting=false;networkText='';inspected=null;resultSerial=-1;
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
  $('zoom-all').addEventListener('click',()=>{zoom='all';if(state)drawMap(engine.legal(state));});
  $('zoom-player').addEventListener('click',()=>{zoom='follow';if(state)drawMap(engine.legal(state));});
  document.addEventListener('nakatetsu-speed',queue);
  for(const k of Object.keys(engine.strategies||{})){const opt=Array.from($('cpu-strategy').options).find(n=>n.value===k);if(opt)opt.textContent=engine.strategies[k]||agents[k];}
  const sources=Array.isArray(map.sources)?map.sources:[];
  if(sources.length){$('map-sources').append(html('strong','路線図の主な資料：'));for(const s of sources){if(s?.url&&/^https:\/\//.test(s.url)){const a=html('a',s.label||s.title||s.name||'公式資料');a.href=s.url;a.rel='noopener noreferrer';a.target='_blank';$('map-sources').append(a);}}}
  for(const [region,[label,kana]] of Object.entries(regions)){
    const group=html('section',null,'station-index-group'), h=html('h4'), links=html('ul',null,'station-index-list');
    h.append(ruby(label,kana));group.append(h,links);
    for(const n of map.nodes.filter(x=>x.type==='property'&&x.region===region)){
      const li=html('li'), go=button(null,()=>{if(!state){$('cpu-start').scrollIntoView({block:'nearest'});return;}
        inspected=n.id;zoom='all';render();$('game').scrollIntoView({block:'start'});});
      go.append(named(n));go.title=n.place==='rail'?'実在の鉄道駅':'ゲーム上の物件駅';li.append(go);links.append(li);
    }$('station-index').append(group);
  }
  baseMap();
  window.NakatetsuUI=Object.freeze({
    engine,
    enterOnline({seat,sendAction,leave}){clearTimeout(timer);net={seat,sendAction,leave};zoom='follow';resultSerial=-1;waiting=false;},
    setState,getState:()=>state,showSetup,
    setStatus(s){networkText=String(s||'');$('online-game-status').textContent=networkText;}
  });
})();
