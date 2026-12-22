const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const src = '/home/hatch/workspace/your_files/controle-de-dividas-para-amigos/controle-de-dividas-para-amigos.html';
const outDir = '/home/hatch/workspace/yourcd-pc-build/vercel-deploy-v88';
const s = fs.readFileSync(src, 'utf8');

// --- style ---
const styleOpen = s.indexOf('<style>');
const styleClose = s.indexOf('</style>');
if (styleOpen < 0 || styleClose < 0) throw new Error('no style block');
const css = s.slice(styleOpen + '<style>'.length, styleClose);
fs.writeFileSync(path.join(outDir, 'style.css'), css);

// --- inline script (the one without src) ---
const scriptOpen = s.indexOf('<script>', s.indexOf('supabase.min.js'));
const scriptClose = s.lastIndexOf('</script>');
if (scriptOpen < 0 || scriptClose < 0) throw new Error('no inline script');
const js = s.slice(scriptOpen + '<script>'.length, scriptClose);

const mAssets = js.indexOf('/* ================= Assets ================= */');
const mSug = js.indexOf('/* ============ Sugestões e Reclamações');
if (mAssets < 0 || mSug < 0 || mSug <= mAssets) throw new Error('markers not found');

// --- split a code segment into as many parts as needed so each base64 stays < 110000 ---
// (MAX_ARG_STRLEN is 131072; base64 of a file must stay below that.
// 0.92: 110000 (antes 120000) — com 120000 o app3 caía em 3 partes e o
// 1º corte caía dentro da openLoanForm (função gigante sem fronteira de
// nível 0 no intervalo válido); com 110000 o app3 vai para 4 partes e
// o corte volta a cair entre funções. app1 continua em 2 e app2 em 3.)
const MAX_B64 = 110000;
/* Tamanho máximo de cada parte em caracteres: ceil(89999/3)*4 = 119999,
   dentro do limite de base64. Os pontos de corte são procurados em
   todo o intervalo válido (cada parte <= MAX_PART e o resto cabendo
   nas partes que faltam), não só a ±12% do alvo — uma função gigante
   pode deixar um deserto de 40 mil caracteres sem fronteira de nível
   0, e o alvo ideal pode cair dentro dele. O ponto seguro mais
   próximo do alvo, dentro do intervalo válido, é o escolhido. */
