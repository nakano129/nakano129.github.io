/* Player-local preferences. No game or network state changes. */
(() => {
  'use strict';
  const projectRoot=new URL('../../',document.currentScript.src);
  const lookup=Object.create(null);
  for(const [key,[label,file]] of Object.entries(window.FoxMusicCatalog||{})){
    if(/^[a-z0-9-]+\.mp3$/.test(file)) lookup[key]={label,path:'fox-music-preview/assets/music/'+file};
  }
  const scenes={travel:'マップ移動',shop:'物件購入',results:'決算'};
  const labels={travel:'移動の曲',shop:'物件購入の曲',results:'決算の曲'};
  for(const [id,label] of Object.entries(labels)) lookup['original-'+id]={label,path:'music-container/assets/audio/bgm/fox-original-'+id+'.mp3'};
  const defaults={travel:lookup['little-fox']?'little-fox':'original-travel',shop:'original-shop',results:lookup['g3-10']?'g3-10':'original-results'};
  const known=key=>key==='off'||Object.prototype.hasOwnProperty.call(lookup,key);
  function create({context,bus,enabled,volume,unlock,restore,onChange,get,put}){
    const choices={};const fields=[];const buttons=[];
    const previews=document.getElementById('fox-bgm-before-status');
    const ingame=document.getElementById('fox-bgm-game-status');
    const status=(msg)=>{previews.textContent=msg;ingame.textContent=msg;};
    for(const key of Object.keys(scenes)){
      const saved=get('scene-bgm-'+key,defaults[key]);
      choices[key]=known(saved)?saved:defaults[key];
    }
    let stage='', preview='', request='', token=0, active=null, failed='';
    const savedPosition=new Map(), buffers=new Map(), loading=new Map();
    function add(el,key,label){const opt=document.createElement('option');opt.value=key;opt.textContent=label;el.appendChild(opt);}
    for(const place of ['before','game']){
      const panel=document.getElementById('fox-bgm-'+place+'-fields');
      for(const [id,label] of Object.entries(scenes)){
        const row=document.createElement('div');row.className='fox-scene-row';
        const title=document.createElement('label');title.htmlFor='fox-bgm-'+place+'-'+id;title.textContent=label;
        const select=document.createElement('select');select.id=title.htmlFor;
        add(select,'off','音楽なし');
        for(const [group,filter] of [['オリジナル曲',(key)=>key.startsWith('original-')],['2年生の曲',(_,item)=>item.label.includes('（2年生）')],['3年生の曲',(_,item)=>item.label.includes('（3年生）')]]){
          const opts=document.createElement('optgroup');opts.label=group;
          for(const [key,item] of Object.entries(lookup))if(filter(key,item))add(opts,key,item.label);
          if(opts.children.length)select.appendChild(opts);
        }
        select.value=choices[id];fields.push({id,select});
        select.addEventListener('change',()=>{
          if(!known(select.value))return;
          if(preview===id)stopPreview();
          choices[id]=select.value;put('scene-bgm-'+id,select.value);
          failed='';status('');
          refresh();onChange();
        });
        row.append(title,select);
        if(place==='before'){
          const button=document.createElement('button');button.type='button';button.id='fox-bgm-preview-'+id;
          button.className='fox-scene-preview';buttons.push({id,button});
          button.addEventListener('click',()=>{
            if(preview===id){stopPreview();return;}
            if(stage||choices[id]==='off')return;
            preview=id;failed='';status('読み込み中…');
            refresh();unlock(true);onChange();
            if(!context()){preview='';refresh();status('このブラウザーでは音楽を再生できません。');}
          });
          row.append(button);
        }
        panel.append(row);
      }
    }
    function refresh(){
      for(const {id,select} of fields)select.value=choices[id];
      for(const {id,button} of buttons){
        button.textContent=preview===id?'止める':'試聴';
        button.disabled=choices[id]==='off';
        button.setAttribute('aria-label',scenes[id]+'の曲を'+(preview===id?'止める':'試聴する'));
        button.setAttribute('aria-pressed',String(preview===id));
      }
    }
    function stopPreview(){
      if(!preview)return;
      preview='';status('');refresh();onChange();
    }
    function stopActive(){
      if(!active)return;
      const o=active;active=null;
      if(o.mode==='play'&&o.duration>0)savedPosition.set(o.tag,(o.offset+Math.max(0,o.ctx.currentTime-o.started))%o.duration);
      try{
        const t=o.ctx.currentTime;
        if(o.ctx.state==='running'){o.gain.gain.cancelScheduledValues(t);o.gain.gain.setTargetAtTime(.00001,t,.017);o.source.stop(t+.075);}
        else o.source.stop();
      }catch{}
    }
    function decode(ctx,data){
      return new Promise((resolve,reject)=>{
        try{const p=ctx.decodeAudioData(data,resolve,reject);if(p&&p.catch)p.catch(reject);}catch(e){reject(e);}
      });
    }
    function load(ctx,key){
      if(buffers.has(key))return Promise.resolve(buffers.get(key));
      if(loading.has(key))return loading.get(key);
      const pending=fetch(new URL(lookup[key].path,projectRoot)).then(r=>{
        if(!r.ok)throw new Error('audio HTTP '+r.status);
        return r.arrayBuffer();
      }).then(bytes=>decode(ctx,bytes)).then(buffer=>{
        buffers.set(key,buffer);
        // Keep at most four decoded tracks, so previewing the catalog does not retain it all.
        if(buffers.size>4)buffers.delete(buffers.keys().next().value);
        return buffer;
      }).finally(()=>loading.delete(key));
      loading.set(key,pending);return pending;
    }
    function sync(next){
      if((next||document.hidden)&&preview){preview='';status('');refresh();}
      stage=next;
      const mode=stage?'play':'preview', id=stage||preview, key=choices[id];
      const ctx=context(), target=bus();
      const isAvailable=id&&key!=='off'&&known(key)&&(mode==='preview'||enabled())&&!document.hidden&&ctx?.state==='running'&&target;
      const tag=isAvailable?mode+'/'+id+'/'+key:'';
      if(tag!==request){
        request=tag;const serial=++token;stopActive();
        if(tag&&failed!==tag)load(ctx,key).then(buffer=>{
          if(serial!==token||ctx.state!=='running'||document.hidden)return;
          const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime;
          source.buffer=buffer;source.loop=mode==='play';
          const offset=(savedPosition.get(tag)||0)%buffer.duration;
          gain.gain.setValueAtTime(.00001,t);gain.gain.linearRampToValueAtTime(1,t+.09);
          source.connect(gain);gain.connect(target);
          active={source,gain,ctx,tag,mode,duration:buffer.duration,offset,started:t};
          source.onended=()=>{
            try{source.disconnect();gain.disconnect();}catch{}
            if(active?.source!==source)return;
            active=null;
            if(mode==='preview')stopPreview();
          };
          source.start(t,offset);
          status(volume()===0?'BGMの音量が0です。音・演出で変えられます。':'');
        }).catch(()=>{
          if(serial!==token)return;
          failed=tag;
          if(mode==='preview'){preview='';refresh();status('この曲は試聴できませんでした。');onChange();}
          else{status('選んだ曲を読み込めないため、これまでの曲で再生します。');restore();}
        });
      }
      return !!stage&&!!tag&&tag===failed;
    }
    function reset(){preview='';failed='';status('');refresh();sync('');savedPosition.clear();}
    refresh();
    return{sync,reset,previewing:()=>Boolean(preview)};
  }
  window.FoxSceneMusic={create};
})();
