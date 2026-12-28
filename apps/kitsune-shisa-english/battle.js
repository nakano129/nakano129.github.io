(function(){
"use strict";
var $=function(x){return document.getElementById(x);}, data=BattleCore.words(window.KitsuneThemes), byId={};
data.forEach(function(w){byId[w.id]=w;});
// Prevent older tabs with different dictionaries joining the same match.
var dictHash=2166136261;JSON.stringify(window.KitsuneThemes).split("").forEach(function(c){dictHash=Math.imul(dictHash^c.charCodeAt(0),16777619);});
var dictionaryRoom="english-picture-"+(dictHash>>>0).toString(16);
var mode="picture",kind="",role=0,room=null,match=null,state=null,chosen=null,renderedKey="",cpuAt=0,rematch=[false,false],waitingReady=false,voiceToken=0,clock=0;
var audio=$("voice"),sound=$("sound");
function text(x){return String(x==null?"":x).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function show(id){["lobby","wait","game","results"].forEach(function(x){$(x).classList.toggle("hidden",x!==id);});}
function status(s){$("battleStatus").textContent=s;$("lobbyStatus").textContent=s;if($("gameNotice"))$("gameNotice").textContent=s;}
function themeName(id){var t=window.KitsuneThemes.find(function(x){return x.id===id;});return t?t.name:"すべて";}
$("theme").innerHTML='<option value="all">すべてのことば</option>'+window.KitsuneThemes.map(function(t){return '<option value="'+t.id+'">'+t.name+'</option>';}).join("");
var qtheme=new URLSearchParams(location.search).get("theme");if(qtheme&&window.KitsuneThemes.some(function(x){return x.id===qtheme;}))$("theme").value=qtheme;
function countOptions(){if($("theme").value!=="all"){$("count").value="6";$("count").options[1].disabled=true;}else{$("count").options[1].disabled=false;}}
$("theme").onchange=countOptions;countOptions();
function selectMode(m){mode=m;["picture","audio"].forEach(function(x){var b=$(x+"Mode");b.classList.toggle("selected",m===x);b.setAttribute("aria-pressed",String(m===x));});}
$("pictureMode").onclick=function(){selectMode("picture");};$("audioMode").onclick=function(){selectMode("audio");};
function stopVoice(){voiceToken++;audio.pause();audio.currentTime=0;}
function say(id){if(!byId[id])return;stopVoice();var token=voiceToken;audio.src="voice/"+id+".mp3";audio.playbackRate=1;try{var p=audio.play();if(p&&p.catch)p.catch(function(){if(token===voiceToken)status("英語音声を再生できませんでした。もう一度タップしてください。");});}catch(e){status("音声を再生できませんでした。");}}
$("testVoice").onclick=function(){say("soccer");};
function fx(correct){if(!sound.checked)return;var a=$("correctFx"),b=$("wrongFx");try{a.pause();b.pause();a.currentTime=b.currentTime=0;var p=(correct?a:b).play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
function now(){return kind==="online"&&room?room.now():Date.now();}
function art(w){if(w.art.charAt(0)==="#")return '<div class="art"><span class="swatch" style="background:'+w.art+'"></span></div>';return '<div class="art" aria-hidden="true">'+text(w.art)+'</div>';}
function scoreBox(who,score,me){return '<div class="scorebox"><img src="'+(who===0?'fox.svg':'shisa-front.png')+'" alt=""><div><small>'+(!me?kind==="cpu"?"CPU":"あいて":"あなた")+'</small><strong>'+score+ '</strong></div></div>';}
function validState(s){return !!(s&&typeof s.id==="string"&&Number.isInteger(s.revision)&&s.revision>0&&["question","reveal","end"].indexOf(s.phase)>=0&&["picture","audio"].indexOf(s.mode)>=0&&Number.isInteger(s.index)&&s.index>=0&&Number.isInteger(s.total)&&s.total>=1&&s.total<=10&&s.index<s.total&&s.question&&byId[s.question.word]&&Array.isArray(s.question.options)&&s.question.options.length===4&&new Set(s.question.options).size===4&&s.question.options.every(function(x){return !!byId[x];})&&s.question.options.indexOf(s.question.word)>=0&&Array.isArray(s.scores)&&s.scores.length===2&&s.scores.every(function(n){return Number.isInteger(n)&&n>=0&&n<=s.total;})&&Array.isArray(s.submitted)&&s.submitted.length===2&&s.submitted.every(function(x){return typeof x==="boolean";})&&(s.answers===null||Array.isArray(s.answers)&&s.answers.length===2&&s.answers.every(function(x){return x===null||s.question.options.indexOf(x)>=0;}))&&Number.isFinite(s.startAt)&&Number.isFinite(s.deadline));}
function render(){
if(!state)return;
var s=state,w=byId[s.question.word];
if(s.phase==="end"){show("results");var my=s.scores[role],other=s.scores[1-role];$("results").innerHTML='<h2>'+ (my>other?"かった！ Great!":my<other?"おしかったね！":"ひきわけ！")+'</h2><div class="scoreboard">'+scoreBox(0,s.scores[0],role===0)+'<div>VS</div>'+scoreBox(1,s.scores[1],role===1)+'</div><p>'+themeName(s.theme)+'・'+s.total+'問</p><p id="rematchStatus" class="statusline"></p><div class="row"><button id="again" class="primary">もう一回</button><button id="backLobby" class="warm">おわる</button></div>';$("again").onclick=requestRematch;$("backLobby").onclick=reset;return;}
show("game");
var revealed=s.phase==="reveal",submitted=s.submitted[role]||chosen!==null,opp=s.submitted[1-role];
var prompt=s.mode==="picture"?art(w)+'<p>この絵の英語は？</p>':'<button class="listen" id="listen">🔊 英語を聞く</button><p>聞こえた英語を選ぼう</p>';
var mine=revealed&&s.answers?s.answers[role]:chosen;
var feedback=revealed?(mine===w.id?"せいかい！ Great!":mine===null?"時間切れ。正解は "+w.en:"おしい！ 正解は "+w.en):submitted?"回答しました。相手を待っています。":"4つから1つ選ぼう。";
$("game").innerHTML='<div class="scoreboard">'+scoreBox(0,s.scores[0],role===0)+'<div class="counter">'+(s.index+1)+'/'+s.total+'</div>'+scoreBox(1,s.scores[1],role===1)+'</div><div class="timer"><span id="meter"></span></div><p class="timeCount" id="timeCount"></p><div class="question">'+prompt+'</div><div class="answers">'+s.question.options.map(function(id){var cl=revealed?(id===w.id?"right":id===mine?"wrong":""):id===chosen?"chosen":"";return '<button class="answer '+cl+'" data-word="'+id+'" '+((revealed||submitted||now()<s.startAt||now()>=s.deadline)?"disabled":"")+' lang="en">'+text(byId[id].en)+'</button>';}).join("")+'</div><p class="feedback '+(revealed?(mine===w.id?"good":"bad"):"neutral")+'" aria-live="polite">'+text(feedback)+'</p><p id="gameNotice" class="statusline" role="status"></p><p class="statusline">'+(opp?"あいて：回答済み":"あいて：考え中")+'</p><div class="row"><button id="quitMatch" class="warm">対戦をやめる</button></div>';
if($("listen"))$("listen").onclick=function(){say(w.id);};$("quitMatch").onclick=reset;
refreshTimer();
}
function refreshTimer(){if(!state||state.phase==="end"||!$("meter"))return;var s=state,t=now(),frac=s.phase==="question"?Math.max(0,Math.min(1,(s.deadline-t)/(s.deadline-s.startAt))):0;$("meter").style.width=(frac*100)+"%";$("timeCount").textContent=s.phase==="reveal"?"つぎの問題へ…":t<s.startAt?"まもなくスタート":"のこり "+Math.max(0,Math.ceil((s.deadline-t)/1000))+" 秒";if(s.phase==="question"&&!s.submitted[role]&&chosen===null){Array.prototype.forEach.call(document.querySelectorAll(".answer"),function(b){b.disabled=t<s.startAt||t>=s.deadline;});}}
function receive(s){if(!validState(s)||state&&s.id===state.id&&s.revision<state.revision)return;var key=s.id+":"+s.index;if(key!==renderedKey){stopVoice();chosen=null;renderedKey=key;}state=s;render();}
function publish(){if(!match)return;var s=BattleCore.snapshot(match);receive(s);if(kind==="online"&&room&&room.connected)room.send({type:"state",state:s});}
function startMatch(){
  if(kind==="online"&&(!room||role!==0||!room.connected))return;
  rematch=[false,false];state=null;chosen=null;renderedKey="";
  var id=String(Date.now())+"-"+Math.random().toString(36).slice(2,9);
  match=BattleCore.make(data,$("theme").value,mode,Number($("count").value),Math.random,now(),id);
  cpuAt=match.startAt+2300+Math.random()*4400;publish();
}
function answer(id){
if(!state||state.phase!=="question"||state.submitted[role]||chosen!==null||now()<state.startAt||now()>=state.deadline||state.question.options.indexOf(id)<0)return;
if(kind==="cpu"||role===0){if(!match||!BattleCore.answer(match,role,state.index,id,now()))return;chosen=id;stopVoice();fx(id===state.question.word);publish();}
else if(room&&room.connected&&room.send({type:"answer",id:state.id,index:state.index,choice:id})){chosen=id;stopVoice();fx(id===state.question.word);render();}
}
$("game").addEventListener("click",function(e){var b=e.target.closest("button[data-word]");if(b&&!b.disabled)answer(b.dataset.word);});
function tick(){var t=now();if(match&&role===0&&(kind==="cpu"||kind==="online"&&room&&room.connected)){
  if(kind==="cpu"&&match.phase==="question"&&match.answers[1]===undefined&&t>=cpuAt&&t<match.deadline){var q=match.questions[match.index],hit=Math.random()<.73,other=q.options.filter(function(x){return x!==q.word;});if(BattleCore.answer(match,1,match.index,hit?q.word:other[Math.floor(Math.random()*other.length)],t))publish();}
  var idx=match.index,phase=match.phase;if(BattleCore.step(match,t)){if(match.phase==="question"&&(idx!==match.index||phase!==match.phase))cpuAt=match.startAt+2100+Math.random()*5200;publish();}
}refreshTimer();}
clock=setInterval(tick,100);
function markRematch(player){if(!match||match.phase!=="end")return;rematch[player]=true;var msg=$("rematchStatus");if(msg)msg.textContent=rematch[role]?"相手の準備を待っています。":"相手が再戦を希望しています。";if(rematch[0]&&rematch[1])startMatch();}
function requestRematch(){if(kind==="cpu"){startMatch();return;}if(!room||!room.connected)return;if(role===0){markRematch(0);room.send({type:"rematch_wait"});}else{room.send({type:"rematch",id:state.id});$("rematchStatus").textContent="相手の準備を待っています。";}$("again")&&($("again").disabled=true);}
function reset(){stopVoice();if(room){room.close();room=null;}match=state=null;chosen=null;kind="";role=0;waitingReady=false;renderedKey="";status("");show("lobby");}
function initRoom(isHost){
reset();kind="online";role=isHost?0:1;show("wait");$("waitTitle").textContent=isHost?"部屋を作る":"部屋に入る";$("waitCode").textContent=isHost?"…":$("roomCode").value;$("ready").disabled=true;waitingReady=false;
if(!window.NakanoRoom||!window.Peer){status("通信機能を読み込めませんでした。部屋を出てCPU対戦を試せます。");return;}
room=NakanoRoom.create({namespace:dictionaryRoom,onStatus:function(s){status(s.indexOf("その部屋は見つかりません")>=0?s+" ふたりともページを読み直してから部屋を作り直してください。":s);if(room&&room.code)$("waitCode").textContent=room.code;},onConnected:function(){match=state=null;chosen=null;waitingReady=false;room.ready(false);show("wait");$("ready").disabled=false;$("ready").textContent="準備完了";$("waitTitle").textContent="つながりました！";},onReady:function(){if(role===0)startMatch();},onDisconnected:function(info){stopVoice();match=state=null;chosen=null;waitingReady=false;show("wait");$("ready").disabled=true;status(info.recovering?"通信が切れました。つなぎ直したら新しい対戦を始めます。":"対戦が終了しました。部屋を出てください。");},onMessage:function(m){if(!m||typeof m.type!=="string")return;if(role===0&&match){if(m.type==="answer"&&m.id===match.id&&BattleCore.answer(match,1,m.index,m.choice,now()))publish();if(m.type==="rematch"&&m.id===match.id)markRematch(1);}else if(role===1){if(m.type==="state")receive(m.state);if(m.type==="rematch_wait"&&$("rematchStatus"))$("rematchStatus").textContent="相手が再戦を希望しています。";}}});
if(isHost){room.host();$("waitCode").textContent=room.code||"…";}else{if(!room.join($("roomCode").value)){reset();status("6けたの部屋番号を入力してください。");}}
}
$("host").onclick=function(){initRoom(true);};$("join").onclick=function(){initRoom(false);};$("leave").onclick=reset;
$("ready").onclick=function(){if(!room||!room.connected||waitingReady)return;waitingReady=true;room.ready(true);$("ready").disabled=true;$("ready").textContent="相手を待っています";};
$("cpu").onclick=function(){reset();kind="cpu";role=0;startMatch();};
window.addEventListener("pagehide",function(){stopVoice();if(room)room.close();clearInterval(clock);});
})();
