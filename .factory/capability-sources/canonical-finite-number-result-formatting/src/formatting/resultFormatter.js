const MAX_DECIMAL_PLACES = 10;

/**
 * Converts a finite calculation result into the canonical text used for both
 * display and reuse as an editable operand.
 *
 * @param {number} value
 * @returns {string}
 * @throws {TypeError} when value is not a finite number
 */
export function formatResult(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError('O resultado deve ser um número finito.');
  }

  // Avoid exposing JavaScript's otherwise observable "-0" representation.
  if (Object.is(value, -0) || value === 0) {
    return '0';
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  const formatted = value
    .toFixed(MAX_DECIMAL_PLACES)
    .replace(/\.?0+$/, '');

  // Values whose magnitude rounds below the display precision are canonical
  // zero, irrespective of their original sign.
  return formatted === '-0' ? '0' : formatted;
}
