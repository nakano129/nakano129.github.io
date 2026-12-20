(function(root,factory){const e=factory();if(typeof module==='object'&&module.exports)module.exports=e;else root.MathRace=e;})(globalThis,()=>{'use strict';
const modes={add:['足し算','＋'],sub:['引き算','−'],mul:['掛け算','×'],div:['割り算','÷']};
const LIMIT=40, COUNT=50, durations=[30,60,90,120];
function board(mode,seed){
 if(!Object.hasOwnProperty.call(modes,mode)||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw Error('invalid board');
 let x=(seed||0x72f56c1)>>>0;const rng=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296};
 const range=(n,start=0)=>Array.from({length:n},(_,i)=>i+start);
 function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a}
 const rows=mode==='div'?range(5,1):shuffle(mode==='sub'?range(10,9):range(10)).slice(0,5),cols=mode==='div'?range(10,1):shuffle(range(10));
 const answers=mode==='div'?shuffle(range(9,1).flatMap(b=>range(9,1).map(q=>[b*q,b,q]))).slice(0,COUNT):
  rows.flatMap(a=>cols.map(b=>[a,b,mode==='add'?a+b:mode==='sub'?a-b:a*b]));
 const problems=answers.map(([a,b,result])=>{
  const hi=mode==='mul'?81:mode==='div'?12:20;
  const candidates=[result+1,result-1,result+2,result-2,...(mode==='mul'?[result+a,result-a,result+b,result-b,a+b]:[])];
  const near=shuffle(Array.from(new Set(candidates.filter(n=>n>=0&&n<=hi&&n!==result))));
  const fallback=shuffle(range(hi+1).filter(n=>n!==result&&!near.includes(n)));
  return {a,b,answer:result,choices:shuffle([result,...near.concat(fallback).slice(0,2)])};
 });
 return {rows,cols,problems};
}
function validAnswers(a,b){return Array.isArray(a)&&a.length===COUNT&&a.every((v,i)=>v===null||(Number.isInteger(v)&&b.problems[i].choices.includes(v)))}
function score(b,a){let right=0,wrong=0;for(let i=0;i<COUNT;i++)if(a[i]!=null){if(a[i]===b.problems[i].answer)right++;else wrong++}
 return {points:right-wrong,right,wrong,answered:right+wrong};
}
function compare(a,b){return b.points-a.points||b.right*Math.max(1,a.answered)-a.right*Math.max(1,b.answered)}
// Earlier rank positions are needed for ties; decorate in order rather than mapping an undecorated array.
function rankRows(r,b){const a=r.map(p=>({id:p.id,name:p.name,...score(b,p.answers),partial:!p.done})).sort((x,y)=>compare(x,y)||x.id-y.id);a.forEach((p,i)=>p.rank=i&&compare(p,a[i-1])===0?a[i-1].rank:i+1);return a}
function rushGuard(){
 let history=[],last=-Infinity;
 return (time,correct)=>{
  history.push({time,wrong:!correct});if(history.length>10)history.shift();
  const last3=history.slice(-3),wrong=history.filter(x=>x.wrong).length;
  if(last3.length<3||time-last3[0].time>1000||time-last<8000||
   !last3.some(x=>x.wrong)||wrong<2||wrong*10<3*history.length)return false;
  last=time;return true;
 };
}
return {rushGuard,modes,LIMIT,COUNT,durations,board,validAnswers,score,compare,rankRows};
});
