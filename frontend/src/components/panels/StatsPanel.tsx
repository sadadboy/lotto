import { useStats } from '../../api/hooks';
import { won } from '../../format';
import { Card, Note } from '../ui';

export function StatsPanel() {
  const { data, isLoading, isError } = useStats();
  const s = data?.stats;

  let body;
  if (isLoading) body = <Note>구매내역을 불러오는 중…</Note>;
  else if (isError) body = <Note>통계를 불러오지 못했습니다.</Note>;
  else if (!s || !s.tickets)
    body = <Note>아직 저장된 구매 기록이 없습니다. 당첨확인 작업 때 동행복권 구매내역에서 자동으로 채워집니다.</Note>;
  else {
    const profit = s.won - (s.spent - s.pending_spent);
    body = (
      <>
        <div className="tiles">
          <div className="tile">
            <span>총 구매</span>
            <strong>{won(s.spent)}</strong>
          </div>
          <div className="tile">
            <span>총 당첨금</span>
            <strong>{won(s.won)}</strong>
          </div>
          <div className="tile">
            <span>회수율</span>
            <strong>{s.return_rate === null ? '-' : `${s.return_rate}%`}</strong>
          </div>
          <div className="tile">
            <span>손익 (추첨 끝난 것)</span>
            <strong className={profit >= 0 ? 'is-good' : 'is-bad'}>
              {profit > 0 ? '+' : ''}
              {won(profit)}
            </strong>
          </div>
        </div>
        <Note>
          {s.first} ~ {s.last} · 영수증 {s.tickets}장 · 추첨 끝난 {s.games}게임 ·{' '}
          {(['1', '2', '3', '4', '5'] as const).map((r) => `${r}등 ${s.by_rank[r]}`).join(' · ')}
        </Note>
        <div className="tables">
          <div>
            <h4 className="subtitle">전략별</h4>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>전략</th>
                    <th>게임</th>
                    <th>평균 일치</th>
                    <th>당첨</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(s.by_mode)
                    .sort((a, b) => b[1].games - a[1].games)
                    .map(([name, m]) => (
                      <tr key={name}>
                        <td>{name}</td>
                        <td className="num">{m.games}</td>
                        <td className="num">{m.avg_hit}개</td>
                        <td className="num">
                          {m.wins}회{m.won ? ` (${won(m.won)})` : ''}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            <p className="note note-sm">무작위 번호의 기대 평균 일치는 0.8개입니다.</p>
          </div>
          <div>
            <h4 className="subtitle">최근 구매</h4>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>회차</th>
                    <th>구매일</th>
                    <th>금액</th>
                    <th>결과</th>
                  </tr>
                </thead>
                <tbody>
                  {data!.recent.map((r) => (
                    <tr key={`${r.round}-${r.date}`}>
                      <td className="num">{r.round}회</td>
                      <td>{r.date}</td>
                      <td className="num">{won(r.amount)}</td>
                      <td>
                        {r.result}
                        {r.won ? ` · ${won(r.won)}` : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <Card id="section-stats" title="📈 누적 통계" wide>
      {body}
    </Card>
  );
}
