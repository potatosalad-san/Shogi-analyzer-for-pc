// engine/evals/<セット名>/nn.bin (+ progress.bin) を走査して index.json を作る
// 使い方: node scripts/make-evals-index.js engine/evals
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const dir = process.argv[2] || 'engine/evals';
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const info = (name, file) => ({ path: name + '/' + file, size: fs.statSync(path.join(dir, name, file)).size, sha256: sha(path.join(dir, name, file)) });
const sets = [];
if (fs.existsSync(dir)) {
  for (const name of fs.readdirSync(dir).sort()) {
    const d = path.join(dir, name);
    if (!fs.statSync(d).isDirectory()) continue;
    if (!fs.existsSync(path.join(d, 'nn.bin'))) { console.warn('skip (nn.bin がありません):', name); continue; }
    const files = { nn: info(name, 'nn.bin') };
    if (fs.existsSync(path.join(d, 'progress.bin'))) files.progress = info(name, 'progress.bin');
    sets.push({ id: name, name, files });
  }
}
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify({ version: 1, sets }, null, 1));
console.log('評価関数セット:', sets.map(s => s.name).join(', ') || '(なし)');
