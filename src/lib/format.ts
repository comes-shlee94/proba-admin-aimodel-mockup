export function formatPrice(amount: number, currency: 'USD' | 'KRW'): string {
  if (currency === 'KRW') return `₩${amount.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}`;
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`;
}

/** 1050000 → '1,050,000 토큰'; null → '-' */
export function formatTokens(count: number | null): string {
  return count === null ? '-' : `${count.toLocaleString('en-US')} 토큰`;
}
