"""대시보드 설정 저장 API. 실제 config.json/secret.key 대신 임시 파일을 쓴다."""
import json

import pytest


@pytest.fixture
def client(tmp_path, monkeypatch):
    import security
    import access
    from werkzeug.security import generate_password_hash

    key, cfg = tmp_path / "secret.key", tmp_path / "config.json"
    pw_hash = generate_password_hash("test-password")
    cfg.write_text(json.dumps({
        "games": [{"id": 1, "active": True, "mode": "manual", "numbers": "1,2,3,4,5,6"}],
        "schedule": {"buy_day": "Saturday", "buy_time": "10:00"},
        "system": {"dashboard_password_hash": pw_hash},
    }), encoding="utf-8")
    for mod, attr, val in ((security, "KEY_FILE", key), (security, "CONFIG_FILE", cfg),
                           (access, "KEY_FILE", key), (access, "CONFIG_FILE", cfg)):
        monkeypatch.setattr(mod, attr, str(val))
    security.SecurityManager()  # 임시 키 생성 (access가 세션 서명에 쓴다)

    import app as dashboard_app
    monkeypatch.setattr(dashboard_app, "CONFIG_FILE", str(cfg))
    monkeypatch.setattr(dashboard_app, "dash_log", lambda m: None)
    dashboard_app.app.config["TESTING"] = True
    c = dashboard_app.app.test_client()
    with c.session_transaction() as s:
        s["auth"] = access._fingerprint(pw_hash)
    c.cfg = cfg
    c.module = dashboard_app
    return c


def test_requires_login(client):
    with client.session_transaction() as s:
        s.clear()
    assert client.post("/api/config", json={}).status_code == 401


def test_rejects_invalid_numbers_and_keeps_file(client):
    before = client.cfg.read_text(encoding="utf-8")
    res = client.post("/api/config", json={
        "games": [{"id": 1, "active": True, "mode": "manual", "numbers": "1,2,3,4,5,46"}]})
    assert res.status_code == 400
    assert "Game 1" in res.get_json()["message"]
    assert client.cfg.read_text(encoding="utf-8") == before


def test_rejects_empty_schedule_time(client):
    res = client.post("/api/config", json={"schedule": {"buy_day": "Saturday", "buy_time": ""}})
    assert res.status_code == 400


def test_saves_valid_config_and_keeps_unknown_keys(client):
    res = client.post("/api/config", json={"schedule": {"buy_day": "Sunday", "buy_time": "09:00"}})
    assert res.status_code == 200
    saved = json.loads(client.cfg.read_text(encoding="utf-8"))
    assert saved["schedule"]["buy_day"] == "Sunday"
    assert saved["system"]["dashboard_password_hash"]  # 화면에 없는 설정은 지워지지 않는다


def test_save_failure_is_reported(client, monkeypatch):
    def boom(config):
        raise OSError("No space left on device")
    monkeypatch.setattr(client.module, "save_config", boom)
    res = client.post("/api/config", json={"schedule": {"buy_day": "Sunday", "buy_time": "09:00"}})
    assert res.status_code == 500
    assert res.get_json()["status"] == "error"


def test_latest_receipt_served_from_data_dir(client, data_dir, monkeypatch):
    # 영수증은 마운트된 data/에 있어야 컨테이너 재생성 후에도 보인다.
    import ledger
    monkeypatch.setattr(ledger, "RECEIPT_PATH", str(data_dir / "latest_receipt.png"))
    data_dir.mkdir(parents=True, exist_ok=True)
    (data_dir / "latest_receipt.png").write_bytes(b"\x89PNG fake")
    r = client.get("/api/images/latest_receipt.png")
    assert r.status_code == 200
    assert r.data == b"\x89PNG fake"


def test_next_draw_matches_known_rounds(client):
    from datetime import datetime
    nd = client.module.next_draw
    # 1000회 = 2022-01-29(토). 추첨 전·당일 저녁 전에는 그 회차, 20:45 이후엔 다음 회차.
    assert nd(datetime(2022, 1, 27, 12, 0)) == {"round": 1000, "date": "2022-01-29"}
    assert nd(datetime(2022, 1, 29, 20, 0)) == {"round": 1000, "date": "2022-01-29"}
    assert nd(datetime(2022, 1, 29, 21, 0)) == {"round": 1001, "date": "2022-02-05"}
    assert nd(datetime(2002, 12, 1)) == {"round": 1, "date": "2002-12-07"}


def test_status_includes_next_draw(client):
    data = client.get("/api/status").get_json()
    assert set(data["next_draw"]) == {"round", "date"}


def test_meta_returns_version_and_changelog(client):
    data = client.get("/api/meta").get_json()
    assert {"version", "changelog", "bot_label"} <= set(data)
    assert isinstance(data["changelog"], list)


def test_meta_requires_login(client):
    with client.session_transaction() as s:
        s.clear()
    assert client.get("/api/meta").status_code == 401


def test_index_falls_back_to_legacy_without_build(client, tmp_path, monkeypatch):
    monkeypatch.setattr(client.module, "SPA_DIR", str(tmp_path / "no-build"))
    assert b"setup-wizard" in client.get("/").data


def test_index_serves_spa_when_built(client, tmp_path, monkeypatch):
    spa = tmp_path / "app"
    spa.mkdir()
    (spa / "index.html").write_text("<div id=root></div>", encoding="utf-8")
    monkeypatch.setattr(client.module, "SPA_DIR", str(spa))
    r = client.get("/")
    assert b"id=root" in r.data and r.headers["Cache-Control"] == "no-cache"
    assert b"setup-wizard" in client.get("/legacy").data


def _logged_out(client):
    with client.session_transaction() as s:
        s.clear()


def test_login_link_logs_in_once(client):
    import access
    _logged_out(client)
    url = f"/login/link/{access.make_login_link_token()}"
    r = client.get(url)
    assert r.status_code == 302 and client.get("/api/status").status_code == 200
    _logged_out(client)
    assert client.get(url).status_code == 403  # 재사용 불가
    assert client.get("/api/status").status_code == 401


def test_login_link_rejects_forged_and_old_password(client):
    import access
    from werkzeug.security import generate_password_hash
    _logged_out(client)
    assert client.get("/login/link/forged-token").status_code == 403
    token = access.make_login_link_token()
    cfg = json.loads(client.cfg.read_text(encoding="utf-8"))
    cfg["system"]["dashboard_password_hash"] = generate_password_hash("changed-password")
    client.cfg.write_text(json.dumps(cfg), encoding="utf-8")
    assert client.get(f"/login/link/{token}").status_code == 403  # 비밀번호가 바뀌면 이전 링크 무효
