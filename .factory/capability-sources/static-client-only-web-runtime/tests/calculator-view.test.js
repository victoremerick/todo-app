import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';

const indexPath = new URL('../index.html', import.meta.url);

async function createDocument() {
  return new JSDOM(await readFile(indexPath, 'utf8')).window.document;
}

function accessibleName(control, document) {
  const labelledBy = control.getAttribute('aria-labelledby');
  if (labelledBy) {
    return labelledBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent.trim()).join(' ');
  }

  return document.querySelector(`label[for="${control.id}"]`)?.textContent.trim() ?? control.textContent.trim();
}

test('exposes the complete calculator form through stable DOM hooks', async () => {
  const document = await createDocument();
  const form = document.querySelector('form[data-calculator-form]');

  assert.ok(form);
  assert.equal(form.querySelector('[data-first-value]')?.tagName, 'INPUT');
  assert.equal(form.querySelector('[data-operation]')?.tagName, 'SELECT');
  assert.equal(form.querySelector('[data-second-value]')?.tagName, 'INPUT');
  assert.equal(form.querySelector('[data-calculate]')?.type, 'submit');
  assert.equal(form.querySelector('[data-result]')?.tagName, 'OUTPUT');
  assert.ok(form.querySelector('[data-errors]'));
});

test('native controls have associated accessible names and all operations', async () => {
  const document = await createDocument();
  const firstValue = document.querySelector('[data-first-value]');
  const operation = document.querySelector('[data-operation]');
  const secondValue = document.querySelector('[data-second-value]');
  const calculate = document.querySelector('[data-calculate]');

  assert.equal(accessibleName(firstValue, document), 'Primeiro valor');
  assert.equal(accessibleName(operation, document), 'Operação');
  assert.equal(accessibleName(secondValue, document), 'Segundo valor');
  assert.equal(accessibleName(calculate, document), 'Calcular');
  assert.deepEqual(
    [...operation.options].map(({ value }) => value),
    ['', 'addition', 'subtraction', 'multiplication', 'division']
  );
  assert.deepEqual(
    [...operation.options].slice(1).map(({ textContent }) => textContent.trim()),
    ['+ Adição', '− Subtração', '× Multiplicação', '÷ Divisão']
  );
});

test('error and result regions are announced and errors can be associated with each input', async () => {
  const document = await createDocument();
  const errors = document.querySelector('[data-errors]');
  const result = document.querySelector('[data-result]');

  assert.equal(errors.id, 'calculator-errors');
  assert.equal(errors.getAttribute('role'), 'alert');
  assert.equal(errors.getAttribute('aria-live'), 'assertive');
  assert.equal(result.getAttribute('aria-live'), 'polite');
  assert.equal(accessibleName(result, document), 'Resultado');

  for (const control of document.querySelectorAll('[data-first-value], [data-operation], [data-second-value]')) {
    assert.ok(control.getAttribute('aria-describedby').split(/\s+/).includes(errors.id));
  }
});

test('reuse follows the result, starts disabled, and footer follows main content', async () => {
  const document = await createDocument();
  const result = document.querySelector('[data-result]');
  const reuse = document.querySelector('[data-reuse-result]');
  const main = document.querySelector('main');
  const footer = document.querySelector('footer');

  assert.equal(reuse.tagName, 'BUTTON');
  assert.equal(reuse.type, 'button');
  assert.equal(reuse.disabled, true);
  assert.match(reuse.textContent, /Aplicar ao primeiro campo/);
  assert.equal(result.compareDocumentPosition(reuse) & 4, 4);
  assert.equal(main.compareDocumentPosition(footer) & 4, 4);
  assert.equal(footer.textContent.trim(), 'home developer');
});
