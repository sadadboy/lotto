export class ApiError extends Error {}

interface RequestOptions {
  method?: 'GET' | 'POST';
  json?: unknown;
  signal?: AbortSignal;
}

/**
 * 같은 출처 쿠키 세션으로 API를 부른다.
 * - 401: 로그인이 풀린 것(비밀번호 변경 등) → 로그인 화면으로 보낸다.
 * - HTTP 오류이거나 {status: "error"}이면 서버 메시지로 ApiError를 던진다.
 *   (봇 시작/로그인 테스트 등은 실패해도 200 + status:error를 돌려준다.)
 */
export async function api<T>(path: string, { method = 'GET', json, signal }: RequestOptions = {}): Promise<T> {
  const res = await fetch(path, {
    method,
    signal,
    credentials: 'same-origin',
    headers: json === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: json === undefined ? undefined : JSON.stringify(json),
  });

  if (res.status === 401) {
    window.location.href = '/login';
    throw new ApiError('로그인이 필요합니다.');
  }

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // 본문이 JSON이 아니면 아래에서 상태 코드로 판단한다.
  }

  const body = data as { status?: string; message?: string } | null;
  if (!res.ok || body?.status === 'error') {
    throw new ApiError(body?.message || `요청에 실패했습니다. (HTTP ${res.status})`);
  }
  return data as T;
}
