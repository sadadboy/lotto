import { useState, type FormEvent } from 'react';
import type { Config } from '../../api/types';
import { Button, Card, Field, Note } from '../ui';
import { useSave } from './useSave';

export function SystemForm({ system }: { system: Config['system'] }) {
  const { save, saving } = useSave();
  const [webhook, setWebhook] = useState(system.discord_webhook ?? '');
  const [token, setToken] = useState('');
  const [channel, setChannel] = useState(system.discord_channel_id ?? '');
  const [users, setUsers] = useState((system.discord_allowed_users ?? []).join(', '));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save(
      { system: { discord_webhook: webhook.trim(), discord_bot_token: token, discord_channel_id: channel.trim(), discord_allowed_users: users } },
      () => setToken(''),
    );
  };

  return (
    <Card id="section-system" title="⚙️ 시스템 설정">
      <form onSubmit={submit}>
        <Field label="Discord Webhook URL">
          <input value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://discord.com/api/webhooks/..." />
        </Field>
        <Note>
          💬 디스코드 명령(<code>!도움말</code>, <code>!상태</code>, <code>!일시정지</code> 등)을 쓰려면 봇을 연결하세요. 설정 방법은 README의 &lsquo;디스코드
          명령&rsquo; 항목에 있습니다. 저장 후 1분 안에 적용됩니다.
        </Note>
        <Field label="Discord 봇 토큰">
          <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} placeholder={system.has_discord_bot_token ? '설정됨 (바꿀 때만 입력)' : '봇 토큰'} />
        </Field>
        <Field label="명령 채널 ID">
          <input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="예: 123456789012345678" inputMode="numeric" />
        </Field>
        <Field label="명령 허용 사용자 ID" hint="쉼표로 구분, 비우면 채널의 누구나">
          <input value={users} onChange={(e) => setUsers(e.target.value)} placeholder="예: 123456789012345678" />
        </Field>
        <div className="form-actions">
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
