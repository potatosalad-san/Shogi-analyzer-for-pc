/* Header bar: AI play button */
(function(){
  'use strict';
  const hd=document.querySelector('header');
  if(!hd||document.getElementById('lp-play'))return;
  const css=document.createElement('style');
  css.textContent='body.pl-q .ov{visibility:hidden!important}';
  document.head.appendChild(css);
  const b=document.createElement('button');
  b.type='button';
  b.className='ib';
  b.id='lp-play';
  b.textContent='対局';
  b.style.cssText='width:auto;padding:0 12px;height:34px;font-size:12px;font-weight:600;white-space:nowrap';
  b.onclick=()=>{
    if(document.body.classList.contains('pl-on')){
      const e=document.getElementById('pl-end');
      if(e)e.click();
      return;
    }
    let v='home';
    try{v=view}catch(x){}
    if(v==='home'){
      const f=document.getElementById('fa6');
      if(f){f.click();return}
    }
    const m=document.getElementById('mn');
    if(!m)return;
    document.body.classList.add('pl-q');
    m.click();
    setTimeout(()=>{
      const it=[...document.querySelectorAll('.ov .sh div')].find(d=>!d.children.length&&/^AIと対局/.test(d.textContent.trim()));
      if(it){it.click()}
      else{
        const ov=document.querySelector('.ov');
        if(ov)ov.remove();
        if(typeof toast==='function')toast('対局を開けませんでした');
      }
      document.body.classList.remove('pl-q');
    },40);
  };
  function place(){
    const ref=document.getElementById('lp-eng')||document.getElementById('cs')||document.getElementById('mn');
    if(ref&&ref.parentNode===hd){if(b.nextSibling!==ref||b.parentNode!==hd)hd.insertBefore(b,ref)}
    else if(!b.parentNode)hd.appendChild(b);
    let v='home';
    try{v=view}catch(x){}
    b.style.display=(v==='home'||v==='game')?'':'none';
    b.textContent=document.body.classList.contains('pl-on')?'対局終了':'対局';
  }
  place();
  setInterval(place,600);
})();
