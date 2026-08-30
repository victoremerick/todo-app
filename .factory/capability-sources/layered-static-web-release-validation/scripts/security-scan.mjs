import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const trackedFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean)
  .filter((path) => !path.startsWith('.factory/'));
const runtimeFiles = trackedFiles.filter((path) => path === 'index.html' || path.startsWith('src/'));

const prohibitedRuntimePatterns = [
  ['chamada HTTP', /\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b/],
  ['cookie', /\bdocument\s*\.\s*cookie\b/],
  ['Web Storage', /\blocalStorage\b|\bsessionStorage\b/],
  ['IndexedDB', /\bindexedDB\b/]
];

for (const path of runtimeFiles) {
  const contents = await readFile(path, 'utf8');
  for (const [description, pattern] of prohibitedRuntimePatterns) {
    assert.doesNotMatch(contents, pattern, `${path} contém ${description} proibido no runtime.`);
  }
}

const secretPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)\s*[:=]\s*["'][^"'\s]{8,}["']/i,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/
];

for (const path of trackedFiles.filter((candidate) => candidate !== 'scripts/security-scan.mjs')) {
  let contents;
  try {
    contents = await readFile(path, 'utf8');
  } catch {
    continue;
  }
  for (const pattern of secretPatterns) assert.doesNotMatch(contents, pattern, `${path} contém possível segredo real.`);
}

console.log(`Varredura aprovada: ${runtimeFiles.length} arquivos de runtime sem rede/persistência e ${trackedFiles.length} arquivos versionados sem padrões de segredo.`);
