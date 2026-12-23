(function(){
  const P={
    back:'<path d="m15 5-7 7 7 7"/>',
    prev:'<path d="m15 5-7 7 7 7"/>',
    next:'<path d="m9 5 7 7-7 7"/>',
    first:'<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    last:'<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    redo:'<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
    dots:'<circle cx="12" cy="5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.6" fill="currentColor" stroke="none"/>',
    sliders:'<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    flip:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
    chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/>',
    tree:'<path d="M12 21V10M12 16l-6-6M12 13l6-6M12 10V4"/><circle cx="6" cy="8.5" r="1.8"/><circle cx="18" cy="5.5" r="1.8"/><circle cx="12" cy="3" r="1.8"/>',
    login:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/>',
    cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
    cloudok:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="m9 13 2 2 4-4"/>',
    warn:'<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3"/><path d="M12 9v4M12 17h.01"/>',
    book:'<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    trash:'<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>',
    cog:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
    shield:'<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.5 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1z"/>',
    piece:'<path d="M12 3 18 7l2 14H4L6 7z"/>',
    tray:'<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    clip:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    folderplus:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M12 10v6M9 13h6"/>',
    folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9L9.6 3.9A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/><path d="M8 13h8"/><path d="m13 10 3 3-3 3"/>',
    clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    merge:'<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M6 21V9a9 9 0 0 0 9 9"/>',
    user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    pencil:'<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
    share:'<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    cpu:'<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v2M15 2v2M9 20v2M15 20v2M2 9h2M2 15h2M20 9h2M20 15h2"/>',
    pin:'<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    pinOff:'<path d="M12 17v5"/><path d="M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89"/><path d="m2 2 20 20"/><path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"/>',
    tag:'<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>'
  };
  const ic=(n,c)=>'<svg class="ic'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+(P[n]||'')+'</svg>';

  const st=document.createElement('style');
  st.textContent='.ic{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}'
    +'.ib .ic{width:19px;height:19px}#ctl .ic{width:22px;height:22px}#ctl button{display:flex;align-items:center;justify-content:center}'
    +'.pill{display:inline-flex;align-items:center;gap:6px}.pill .ic{width:16px;height:16px}'
    +'.fabi .ic{width:18px;height:18px}.sh .icr{display:flex;align-items:center;gap:12px}'
    +'.ic-spin{animation:icspin 1s linear infinite}.ic-pulse{animation:icpulse 1.4s ease-in-out infinite}'
    +'@keyframes icspin{to{transform:rotate(360deg)}}@keyframes icpulse{50%{opacity:.4}}';
  document.head.appendChild(st);

  const BTN={bk:['back','戻る'],undo:['undo','変更を戻す'],redo:['redo','変更を進める'],mn:['dots','メニュー'],'lp-eng':['sliders','エンジン設定'],b0:['first','最初の手'],b1:['prev','1手戻る'],b2:['next','1手進む'],b3:['last','最後の手'],fl:['flip','盤面を反転'],ba:['chart','解析'],tb:['tree','分岐ツリー']};
  const TAB={nki:['book','棋譜'],ntr:['target','練習'],ntrsh:['trash','ごみ箱'],nhint:['bulb','ヒント'],nst:['cog','設定'],nlic:['shield','ライセンス']};
  const FAB={fa4:'piece',fa3:'tray',fa2:'clip',fa1:'plus',fa5:'folderplus'};
  const ROW={
    '設定':'cog',
    'ヒント':'bulb',
    'ライセンス':'shield',
    'AI設定':'sliders',
    '探索の設定':'sliders',
    '探索の設定（AI）':'sliders',
    '探索の設定（時間・深さ・スレッド・ハッシュ）':'sliders',
    '棋譜を固定':'pin',
    '固定を解除':'pinOff',
    '区分を設定（実戦 / 定跡）':'tag',
    '設定（書体・色・判定）':'cog',
    'この棋譜で手順練習':'target',
    '実戦の振り返り（ミス一覧）':'clock',
    '研究棋譜に取り込む（初見の変化）':'merge',
    '自分の手番を設定':'user',
    'フォルダへ移動':'folder',
    '名前を変更':'pencil',
    '書き出し・コピー':'share',
    'ごみ箱へ移動':'trash',
    'エンジンの選択':'cpu',
    '今すぐ同期':'cloudok',
    'ログアウト':'login'
  };
  const CS={off:['login','ログイン'],sync:['flip','同期中','ic-spin'],wait:['cloud','同期待ち','ic-pulse'],ok:['cloudok','同期済み'],err:['warn','同期エラー']};

  function rowIcon(t){
    if(ROW[t])return ROW[t];
    if(t.indexOf('探索の設定')===0||t.indexOf('AI設定')===0)return 'sliders';
    if(t.indexOf('書き出し')>=0)return 'share';
    if(t.indexOf('コピー')>=0)return 'clip';
    if(t.indexOf('ファイル保存')>=0||t.indexOf('ダウンロード')>=0)return 'tray';
    if(t.indexOf('ごみ箱')>=0||t.indexOf('削除')>=0)return 'trash';
    if(t.indexOf('フォルダ')>=0)return 'folder';
    if(t.indexOf('局面')>=0)return 'piece';
    if(t.indexOf('設定')>=0)return 'cog';
    return null;
  }

  function cloud(){
    const b=document.getElementById('cs');if(!b)return;
    const s=b.dataset.s||'off',m=CS[s]||CS.off;
    if(b.querySelector('svg')&&b.dataset.icn===s)return;
    b.dataset.icn=s;b.innerHTML=ic(m[0],m[2]);
    b.setAttribute('aria-label',m[1]);b.title=m[1];
  }
  function run(){
    Object.keys(BTN).forEach(id=>{
      const e=document.getElementById(id);
      if(!e||e.querySelector('svg'))return;
      e.innerHTML=ic(BTN[id][0]);
      e.setAttribute('aria-label',BTN[id][1]);
      if(!e.title)e.title=BTN[id][1];
      if(id==='lp-eng'){e.style.width='36px';e.style.height='36px';e.style.padding='0'}
    });
    Object.keys(TAB).forEach(id=>{
      const e=document.getElementById(id);
      if(!e||e.querySelector('svg'))return;
      e.innerHTML=ic(TAB[id][0])+'<span>'+TAB[id][1]+'</span>';
    });
    Object.keys(FAB).forEach(id=>{
      const s=document.querySelector('#'+id+' span');
      if(s&&!s.querySelector('svg'))s.innerHTML=ic(FAB[id]);
    });
    document.querySelectorAll('.ov .sh > div').forEach(d=>{
      if(d.dataset.ic||d.children.length)return;
      const t=d.textContent.trim();
      const n=rowIcon(t);
      if(!n)return;
      d.dataset.ic='1';d.classList.add('icr');
      d.innerHTML=ic(n)+'<span>'+t+'</span>';
    });
    cloud();
  }
  let pending=false;
  new MutationObserver(()=>{
    if(pending)return;
    pending=true;
    requestAnimationFrame(()=>{pending=false;run()});
  }).observe(document.body,{childList:true,subtree:true});
  run();
})();
