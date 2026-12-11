/**
 * Currency utilities — all amounts stored as integer paise (1/100 rupee)
 * to avoid floating-point precision issues.
 */

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function formatPaise(paise: number): string {
  const sign = paise < 0 ? '-' : '';
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const paiseRemainder = abs % 100;
  const indianFormat = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
  const rupeesStr = indianFormat.format(rupees).replace('₹', '');
  return `${sign}₹${rupeesStr}${paiseRemainder > 0 ? `.${paiseRemainder.toString().padStart(2, '0')}` : ''}`;
}

export function parsePaise(value: string): number {
  const cleaned = value.replace(/[₹,\s]/g, '').trim();
  if (!cleaned) return 0;
  
  const isNegative = cleaned.startsWith('-');
  const numericPart = isNegative ? cleaned.slice(1) : cleaned;
  
  if (!/^\d+(\.\d+)?$/.test(numericPart)) return 0;
  
  if (numericPart.includes('.')) {
    const [rupees, paise] = numericPart.split('.');
    const paisePadded = (paise + '00').slice(0, 2);
    return (isNegative ? -1 : 1) * (parseInt(rupees, 10) * 100 + parseInt(paisePadded, 10));
  }
  
  return (isNegative ? -1 : 1) * (parseInt(numericPart, 10) * 100);
}

export function addPaise(a: number, b: number): number {
  return a + b;
}

export function subtractPaise(a: number, b: number): number {
  return a - b;
}

export function multiplyPaise(paise: number, factor: number): number {
  return Math.round(paise * factor);
}