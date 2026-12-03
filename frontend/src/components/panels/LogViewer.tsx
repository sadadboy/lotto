import { useLayoutEffect, useRef } from 'react';
import { useLogs } from '../../api/hooks';
import { Card } from '../ui';

function lineTone(line: string) {
  if (/ERROR|CRITICAL|❌|실패/.test(line)) return 'log-error';
  if (/WARNING|⚠️/.test(line)) return 'log-warn';
  if (/SUCCESS|✅/.test(line)) return 'log-ok';
  return '';
}

export function LogViewer() {
  const { data, isError } = useLogs();
  const box = useRef<HTMLDivElement>(null);
  const stick = useRef(true); // 사용자가 위로 스크롤해 읽는 중이면 자동으로 내리지 않는다

  useLayoutEffect(() => {
    const el = box.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [data]);

  return (
    <Card id="section-logs" title="📜 실행 로그" wide aside={<span className="note-sm">최근 50줄 · 3초마다 갱신</span>}>
      <div
        ref={box}
        className="log-viewer"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
        }}
      >
        {isError && <div className="log-error">로그를 불러오지 못했습니다.</div>}
        {(data?.logs ?? []).map((line, i) => (
          <div key={i} className={lineTone(line)}>
            {line.replace(/\n$/, '')}
          </div>
        ))}
      </div>
    </Card>
  );
}
