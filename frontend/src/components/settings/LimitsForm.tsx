import { useState, type FormEvent } from 'react';
import { useStatus } from '../../api/hooks';
import type { Limits, Status } from '../../api/types';
import { won } from '../../format';
import { Button, Card, Field, Note } from '../ui';
import { useSave } from './useSave';

const FIELDS: { key: keyof Limits; label: string; step: number }[] = [
  { key: 'weekly_buy', label: '주간 구매 한도', step: 1000 },
  { key: 'monthly_buy', label: '월간 구매 한도', step: 1000 },
  { key: 'weekly_deposit', label: '주간 충전 한도', step: 5000 },
  { key: 'monthly_deposit', label: '월간 충전 한도', step: 5000 },
];

export function LimitsForm({ limits }: { limits: Limits }) {
  const { save, saving } = useSave();
  const usage: Status['usage'] = useStatus().data?.usage ?? {};
  const [values, setValues] = useState<Record<keyof Limits, string>>(() => ({
    weekly_buy: String(limits.weekly_buy ?? 0),
    monthly_buy: String(limits.monthly_buy ?? 0),
    weekly_deposit: String(limits.weekly_deposit ?? 0),
    monthly_deposit: String(limits.monthly_deposit ?? 0),
  }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const out = {} as Limits;
    for (const { key } of FIELDS) out[key] = parseInt(values[key], 10) || 0;
    save({ limits: out });
  };

  return (
    <Card id="section-limits" title="🛑 지출 한도">
      <Note>한도를 넘는 구매·충전은 실행하지 않고 디스코드로 알립니다. 주는 일~토, 0이면 무제한.</Note>
      <form onSubmit={submit}>
        {FIELDS.map(({ key, label, step }) => {
          const u = usage[key];
          const over = !!u && u.limit > 0 && u.used >= u.limit;
          const pct = u && u.limit > 0 ? Math.min(100, (u.used / u.limit) * 100) : 0;
          return (
            <Field key={key} label={label} hint={u && <span className={over ? 'is-bad' : ''}>사용 {won(u.used)}</span>}>
              <input type="number" min={0} step={step} value={values[key]} onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))} />
              {u && u.limit > 0 && (
                <span className={`meter${over ? ' is-over' : ''}`} aria-hidden>
                  <span style={{ width: `${pct}%` }} />
                </span>
              )}
            </Field>
          );
        })}
        <div className="form-actions">
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
