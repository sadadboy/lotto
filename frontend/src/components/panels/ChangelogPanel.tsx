import { useMeta } from '../../api/hooks';
import { Card, Note } from '../ui';

export function ChangelogPanel() {
  const { data } = useMeta();
  const entries = data?.changelog ?? [];

  return (
    <Card id="section-updates" title="🚀 업데이트 이력" wide aside={entries[0] && <span className="pill pill-accent">현재 {entries[0].version}</span>}>
      {entries.length === 0 && <Note>변경 이력이 없습니다.</Note>}
      {entries.map((e, i) => (
        <details key={e.version} className={`release${i === 0 ? ' is-latest' : ''}`} open={i === 0}>
          <summary>
            <span className="release-version">{e.version}</span>
            {i === 0 && <span className="pill pill-good">LATEST</span>}
            <span className="release-date">{e.date}</span>
            {e.title && <span className="release-title">{e.title}</span>}
          </summary>
          <ul>
            {e.changes.map((c, j) => (
              <li key={j}>{c}</li>
            ))}
          </ul>
        </details>
      ))}
    </Card>
  );
}
