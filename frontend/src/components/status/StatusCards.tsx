import { actions, useAction, useStatus } from '../../api/hooks';
import type { ActionResult } from '../../api/types';
import { shortDate, won } from '../../format';
import { useToast } from '../Toast';
import { Button } from '../ui';

function useRun<V = void>(fn: (v: V) => Promise<ActionResult>) {
  const toast = useToast();
  const m = useAction(fn);
  const run = (v?: V) =>
    m.mutate(v as V, {
      onSuccess: (r) => toast(r.message, 'success'),
      onError: (e) => toast(e.message, 'error'),
    });
  return { run, busy: m.isPending };
}

export function StatusCards() {
  const { data, isError } = useStatus();
  const start = useRun(actions.startBot);
  const stop = useRun(actions.stopBot);
  const control = useRun(actions.control);

  const running = data?.status === 'running';
  const state = !data ? '-' : [data.paused ? '⏸️ 일시정지 중' : '▶️ 자동 실행 중', data.skip_next_buy && '⏭️ 다음 구매 건너뜀']
    .filter(Boolean)
    .join(' · ');

  return (
    <div id="section-status" className="status-grid">
      <div className="card stat-card">
        <h3>💰 예치금 잔액</h3>
        <p className="stat-value">{data ? won(data.balance) : isError ? '확인 불가' : '…'}</p>
      </div>

      <div className="card stat-card">
        <h3>📅 다음 추첨</h3>
        <p className="stat-value">{data ? `${data.next_draw.round}회` : '…'}</p>
        {data && <p className="stat-sub">{shortDate(data.next_draw.date)} 20:35</p>}
      </div>

      <div className="card stat-card">
        <h3>🤖 봇 상태</h3>
        <p className={`stat-value ${data ? (running ? 'is-good' : 'is-bad') : ''}`}>
          {data ? (running ? '실행 중' : '중지됨') : '…'}
        </p>
        <div className="card-actions">
          <Button variant="success" busy={start.busy} disabled={running} onClick={() => start.run()}>
            시작
          </Button>
          <Button variant="danger" busy={stop.busy} disabled={!running} onClick={() => stop.run()}>
            중지
          </Button>
        </div>
      </div>

      <div className="card stat-card">
        <h3>🎛️ 자동 실행</h3>
        <p className="stat-value stat-value-sm">{state}</p>
        <div className="card-actions">
          <Button busy={control.busy} disabled={!data} onClick={() => control.run(data?.paused ? 'resume' : 'pause')}>
            {data?.paused ? '재개' : '일시정지'}
          </Button>
          <Button busy={control.busy} disabled={!data} onClick={() => control.run(data?.skip_next_buy ? 'unskip' : 'skip')}>
            {data?.skip_next_buy ? '건너뛰기 취소' : '다음 구매 건너뛰기'}
          </Button>
        </div>
      </div>
    </div>
  );
}
