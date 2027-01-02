(function(exports){
const LABELS=['優','良','可','がんばろう'], BASE=[150,100,50,0];
function make(bpm,count){bpm=Math.min(600,Math.max(10,Math.round(Number(bpm)||120)));count=Math.max(1,Math.min(600,Math.round(Number(count)||32)));return {bpm,count,interval:60/bpm,records:[],next:0,score:0,combo:0,maxCombo:0,counts:[0,0,0,0],absSum:0,taps:0,extra:0}}
function thresholds(interval){return [Math.min(.06,.12*interval),Math.min(.12,.24*interval),Math.min(.20,.42*interval)]}
function grade(delta,interval){let d=Math.abs(delta),t=thresholds(interval);return d<=t[0]+1e-8?0:d<=t[1]+1e-8?1:d<=t[2]+1e-8?2:3}
function multiplier(combo){return combo>=20?2:combo>=10?1.5:1}
function perfectScore(count){let score=0;for(let n=1;n<=count;n++)score+=150*multiplier(n);return score}
function canUnlock(score, count, minute){return !!minute && score>=Math.ceil(perfectScore(count)*.8)}
function record(s,delta){if(s.next>=s.count)return null;let g=delta==null?3:grade(delta,s.interval);s.combo=g===3?0:s.combo+1;s.maxCombo=Math.max(s.maxCombo,s.combo);let points=BASE[g]*multiplier(s.combo);s.score+=points;s.counts[g]++;if(delta!=null){s.absSum+=Math.abs(delta);s.taps++}let r={index:s.next++,grade:g,label:LABELS[g],delta,points,combo:s.combo,multiplier:multiplier(s.combo)};s.records.push(r);return r}
function advance(s,time,grace=0){let last=null;while(s.next<s.count&&time>=(s.next+.5)*s.interval+grace-1e-8)last=record(s,null);return last}
function tap(s,time){if(time<-.5*s.interval||s.next>=s.count)return null;let index=Math.floor(time/s.interval+.5);if(index<0||index>=s.count)return null;if(index<s.next){s.extra++;s.combo=0;return {extra:true,points:0,combo:0,multiplier:1,label:'1拍に1回'};}while(s.next<index)record(s,null);return record(s,time-index*s.interval)}
Object.assign(exports,{make,thresholds,grade,multiplier,perfectScore,canUnlock,record,advance,tap,LABELS,BASE})
})(typeof module!=='undefined'?module.exports:(window.RhythmEngine={}));
