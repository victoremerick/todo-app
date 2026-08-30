import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from '@playwright/test';

const host = '127.0.0.1';
const port = 4174;
const baseUrl = `http://${host}:${port}`;
const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
const assetPaths = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
  .map(([, path]) => path)
  .filter((path) => !path.startsWith('data:'));

assert.ok(assetPaths.length >= 2, 'O build deve referenciar JavaScript e CSS locais.');
assert.ok(assetPaths.every((path) => path.startsWith('/assets/')), 'Todos os assets devem ser locais ao build.');

const server = spawn(process.execPath, [
  new URL('../node_modules/vite/bin/vite.js', import.meta.url).pathname,
  'preview', '--host', host, '--port', String(port), '--strictPort'
], { stdio: ['ignore', 'pipe', 'pipe'] });

let serverOutput = '';
let browser;
server.stdout.on('data', (chunk) => { serverOutput += chunk; });
server.stderr.on('data', (chunk) => { serverOutput += chunk; });

try {
  let response;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      response = await fetch(`${baseUrl}/`);
      if (response.ok) break;
    } catch {
      // The static server can need a few milliseconds to bind its port.
    }
    if (server.exitCode !== null) throw new Error(`Servidor estático encerrou antes do smoke test.\n${serverOutput}`);
    await delay(100);
  }

  assert.equal(response?.status, 200, `A página do build não respondeu.\n${serverOutput}`);
  const servedHtml = await response.text();
  assert.match(servedHtml, />home developer</, 'O rodapé obrigatório deve existir no artefato servido.');

  for (const assetPath of assetPaths) {
    const assetResponse = await fetch(new URL(assetPath, baseUrl));
    assert.equal(assetResponse.status, 200, `Asset indisponível: ${assetPath}`);
    assert.ok((await assetResponse.arrayBuffer()).byteLength > 0, `Asset vazio: ${assetPath}`);
  }

  browser = await chromium.launch();
  const page = await browser.newPage();
  const runtimeErrors = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));

  await page.goto(baseUrl);
  await page.getByLabel('Primeiro valor').fill('5');
  await page.getByLabel('Operação').selectOption('addition');
  await page.getByLabel('Segundo valor').fill('3');
  await page.getByRole('button', { name: 'Calcular' }).click();
  await assertText(page.locator('[data-result]'), '8', 'O bundle de produção deve calcular 5 + 3.');
  assert.equal(await page.locator('[data-reuse-result]').isEnabled(), true, 'Um sucesso deve habilitar a reutilização.');

  await page.getByLabel('Primeiro valor').fill('99');
  await page.getByLabel('Operação').selectOption('division');
  await page.getByLabel('Segundo valor').fill('0');
  await page.getByRole('button', { name: 'Calcular' }).click();
  assert.match(await page.locator('[data-errors]').textContent(), /divisão por zero/i);
  await assertText(page.locator('[data-result]'), '8', 'Uma falha deve preservar o último resultado válido.');

  await page.locator('[data-reuse-result]').click();
  assert.equal(await page.getByLabel('Primeiro valor').inputValue(), '8');
  assert.equal(await page.getByLabel('Segundo valor').inputValue(), '0');
  assert.equal(await page.getByLabel('Operação').inputValue(), 'division');
  await assertText(page.locator('[data-result]'), '8', 'Reutilizar não deve executar um novo cálculo.');
  await assertText(page.locator('footer'), 'home developer', 'O rodapé deve manter o texto exato.');

  assert.equal(await page.locator('text=/histórico|memória/i').count(), 0, 'O build não deve expor histórico ou memória múltipla.');
  assert.equal(await page.locator('[data-reuse-second-value]').count(), 0, 'O build não deve permitir reutilização no segundo campo.');

  await page.reload();
  await assertText(page.locator('[data-result]'), '', 'Reload deve descartar o resultado volátil.');
  assert.equal(await page.locator('[data-reuse-result]').isDisabled(), true, 'Reload deve desabilitar a reutilização.');
  assert.deepEqual(runtimeErrors, [], `O bundle não deve produzir erros de runtime: ${runtimeErrors.join('; ')}`);

  console.log(`Smoke estático aprovado: bundle executado, fluxo crítico validado e ${assetPaths.length} assets locais carregados sem backend.`);
} finally {
  await browser?.close();
  server.kill('SIGTERM');
  await Promise.race([new Promise((resolve) => server.once('exit', resolve)), delay(2_000)]);
  if (server.exitCode === null) server.kill('SIGKILL');
}

async function assertText(locator, expected, message) {
  await locator.waitFor();
  assert.equal((await locator.textContent())?.trim(), expected, message);
}
