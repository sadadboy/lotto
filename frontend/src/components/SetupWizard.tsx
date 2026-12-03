import { useState, type FormEvent } from 'react';
import { useToast } from './Toast';
import { Button, Field } from './ui';
import { useSave } from './settings/useSave';

/** 계정이 아직 없을 때 보여 주는 첫 설정 화면. 저장되면 설정을 다시 읽어 대시보드로 넘어간다. */
export function SetupWizard() {
  const toast = useToast();
  const { save, saving } = useSave();
  const [userId, setUserId] = useState('');
  const [userPw, setUserPw] = useState('');
  const [payPw, setPayPw] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !userPw || !payPw) {
      toast('모든 항목을 입력해 주세요.', 'error');
      return;
    }
    save({ account: { user_id: userId.trim(), user_pw: userPw, pay_pw: payPw } });
  };

  return (
    <div className="centered">
      <form className="card wizard" onSubmit={submit}>
        <h2>👋 환영합니다!</h2>
        <p className="note">
          로또 봇을 사용하려면 먼저 <strong>동행복권 계정</strong>을 설정해 주세요.
        </p>
        <Field label="아이디">
          <input value={userId} onChange={(e) => setUserId(e.target.value)} required autoComplete="off" />
        </Field>
        <Field label="비밀번호">
          <input type="password" value={userPw} onChange={(e) => setUserPw(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Field label="결제 비밀번호 (6자리)">
          <input type="password" inputMode="numeric" maxLength={6} value={payPw} onChange={(e) => setPayPw(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Button type="submit" variant="primary" busy={saving}>
          설정 저장 및 시작
        </Button>
      </form>
    </div>
  );
}
