import { execFileSync } from 'node:child_process';
import { mkdir, copyFile, writeFile, access, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

// Package committed source only. Never collect .env.local, build caches or keys.
const out = resolve('public/downloads');
await mkdir(out, { recursive: true });
const source = resolve(out, 'UrbanCheck-fonte.zip');
execFileSync('git', [
  'archive',
  '--format=zip',
  '--prefix=UrbanCheck/',
  `--output=${source}`,
  'HEAD',
]);
let apk = false;
// --demo-apk must be explicitly requested for a build made without cloud keys.
if (process.argv.includes('--demo-apk')) {
  const file = resolve('android/app/build/outputs/apk/debug/app-debug.apk');
  await access(file);
  await copyFile(file, resolve(out, 'UrbanCheck-demo.apk'));
  apk = true;
} else await rm(resolve(out, 'UrbanCheck-demo.apk'), { force: true });
await writeFile(
  resolve(out, 'manifest.json'),
  JSON.stringify({
    source: true,
    apk,
    commit: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim(),
  }),
);
console.log('Arquivos disponíveis em Ajuda > Arquivos do projeto.');
