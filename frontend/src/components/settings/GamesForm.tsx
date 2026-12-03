import { useState, type FormEvent } from 'react';
import type { Game, GameMode } from '../../api/types';
import { parseBalls } from '../../format';
import { Ball, Button, Card, Field } from '../ui';
import { useSave } from './useSave';

const MODES: { value: GameMode; label: string }[] = [
  { value: 'auto', label: '자동' },
  { value: 'semi_auto', label: '반자동' },
  { value: 'manual', label: '수동' },
  { value: 'ai', label: 'AI 추천 (딥러닝)' },
  { value: 'max_first', label: '1등 최다 번호' },
];

const RANGES = [
  ['10', '최근 10회'],
  ['50', '최근 50회'],
  ['100', '최근 100회'],
  ['200', '최근 200회'],
  ['all', '전체'],
] as const;

const usesNumbers = (m: GameMode) => m === 'manual' || m === 'semi_auto';

function GameSlot({ index, game, onChange }: { index: number; game: Game; onChange: (g: Game) => void }) {
  const active = game.active ?? true;
  const set = (patch: Partial<Game>) => onChange({ ...game, ...patch });
  const balls = parseBalls(game.numbers);

  return (
    <div className={`game-slot mode-${game.mode}${active ? '' : ' is-off'}`}>
      <div className="slot-header">
        <h4>게임 {index + 1}</h4>
        <label className="switch" title={active ? '이 게임 구매함' : '이 게임 구매 안 함'}>
          <input type="checkbox" checked={active} onChange={(e) => set({ active: e.target.checked })} aria-label={`게임 ${index + 1} 사용`} />
          <span className="slider" />
        </label>
      </div>

      <Field label="방식">
        <select value={game.mode} disabled={!active} onChange={(e) => set({ mode: e.target.value as GameMode })}>
          {MODES.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>

      {game.mode === 'max_first' && (
        <Field label="분석 범위">
          <select value={String(game.analysis_range ?? '50')} disabled={!active} onChange={(e) => set({ analysis_range: e.target.value })}>
            {RANGES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </Field>
      )}

      {usesNumbers(game.mode) && (
        <Field label={game.mode === 'manual' ? '번호 6개' : '고정 번호 (1~5개, 나머지 자동)'}>
          <input value={game.numbers ?? ''} disabled={!active} onChange={(e) => set({ numbers: e.target.value })} placeholder="예: 3, 11, 24, 33, 40, 45" inputMode="numeric" />
          {balls.length > 0 && (
            <span className="balls">
              {balls.map((n, i) => (
                <Ball key={`${n}-${i}`} n={n} />
              ))}
            </span>
          )}
        </Field>
      )}
    </div>
  );
}

export function GamesForm({ games: initial }: { games: Game[] }) {
  const { save, saving } = useSave();
  const [games, setGames] = useState<Game[]>(() =>
    Array.from({ length: 5 }, (_, i) => initial[i] ?? { id: i + 1, active: false, mode: 'auto', numbers: '', analysis_range: 50 }),
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save({
      games: games.map((g, i) => ({
        id: i + 1,
        active: g.active ?? true,
        mode: g.mode,
        numbers: g.numbers ?? '',
        analysis_range: g.analysis_range ?? 50,
      })),
    });
  };

  const activeCount = games.filter((g) => g.active ?? true).length;

  return (
    <Card id="section-purchase" title="🎟️ 구매 설정" aside={<span className="pill">{activeCount}게임 · {(activeCount * 1000).toLocaleString()}원</span>}>
      <form onSubmit={submit}>
        <div className="games">
          {games.map((g, i) => (
            <GameSlot key={i} index={i} game={g} onChange={(ng) => setGames((all) => all.map((x, j) => (j === i ? ng : x)))} />
          ))}
        </div>
        <div className="form-actions">
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
