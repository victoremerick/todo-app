import { CALCULATION_ERROR_CODES, calculate } from '../domain/calculatorDomain.js';
import { formatResult } from '../formatting/resultFormatter.js';

const selectors = {
  form: '[data-calculator-form]', firstValue: '[data-first-value]', operation: '[data-operation]',
  secondValue: '[data-second-value]', errors: '[data-errors]', result: '[data-result]', reuse: '[data-reuse-result]'
};

function clearValidation(view) {
  view.errors.textContent = '';
  for (const control of [view.firstValue, view.operation, view.secondValue]) control.removeAttribute('aria-invalid');
}

function presentFailure(view, error) {
  clearValidation(view);
  if (error.code === CALCULATION_ERROR_CODES.INVALID_OPERAND) {
    const control = error.operand === 'first' ? view.firstValue : view.secondValue;
    control.setAttribute('aria-invalid', 'true');
    view.errors.textContent = error.operand === 'first'
      ? 'Informe um primeiro valor numérico válido.' : 'Informe um segundo valor numérico válido.';
  } else if (error.code === CALCULATION_ERROR_CODES.INVALID_OPERATION) {
    view.operation.setAttribute('aria-invalid', 'true');
    view.errors.textContent = 'Selecione uma operação.';
  } else if (error.code === CALCULATION_ERROR_CODES.DIVISION_BY_ZERO) {
    view.errors.textContent = 'A divisão por zero não é permitida.';
  } else {
    view.errors.textContent = 'Não foi possível obter um resultado finito com esses valores.';
  }
}

/** Coordinates the semantic view and its volatile last-success state. */
export function initializeCalculator(rootElement) {
  const ElementConstructor = rootElement?.ownerDocument?.defaultView?.Element;

  if (!ElementConstructor || !(rootElement instanceof ElementConstructor)) {
    throw new TypeError('Não foi possível inicializar a calculadora: raiz ausente ou inválida.');
  }

  const view = Object.fromEntries(Object.entries(selectors).map(([name, selector]) => {
    const element = rootElement.querySelector(selector);
    if (!element) throw new TypeError(`Não foi possível inicializar a calculadora: elemento ausente (${name}).`);
    return [name, element];
  }));
  let lastSuccessfulResult = null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const calculation = calculate(view.firstValue.value, view.operation.value, view.secondValue.value);
    if (!calculation.ok) {
      presentFailure(view, calculation.error);
      return;
    }
    const formattedResult = formatResult(calculation.value);
    clearValidation(view);
    lastSuccessfulResult = formattedResult;
    view.result.textContent = formattedResult;
    view.reuse.disabled = false;
  };
  const handleReuse = () => {
    if (lastSuccessfulResult !== null) view.firstValue.value = lastSuccessfulResult;
  };

  view.form.addEventListener('submit', handleSubmit);
  view.reuse.addEventListener('click', handleReuse);
  rootElement.dataset.initialized = 'true';
  return {
    rootElement,
    destroy() {
      view.form.removeEventListener('submit', handleSubmit);
      view.reuse.removeEventListener('click', handleReuse);
      delete rootElement.dataset.initialized;
    }
  };
}
