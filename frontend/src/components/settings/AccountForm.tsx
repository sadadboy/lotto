import { useState, type FormEvent } from 'react';
import { actions } from '../../api/hooks';
import type { Config } from '../../api/types';
import { useToast } from '../Toast';
import { Button, Card, Field, Note } from '../ui';
import { useSave } from './useSave';

export function AccountForm({ account }: { account: Config['account'] }) {
  const toast = useToast();
  const { save, saving } = useSave();
  const [userId, setUserId] = useState(account.user_id);
  const [userPw, setUserPw] = useState('');
  const [payPw, setPayPw] = useState('');
  const [testing, setTesting] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    save({ account: { user_id: userId.trim(), user_pw: userPw, pay_pw: payPw } }, () => {
      setUserPw('');
      setPayPw('');
    });
  };

  const testLogin = async () => {
    if (!userId || !userPw) {
      toast('로그인 테스트는 아이디와 비밀번호를 입력해야 합니다. (저장된 비밀번호는 화면에 내려오지 않습니다)', 'error');
      return;
    }
    setTesting(true);
    toast('동행복권에 로그인해 보는 중입니다… (최대 1분)', 'info');
    try {
      const r = await actions.testLogin({ user_id: userId.trim(), user_pw: userPw });
      toast(r.message, 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Card id="section-account" title="👤 계정 설정">
      <form onSubmit={submit}>
        <Field label="아이디">
          <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="동행복권 아이디" autoComplete="off" />
        </Field>
        <Field label="비밀번호">
          <input type="password" value={userPw} onChange={(e) => setUserPw(e.target.value)} placeholder="바꿀 때만 입력" autoComplete="new-password" />
        </Field>
        <Field label="결제 비밀번호 (6자리)">
          <input type="password" inputMode="numeric" maxLength={6} value={payPw} onChange={(e) => setPayPw(e.target.value)} placeholder="바꿀 때만 입력" autoComplete="new-password" />
        </Field>
        <Note>비밀번호는 암호화해 저장하며 화면에 다시 표시하지 않습니다. 비워 두고 저장하면 기존 값을 유지합니다.</Note>
        <div className="form-actions">
          <Button busy={testing} onClick={testLogin}>
            {testing ? '테스트 중…' : '로그인 테스트'}
          </Button>
          <Button type="submit" variant="primary" busy={saving}>
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}
