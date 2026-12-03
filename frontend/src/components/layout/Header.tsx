import { THEMES, type Theme } from '../../theme';

export function Header({ label, theme, onTheme }: { label: string; theme: Theme; onTheme: (t: Theme) => void }) {
  return (
    <header className="page-header">
      <h1>대시보드{label && <span className="bot-label">{label}</span>}</h1>
      <div className="header-actions">
        <div className="theme-switch" role="radiogroup" aria-label="디자인">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={theme === t.id}
              title={t.hint}
              className={theme === t.id ? 'active' : ''}
              onClick={() => onTheme(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        {/* 로그아웃은 서버 폼 POST 그대로 (세션 쿠키를 서버가 지운다) */}
        <form method="post" action="/logout">
          <button type="submit" className="btn btn-secondary" title="이 기기에서 로그아웃">
            로그아웃
          </button>
        </form>
      </div>
    </header>
  );
}
