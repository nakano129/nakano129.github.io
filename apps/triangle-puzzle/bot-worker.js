'use strict';
importScripts('engine.js','duel.js','bot.js');
const models={};
self.onmessage=({data:{token,mode,snap,level}})=>{
  const model=models[mode] ||= TrianglePuzzle.catalog(mode);
  const start=performance.now(), move=TriangleBot.choose(model,snap,level);
  self.postMessage({token,move,elapsed:performance.now()-start});
};
