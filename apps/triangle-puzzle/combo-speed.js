'use strict';
// Display preference only: never sent to another player or used for game logic.
const TriangleComboSpeed=(()=>{
  const key='nakanoTriangleComboSpeed', fallback='0.5';
  const valid=v=>['0.25','0.5','0.75','1'].includes(v);
  const select=document.getElementById('combo-speed');
  let value=fallback;
  try {const saved=localStorage.getItem(key);if(valid(saved))value=saved;} catch {}
  select.value=value;
  select.addEventListener('change',()=>{
    value=valid(select.value)?select.value:fallback;
    select.value=value;
    try {localStorage.setItem(key,value);} catch {}
  });
  return {clock:()=>{
    const multiplier=1/Number(value);
    return ms=>Math.round(ms*multiplier);
  }};
})();
