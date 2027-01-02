// Fails when a file we serve to old WebViews uses JavaScript newer than ES2019.
// Chrome 79 (the WebView on the user's Android 9 Huawei) parses ES2019 and nothing after it:
// optional chaining (a?.b) and nullish coalescing (a ?? b) arrived in Chrome 80, so one of them in a
// script makes the whole script fail to parse, and a page that shows its splash then freezes.
// 2 Jan 2027: the farm build's inline scripts and assets/box-privacy.v1.js were transpiled to ES2019
// because of this; this check keeps them that way.
//
//   node tools/check-es2019.mjs            # check the default list
//   node tools/check-es2019.mjs path...    # check other files
// Needs acorn:  npm i acorn@8.14.0 --no-save
import fs from 'node:fs';
import * as acorn from 'acorn';

const DEFAULTS = [
  'from-box-games/modern-farm/build/index.html',
  'assets/box-privacy.v1.js',
];

const OPTS = { ecmaVersion: 2019, allowReturnOutsideFunction: true, allowHashBang: true };
const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULTS;
let failures = 0, checked = 0;

function checkScript(code, sourceType, label) {
  checked++;
  try {
    acorn.parse(code, { ...OPTS, sourceType });
  } catch (e) {
    failures++;
    const line = e.loc ? `${e.loc.line}:${e.loc.column + 1}` : '?';
    console.error(`FAIL ${label} at ${line}: ${e.message}`);
  }
}

for (const file of files) {
  if (!fs.existsSync(file)) { console.error(`FAIL ${file}: missing`); failures++; continue; }
  const text = fs.readFileSync(file, 'utf8');
  if (/\.html?$/i.test(file)) {
    const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi;
    let m, n = 0;
    while ((m = re.exec(text)) !== null) {
      if (!m[2].trim()) continue;
      n++;
      const mod = /type\s*=\s*["']module["']/i.test(m[1]);
      const line = text.slice(0, m.index + m[0].indexOf('>') + 1).split('\n').length;
      checkScript(m[2], mod ? 'module' : 'script', `${file} inline#${n} (page line ${line})`);
    }
    console.log(`${file}: ${n} inline script(s)`);
  } else {
    checkScript(text, 'script', file);
    console.log(`${file}: checked`);
  }
}

if (failures) {
  console.error(`\n${failures} script(s) parse above ES2019 — transpile them (esbuild --target=chrome79) before shipping.`);
  process.exit(1);
}
console.log(`\nOK: ${checked} script(s) parse as ES2019.`);