const MAX_PART = 89999;
function safeSplitPoints(code, nParts) {
  const n = code.length;
  let depth = 0, i = 0, state = 'code';
  const zeros = [];
  while (i < n) {
    const c = code[i], nx = code[i + 1];
    if (state === 'code') {
      if (c === "'") state = 'sq';
      else if (c === '"') state = 'dq';
      else if (c === '`') state = 'tpl';
      else if (c === '/' && nx === '/') state = 'line';
      else if (c === '/' && nx === '*') state = 'block';
      else if (c === '{') depth++;
      else if (c === '}') depth--;
      else if (c === '\n' && depth === 0) zeros.push(i);
    } else if (state === 'sq') { if (c === '\\') i++; else if (c === "'") state = 'code'; }
    else if (state === 'dq') { if (c === '\\') i++; else if (c === '"') state = 'code'; }
    else if (state === 'tpl') { if (c === '\\') i++; else if (c === '`') state = 'code'; }
    else if (state === 'line') { if (c === '\n') { state = 'code'; if (depth === 0) zeros.push(i); } }
    else if (state === 'block') { if (c === '*' && nx === '/') { state = 'code'; i++; } }
    i++;
  }
  /* Reanalise 20/12/2026: o scanner de profundidade se perde em regex
     com chaves/aspas e o fim do segmento vira um deserto sem corte.
     Candidatos extras entre funcoes de nivel superior; a validacao
     new Function(p1)/new Function(p2) abaixo rejeita corte interno. */
  for (const m of code.matchAll(/\n    (?:function|var) /g)) zeros.push(m.index);
  zeros.sort((a, b) => a - b);
  const points = [];
  for (let k = 1; k < nParts; k++) {
    const target = (code.length * k) / nParts;
    const prev = points.length ? points[points.length - 1] : 0;
    /* Intervalo válido: esta parte não passa de MAX_PART, e o que
       sobra tem que caber nas (nParts-k) partes restantes. */
    const lo = Math.max(prev + 1, code.length - (nParts - k) * MAX_PART);
    const hi = Math.min(prev + MAX_PART, code.length - 1);
    let best = null;
    for (const idx of zeros) {
      if (idx < lo || idx > hi) continue;
      const p1 = code.slice(0, idx), p2 = code.slice(idx + 1);
      const t1 = p1.trimEnd(), t2 = p2.trimStart();
      if (!/[;}]$/.test(t1)) continue;
      if (/^[(\\[+\\-`]/.test(t2)) continue;
      if (t2.startsWith('/') && !t2.startsWith('//') && !t2.startsWith('/*')) continue;
      try { new Function(p1); new Function(p2); } catch (e) { continue; }
      const d = Math.abs(idx - target);
      if (!best || d < best.d) best = { idx, d };
    }
    if (!best) throw new Error('no safe split point for part ' + k + ' in [' + lo + ', ' + hi + ']');
    points.push(best.idx);
  }
  return points;
}
function splitIfNeeded(code, prefix) {
  let nParts = Math.ceil((Math.ceil(code.length / 3) * 4) / MAX_B64);
  if (nParts <= 1) return [[prefix + '.js', code]];
  /* Reanalise 20/12/2026: se nao houver corte seguro (funcao gigante
     no intervalo), tenta uma parte a mais em vez de quebrar o build. */
  let pts = null;
  for (let extra = 0; extra <= 2 && !pts; extra++) {
    try { pts = safeSplitPoints(code, nParts + extra); nParts = nParts + extra; }
    catch (e) { if (extra === 2) throw e; }
  }
  console.log(prefix, 'split into', nParts, 'parts at', pts, 'of', code.length);
  const parts = [];
  let prev = 0;
  for (const p of pts) { parts.push(code.slice(prev, p)); prev = p + 1; }
  parts.push(code.slice(prev));
  const suffixes = ['a', 'b', 'c', 'd', 'e'];
  return parts.map((c, i) => [prefix + suffixes[i] + '.js', c]);
}

const app1Files = splitIfNeeded(js.slice(0, mAssets), 'app1');
const app2Files = splitIfNeeded(js.slice(mAssets, mSug), 'app2');
const app3Files = splitIfNeeded(js.slice(mSug), 'app3');
for (const [f, content] of [...app1Files, ...app2Files, ...app3Files]) {
  fs.writeFileSync(path.join(outDir, f), content);
}
// remove stale single app1.js if a split replaced it
if (app1Files.length > 1 && fs.existsSync(path.join(outDir, 'app1.js'))) {
  fs.unlinkSync(path.join(outDir, 'app1.js'));
}
// remove stale single app2.js if a split replaced it
if (app2Files.length > 1 && fs.existsSync(path.join(outDir, 'app2.js'))) {
  fs.unlinkSync(path.join(outDir, 'app2.js'));
}
// remove stale app2c.js if the split went back to 2 parts
if (app2Files.length <= 2 && fs.existsSync(path.join(outDir, 'app2c.js'))) {
  fs.unlinkSync(path.join(outDir, 'app2c.js'));
}

// --- index.html ---
let html = s.slice(0, styleOpen) + '<link rel="stylesheet" href="style.css">' + s.slice(styleClose + '</style>'.length);
const so2 = html.indexOf('<script>', html.indexOf('supabase.min.js'));
const sc2 = html.lastIndexOf('</script>');
const allJsFiles = [...app1Files, ...app2Files, ...app3Files];
const scriptTags = allJsFiles.map(([f]) => `<script src="${f}"></script>`).join('\n    ');
html = html.slice(0, so2) + scriptTags + html.slice(sc2 + '</script>'.length);
fs.writeFileSync(path.join(outDir, 'index.html'), html);

// --- verify byte-identical reassembly ---
const idx = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
let re = idx.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>');
re = re.replace(scriptTags, '<script>' + js + '</script>');
console.log('reassembly identical:', re === s);
console.log('sizes:', { css: Buffer.byteLength(css), app1: app1Files.map(([, c]) => Buffer.byteLength(c)), app2: Buffer.byteLength(js.slice(mAssets, mSug)), app3: app3Files.map(([, c]) => Buffer.byteLength(c)), index: Buffer.byteLength(html) });
for (const f of ['index.html', 'style.css', ...allJsFiles.map(([fn]) => fn)]) {
  const c = fs.readFileSync(path.join(outDir, f));
  console.log(f, c.length, crypto.createHash('sha1').update(c).digest('hex'));
}
