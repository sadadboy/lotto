import { useStatus } from '../../api/hooks';

const NAV = [
  ['section-status', '📊', '대시보드'],
  ['section-account', '👤', '계정'],
  ['section-purchase', '🎟️', '구매'],
  ['section-deposit', '💰', '충전'],
  ['section-limits', '🛑', '한도'],
  ['section-schedule', '📅', '스케줄'],
  ['section-system', '⚙️', '시스템'],
  ['section-stats', '📈', '통계'],
  ['section-logs', '📜', '로그'],
  ['section-updates', '🚀', '업데이트'],
] as const;

export function Sidebar() {
  const { data } = useStatus();
  const running = data?.status === 'running';

  return (
    <aside className="sidebar">
      <div className="logo">🎱 Lotto Bot</div>
      <nav aria-label="섹션">
        <ul>
          {NAV.map(([id, icon, label]) => (
            <li key={id}>
              <a href={`#${id}`}>
                <span aria-hidden>{icon}</span> {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="status-indicator">
        <span className={`dot ${data ? (running ? 'running' : 'stopped') : 'unknown'}`} />
        {data ? (running ? '봇 실행 중' : '봇 중지됨') : '상태 확인 중'}
      </div>
    </aside>
  );
}
