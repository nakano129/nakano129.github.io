(function(root,factory){var api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.BattleCore=api;})(typeof window!=="undefined"?window:this,function(){
"use strict";
function words(themes){return themes.reduce(function(out,t){return out.concat(t.words.map(function(w){return{id:w[0],en:w[0],ja:w[1],art:w[2],sentence:w[3],theme:t.id};}));},[]);}
function shuffle(a,rng){var b=a.slice();for(var i=b.length-1;i>0;i--){var j=Math.floor(rng()*(i+1)),x=b[i];b[i]=b[j];b[j]=x;}return b;}
function make(data,theme,mode,count,rng,now,id){
rng=rng||Math.random;var pool=data.filter(function(w){return theme==="all"||w.theme===theme;});if(pool.length<4||["picture","audio"].indexOf(mode)<0)throw Error("invalid match");
var questions=shuffle(pool,rng).slice(0,Math.min(count,pool.length)).map(function(w){var options=shuffle(data.filter(function(x){return x.theme===w.theme&&x.id!==w.id;}),rng).slice(0,3);return{word:w.id,options:shuffle([w].concat(options),rng).map(function(x){return x.id;})};});
return{id:id,mode:mode,theme:theme,questions:questions,index:0,phase:"question",startAt:now+800,deadline:now+25800,answers:[undefined,undefined],scores:[0,0],revealUntil:0,revision:1};
}
function answer(m,player,round,choice,now){if(!m||m.phase!=="question"||round!==m.index||now<m.startAt||now>=m.deadline||player!==0&&player!==1||m.answers[player]!==undefined||m.questions[m.index].options.indexOf(choice)<0)return false;m.answers[player]=choice;m.revision++;return true;}
function step(m,now){if(m.phase==="question"&&(now>=m.deadline||m.answers.every(function(v){return v!==undefined;}))){var target=m.questions[m.index].word;m.answers=m.answers.map(function(v){return v===undefined?null:v;});m.answers.forEach(function(v,k){if(v===target)m.scores[k]++;});m.phase="reveal";m.revealUntil=now+2900;m.revision++;return true;}
if(m.phase==="reveal"&&now>=m.revealUntil){if(m.index+1===m.questions.length){m.phase="end";}else{m.index++;m.phase="question";m.answers=[undefined,undefined];m.startAt=now+600;m.deadline=now+25600;}m.revision++;return true;}return false;}
function snapshot(m){return{id:m.id,revision:m.revision,mode:m.mode,theme:m.theme,total:m.questions.length,index:m.index,phase:m.phase,question:m.questions[m.index],scores:m.scores.slice(),submitted:m.answers.map(function(a){return a!==undefined;}),answers:m.phase==="question"?null:m.answers.slice(),startAt:m.startAt,deadline:m.deadline,revealUntil:m.revealUntil};}
return{words:words,make:make,answer:answer,step:step,snapshot:snapshot};
});
