import { useState, type FormEvent } from 'react';
import { actions } from '../../api/hooks';
import type { Config } from '../../api/types';
import { useToast } from '../Toast';
import { Button, Card, Field, Note } from '../ui';
import { useSave } from './useSave';

const AMOUNTS = [5000, 10000, 20000, 30000, 50000];

export function DepositForm({ deposit }: { deposit: Config['deposit'] }) {
  const toast = useToast();
  const { save, saving } = useSave();
  const [threshold, setThreshold] = useState(String(deposit.threshold ?? 5000));
  const [amount, setAmount] = useState(String(deposit.amount ?? 20000));
  const [testing, setTesting] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save({ deposit: { threshold: parseInt(threshold, 10) || 5000, amount: parseInt(amount, 10) || 20000 } });
  };

  const testDeposit = async () => {
    // 실제로 5,000원이 결제될 수 있는 동작이라 한 번 더 묻는다.
    if (!window.confirm('충전 테스트는 실제로 5,000원을 충전합니다. 계속할까요?')) return;
    setTesting(true);
    toast('충전 테스트 중입니다… (수 분 걸릴 수 있음)', 'info');
    try {
      const r = await actions.testDeposit();
      toast(r.message, 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card id="section-deposit" title="💰 예치금 자동 충전">
      <form onSubmit={submit}>
        <Field label="충전 기준 금액" hint="잔액이 이 금액 이하이면 충전">
          <input type="number" min={0} step={1000} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        </Field>
        <Field label="충전할 금액">
          <select value={amount} onChange={(e) => setAmount(e.target.value)}>
            {AMOUNTS.map((a) => (
              <option key={a} value={a}>
                {a.toLocaleString()}원
              </option>
            ))}
          </select>
        </Field>
        <Note>충전 테스트도 지출 한도에 포함되어 기록됩니다.</Note>
        <div className="form-actions">
          <Button busy={testing} onClick={testDeposit}>
            {testing ? '테스트 중…' : '충전 테스트 (5,000원)'}
          </Button>
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
