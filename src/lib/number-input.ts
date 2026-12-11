/** Keeps digits only, without leading zeros ('007' → '7'). */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
}

/** Keeps a non-negative decimal: digits and one dot, at most `fractionDigits` decimal places ('01.23456' → '1.2345'). */
export function decimalOnly(value: string, fractionDigits = 4): string {
  const [whole = '', ...fraction] = value.replace(/[^\d.]/g, '').split('.');
  const integer = whole.replace(/^0+(?=\d)/, '');
  return fraction.length > 0 ? `${integer}.${fraction.join('').slice(0, fractionDigits)}` : integer;
}

/** Digits before the decimal point ('123456.78' → 6). */
export const integerDigits = (value: string) => (value.split('.')[0] ?? '').length;

/** Display form of a digits/decimal string: '1048576' → '1,048,576', '1250.5' → '1,250.5'. */
export function groupDigits(value: string): string {
  const [whole = '', fraction] = value.split('.');
  const grouped = whole === '' ? '' : Number(whole).toLocaleString('en-US');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}
