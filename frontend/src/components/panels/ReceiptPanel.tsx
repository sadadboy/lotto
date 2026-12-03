import { useEffect, useState } from 'react';
import { useStatus } from '../../api/hooks';
import { Card } from '../ui';

function resultTone(text: string) {
  if (text.includes('낙첨')) return 'is-bad';
  if (text.includes('당첨')) return 'is-good';
  return '';
}

export function ReceiptPanel() {
  const { data } = useStatus();
  const [missing, setMissing] = useState(false);
  // 새 구매 후 같은 파일명으로 덮어쓰므로 last_run이 바뀔 때 캐시를 무시하고 다시 받는다.
  const bust = encodeURIComponent(data?.last_run ?? '');
  useEffect(() => setMissing(false), [bust]);
  const result = data?.latest_result || '미확인';

  return (
    <Card id="section-receipt" title="🎰 최근 로또 내역 (구매/당첨)" wide>
      <div className="receipt">
        {missing ? (
          <div className="empty">아직 저장된 영수증이 없습니다.</div>
        ) : (
          <img src={`/api/images/latest_receipt.png?t=${bust}`} alt="최근 구매 영수증" onError={() => setMissing(true)} />
        )}
        <div className="result-box">
          <h4>당첨 결과</h4>
          <p className={resultTone(result)}>{result}</p>
        </div>
      </div>
    </Card>
  );
}
