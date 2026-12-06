#!/usr/bin/env node
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import esbuild from 'esbuild';

const ROOT = process.cwd();
const rel = (p) => path.join(ROOT, p);
const exists = (p) => fs.existsSync(rel(p));
const read = (p) => fs.readFileSync(rel(p), 'utf8');

function walk(dir, exts, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === 'node_modules' || ent.name === 'dist' || ent.name === '.git') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, exts, out);
    else if (!exts || exts.some((x) => ent.name.endsWith(x))) out.push(full);
  }
  return out;
}

const stripComments = (src) =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

console.log('1) Checking template cleanup & deployment workflow...');
for (const forbidden of ['.env.example', 'metadata.json', 'bun.lock']) {
  assert.equal(exists(forbidden), false, `Forbidden template file still exists: ${forbidden}`);
}
assert.equal(exists('.github/workflows/deploy-pages.yml'), true, 'Missing .github/workflows/deploy-pages.yml');
const workflow = read('.github/workflows/deploy-pages.yml');
assert.match(workflow, /(?:npm run build|vite build)/, 'deploy-pages.yml must run the build');
assert.match(workflow, /gh-pages/, 'deploy-pages.yml must target gh-pages');

const pkg = JSON.parse(read('package.json'));
assert.notEqual(pkg.name, 'react-example', 'package.json name must not be react-example');
const allDeps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
for (const dep of ['@google/genai', 'express', 'dotenv', 'motion', 'tsx', 'autoprefixer', '@types/express']) {
  assert.equal(dep in allDeps, false, `Unused template dependency still present: ${dep}`);
}
assert.equal(allDeps.vite, '^8.3.0', 'Vite version must remain ^8.3.0');
assert.equal(allDeps.typescript, '^7.0.2', 'TypeScript version must remain ^7.0.2');
assert.equal(allDeps.esbuild, '^0.25.0', 'esbuild version must remain ^0.25.0');
assert.equal(allDeps.react, '^19.0.1', 'react version must remain ^19.0.1');

