/* Analysis fixes: no auto-added suggestion branches (auto-explore only) + reliable stop/resume button */
(function(){
  'use strict';
  if(typeof EN==='undefined')return;
  if(typeof suggest==='function')window.suggest=function(){};
  try{EN.sug=false}catch(e){}
  const hideQ=()=>{const q=document.getElementById('enq');if(q){const l=q.closest('label')||q;l.style.display='none'}};
  hideQ();
  setInterval(hideQ,1500);

  document.addEventListener('click',e=>{
    const b=e.target&&e.target.closest?e.target.closest('#enS'):null;
    if(!b)return;
    try{
      if(!EN.ready)return;
      if((typeof AX!=='undefined'&&AX.on)||EN.batch)return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if(EN.off){
        EN.off=false;EN.last=null;
        if(EN.auto)autoTrig();else analyze();
        rAnr();
        return;
      }
      EN.off=true;
      EN.pend=false;
      clearTimeout(EN.tm);
      if(EN.busy){
        EN.yn.postMessage('stop');
        setTimeout(()=>{if(EN.off&&EN.busy)EN.yn.postMessage('stop')},1200);
        setTimeout(()=>{if(EN.off&&EN.busy)EN.yn.postMessage('stop')},3000);
      }
      rAnr();
    }catch(x){}
  },true);
})();
