import { useState, type FormEvent } from 'react';
import type { Schedule, Weekday } from '../../api/types';
import { WEEKDAYS } from '../../format';
import { useToast } from '../Toast';
import { Button, Card, Field } from '../ui';
import { useSave } from './useSave';

function DayTime({ label, day, time, onDay, onTime }: {
  label: string;
  day: Weekday;
  time: string;
  onDay: (d: Weekday) => void;
  onTime: (t: string) => void;
}) {
  return (
    <Field label={label}>
      <span className="inline-inputs">
        <select value={day} onChange={(e) => onDay(e.target.value as Weekday)} aria-label={`${label} 요일`}>
          {WEEKDAYS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <input type="time" value={time} onChange={(e) => onTime(e.target.value)} aria-label={`${label} 시간`} />
      </span>
    </Field>
  );
}

export function ScheduleForm({ schedule }: { schedule: Schedule }) {
  const toast = useToast();
  const { save, saving } = useSave();
  const [s, setS] = useState<Required<Schedule>>({
    deposit_day: schedule.deposit_day || 'Friday',
    deposit_time: schedule.deposit_time || '18:00',
    buy_day: schedule.buy_day || 'Saturday',
    buy_time: schedule.buy_time || '10:00',
    check_day: schedule.check_day || 'Saturday',
    check_time: schedule.check_time || '23:00',
  });
  const set = (patch: Partial<Schedule>) => setS((cur) => ({ ...cur, ...patch }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    // 동행복권 판매 시간(06:00~24:00) 전에는 살 수 없다. 나머지 검증은 서버가 한다.
    if (Number(s.buy_time.split(':')[0]) < 6) {
      toast('구매 시간은 오전 6시부터 자정 사이로만 설정할 수 있습니다.', 'error');
      return;
    }
    save({ schedule: s });
  };

  return (
    <Card id="section-schedule" title="📅 스케줄 설정">
      <form onSubmit={submit}>
        <DayTime label="💰 자동 충전" day={s.deposit_day} time={s.deposit_time} onDay={(d) => set({ deposit_day: d })} onTime={(t) => set({ deposit_time: t })} />
        <DayTime label="🛒 자동 구매" day={s.buy_day} time={s.buy_time} onDay={(d) => set({ buy_day: d })} onTime={(t) => set({ buy_time: t })} />
        <DayTime label="🏆 당첨 확인" day={s.check_day} time={s.check_time} onDay={(d) => set({ check_day: d })} onTime={(t) => set({ check_time: t })} />
        <div className="form-actions">
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
