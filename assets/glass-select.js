/* Liquid Glass custom dropdown menu replacing native <select> popups */
(function(){
  'use strict';
  const css=document.createElement('style');
  css.textContent=''
    +'select.gs-orig{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important}'
    +'.gs-wrap{position:relative;display:inline-flex;align-items:center;max-width:100%;min-width:0}'
    +'.gs-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-height:34px;max-width:100%;padding:6px 12px 6px 14px;border-radius:999px;border:1px solid var(--lg-border);background:var(--lg-surface-strong);backdrop-filter:var(--lg-blur);-webkit-backdrop-filter:var(--lg-blur);box-shadow:var(--lg-shadow-sm);color:var(--fg);font:inherit;font-size:12.5px;font-weight:600;line-height:1.2;cursor:pointer;user-select:none;-webkit-user-select:none;transition:transform .16s var(--spring,ease),background .15s,border-color .15s;white-space:nowrap}'
    +'.gs-btn:hover{background:var(--lg-surface)}'
    +'.gs-btn:active{transform:scale(.96)}'
    +'.gs-btn.open{border-color:var(--ac);box-shadow:0 0 0 3px rgba(var(--ac-rgb,14,124,134),.18),var(--lg-shadow-sm)}'
    +'.gs-btn:disabled{opacity:.48;cursor:default}'
    +'.gs-lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}'
    +'.gs-chev{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;opacity:.72;transition:transform .2s var(--spring,ease)}'
    +'.gs-btn.open .gs-chev{transform:rotate(180deg);opacity:1;color:var(--ac)}'
    +'.ml-grid .gs-wrap,.st label .gs-wrap,.eo .gs-wrap{flex-shrink:0}'
    +'.sh select.gs-orig+.gs-wrap{width:calc(100% - 44px);margin:6px 22px}'
    +'.sh select.gs-orig+.gs-wrap .gs-btn{width:100%;min-height:42px;border-radius:16px;font-size:14px}'
    +'.sh .st select.gs-orig+.gs-wrap,.sh .eo select.gs-orig+.gs-wrap{width:auto;margin:0}'
    +'.sh .st select.gs-orig+.gs-wrap .gs-btn,.sh .eo select.gs-orig+.gs-wrap .gs-btn{width:auto;min-height:34px;border-radius:999px;font-size:13px}'
    +'#gs-bg{position:fixed;inset:0;z-index:10049;background:transparent}'
    +'#gs-menu{position:fixed;z-index:10050;min-width:168px;max-width:min(320px,calc(100vw - 24px));max-height:min(320px,52dvh);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px;border-radius:20px;background:var(--lg-surface-strong);backdrop-filter:var(--lg-blur-heavy);-webkit-backdrop-filter:var(--lg-blur-heavy);border:1px solid var(--lg-border);box-shadow:var(--lg-shadow);transform-origin:top center;animation:gsPop .22s var(--spring,cubic-bezier(.22,1.28,.36,1)) both}'
    +'#gs-menu.up{transform-origin:bottom center}'
    +'@keyframes gsPop{from{opacity:0;transform:scale(.92) translateY(-4px)}to{opacity:1;transform:none}}'
    +'.gs-opt{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--fg);font:inherit;font-size:13.5px;font-weight:500;text-align:left;padding:9px 12px;border-radius:13px;cursor:pointer;transition:background .12s,color .12s}'
    +'.gs-opt:hover,.gs-opt:active{background:var(--sel,rgba(14,124,134,.14))}'
    +'.gs-opt.sel{background:var(--lg-tint-soft);color:var(--ac);font-weight:700}'
    +'.gs-opt:disabled{opacity:.42;cursor:default}'
    +'.gs-opt-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    +'.gs-chk{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;opacity:0}'
    +'.gs-opt.sel .gs-chk{opacity:1}'
    +':root[data-big="1"] .gs-btn{min-height:42px;padding:8px 14px 8px 16px;font-size:13.5px}'
    +':root[data-big="1"] .gs-opt{padding:11px 14px;font-size:14.5px}';
  document.head.appendChild(css);

  const CHEV='<svg class="gs-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const CHK='<svg class="gs-chk" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>';
  const map=new WeakMap();
  let active=null;

  function closeMenu(){
    if(!active)return;
    const {bg,menu,btn}=active;
    active=null;
    if(btn)btn.classList.remove('open');
    if(bg&&bg.parentNode)bg.remove();
    if(menu&&menu.parentNode)menu.remove();
  }

  function syncLabel(sel){
    const rec=map.get(sel);
    if(!rec)return;
    const opt=sel.options[sel.selectedIndex];
    rec.lbl.textContent=opt?opt.textContent:'';
    rec.btn.disabled=!!sel.disabled;
    const hidden=sel.style.display==='none'||sel.hidden;
    rec.wrap.style.display=hidden?'none':'';
  }

  function openMenu(sel,btn){
    if(active&&active.sel===sel){closeMenu();return}
    closeMenu();
    if(sel.disabled)return;

    const bg=document.createElement('div');
    bg.id='gs-bg';
    bg.onclick=closeMenu;

    const menu=document.createElement('div');
    menu.id='gs-menu';
    menu.setAttribute('role','listbox');

    const opts=[...sel.options];
    opts.forEach((o,idx)=>{
      const item=document.createElement('button');
      item.type='button';
      item.className='gs-opt'+(idx===sel.selectedIndex?' sel':'');
      item.disabled=!!o.disabled;
      item.innerHTML='<span class="gs-opt-t"></span>'+CHK;
      item.querySelector('.gs-opt-t').textContent=o.textContent;
      item.onclick=()=>{
        const changed=sel.selectedIndex!==idx;
        sel.selectedIndex=idx;
        sel.value=o.value;
        syncLabel(sel);
        closeMenu();
        if(changed){
          sel.dispatchEvent(new Event('input',{bubbles:true}));
          sel.dispatchEvent(new Event('change',{bubbles:true}));
        }
      };
      menu.appendChild(item);
    });

    document.body.appendChild(bg);
    document.body.appendChild(menu);
    btn.classList.add('open');

    /* Position menu cleanly below or above trigger without clipping viewport */
    const r=btn.getBoundingClientRect();
    const mw=Math.max(r.width,menu.offsetWidth||168);
    menu.style.minWidth=Math.min(mw,window.innerWidth-24)+'px';
    const mh=menu.offsetHeight||180;
    const spaceBelow=window.innerHeight-r.bottom-12;
    const spaceAbove=r.top-12;
    let top=r.bottom+6;
    if(spaceBelow<mh&&spaceAbove>spaceBelow){
      top=Math.max(12,r.top-mh-6);
      menu.classList.add('up');
    }else if(top+mh>window.innerHeight-12){
      top=Math.max(12,window.innerHeight-mh-12);
    }
    let left=r.left;
    const finalW=menu.offsetWidth||mw;
    if(left+finalW>window.innerWidth-12)left=window.innerWidth-finalW-12;
    if(left<12)left=12;
    menu.style.top=Math.round(top)+'px';
    menu.style.left=Math.round(left)+'px';

    const curItem=menu.querySelector('.gs-opt.sel');
    if(curItem)try{curItem.scrollIntoView({block:'nearest'})}catch(e){}

    active={sel,btn,bg,menu};
  }

  function enhance(sel){
    if(!sel||sel.tagName!=='SELECT'||map.has(sel)||sel.multiple||(sel.size&&sel.size>1))return;
    sel.classList.add('gs-orig');
    const wrap=document.createElement('span');
    wrap.className='gs-wrap';
    const btn=document.createElement('button');
    btn.type='button';
    btn.className='gs-btn';
    btn.innerHTML='<span class="gs-lbl"></span>'+CHEV;
    const lbl=btn.querySelector('.gs-lbl');
    btn.onclick=e=>{e.preventDefault();e.stopPropagation();openMenu(sel,btn)};
    wrap.appendChild(btn);
    if(sel.parentNode)sel.parentNode.insertBefore(wrap,sel.nextSibling);
    map.set(sel,{wrap,btn,lbl});
    sel.addEventListener('change',()=>syncLabel(sel));
    new MutationObserver(()=>syncLabel(sel)).observe(sel,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled','style','hidden']});
    syncLabel(sel);
  }

  function scan(){
    document.querySelectorAll('select').forEach(s=>{
      if(!map.has(s))enhance(s);
      else syncLabel(s);
    });
  }

  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
  window.addEventListener('resize',closeMenu);

  let pending=false;
  new MutationObserver(()=>{
    if(pending)return;
    pending=true;
    requestAnimationFrame(()=>{pending=false;scan()});
  }).observe(document.body,{childList:true,subtree:true});

  scan();
  setInterval(()=>{
    document.querySelectorAll('select.gs-orig').forEach(syncLabel);
  },800);
})();
