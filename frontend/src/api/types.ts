// 서버(dashboard/app.py) 응답 형태. 서버를 바꾸면 여기도 맞춘다.

export type GameMode = 'auto' | 'semi_auto' | 'manual' | 'ai' | 'max_first';

export interface Game {
  id: number;
  active?: boolean;
  mode: GameMode;
  numbers?: string;
  analysis_range?: number | string;
}

export type Weekday = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export interface Schedule {
  buy_day: Weekday;
  buy_time: string;
  deposit_day: Weekday;
  deposit_time: string;
  check_day?: Weekday;
  check_time?: string;
}

export interface Limits {
  weekly_buy: number;
  monthly_buy: number;
  weekly_deposit: number;
  monthly_deposit: number;
}

export interface Config {
  account: { user_id: string; user_pw: string; pay_pw: string };
  games: Game[];
  schedule: Schedule;
  deposit: { threshold: number; amount: number };
  limits: Limits;
  system: {
    discord_webhook?: string;
    discord_channel_id?: string;
    discord_allowed_users?: string[];
    has_discord_bot_token?: boolean;
  };
}

/** 저장 요청 — 서버는 받은 섹션만 기존 설정 위에 덮어쓴다. 비밀번호·토큰은 비우면 기존 값 유지. */
export interface ConfigUpdate {
  account?: Config['account'];
  games?: Game[];
  schedule?: Schedule;
  deposit?: Config['deposit'];
  limits?: Limits;
  system?: {
    discord_webhook: string;
    discord_bot_token: string;
    discord_channel_id: string;
    discord_allowed_users: string;
  };
}

export interface Usage {
  used: number;
  limit: number;
}

export interface Status {
  status: 'running' | 'stopped';
  balance: number;
  last_run: string;
  latest_result: string;
  paused: boolean;
  skip_next_buy: boolean;
  usage: Partial<Record<keyof Limits, Usage>>;
  next_draw: { round: number; date: string };
}

export interface ModeStats {
  games: number;
  wins: number;
  won: number;
  avg_hit: number;
}

export interface Stats {
  tickets: number;
  games: number;
  spent: number;
  won: number;
  pending_spent: number;
  return_rate: number | null;
  first: string | null;
  last: string | null;
  by_rank: Record<'1' | '2' | '3' | '4' | '5', number>;
  by_mode: Record<string, ModeStats>;
}

export interface RecentTicket {
  round: number;
  date: string;
  games: number;
  amount: number;
  won: number;
  result: string;
}

export interface StatsResponse {
  stats: Stats;
  recent: RecentTicket[];
}

export interface ChangelogEntry {
  version: string;
  date: string;
  title?: string;
  changes: string[];
}

export interface Meta {
  version: string;
  date: string;
  msg: string;
  changelog: ChangelogEntry[];
  bot_label: string;
}

export interface ActionResult {
  status: 'success' | 'error';
  message: string;
}
