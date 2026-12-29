(function () {
  const API_URL = 'https://senri-board-api-492335758380.asia-northeast1.run.app/predict';
  const PIECE_MAP = {
    P: '歩', L: '香', N: '桂', S: '銀', G: '金', B: '角', R: '飛', K: '玉',
    '+P': 'と', '+L': '杏', '+N': '圭', '+S': '全', '+B': '馬', '+R': '龍',
  };
  let dbg = [];

  function fromSfen(sfen) {
    const parts = String(sfen || '').trim().split(/\s+/);
    const rows = (parts[0] || '').split('/');
    const b = Array.from({ length: 10 }, () => Array(10).fill(null));
    for (let y = 1; y <= 9 && y - 1 < rows.length; y++) {
      const row = rows[y - 1];
      let x = 9;
      for (let i = 0; i < row.length && x >= 1; i++) {
        const ch = row[i];
        if (ch >= '1' && ch <= '9') {
          x -= parseInt(ch, 10);
          continue;
        }
        let key = ch;
        let promoted = false;
        if (ch === '+' && i + 1 < row.length) {
          promoted = true;
          key = row[++i];
        }
        const side = key === key.toLowerCase() ? 1 : 0;
        const p = PIECE_MAP[(promoted ? '+' : '') + key.toUpperCase()];
        if (p) b[y][x] = { p, s: side };
        x--;
      }
    }
    const h = [{}, {}];
    const handStr = parts[2] || '-';
    if (handStr && handStr !== '-') {
      let num = '';
      for (let i = 0; i < handStr.length; i++) {
        const ch = handStr[i];
        if (ch >= '0' && ch <= '9') {
          num += ch;
          continue;
        }
        const side = ch === ch.toLowerCase() ? 1 : 0;
        const p = PIECE_MAP[ch.toUpperCase()];
        if (p) h[side][p] = (h[side][p] || 0) + (num ? parseInt(num, 10) : 1);
        num = '';
      }
    }
    const side = parts[1] === 'w' ? 1 : 0;
    return { b, h, side, last: null };
  }

  window.fromSfen = fromSfen;

  const origOpenGame = window.openGame;
  if (typeof origOpenGame === 'function') {
    window.openGame = function (o) {
      origOpenGame(o);
      if (o && o.root && o.root.sfen) {
        o.root.st = fromSfen(o.root.sfen);
        if (typeof window.rGame === 'function') window.rGame();
      }
    };
  }

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async function readTokenOnce() {
    try {
      const fb = window.firebase;
      const u = fb && fb.auth && fb.auth().currentUser;
      if (u && u.uid) {
        const t = await u.getIdToken();
        if (t) return t;
      }
      dbg.push('sdk:' + (fb ? 'nouser' : 'none'));
    } catch (_) {
      dbg.push('sdk:err');
    }

    try {
      if (typeof indexedDB !== 'undefined') {
        const rec = await new Promise((resolve) => {
          let done = false;
          const finish = (v) => { if (!done) { done = true; resolve(v); } };
          try {
            const req = indexedDB.open('firebaseLocalStorageDb');
            req.onupgradeneeded = () => {
              try { req.transaction.abort(); } catch (_) {}
              finish(null);
            };
            req.onerror = () => finish(null);
            req.onsuccess = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains('firebaseLocalStorage')) {
                db.close();
                dbg.push('idb:nostore');
                finish(null);
                return;
              }
              const tx = db.transaction('firebaseLocalStorage', 'readonly');
              const g = tx.objectStore('firebaseLocalStorage').getAll();
              g.onerror = () => { db.close(); finish(null); };
              g.onsuccess = () => {
                const rows = g.result || [];
                db.close();
                const hit = rows.find((r) => r && r.value && r.value.uid);
                if (!hit) dbg.push('idb:rows' + rows.length);
                finish(hit ? hit.value : null);
              };
            };
          } catch (_) {
            finish(null);
          }
          setTimeout(() => finish(null), 2000);
        });
        const t = rec && rec.stsTokenManager && rec.stsTokenManager.accessToken;
        if (t) return t;
      } else {
        dbg.push('idb:none');
      }
    } catch (_) {
      dbg.push('idb:err');
    }

    try {
      let found = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf('firebase:authUser:') === 0) {
          found++;
          const v = JSON.parse(localStorage.getItem(k) || 'null');
          const t = v && v.stsTokenManager && v.stsTokenManager.accessToken;
          if (t) return t;
        }
      }
      dbg.push('ls:' + found);
    } catch (_) {
      dbg.push('ls:err');
    }

    return null;
  }

  async function getIdToken() {
    dbg = [];
    for (let i = 0; i < 8; i++) {
      const t = await readTokenOnce();
      if (t) return t;
      if (i < 7) await sleep(500);
    }
    return null;
  }

  async function importFromPhoto() {
    if (typeof window.toast === 'function') window.toast('ログイン状態を確認中…');
    const token = await getIdToken();
    if (!token) {
      if (typeof window.toast === 'function') window.toast('写真からの盤面読込にはログインが必要です [v2 ' + dbg.slice(-4).join(',') + ']');
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      if (typeof window.toast === 'function') window.toast('写真を解析中…（初回は数秒かかります）');
      try {
        const fd = new FormData();
        fd.append('file', file, file.name || 'board.jpg');
        fd.append('use_hand', 'true');
        const res = await fetch(API_URL, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
          body: fd,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.sfen) {
          throw new Error(data.detail || 'HTTP ' + res.status);
        }
        const now = new Date();
        const stamp = (now.getMonth() + 1) + '/' + now.getDate() + ' ' +
          String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
        const title = '写真から読込 ' + stamp;
        const root = { ch: [], c: '', sfen: data.sfen };
        const o = window.mkGame(title, root);
        window.openGame(o);
        if (typeof window.save === 'function') window.save();
        const lowCount = Array.isArray(data.low_confidence) ? data.low_confidence.length : 0;
        const msg = lowCount > 0
          ? '盤面を読み込みました（要確認マス: ' + lowCount + '件）'
          : '盤面を読み込みました！';
        if (typeof window.toast === 'function') window.toast(msg);
      } catch (e) {
        if (typeof window.toast === 'function') window.toast('写真解析に失敗しました: ' + (e.message || e));
      }
    };
    input.click();
  }

  window.importFromPhoto = importFromPhoto;

  function mountButton() {
    if (document.getElementById('senri-photo-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'senri-photo-btn';
    btn.type = 'button';
    btn.textContent = '📷 写真読込';
    btn.title = '写真から将棋盤を読み込む';
    btn.style.cssText = [
      'position:fixed',
      'right:14px',
      'bottom:14px',
      'z-index:900',
      'padding:10px 14px',
      'border-radius:999px',
      'border:1px solid var(--lg-border,rgba(18,42,52,.18))',
      'background:var(--ac,#1e3a5f)',
      'color:#fff',
      'font-size:13px',
      'font-weight:600',
      'box-shadow:0 4px 14px rgba(0,0,0,.22)',
      'cursor:pointer',
    ].join(';');
    btn.onclick = importFromPhoto;
    document.body.appendChild(btn);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
