import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client';
import type { ActionResult, Config, ConfigUpdate, Meta, Status, StatsResponse } from './types';

export const keys = {
  config: ['config'] as const,
  status: ['status'] as const,
  logs: ['logs'] as const,
  stats: ['stats'] as const,
  meta: ['meta'] as const,
};

export function useConfig() {
  return useQuery({
    queryKey: keys.config,
    queryFn: ({ signal }) => api<Config>('/api/config', { signal }),
    retry: 1,
  });
}

export function useStatus() {
  return useQuery({
    queryKey: keys.status,
    queryFn: ({ signal }) => api<Status>('/api/status', { signal }),
    refetchInterval: 5000,
  });
}

export function useLogs() {
  return useQuery({
    queryKey: keys.logs,
    queryFn: ({ signal }) => api<{ logs: string[] }>('/api/logs', { signal }),
    refetchInterval: 3000,
  });
}

export function useStats() {
  return useQuery({
    queryKey: keys.stats,
    queryFn: ({ signal }) => api<StatsResponse>('/api/stats', { signal }),
  });
}

export function useMeta() {
  return useQuery({
    queryKey: keys.meta,
    queryFn: ({ signal }) => api<Meta>('/api/meta', { signal }),
    staleTime: Infinity,
  });
}

export function useSaveConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (update: ConfigUpdate) => api<ActionResult>('/api/config', { method: 'POST', json: update }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.config });
      qc.invalidateQueries({ queryKey: keys.status }); // 한도 사용량 표시
    },
  });
}

/** 상태를 바꾸는 단순 POST 동작 (봇 시작/중지, 일시정지 등). 끝나면 상태를 다시 읽는다. */
export function useAction<V = void>(request: (vars: V) => Promise<ActionResult>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: request,
    onSettled: () => qc.invalidateQueries({ queryKey: keys.status }),
  });
}

export const actions = {
  startBot: () => api<ActionResult>('/api/bot/start', { method: 'POST' }),
  stopBot: () => api<ActionResult>('/api/bot/stop', { method: 'POST' }),
  control: (action: 'pause' | 'resume' | 'skip' | 'unskip') =>
    api<ActionResult>('/api/control', { method: 'POST', json: { action } }),
  testLogin: (creds: { user_id: string; user_pw: string }) =>
    api<ActionResult>('/api/test/login', { method: 'POST', json: creds }),
  testDeposit: () => api<ActionResult>('/api/test/deposit', { method: 'POST' }),
};
