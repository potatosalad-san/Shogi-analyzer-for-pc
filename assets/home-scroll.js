/* Kifu list smooth native momentum scrolling + card GPU optimization */
(function(){
  'use strict';

  /* Block home-quick.js manual non-passive touchmove scroll hijack so native OS momentum scrolling works */
  const origAdd=Document.prototype.addEventListener;
  Document.prototype.addEventListener=function(type,listener,options){
    if(type==='touchmove'&&typeof listener==='function'){
      const isCapture=typeof options==='boolean'?options:!!(options&&options.capture);
      const isNonPassive=typeof options==='object'&&options!==null&&options.passive===false;
      if(isCapture&&isNonPassive){
        const src=String(listener);
        if(src.indexOf('tscroll')>=0&&src.indexOf('scrollTop')>=0){
          return;
        }
      }
    }
    return origAdd.call(this,type,listener,options);
  };

  /* Remove heavy per-card backdrop-filter and optimize scroll container */
  if(!document.getElementById('senri-home-scroll')){
    const st=document.createElement('style');
    st.id='senri-home-scroll';
    st.textContent=''
      +'.home-panel{-webkit-overflow-scrolling:touch!important;scroll-behavior:auto!important;will-change:scroll-position}'
      +'#list .it,#hq-res .it,#hq .hq-cont{'
      +'backdrop-filter:none!important;-webkit-backdrop-filter:none!important;'
      +'background:rgba(250,253,254,.94);'
      +'contain:layout style paint;'
      +'}'
      +'#list .it,#hq-res .it{content-visibility:auto;contain-intrinsic-size:auto 72px}'
      +'@media(prefers-color-scheme:dark){'
      +':root:not([data-theme="light"]) #list .it,'
      +':root:not([data-theme="light"]) #hq-res .it,'
      +':root:not([data-theme="light"]) #hq .hq-cont{background:rgba(28,40,50,.94)}'
      +'}'
      +':root[data-theme="dark"] #list .it,'
      +':root[data-theme="dark"] #hq-res .it,'
      +':root[data-theme="dark"] #hq .hq-cont{background:rgba(28,40,50,.94)}';
    document.head.appendChild(st);
  }
})();
