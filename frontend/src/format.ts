export const won = (n: number | null | undefined) => `${Number(n || 0).toLocaleString('ko-KR')}원`;

export const WEEKDAYS = [
  ['Monday', '월요일'],
  ['Tuesday', '화요일'],
  ['Wednesday', '수요일'],
  ['Thursday', '목요일'],
  ['Friday', '금요일'],
  ['Saturday', '토요일'],
  ['Sunday', '일요일'],
] as const;

const DAY_SHORT = ['일', '월', '화', '수', '목', '금', '토'];

/** '2026-12-05' → '12/5(토)' */
export function shortDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getMonth() + 1}/${d.getDate()}(${DAY_SHORT[d.getDay()]})`;
}

/** '1, 2, 3' → [1, 2, 3]. 1~45 범위 밖이나 숫자가 아닌 값은 버린다 (미리보기용, 검증은 서버가 한다). */
export function parseBalls(text: string | undefined): number[] {
  return (text || '')
    .split(/[\s,]+/)
    .map(Number)
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 45);
}
