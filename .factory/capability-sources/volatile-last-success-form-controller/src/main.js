import { initializeCalculator } from './controller/calculatorController.js';

export function bootstrap(documentRoot = document) {
  const rootElement = documentRoot.querySelector('#calculator-app');
  return initializeCalculator(rootElement);
}

if (typeof document !== 'undefined') {
  bootstrap();
}
