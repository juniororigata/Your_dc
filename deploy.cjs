const fs = require('fs');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const CLI = '/opt/hatch/bin/vercel';
const TEAM = 'team_jLiTUX0m7kT5DigzkBxsXMLm';
const PROJECT = 'prj_swmGi3FdddTPgr7Sdui89x9CdFQD';
const DIR = '/home/hatch/workspace/yourcd-pc-build/vercel-deploy-v84';
const FILES = ['index.html', 'privacidade.html', 'style.css', 'supabase.min.js.gz', 'app1a.js', 'app1b.js', 'app1c.js', 'app2a.js', 'app2b.js', 'app2c.js', 'app3a.js', 'app3b.js', 'app3c.js', 'app3d.js', 'assets/og-image.jpg', 'assets/welcome-bg-1.jpg', 'assets/welcome-bg-2.jpg', 'assets/your-dc-logo.png', 'manifest.webmanifest', 'sw.js', 'excluir-conta.html', 'sitemap.xml', 'robots.txt', 'contato.html', 'quem-somos.html', 'termos.html', 'vercel.json', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png'];
/* 0.97 (V13): supabase.min.js.gz é a cópia LOCAL do SDK (2.120.0, mesma
   versão fixada do CDN), compactada com gzip -9 (57.100 bytes): o SDK
   tem 223.103 bytes e o upload via argumento de linha de comando não
   aceita mais que ~128 KB (E2BIG). O app descompacta e confere o
   SHA-384 do SRI antes de injetar. */
/* 0.96: app1 voltou a ter 3 partes (o JS cresceu com a Etapa A) — app1c.js
   volta ao FILES (como na 0.94) e ao index.html. */
/* 0.95: app1 voltou a ter 2 partes (a fonte encolheu com a remoção dos
   textos longos) — app1c.js da 0.94 era arquivo órfão, não referenciado
   pelo index.html, e foi removido do FILES e do diretório. */

function callTool(name, args) {
  const out = execFileSync(CLI, ['call-tool', '--name', name, '--arguments-json', JSON.stringify(args)], { maxBuffer: 50 * 1024 * 1024, timeout: 120000 });
  const parsed = JSON.parse(out.toString());
  const text = parsed.content && parsed.content[0] && parsed.content[0].text;
  return text ? JSON.parse(text) : parsed;
}

const uploaded = [];
for (const f of FILES) {
  const buf = fs.readFileSync(`${DIR}/${f}`);
  const sha = crypto.createHash('sha1').update(buf).digest('hex');
  console.log(`uploading ${f} (${buf.length} bytes, sha1 ${sha})...`);
  const res = callTool('upload_file', {
    contentLength: buf.length,
    requestBody: buf.toString('base64'),
    teamId: TEAM,
    xVercelDigest: sha,
  });
  console.log(`  ->`, JSON.stringify(res).slice(0, 300));
  uploaded.push({ file: f, sha, size: buf.length });
}

console.log('creating production deployment...');
const dep = callTool('create_deployment', {
  teamId: TEAM,
  requestBody: {
    name: 'yourdc',
    project: PROJECT,
    target: 'production',
    files: uploaded,
  },
});
console.log(JSON.stringify(dep, null, 2).slice(0, 2000));
const depId = (dep.result && dep.result.deployment && dep.result.deployment.id) || (dep.result && dep.result.id) || (dep.deployment && dep.deployment.id) || dep.id;
if (!depId) { console.error('NO DEPLOYMENT ID'); process.exit(1); }
console.log('DEPLOYMENT_ID=' + depId);

// poll until READY / ERROR
const deadline = Date.now() + 10 * 60 * 1000;
let state = '';
while (Date.now() < deadline) {
  const cur = callTool('get_deployment', { idOrUrl: depId, teamId: TEAM });
  const r = (cur.result && cur.result.deployment) || cur.result || cur;
  state = r.readyState || r.state || JSON.stringify(r).slice(0, 200);
  console.log(new Date().toISOString(), 'state:', state, 'url:', r.url || '');
  if (state === 'READY') break;
  if (state === 'ERROR' || state === 'CANCELED') { console.error('FAILED:', JSON.stringify(r).slice(0, 1000)); process.exit(1); }
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15000);
}
console.log('FINAL_STATE=' + state);
if (state !== 'READY') { console.error('timed out waiting for READY'); process.exit(1); }
const depUrl = (dep.result && dep.result.deployment && dep.result.deployment.url) || (dep.result && dep.result.url) || '';
console.log('DEPLOY_URL=' + depUrl);
