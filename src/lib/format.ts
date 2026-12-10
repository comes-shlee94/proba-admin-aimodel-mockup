/** USD amount with up to 4 decimals, the precision the 단가 fields accept: 2 → '$2.00', 0.0125 → '$0.0125'. */
export function formatPrice(amount: number): string {
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
}

/** 1050000 → '1,050,000 토큰'; null → '-' */
export function formatTokens(count: number | null): string {
  return count === null ? '-' : `${count.toLocaleString('en-US')} 토큰`;
}

/** 3072 → '3,072 차원' (임베딩 최대 차원) */
export function formatDimensions(count: number): string {
  return `${count.toLocaleString('en-US')} 차원`;
}

/** Local date and time as 'YYYY-MM-DD HH:mm' (the 등록일 format). */
export function formatDateTime(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
