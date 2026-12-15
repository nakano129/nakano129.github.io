((root)=>{'use strict';
const field={left:35,right:765,top:43,bottom:437,end:123};
const bound=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=p=>p.x>field.left&&p.x<field.right&&p.y>field.top&&p.y<field.bottom;
const inGoal=(p,dir)=>inside(p)&&(dir===1?p.x>field.right-field.end:p.x<field.left+field.end);
const restart=p=>({x:bound(p.x,field.left+field.end,field.right-field.end),y:bound(p.y,field.top+10,field.bottom-10)});
function result(team,caught,p,dir){
 if(!inside(p))return {kind:'out',team:1-team};
 if(caught==null)return {kind:'drop',team:1-team};
 if(caught!==team)return {kind:'intercept',team:caught};
 return {kind:inGoal(p,dir)?'score':'pass',team};
}
const stallCount=(old,dt,marked)=>marked?old+dt:0;
const validSkills=a=>a.length===3&&a.every(v=>Number.isInteger(v)&&v>=1&&v<=5)&&a[0]+a[1]+a[2]===9;
const catchRate=skill=>[.80,.85,.90,.95,1][bound(skill,1,5)-1];
const canCatch=(skill,roll=Math.random())=>roll<catchRate(skill);
const canCut=(age,progress,height,reach,gap)=>age>=.28&&progress>.18&&height<23&&gap<=reach;
const api={field,bound,dist,inside,inGoal,restart,result,stallCount,validSkills,catchRate,canCatch,canCut};
if(typeof module==='object'&&module.exports)module.exports=api;else root.UltRules=api;
})(globalThis);
