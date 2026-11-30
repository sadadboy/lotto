"""여러 계정 봇을 한 서버에서 돌릴 때 서로 섞이지 않는지 (docker-compose의 lotto-bot-2)."""
import notification
from dashboard import access


def test_notification_has_account_label(monkeypatch):
    monkeypatch.setenv("BOT_LABEL", "계정2")
    assert notification._format_content("구매 완료", "자동구매").startswith("[계정2] [자동구매] [")


def test_notification_without_label_is_unchanged(monkeypatch):
    monkeypatch.delenv("BOT_LABEL", raising=False)
    assert notification._format_content("구매 완료", "자동구매").startswith("[자동구매] [")


def test_cookie_name_default_keeps_existing_sessions(monkeypatch):
    monkeypatch.delenv("INSTANCE", raising=False)
    assert access._cookie_name() == "lotto_session"


def test_cookie_name_differs_per_instance(monkeypatch):
    # 쿠키는 포트를 구분하지 않으므로 계정별 대시보드는 이름이 달라야 서로 로그아웃시키지 않는다.
    monkeypatch.setenv("INSTANCE", "2")
    assert access._cookie_name() == "lotto_session_2"
    monkeypatch.setenv("INSTANCE", "2; Path=/")
    assert access._cookie_name() == "lotto_session_2Path"
