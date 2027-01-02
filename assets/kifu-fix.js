/* SENRI Kifu Parser & Exporter Fix (branches, full-width numbers, 不成, KI2/abbreviated moves, standard KIF export order) */
(function () {
  'use strict';

  const FW = '０１２３４５６７８９';
  const RK = '一二三四五六七八九';
  const NORM_MAP = { '成香': '杏', '成桂': '圭', '成銀': '全', '竜': '龍', '王': '玉' };
  const DROP_SET = new Set(['歩', '香', '桂', '銀', '金', '角', '飛']);

  function toHalf(s) {
    return String(s || '').replace(/[０-９]/g, (c) => String(FW.indexOf(c)));
  }

  function applyHandicap(st, name) {
    const rm = (x, y) => { st.b[y][x] = null; };
    if (/香落ち/.test(name)) { rm(1, 1); st.side = 1; }
    else if (/右香落ち/.test(name)) { rm(9, 1); st.side = 1; }
    else if (/角落ち/.test(name)) { rm(2, 2); st.side = 1; }
    else if (/飛車落ち/.test(name) && !/飛香/.test(name)) { rm(8, 2); st.side = 1; }
    else if (/飛香落ち/.test(name)) { rm(8, 2); rm(1, 1); st.side = 1; }
    else if (/二枚落ち/.test(name)) { rm(2, 2); rm(8, 2); st.side = 1; }
    else if (/四枚落ち/.test(name)) { rm(2, 2); rm(8, 2); rm(1, 1); rm(9, 1); st.side = 1; }
    else if (/六枚落ち/.test(name)) { rm(2, 2); rm(8, 2); rm(1, 1); rm(9, 1); rm(2, 1); rm(8, 1); st.side = 1; }
  }

  function isPathClear(b, fx, fy, tx, ty) {
    const dx = Math.sign(tx - fx);
    const dy = Math.sign(ty - fy);
    let x = fx + dx;
    let y = fy + dy;
    while (x !== tx || y !== ty) {
      if (x < 1 || x > 9 || y < 1 || y > 9) return false;
      if (b[y][x]) return false;
      x += dx;
      y += dy;
    }
    return true;
  }

  function canPieceReach(b, fx, fy, tx, ty, piece, side) {
    if (fx === tx && fy === ty) return false;
    const dx = tx - fx;
    const dy = ty - fy;
    const fwd = side === 0 ? -1 : 1;
    const adx = Math.abs(dx);
    const ady = Math.abs(dy);

    switch (piece) {
      case '歩':
        return dx === 0 && dy === fwd;
      case '香':
        return dx === 0 && Math.sign(dy) === fwd && isPathClear(b, fx, fy, tx, ty);
      case '桂':
        return adx === 1 && dy === fwd * 2;
      case '銀':
        return (adx <= 1 && dy === fwd) || (adx === 1 && dy === -fwd);
      case '金':
      case 'と':
      case '杏':
      case '圭':
      case '全':
        return (adx <= 1 && ady <= 1) && !(adx === 1 && dy === -fwd);
      case '玉':
        return adx <= 1 && ady <= 1;
      case '角':
        return adx === ady && isPathClear(b, fx, fy, tx, ty);
      case '飛':
        return (dx === 0 || dy === 0) && isPathClear(b, fx, fy, tx, ty);
      case '馬':
        return (adx <= 1 && ady <= 1) || (adx === ady && isPathClear(b, fx, fy, tx, ty));
      case '龍':
        return (adx <= 1 && ady <= 1) || ((dx === 0 || dy === 0) && isPathClear(b, fx, fy, tx, ty));
      default:
        return false;
    }
  }

  function resolveMoveFromBoard(st, tx, ty, piece, mod, pro, explicitDrop) {
    const side = st.side;
    const handCount = (st.h && st.h[side] && st.h[side][piece]) || 0;

    if (explicitDrop) {
      if (DROP_SET.has(piece) && !st.b[ty][tx]) {
        return { drop: piece, tx, ty };
      }
      return null;
    }

    const cands = [];
    for (let fy = 1; fy <= 9; fy++) {
      for (let fx = 1; fx <= 9; fx++) {
        const cell = st.b[fy][fx];
        if (!cell || cell.s !== side || cell.p !== piece) continue;
        if (canPieceReach(st.b, fx, fy, tx, ty, piece, side)) {
          cands.push({ fx, fy });
        }
      }
    }

    if (cands.length === 0) {
      if (DROP_SET.has(piece) && handCount > 0 && !st.b[ty][tx]) {
        return { drop: piece, tx, ty };
      }
      return null;
    }

    if (cands.length === 1 || !mod) {
      const pick = cands[0];
      return { fx: pick.fx, fy: pick.fy, tx, ty, pro: !!pro };
    }

    const fwd = side === 0 ? -1 : 1;
    let filtered = cands.slice();

    if (/直/.test(mod)) {
      const f = filtered.filter((c) => c.fx === tx && Math.sign(ty - c.fy) === fwd);
      if (f.length) filtered = f;
    }
    if (/上|行|入/.test(mod)) {
      const f = filtered.filter((c) => Math.sign(ty - c.fy) === fwd);
      if (f.length) filtered = f;
    } else if (/引/.test(mod)) {
      const f = filtered.filter((c) => Math.sign(ty - c.fy) === -fwd);
      if (f.length) filtered = f;
    } else if (/寄/.test(mod)) {
      const f = filtered.filter((c) => c.fy === ty);
      if (f.length) filtered = f;
    }

    if (filtered.length > 1) {
      if (/右/.test(mod)) {
        filtered.sort((a, b) => (side === 0 ? a.fx - b.fx : b.fx - a.fx));
      } else if (/左/.test(mod)) {
        filtered.sort((a, b) => (side === 0 ? b.fx - a.fx : a.fx - b.fx));
      }
    }

    const pick = filtered[0];
    return { fx: pick.fx, fy: pick.fy, tx, ty, pro: !!pro };
  }

  const MOVE_RE = /^(?:(\d+)\s+)?(?:[▲△☗☖]\s*)?(同[\s　]*|[1-9][一二三四五六七八九1-9])(成香|成桂|成銀|[歩香桂銀金角飛玉王と杏圭全馬龍竜])([右左直上引寄行入]*)(不成|成)?(?:(打)|\((\d)(\d)\))?/;

  function parseKifEnhanced(tx) {
    const root = { ch: [], c: '' };
    root.st = typeof window.init === 'function' ? window.init() : null;

    let path = [];
    const lines = [path];
    let n = root;
    let skipLine = false;

    function branchTo(moveNum) {
      const depth = Math.max(0, moveNum - 1);
      if (depth === 0) {
        path = [];
        lines.push(path);
        n = root;
        skipLine = false;
        return;
      }
      let src = null;
      for (let i = lines.length - 1; i >= 0; i--) {
        if (lines[i].length >= depth) {
          src = lines[i];
          break;
        }
      }
      path = src ? src.slice(0, depth) : [];
      lines.push(path);
      n = path.length ? path[path.length - 1] : root;
      skipLine = false;
    }

    function applyToken(tok) {
      const m = tok.match(MOVE_RE);
      if (!m) return false;

      const num = m[1] ? parseInt(m[1], 10) : null;
      if (num !== null && num >= 1 && num <= path.length) {
        branchTo(num);
      }

      if (skipLine) return true;

      const st = window.getSt(n);
      let tx_, ty;
      if (m[2][0] === '同') {
        if (!st.last) {
          skipLine = true;
          return true;
        }
        tx_ = st.last[0];
        ty = st.last[1];
      } else {
        tx_ = parseInt(m[2][0], 10);
        const ych = m[2][1];
        ty = isNaN(ych) ? RK.indexOf(ych) + 1 : parseInt(ych, 10);
      }

      if (!(tx_ >= 1 && tx_ <= 9 && ty >= 1 && ty <= 9)) {
        skipLine = true;
        return true;
      }

      const piece = NORM_MAP[m[3]] || m[3];
      const mod = m[4] || '';
      const pro = m[5] === '成';
      const explicitDrop = m[6] === '打';
      let mv = null;

      if (explicitDrop) {
        mv = { drop: piece, tx: tx_, ty };
      } else if (m[7] && m[8]) {
        mv = { fx: parseInt(m[7], 10), fy: parseInt(m[8], 10), tx: tx_, ty, pro };
      } else {
        mv = resolveMoveFromBoard(st, tx_, ty, piece, mod, pro, false);
      }

      if (!mv) {
        skipLine = true;
        return true;
      }

      if (!mv.drop) {
        const srcCell = st.b[mv.fy] && st.b[mv.fy][mv.fx];
        if (!srcCell || srcCell.s !== st.side) {
          const inferred = resolveMoveFromBoard(st, tx_, ty, piece, mod, pro, false);
          if (!inferred) {
            skipLine = true;
            return true;
          }
          mv = inferred;
        }
      }

      const lab = window.label(st, mv);
      let e = n.ch.find((c) => c.lab === lab);
      if (!e) {
        e = { m: mv, lab, c: '', ch: [], par: n };
        n.ch.push(e);
      }
      n = e;
      path.push(e);
      return true;
    }

    const rawLines = String(tx || '').split(/\r?\n/);
    for (const raw of rawLines) {
      const l = raw.trim();
      if (!l) continue;

      const sfenMatch = l.match(/^(?:#\s*sfen\s*[:：]\s*|position\s+sfen\s+|sfen\s+)(.+)$/i);
      if (sfenMatch && path.length === 0 && n === root && typeof window.fromSfen === 'function') {
        const sfenStr = sfenMatch[1].replace(/\s+moves\s+.*$/i, '').trim();
        root.sfen = sfenStr;
        root.st = window.fromSfen(sfenStr);
        continue;
      }

      const handiMatch = l.match(/^手合割\s*[：:]\s*(.+)$/);
      if (handiMatch && path.length === 0 && n === root) {
        applyHandicap(root.st, handiMatch[1].trim());
        continue;
      }

      if (l[0] === '*') {
        if (!skipLine) {
          const ct = l.slice(1).trim();
          n.c = n.c ? n.c + '\n' + ct : ct;
        }
        continue;
      }

      const norm = toHalf(l);
      const vm = norm.match(/^変化\s*[：:]\s*(\d+)/);
      if (vm) {
        branchTo(parseInt(vm[1], 10));
        continue;
      }

      if (/^(?:手数----|\d+\s+(?:投了|千日手|持将棋|中断|詰み|切れ負け|反則勝ち|反則負け|入玉勝ち|引き分け))/.test(norm)) {
        continue;
      }

      if (/^[▲△☗☖]/.test(norm) && (norm.match(/[▲△☗☖]/g) || []).length > 1) {
        const parts = norm.split(/(?=[▲△☗☖])/).map((s) => s.trim()).filter(Boolean);
        for (const p of parts) applyToken(p);
        continue;
      }

      applyToken(norm);
    }

    return root;
  }

  function toKifEnhanced(wa) {
    const curG = typeof g !== 'undefined' ? g : window.g;
    let s = '手合割：平手\n';
    if (curG && curG.root && curG.root.sfen) {
      s += '#sfen:' + curG.root.sfen + '\n';
    }
    s += '手数----指手---------消費時間--\n';
    if (curG && curG.root && curG.root.c) {
      s += '*' + curG.root.c.replace(/\n/g, '\n*') + '\n';
    }

    const fm = (node) =>
      node.lab
        .slice(1)
        .replace(/^(\d)([一二三四五六七八九])/, (a, x, y) => FW[+x] + y);

    function line(node, d) {
      const al = [];
      for (; node; node = node.ch.find((c) => !c.sg), d++) {
        s += d + ' ' + fm(node) + '\n';
        if (node.c) s += '*' + node.c.replace(/\n/g, '\n*') + '\n';
        if (wa && node.an && typeof window.anTxt === 'function') s += window.anTxt(node);
        const brs = node.ch.filter((c) => !c.sg).slice(1);
        brs.forEach((a) => al.push([a, d + 1]));
      }
      for (let i = al.length - 1; i >= 0; i--) {
        const [a, bd] = al[i];
        s += '\n変化：' + bd + '手\n';
        line(a, bd);
      }
    }

    const roots = (curG && curG.root ? curG.root.ch : []).filter((c) => !c.sg);
    if (roots.length) {
      line(roots[0], 1);
      for (let i = 1; i < roots.length; i++) {
        s += '\n変化：1手\n';
        line(roots[i], 1);
      }
    }
    return s;
  }

  window.parseKif = parseKifEnhanced;
  window.toKif = toKifEnhanced;
})();
