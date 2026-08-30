import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { initializeCalculator } from '../src/controller/calculatorController.js';

const indexPath = new URL('../index.html', import.meta.url);
async function setup() {
  const dom = new JSDOM(await readFile(indexPath, 'utf8'));
  const { document, Event } = dom.window;
  const application = initializeCalculator(document.querySelector('#calculator-app'));
  return { application, Event, form: document.querySelector('[data-calculator-form]'),
    first: document.querySelector('[data-first-value]'), operation: document.querySelector('[data-operation]'),
    second: document.querySelector('[data-second-value]'), errors: document.querySelector('[data-errors]'),
    result: document.querySelector('[data-result]'), reuse: document.querySelector('[data-reuse-result]') };
}
function submit(view) { view.form.dispatchEvent(new view.Event('submit', { bubbles: true, cancelable: true })); }

test('form submission integrates and formats all four operations', async () => {
  const view = await setup();
  for (const [first, operation, second, expected] of [
    ['5', 'addition', '3', '8'], ['5', 'subtraction', '3', '2'], ['5', 'multiplication', '3', '15'],
    ['6', 'division', '3', '2'], ['1', 'division', '4', '0.25'], ['1', 'division', '3', '0.3333333333']
  ]) {
    Object.assign(view.first, { value: first }); Object.assign(view.operation, { value: operation });
    Object.assign(view.second, { value: second }); submit(view);
    assert.equal(view.result.textContent, expected); assert.equal(view.errors.textContent, '');
    assert.equal(view.reuse.disabled, false);
  }
});

test('the native keyboard submission path publishes the result', async () => {
  const view = await setup();
  view.first.value = '12'; view.operation.value = 'multiplication'; view.second.value = '3';
  // Enter on a native form control results in the same cancelable submit event in
  // browsers; jsdom requires that default browser step to be invoked explicitly.
  view.second.dispatchEvent(new view.second.ownerDocument.defaultView.KeyboardEvent('keydown', {
    key: 'Enter', bubbles: true, cancelable: true
  }));
  view.form.requestSubmit();
  assert.equal(view.result.textContent, '36');
});

test('invalid inputs identify the condition while preserving every form value', async () => {
  for (const [first, operation, second, control, message] of [
    ['', 'addition', '2', 'first', /primeiro valor/i], ['1', 'addition', 'inválido', 'second', /segundo valor/i],
    ['1', '', '2', 'operation', /selecione uma operação/i]
  ]) {
    const view = await setup(); view.first.value = first; view.operation.value = operation; view.second.value = second; submit(view);
    assert.match(view.errors.textContent, message); assert.equal(view[control].getAttribute('aria-invalid'), 'true');
    assert.deepEqual([view.first.value, view.operation.value, view.second.value], [first, operation, second]);
    assert.equal(view.result.textContent, ''); assert.equal(view.reuse.disabled, true);
  }
});

test('success then division error preserves and reuses only the prior success', async () => {
  const view = await setup(); view.first.value = '5'; view.operation.value = 'addition'; view.second.value = '3'; submit(view);
  view.first.value = '99'; view.operation.value = 'division'; view.second.value = '0'; submit(view);
  assert.match(view.errors.textContent, /divisão por zero não é permitida/i); assert.equal(view.result.textContent, '8');
  assert.equal(view.reuse.disabled, false); view.reuse.click();
  assert.deepEqual([view.first.value, view.second.value, view.operation.value, view.result.textContent], ['8', '0', 'division', '8']);
  assert.match(view.errors.textContent, /divisão por zero/i);
});

test('reuse stays inert before success and supports consecutive editable calculations', async () => {
  const view = await setup(); view.reuse.click(); assert.equal(view.first.value, '');
  view.first.value = '10'; view.operation.value = 'subtraction'; view.second.value = '4'; submit(view); view.reuse.click();
  assert.equal(view.first.value, '6'); view.first.value = '7'; view.second.value = '2'; view.operation.value = 'multiplication';
  assert.equal(view.result.textContent, '6'); submit(view); assert.equal(view.result.textContent, '14');
  view.reuse.click(); assert.equal(view.first.value, '14');
});

test('fresh initialization has no persisted state and cleanup removes listeners', async () => {
  const firstPage = await setup(); firstPage.first.value = '2'; firstPage.operation.value = 'addition'; firstPage.second.value = '3'; submit(firstPage);
  assert.equal(firstPage.result.textContent, '5');
  const reloaded = await setup(); assert.equal(reloaded.result.textContent, ''); assert.equal(reloaded.reuse.disabled, true);
  reloaded.application.destroy(); reloaded.first.value = '1'; reloaded.operation.value = 'addition'; reloaded.second.value = '1'; submit(reloaded);
  assert.equal(reloaded.result.textContent, ''); assert.equal(reloaded.application.rootElement.hasAttribute('data-initialized'), false);
});
