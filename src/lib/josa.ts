/**
 * Picks the Korean particle that fits the last sound of a (possibly English/numeric) name,
 * e.g. withJosa('GPT-6.2 Sol', '을/를') → 'GPT-6.2 Sol을', withJosa('Claude Opus 5.5', '을/를') → 'Claude Opus 5.5를'.
 */
type JosaPair = '을/를' | '이/가' | '은/는' | '과/와' | '으로/로';
type FinalSound = 'none' | 'rieul' | 'other';

// Digits read in Sino-Korean: 영(받침), 일(ㄹ), 이, 삼(받침), 사, 오, 육(받침), 칠(ㄹ), 팔(ㄹ), 구
const DIGIT_FINAL: Record<string, FinalSound> = {
  '0': 'other',
  '1': 'rieul',
  '2': 'none',
  '3': 'other',
  '4': 'none',
  '5': 'none',
  '6': 'other',
  '7': 'rieul',
  '8': 'rieul',
  '9': 'none',
};

// Approximate Korean reading of a trailing English letter ("…Large" → 라지, "…Sol" → 솔, "…Embedding" → 임베딩).
const LETTER_FINAL: Record<string, FinalSound> = { l: 'rieul', m: 'other', n: 'other', g: 'other' };

function finalSound(word: string): FinalSound {
  const last = word.trim().replace(/[)\]}"'.\s]+$/u, '').at(-1);
  if (!last) return 'none';
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28;
    if (jong === 0) return 'none';
    return jong === 8 ? 'rieul' : 'other';
  }
  return DIGIT_FINAL[last] ?? LETTER_FINAL[last.toLowerCase()] ?? 'none';
}

export function withJosa(word: string, pair: JosaPair): string {
  const sound = finalSound(word);
  const [withFinal, withoutFinal] = pair.split('/') as [string, string];
  if (pair === '으로/로') return word + (sound === 'other' ? withFinal : withoutFinal);
  return word + (sound === 'none' ? withoutFinal : withFinal);
}
