/* Liquid Glass custom dropdown menu (iOS 26/27 floating glass capsules) */
(function(){
  'use strict';
  const css=document.createElement('style');
  css.textContent=''
    +'select.gs-orig{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important}'
    +'.gs-wrap{position:relative;display:inline-flex;align-items:center;max-width:100%;min-width:0}'
    +'.gs-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-height:36px;max-width:100%;padding:6px 12px 6px 15px;border-radius:999px;border:1px solid rgba(255,255,255,.72);background:linear-gradient(180deg,rgba(255,255,255,.52) 0%,rgba(255,255,255,.22) 55%,rgba(255,255,255,.34) 100%);backdrop-filter:blur(22px) saturate(185%);-webkit-backdrop-filter:blur(22px) saturate(185%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.9),inset 0 -1.5px 3px rgba(255,255,255,.25),0 6px 18px rgba(10,25,35,.12);color:var(--fg);font:inherit;font-size:12.5px;font-weight:700;line-height:1.2;cursor:pointer;user-select:none;-webkit-user-select:none;transition:transform .18s var(--spring,ease),box-shadow .18s,border-color .18s;white-space:nowrap}'
    +'.gs-btn:active{transform:scale(.95)}'
    +'.gs-btn.open{border-color:rgba(255,255,255,.95);box-shadow:inset 0 1.5px 1.5px rgba(255,255,255,.95),0 0 0 3px rgba(var(--ac-rgb,14,124,134),.22),0 8px 22px rgba(10,25,35,.16)}'
    +'.gs-btn:disabled{opacity:.48;cursor:default}'
    +'.gs-lbl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}'
    +'.gs-chev{width:14px;height:14px;flex:none;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round;stroke-linejoin:round;opacity:.78;transition:transform .22s var(--spring,ease)}'
    +'.gs-btn.open .gs-chev{transform:rotate(180deg);opacity:1;color:var(--ac)}'
    +'.ml-grid .gs-wrap,.st label .gs-wrap,.eo .gs-wrap{flex-shrink:0}'
    +'.sh select.gs-orig+.gs-wrap{width:calc(100% - 44px);margin:6px 22px}'
    +'.sh select.gs-orig+.gs-wrap .gs-btn{width:100%;min-height:44px;border-radius:999px;font-size:14px}'
    +'.sh .st select.gs-orig+.gs-wrap,.sh .eo select.gs-orig+.gs-wrap{width:auto;margin:0}'
    +'.sh .st select.gs-orig+.gs-wrap .gs-btn,.sh .eo select.gs-orig+.gs-wrap .gs-btn{width:auto;min-height:36px;border-radius:999px;font-size:13px}'
    +'#gs-bg{position:fixed;inset:0;z-index:10049;background:rgba(16,24,32,.26);backdrop-filter:blur(12px) saturate(135%);-webkit-backdrop-filter:blur(12px) saturate(135%);animation:gsFade .18s ease both}'
    +'@keyframes gsFade{from{opacity:0}to{opacity:1}}'
    +'#gs-menu{position:fixed;z-index:10050;min-width:210px;max-width:min(340px,calc(100vw - 28px));max-height:min(380px,62dvh);overflow-y:auto;-webkit-overflow-scrolling:touch;padding:6px 4px;display:flex;flex-direction:column;gap:9px;background:transparent;border:0;box-shadow:none;transform-origin:top center;animation:gsPop .26s var(--spring,cubic-bezier(.22,1.28,.36,1)) both}'
    +'#gs-menu.up{transform-origin:bottom center}'
    +'@keyframes gsPop{from{opacity:0;transform:scale(.90) translateY(-6px)}to{opacity:1;transform:none}}'
    +'.gs-opt{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:11px 18px;border-radius:999px;border:1px solid rgba(255,255,255,.72);background:linear-gradient(180deg,rgba(255,255,255,.42) 0%,rgba(255,255,255,.16) 52%,rgba(255,255,255,.28) 100%);backdrop-filter:blur(26px) saturate(195%);-webkit-backdrop-filter:blur(26px) saturate(195%);box-shadow:inset 0 1.5px 1.2px rgba(255,255,255,.88),inset 0 -2px 4px rgba(255,255,255,.22),inset 1px 0 2px rgba(255,255,255,.32),inset -1px 0 2px rgba(255,255,255,.32),0 10px 26px rgba(0,0,0,.20),0 2px 6px rgba(0,0,0,.10);color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.32);font:inherit;font-size:14.5px;font-weight:700;text-align:left;cursor:pointer;transition:transform .16s var(--spring,ease),background .15s,box-shadow .15s;box-sizing:border-box}'
    +'.gs-opt:hover{background:linear-gradient(180deg,rgba(255,255,255,.52) 0%,rgba(255,255,255,.24) 52%,rgba(255,255,255,.36) 100%)}'
    +'.gs-opt:active{transform:scale(.95)}'
    +'.gs-opt.sel{border-color:rgba(255,255,255,.92);background:linear-gradient(180deg,rgba(var(--ac-rgb,14,124,134),.78) 0%,rgba(var(--ac-rgb,14,124,134),.52) 55%,rgba(var(--ac-rgb,14,124,134),.66) 100%);box-shadow:inset 0 1.5px 1.5px rgba(255,255,255,.92),inset 0 -2px 5px rgba(255,255,255,.28),0 12px 30px rgba(var(--ac-rgb,14,124,134),.36),0 2px 8px rgba(0,0,0,.16);color:#fff}'
    +'.gs-opt:disabled{opacity:.42;cursor:default}'
    +'.gs-opt-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    +'.gs-chk{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;opacity:0;filter:drop-shadow(0 1px 2px rgba(0,0,0,.25))}'
    +'.gs-opt.sel .gs-chk{opacity:1}'
    +'@media(prefers-color-scheme:dark){:root:not([data-theme="light"]) .gs-btn{border-color:rgba(255,255,255,.30);background:linear-gradient(180deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,.07) 55%,rgba(255,255,255,.13) 100%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.36),inset 0 -1.5px 3px rgba(0,0,0,.25),0 6px 18px rgba(0,0,0,.32)}:root:not([data-theme="light"]) .gs-opt{border-color:rgba(255,255,255,.38);background:linear-gradient(180deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,.08) 52%,rgba(255,255,255,.15) 100%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.48),inset 0 -2px 4px rgba(255,255,255,.10),0 12px 28px rgba(0,0,0,.42)}}'
    +':root[data-theme="dark"] .gs-btn{border-color:rgba(255,255,255,.30);background:linear-gradient(180deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,.07) 55%,rgba(255,255,255,.13) 100%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.36),inset 0 -1.5px 3px rgba(0,0,0,.25),0 6px 18px rgba(0,0,0,.32)}'
    +':root[data-theme="dark"] .gs-opt{border-color:rgba(255,255,255,.38);background:linear-gradient(180deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,.08) 52%,rgba(255,255,255,.15) 100%);box-shadow:inset 0 1.5px 1px rgba(255,255,255,.48),inset 0 -2px 4px rgba(255,255,255,.10),0 12px 28px rgba(0,0,0,.42)}'
    +':root[data-glass="off"] #gs-bg{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.45)}'
    +':root[data-glass="off"] .gs-btn,:root[data-glass="off"] .gs-opt{backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--lg-surface-strong);color:var(--fg);text-shadow:none;border-color:var(--lg-border);box-shadow:var(--lg-shadow-sm)}'
    +':root[data-glass="off"] .gs-opt.sel{background:var(--ac);color:#fff}'
    +':root[data-big="1"] .gs-btn{min-height:44px;padding:8px 14px 8px 16px;font-size:13.5px}'
    +':root[data-big="1"] .gs-opt{min-height:54px;padding:13px 20px;font-size:15.5px}';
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

    /* Position floating glass capsules cleanly below or above trigger without clipping viewport */
    const r=btn.getBoundingClientRect();
    const mw=Math.max(r.width,220,menu.offsetWidth||220);
    menu.style.minWidth=Math.min(mw,window.innerWidth-28)+'px';
    const mh=menu.offsetHeight||200;
    const spaceBelow=window.innerHeight-r.bottom-14;
    const spaceAbove=r.top-14;
    let top=r.bottom+8;
    if(spaceBelow<mh&&spaceAbove>spaceBelow){
      top=Math.max(14,r.top-mh-8);
      menu.classList.add('up');
    }else if(top+mh>window.innerHeight-14){
      top=Math.max(14,window.innerHeight-mh-14);
    }
    let left=r.left+(r.width-(menu.offsetWidth||mw))/2;
    const finalW=menu.offsetWidth||mw;
    if(left+finalW>window.innerWidth-14)left=window.innerWidth-finalW-14;
    if(left<14)left=14;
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
