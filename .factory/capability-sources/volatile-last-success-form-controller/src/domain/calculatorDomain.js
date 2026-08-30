export const OPERATIONS = Object.freeze({
  ADDITION: 'addition',
  SUBTRACTION: 'subtraction',
  MULTIPLICATION: 'multiplication',
  DIVISION: 'division'
});

export const CALCULATION_ERROR_CODES = Object.freeze({
  INVALID_OPERAND: 'invalid_operand',
  INVALID_OPERATION: 'invalid_operation',
  DIVISION_BY_ZERO: 'division_by_zero',
  NON_FINITE_RESULT: 'non_finite_result'
});

const decimalNumberPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function failure(code, details = {}) {
  return { ok: false, error: { code, ...details } };
}

function parseOperand(input, operand) {
  if (typeof input === 'number') {
    return Number.isFinite(input)
      ? { ok: true, value: input }
      : failure(CALCULATION_ERROR_CODES.INVALID_OPERAND, { operand });
  }

  if (typeof input !== 'string') {
    return failure(CALCULATION_ERROR_CODES.INVALID_OPERAND, { operand });
  }

  const normalizedInput = input.trim();
  if (!normalizedInput || !decimalNumberPattern.test(normalizedInput)) {
    return failure(CALCULATION_ERROR_CODES.INVALID_OPERAND, { operand });
  }

  const value = Number(normalizedInput);
  return Number.isFinite(value)
    ? { ok: true, value }
    : failure(CALCULATION_ERROR_CODES.INVALID_OPERAND, { operand });
}

const operationFunctions = new Map([
  [OPERATIONS.ADDITION, (firstValue, secondValue) => firstValue + secondValue],
  [OPERATIONS.SUBTRACTION, (firstValue, secondValue) => firstValue - secondValue],
  [OPERATIONS.MULTIPLICATION, (firstValue, secondValue) => firstValue * secondValue],
  [OPERATIONS.DIVISION, (firstValue, secondValue) => firstValue / secondValue]
]);

/**
 * Validates and performs one binary calculation without side effects.
 *
 * @param {number|string} firstValue
 * @param {string} operation
 * @param {number|string} secondValue
 * @returns {{ok: true, value: number} | {ok: false, error: {code: string, operand?: 'first'|'second'}}}
 */
export function calculate(firstValue, operation, secondValue) {
  const parsedFirstValue = parseOperand(firstValue, 'first');
  if (!parsedFirstValue.ok) {
    return parsedFirstValue;
  }

  const parsedSecondValue = parseOperand(secondValue, 'second');
  if (!parsedSecondValue.ok) {
    return parsedSecondValue;
  }

  const operationFunction = operationFunctions.get(operation);
  if (!operationFunction) {
    return failure(CALCULATION_ERROR_CODES.INVALID_OPERATION);
  }

  if (operation === OPERATIONS.DIVISION && parsedSecondValue.value === 0) {
    return failure(CALCULATION_ERROR_CODES.DIVISION_BY_ZERO);
  }

  const value = operationFunction(parsedFirstValue.value, parsedSecondValue.value);
  if (!Number.isFinite(value)) {
    return failure(CALCULATION_ERROR_CODES.NON_FINITE_RESULT);
  }

  return { ok: true, value };
}