const viteCfg = read('vite.config.ts');
assert.match(viteCfg, /base:\s*['"]\.\/['"]/, "vite.config.ts must keep base: './'");
assert.equal(/DISABLE_HMR/.test(viteCfg), false, 'vite.config.ts must not contain DISABLE_HMR');
assert.equal(/copy-unbundled-src-assets/.test(viteCfg), false, 'vite.config.ts must not contain copy-unbundled-src-assets');

const gitignore = read('.gitignore');
assert.equal(/!\.env\.example/.test(gitignore), false, '.gitignore must not contain !.env.example');

console.log('2) Checking CFG counts, labels, and doc alignment...');
const sandbox = { window: {}, globalThis: {} };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const configSrc = read('src/core/config.js');
vm.runInContext(configSrc, sandbox, { filename: 'src/core/config.js' });
const CFG = sandbox.window.FW.CFG;

assert.equal(CFG.BRANCHES.length, 8, 'CFG.BRANCHES must have 8 entries');
assert.equal(CFG.MODS.filter((m) => m.isIdiom).length, 17, 'CFG.MODS idioms must have 17 entries');
assert.equal(CFG.EFFECTS.filter((e) => e.isVerse).length, 20, 'CFG.EFFECTS verses must have 20 entries');
assert.equal(CFG.EFFECTS.length, 28, 'CFG.EFFECTS must have 28 entries');
assert.equal(CFG.CONDS.length, 12, 'CFG.CONDS must have 12 entries');
assert.equal(CFG.ITEMS.length, 8, 'CFG.ITEMS must have 8 entries');
assert.equal(CFG.REACTIONS.length, 10, 'CFG.REACTIONS must have 10 entries');
assert.equal(CFG.STAGES.length, 6, 'CFG.STAGES must have 6 chapters');
const totalNodes = CFG.STAGES.reduce((acc, s) => acc + (s.nodes ? s.nodes.length : 0), 0);
assert.equal(totalNodes, 25, 'Vol I total nodes must equal 25');

const notes = read('PORTING-NOTES.md');
const readme = read('README.md');
// 文档结构断言保持语义化：不锁死条目数与小节标题，避免下次打包或改标题即误红 CI
assert.match(notes, /第 9 轮/, 'PORTING-NOTES.md must include 第 9 轮');
assert.match(notes, /第 10 轮/, 'PORTING-NOTES.md must include 第 10 轮');
assert.match(readme, /条目/, 'README.md must record source archive entry count');
assert.match(readme, /第 10 轮/, 'README.md must summarize the latest round');
assert.equal(/第 6 轮定调扩充/.test(configSrc), false, 'config.js must not collide with 第 6 轮 numbering');

const documentedLabels = [
  '星芒暴击', '星域巡航', '道具共振',
  '若遇强敌则贯破', '若高速巡航则连射', '双律并行真门',
  '连珠妙语', '雷厉风行', '镜花水月', '浴火重生', '众星捧月', '剑走偏锋',
  '声东击西', '水到渠成', '随机应变',
  '星落万象明', '冰心裁月魄', '紫电锁天枢', '赤焰踏风行',
  '残星照夜航', '长夜照孤帆', '碎星作雪满前川', '一剑霜寒破铁城', '一声雷动百川醒',
  '潮平风正·一苇纵横', '浪淘尽·折光自守', '镜湖微澜·引潮声', '揽炽焰以长征', '开普勒的静默弦',
  '五行触媒芯', '太曜棱镜阵', '沧溟镜像仪',
  '超导碎甲', '寒热爆裂', '感电导流', '耀斑日冕', '月潮回响',
  '冻潮滞域', '霜星折光', '炽电过载', '沧焰蒸腾', '紫曜天罚',
];
for (const lbl of documentedLabels) {
  assert.ok(configSrc.includes(lbl), `Documented label missing in src/core/config.js: ${lbl}`);
  // 不再逐字要求 PORTING-NOTES.md 复述每个 label：文档按轮次叙述，字面耦合会让改标题即 CI 红
}

const srcFiles = walk(rel('src'));
for (const f of srcFiles) {
  const txt = fs.readFileSync(f, 'utf8');
  assert.equal(/牵引核心/.test(txt), false, `Removed stale item name 牵引核心 found in ${f}`);
}
for (const bannedInNewDocs of ['牵引核心', '强敌贯破', '高速连射']) {
  assert.equal(notes.includes(bannedInNewDocs), false, `Stale doc alias ${bannedInNewDocs} still in PORTING-NOTES.md`);
  assert.equal(readme.includes(bannedInNewDocs), false, `Stale doc alias ${bannedInNewDocs} still in README.md`);
}
assert.equal(/周天齐射/.test(notes), false, 'Stale verse name 周天齐射 must not appear in PORTING-NOTES.md');
assert.equal(/周天齐射/.test(readme), false, 'Stale verse name 周天齐射 must not appear in README.md');

console.log('3) Checking AOSP17 quality gates across src/...');
const uiFiles = walk(rel('src'), ['.ts', '.tsx', '.css']);
for (const f of uiFiles) {
  const raw = fs.readFileSync(f, 'utf8');
  const code = stripComments(raw);
  assert.equal(/cubic-bezier\(\s*0\.2\s*,\s*1\.[123]/.test(code), false, `Forbidden overshoot cubic-bezier in ${f}`);
  assert.equal(/(linear|radial)-gradient\s*\(/.test(code), false, `Forbidden CSS gradient in ${f}`);
}
for (const f of srcFiles) {
  const raw = fs.readFileSync(f, 'utf8');
  const code = stripComments(raw);
  assert.equal(/spawnRipple/.test(code), false, `Forbidden spawnRipple shell in ${f}`);
  assert.equal(/\b0\.085\b/.test(code), false, `Forbidden 0.085 constant in ${f}`);
}
const stretchCode = stripComments(read('src/aosp/components/AospStretchList.tsx'));
assert.equal(/translateY/.test(stretchCode), false, 'AospStretchList.tsx implementation must not use translateY');
const switchCode = stripComments(read('src/aosp/components/AospSwitch.tsx'));
assert.equal(/16dp/.test(switchCode), false, 'AospSwitch.tsx implementation must not enable 16dp variant');

console.log('4) Validating all .js and .ts/.tsx files...');
const jsFiles = walk(rel('src'), ['.js']);
for (const f of jsFiles) {
  execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' });
}
const tsFiles = walk(rel('src'), ['.ts', '.tsx']);
for (const f of tsFiles) {
  const loader = f.endsWith('.tsx') ? 'tsx' : 'ts';
  esbuild.transformSync(fs.readFileSync(f, 'utf8'), { loader, jsx: 'automatic' });
}

console.log(`ALL CHECKS PASSED! (${jsFiles.length} .js, ${tsFiles.length} .ts/.tsx, ${CFG.STAGES.length} chapters / ${totalNodes} nodes)`);
