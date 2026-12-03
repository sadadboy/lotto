import { useEffect } from 'react';
import { useConfig, useMeta } from './api/hooks';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ChangelogPanel } from './components/panels/ChangelogPanel';
import { LogViewer } from './components/panels/LogViewer';
import { ReceiptPanel } from './components/panels/ReceiptPanel';
import { StatsPanel } from './components/panels/StatsPanel';
import { AccountForm } from './components/settings/AccountForm';
import { DepositForm } from './components/settings/DepositForm';
import { GamesForm } from './components/settings/GamesForm';
import { LimitsForm } from './components/settings/LimitsForm';
import { ScheduleForm } from './components/settings/ScheduleForm';
import { SystemForm } from './components/settings/SystemForm';
import { SetupWizard } from './components/SetupWizard';
import { StatusCards } from './components/status/StatusCards';
import type { Schedule } from './api/types';
import { useTheme } from './theme';

export function App() {
  const { theme, setTheme } = useTheme();
  const config = useConfig();
  const label = useMeta().data?.bot_label ?? '';

  useEffect(() => {
    // 계정별 대시보드를 여러 탭으로 열었을 때 구분되도록
    document.title = `${label ? `[${label}] ` : ''}Lotto Bot Manager`;
  }, [label]);

  let content;
  if (config.isPending) {
    content = (
      <div className="centered">
        <h2>🔄 시스템 확인 중…</h2>
        <p className="note">계정 정보와 봇 상태를 확인하고 있습니다.</p>
      </div>
    );
  } else if (config.isError) {
    content = (
      <div className="centered">
        <h2 className="is-bad">❌ 연결 실패</h2>
        <p className="note">{config.error.message}</p>
        <button type="button" className="btn btn-primary" onClick={() => config.refetch()}>
          다시 시도
        </button>
      </div>
    );
  } else if (!config.data.account?.user_id) {
    content = <SetupWizard />;
  } else {
    const c = config.data;
    content = (
      <>
        <StatusCards />
        <div className="settings-grid">
          <AccountForm account={c.account} />
          <GamesForm games={c.games ?? []} />
          <DepositForm deposit={c.deposit ?? { threshold: 5000, amount: 20000 }} />
          <LimitsForm limits={c.limits} />
          <ScheduleForm schedule={c.schedule ?? ({} as Schedule)} />
          <SystemForm system={c.system ?? {}} />
          <StatsPanel />
          <ReceiptPanel />
          <LogViewer />
          <ChangelogPanel />
        </div>
      </>
    );
  }

  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Header label={label} theme={theme} onTheme={setTheme} />
        {content}
        <Footer />
      </main>
    </div>
  );
}
