import { useCallback, useEffect, useState } from 'react';

export type Theme = 'classic' | 'modern';

export const THEMES: { id: Theme; label: string; hint: string }[] = [
  { id: 'classic', label: '클래식', hint: '기존 대시보드 디자인' },
  { id: 'modern', label: '모던', hint: '새 디자인 · 시스템 라이트/다크 모드를 따름' },
];

const KEY = 'lotto-theme'; // index.html의 깜빡임 방지 스크립트와 같은 키

function read(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'classic' || saved === 'modern') return saved;
  } catch {
    // 사생활 보호 모드 등에서는 저장소를 못 쓴다 → 기본값
  }
  return 'classic';
}

/** 테마는 기기(브라우저)마다 기억한다. 계정별 대시보드(5000/5001)는 출처가 달라 따로 기억된다. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(read);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // 저장 실패해도 이번 방문 동안은 적용된다
    }
  }, []);

  return { theme, setTheme };
}
