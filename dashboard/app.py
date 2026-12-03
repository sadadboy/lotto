from flask import Flask, render_template, request, jsonify, send_from_directory
import json
import os
import sys
from datetime import datetime, timedelta

# 부모 디렉토리(lotto)를 sys.path에 추가하여 모듈 접근 가능하게 함
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

app = Flask(__name__)
CONFIG_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'config.json')
# 봇과 같은 로그 파일을 본다. logs/는 볼륨 마운트라 컨테이너 재생성에도 살아남는다.
BOT_LOG_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'logs')
os.makedirs(BOT_LOG_DIR, exist_ok=True)
BOT_LOG_PATH = os.path.join(BOT_LOG_DIR, 'bot.log')

def dash_log(message):
    """대시보드 활동을 bot.log에 남겨 로그 뷰어에서 보이도록 한다.
    (봇 프로세스와 같은 파일에 append — 봇이 꺼져 있어도 대시보드/autostart 로그가 보임)
    """
    try:
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        with open(BOT_LOG_PATH, 'a', encoding='utf-8') as f:
            f.write(f"{ts} | DASHBOARD | {message}\n")
    except Exception:
        pass

from security import SecurityManager
import ledger
import access

security_manager = SecurityManager()
access.init_app(app, dash_log)

def load_config():
    default_config = {
        "account": {"user_id": "", "user_pw": "", "pay_pw": ""},
        "games": [{"id": i+1, "active": True, "mode": "auto", "numbers": "", "analysis_range": 50} for i in range(5)],
        "schedule": {"buy_day": "Saturday", "buy_time": "10:00", "deposit_day": "Friday", "deposit_time": "18:00"},
        "deposit": {"threshold": 5000, "amount": 20000}, # Default deposit settings
        "system": {"discord_webhook": ""}
    }

    print(f"[DEBUG] Loading config from: {CONFIG_FILE}")
    if not os.path.exists(CONFIG_FILE):
        print("[DEBUG] Config file not found. Returning default.")
        return default_config
        
    try:
        with open(CONFIG_FILE, 'r', encoding='utf-8') as f:
            content = f.read().strip()
            if not content:
                print("[DEBUG] Config file is empty. Returning default.")
                return default_config
            print(f"[DEBUG] Config loaded: {len(content)} bytes")
            config = json.loads(content)
            
            # Ensure deposit section exists (migration)
            if 'deposit' not in config:
                config['deposit'] = default_config['deposit']
                
            return config
    except Exception as e:
        print(f"[DEBUG] Config load error: {e}")
        return default_config

def validate_config(config):
    """저장 전에 거른다. 잘못된 값이 저장되면 봇이 그 주 구매를 놓칠 수 있다. 반환: 오류 목록"""
    from strategies import validate_games
    from bot_watchdog import schedule_errors
    errors = []
    if 'games' in config:
        errors += validate_games(config['games'])
    if 'schedule' in config:
        errors += schedule_errors(config['schedule'])
    return errors


def save_config(config):
    """설정을 저장한다. 실패하면 예외를 그대로 올려 화면에 '저장됨'이라고 잘못 보이지 않게 한다."""
    print(f"[DEBUG] Saving config to: {CONFIG_FILE}")
    # 비밀번호는 화면에 빈 값으로 내려보낸다(암호문/평문 모두 노출하지 않음).
    # 그래서 빈 값이 오면 기존 암호문을 유지하고, 값이 오면 새로 암호화한다.
    if config.get('account'):
        user_pw = config['account'].get('user_pw', '')
        pay_pw = config['account'].get('pay_pw', '')

        current_config = load_config()
        existing_account = current_config.get('account', {})

        if not user_pw and existing_account.get('user_pw'):
            config['account']['user_pw'] = existing_account['user_pw'] # Keep existing (encrypted)
        elif user_pw:
            config['account']['user_pw'] = security_manager.encrypt(user_pw) # Encrypt new

        if not pay_pw and existing_account.get('pay_pw'):
            config['account']['pay_pw'] = existing_account['pay_pw'] # Keep existing (encrypted)
        elif pay_pw:
            config['account']['pay_pw'] = security_manager.encrypt(pay_pw) # Encrypt new

    system = config.get('system')
    if isinstance(system, dict):
        # 봇 토큰도 비밀번호처럼 암호화 저장하고, 비워서 보내면 기존 값을 유지한다.
        token = (system.pop('discord_bot_token', '') or '').strip()
        if token:
            system['discord_bot_token'] = security_manager.encrypt(token)
        users = system.get('discord_allowed_users')
        if isinstance(users, str):
            system['discord_allowed_users'] = [u.strip() for u in users.replace('\n', ',').split(',') if u.strip()]
        # 대시보드 비밀번호는 access.py로만 바꾼다. has_*는 화면 표시용 값이다.
        system.pop('dashboard_password_hash', None)
        system.pop('has_discord_bot_token', None)

    # 화면은 자기가 아는 항목만 보내므로, 받은 값을 기존 설정 위에 섹션 단위로 덮어쓴다.
    # (통째로 저장하면 debug_screenshots, 대시보드 비밀번호 등 화면에 없는 설정이 지워졌다.)
    merged = load_config()
    for key, value in config.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key].update(value)
        else:
            merged[key] = value

    with open(CONFIG_FILE, 'w', encoding='utf-8') as f:
        json.dump(merged, f, indent=4, ensure_ascii=False)
    print("[DEBUG] Config saved successfully.")

# 버전 정보 로드
def load_version_info():
    version_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'version.txt')
    info = {'version': 'Unknown', 'date': '', 'msg': ''}
    if os.path.exists(version_file):
        with open(version_file, 'r', encoding='utf-8') as f:
            for line in f:
                if ':' in line:
                    key, value = line.split(':', 1)
                    if key.strip() == '버전': info['version'] = value.strip()
                    elif key.strip() == '날짜': info['date'] = value.strip()
                    elif key.strip() == '내용': info['msg'] = value.strip()
    return info

# 변경 이력(CHANGELOG) 로드
def load_changelog():
    changelog_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'changelog.json')
    if os.path.exists(changelog_file):
        try:
            with open(changelog_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"[DEBUG] Changelog load error: {e}")
    return []

@app.context_processor
def inject_version():
    return dict(version_info=load_version_info(), changelog=load_changelog())

# 1회 추첨: 2002-12-07(토). 이후 매주 토요일 20:35경 추첨 — 20:45가 지나면 다음 회차로 본다.
FIRST_DRAW = datetime(2002, 12, 7, 20, 45)


def next_draw(now=None):
    """다음(또는 오늘 진행 중인) 추첨 회차와 날짜. 화면에 하드코딩돼 있던 '1147회'를 대신한다."""
    now = now or datetime.now()
    weeks = max(0, -((FIRST_DRAW - now) // timedelta(weeks=1)))  # 올림 나눗셈
    draw = FIRST_DRAW + timedelta(weeks=weeks)
    return {"round": weeks + 1, "date": draw.strftime('%Y-%m-%d')}


# React 화면 빌드 결과 (frontend/ → npm run build). git에 넣지 않고 서버에서 빌드한다.
SPA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static', 'app')


@app.route('/')
def index():
    # 빌드 결과가 없으면(Node 미설치·빌드 전) 기존 화면을 보여 줘 대시보드가 끊기지 않게 한다.
    if os.path.exists(os.path.join(SPA_DIR, 'index.html')):
        response = send_from_directory(SPA_DIR, 'index.html')
        response.headers['Cache-Control'] = 'no-cache'  # 배포 후 새 번들을 바로 받도록
        return response
    return render_template('index.html')


@app.route('/legacy')
def legacy_index():
    """기존(Jinja) 화면. React 화면 검증 기간 동안 비교·대체용으로 남긴다."""
    return render_template('index.html')


@app.route('/api/meta', methods=['GET'])
def get_meta():
    """버전·변경 이력·계정 라벨 — 예전엔 Jinja 템플릿에 직접 넣던 값."""
    return jsonify({**load_version_info(), "changelog": load_changelog(),
                    "bot_label": os.getenv('BOT_LABEL', '').strip()})

@app.route('/api/config', methods=['GET', 'POST'])
def handle_config():
    if request.method == 'GET':
        config = load_config()
        # Mask passwords for frontend
        if config.get('account'):
            # We don't send the real encrypted password to frontend to avoid confusion
            # We send a placeholder or empty string.
            # If we send empty, the frontend shows empty.
            # If user leaves it empty and saves, we preserve the old value (logic in save_config).
            config['account']['user_pw'] = "" 
            config['account']['pay_pw'] = ""
        system = config.setdefault('system', {})
        system.pop('dashboard_password_hash', None)
        system['has_discord_bot_token'] = bool(system.pop('discord_bot_token', ''))
        config['limits'] = ledger.get_limits(config)
        return jsonify(config)
    elif request.method == 'POST':
        new_config = request.json
        if not isinstance(new_config, dict):
            return jsonify({"status": "error", "message": "잘못된 요청입니다."}), 400
        print(f"[DEBUG] Received config update: {new_config.keys()}")
        errors = validate_config(new_config)
        if errors:
            return jsonify({"status": "error",
                            "message": "저장하지 않았습니다 — 설정 오류:\n- " + "\n- ".join(errors)}), 400
        try:
            save_config(new_config)
        except Exception as e:
            dash_log(f"❌ 설정 저장 실패: {e}")
            return jsonify({"status": "error", "message": f"설정 저장에 실패했습니다: {e}"}), 500
        return jsonify({"status": "success", "message": "설정이 저장되었습니다."})

import subprocess
import signal
import psutil

# 봇 프로세스 관리 클래스
class BotManager:
    def __init__(self):
        self.pid_file = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'bot.pid')

    def start(self):
        if self.is_running():
            return False, "이미 봇이 실행 중입니다."
        
        try:
            # main.py를 서브프로세스로 실행
            main_script = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'main.py')
            # OS별 분기 처리
            kwargs = {}
            if os.name == 'nt':
                # Windows: DETACHED_PROCESS (0x00000008)
                kwargs['creationflags'] = 0x00000008
            else:
                # Linux/Unix: start_new_session=True (setsid)
                kwargs['start_new_session'] = True
            
            process = subprocess.Popen(
                [sys.executable, main_script], 
                cwd=os.path.dirname(main_script),
                **kwargs
            )
            
            # PID 저장
            with open(self.pid_file, 'w') as f:
                f.write(str(process.pid))
                
            return True, "봇이 시작되었습니다."
        except Exception as e:
            return False, f"봇 시작 실패: {str(e)}"

    def stop(self):
        if not self.is_running():
            return False, "실행 중인 봇이 없습니다."
        
        try:
            with open(self.pid_file, 'r') as f:
                pid = int(f.read().strip())
            
            process = psutil.Process(pid)
            if process.status() != psutil.STATUS_ZOMBIE:
                process.terminate()
                try:
                    process.wait(timeout=10)
                except psutil.TimeoutExpired:
                    process.kill()

            # PID 파일 삭제
            if os.path.exists(self.pid_file):
                os.remove(self.pid_file)

            return True, "봇이 중지되었습니다."
        except psutil.NoSuchProcess:
            # 프로세스가 이미 없으면 파일만 삭제
            if os.path.exists(self.pid_file):
                os.remove(self.pid_file)
            return True, "봇이 이미 종료되어 있었습니다."
        except Exception as e:
            return False, f"봇 중지 실패: {str(e)}"

    def is_running(self):
        if not os.path.exists(self.pid_file):
            return False

        try:
            with open(self.pid_file, 'r') as f:
                pid = int(f.read().strip())

            # psutil.pid_exists()만으로는 부족하다. 봇이 SIGSEGV 등으로 죽어도
            # 부모가 wait()하기 전까지 좀비(defunct)로 PID가 남아 있어서
            # 죽은 봇을 "실행 중"으로 보고하게 된다.
            proc = psutil.Process(pid)
            if proc.status() == psutil.STATUS_ZOMBIE:
                return False

            # PID 재사용으로 엉뚱한 프로세스를 봇으로 오인하지 않도록 확인
            if not any('main.py' in arg for arg in proc.cmdline()):
                return False

            return True
        except (psutil.NoSuchProcess, psutil.AccessDenied, ValueError, OSError):
            return False
        except Exception:
            return False

bot_manager = BotManager()

@app.route('/api/bot/start', methods=['POST'])
def start_bot():
    success, message = bot_manager.start()
    dash_log(f"▶️ 봇 시작 요청: {message}")
    if success:
        return jsonify({"status": "success", "message": message})
    else:
        return jsonify({"status": "error", "message": message})

@app.route('/api/bot/stop', methods=['POST'])
def stop_bot():
    success, message = bot_manager.stop()
    dash_log(f"⏹️ 봇 중지 요청: {message}")
    if success:
        return jsonify({"status": "success", "message": message})
    else:
        return jsonify({"status": "error", "message": message})

@app.route('/api/status', methods=['GET'])
def get_status():
    # 봇 실행 상태 확인
    status = "running" if bot_manager.is_running() else "stopped"

    # 상태 파일에서 정보 읽기
    try:
        from status_manager import status_manager
        current_status = status_manager.load_status() # get_status() -> load_status()
        balance = current_status.get('balance', 0)
        last_run = current_status.get('last_run', 'N/A')
        latest_result = current_status.get('latest_result', '미확인')
    except Exception as e:
        print(f"[DEBUG] Status load error: {e}")
        balance = 0
        last_run = "N/A"
        latest_result = "미확인"

    try:
        control = ledger.load()
        usage = {k: {"used": u, "limit": l} for k, (u, l) in ledger.usage(load_config()).items()}
    except Exception as e:
        print(f"[DEBUG] Ledger load error: {e}")
        control, usage = {}, {}

    return jsonify({
        "status": status,
        "balance": balance,
        "last_run": last_run,
        "latest_result": latest_result,
        "paused": bool(control.get('paused')),
        "skip_next_buy": bool(control.get('skip_next_buy')),
        "usage": usage,
        "next_draw": next_draw(),
    })

@app.route('/api/stats', methods=['GET'])
def get_stats():
    """누적 통계 + 최근 회차별 결과 (data/tickets.json — 구매·당첨확인 때 동기화됨)"""
    import tickets
    data = tickets.load()
    recent = []
    for rec in sorted(data.values(), key=lambda r: r.get('sold_at', ''), reverse=True)[:10]:
        ev = tickets.evaluate(rec)
        if not rec.get('drawn'):
            result = "추첨 전"
        elif ev is None:
            result = rec.get('site_result') or "-"
        else:
            ranks = [e['rank'] for e in ev if e['rank']]
            result = f"{min(ranks)}등" if ranks else f"낙첨 (최고 {max(e['hit'] for e in ev)}개)"
        recent.append({"round": rec['round'], "date": rec.get('sold_at', '')[:10], "games": len(rec['games']),
                       "amount": rec['amount'], "won": rec.get('win_total') or 0, "result": result})
    return jsonify({"stats": tickets.stats(data), "recent": recent})

@app.route('/api/control', methods=['POST'])
def control():
    """일시정지/재개, 다음 구매 건너뛰기 (디스코드 !일시정지 등과 같은 기능)"""
    action = (request.json or {}).get('action')
    actions = {
        'pause': (lambda: ledger.set_paused(True), "자동 구매·충전을 일시정지했습니다. (당첨확인은 계속)"),
        'resume': (lambda: ledger.set_paused(False), "자동 실행을 재개했습니다."),
        'skip': (lambda: ledger.set_skip_next_buy(True), "다음 예약 구매 한 번을 건너뜁니다."),
        'unskip': (lambda: ledger.set_skip_next_buy(False), "건너뛰기 예약을 취소했습니다."),
    }
    if action not in actions:
        return jsonify({"status": "error", "message": "알 수 없는 동작입니다."}), 400
    fn, message = actions[action]
    fn()
    dash_log(f"🎛️ 제어: {message}")
    return jsonify({"status": "success", "message": message})

@app.route('/api/images/<filename>')
def serve_image(filename):
    # 루트 디렉토리의 이미지 파일 서빙.
    # 루트에는 config.json, secret.key도 있으므로 이미지 확장자만 허용한다.
    if not filename.lower().endswith(('.png', '.jpg', '.jpeg')):
        return jsonify({"status": "error", "message": "not found"}), 404
    if filename == os.path.basename(ledger.RECEIPT_PATH):
        # 최근 영수증은 재빌드에도 남도록 data/에 저장된다.
        return send_from_directory(ledger.DATA_DIR, filename)
    root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return send_from_directory(root_dir, filename)

@app.route('/api/logs', methods=['GET'])
def get_logs():
    log_path = BOT_LOG_PATH
    if not os.path.exists(log_path):
        return jsonify({"logs": ["로그 파일이 없습니다."]})
    
    try:
        with open(log_path, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            # 최근 50줄만 반환
            return jsonify({"logs": lines[-50:]})
    except Exception as e:
        return jsonify({"logs": [f"로그 읽기 실패: {str(e)}"]})

@app.route('/api/test/login', methods=['POST'])
def test_login():
    try:
        data = request.json
        user_id = data.get('user_id')
        user_pw = data.get('user_pw')
        
        if not user_id or not user_pw:
            return jsonify({"status": "error", "message": "아이디와 비밀번호를 입력해주세요."})

        # auth.py의 login 함수 임포트 (지연 임포트)
        from auth import login
        
        # 로그인 시도 (Headless 모드로 실행)
        # auth.login 함수가 browser, page를 반환하므로 이를 받아서 닫아줘야 함
        browser, page = login(user_id, user_pw, headless=True)
        
        # 로그인 성공 시 auth.login 내부에서 성공 로그가 찍히고 반환됨
        # 실패 시 예외가 발생할 것임
        
        from auth import close_browser
        close_browser(browser)
        return jsonify({"status": "success", "message": "로그인 테스트 성공! 계정 정보가 유효합니다."})
        
    except Exception as e:
        return jsonify({"status": "error", "message": f"로그인 실패: {str(e)}"})

@app.route('/api/test/deposit', methods=['POST'])
def test_deposit():
    try:
        config = load_config()
        if not config or not config.get('account'):
            return jsonify({"status": "error", "message": "계정 설정이 필요합니다."})

        user_id = config['account']['user_id']
        encrypted_user_pw = config['account']['user_pw']
        encrypted_pay_pw = config['account']['pay_pw']
        
        if not user_id or not encrypted_user_pw or not encrypted_pay_pw:
             return jsonify({"status": "error", "message": "아이디, 비밀번호, 결제비밀번호가 모두 설정되어야 합니다."})

        # 충전 테스트도 실제 결제이므로 지출 한도를 적용하고 기록한다.
        allowed, reason = ledger.check_limit('deposit', 5000, config)
        if not allowed:
            return jsonify({"status": "error", "message": f"지출 한도 초과로 충전 테스트를 막았습니다. {reason}"})

        # Decrypt
        user_pw = security_manager.decrypt(encrypted_user_pw)
        pay_pw = security_manager.decrypt(encrypted_pay_pw)

        # Import deposit module
        from deposit import request_deposit
        from auth import login
        
        # Run Test (Headless=False to see it)
        # Note: In a real server environment, this should probably be Headless=True,
        # but the user wants to "test" it, implying they might want to see it or just verify the log.
        # Since this is running on the user's machine (implied by "local testing"), let's try Headless=False if possible,
        # or True if it's a background task. Given the user asked to "test just this part", 
        # seeing it works is good, but if it's a web dashboard, they can't see the browser if it's on a server.
        # Assuming local execution for now as per context.
        
        browser, page = login(user_id, user_pw, headless=True)
        
        try:
            # Test with 5000 won
            result = request_deposit(page, amount=5000, payment_pw=pay_pw)
            status = (result or {}).get('status', 'unknown')
            ledger.record_deposit('ok' if status == 'success' else 'uncertain' if status == 'unknown' else 'failed',
                                  amount=5000 if status in ('success', 'unknown') else 0, note=f"충전 테스트 ({status})")
            message = "충전 테스트 성공! (실제 충전이 되었을 수 있습니다. 잔액을 확인하세요.)"
        except Exception as e:
            ledger.record_deposit('uncertain', amount=5000, note=f"충전 테스트 중 예외: {str(e)[:100]}")
            message = f"충전 테스트 실패: {str(e)}"
            raise e
        finally:
            from auth import close_browser
            close_browser(browser)
            
        return jsonify({"status": "success", "message": message})

    except Exception as e:
        return jsonify({"status": "error", "message": f"오류 발생: {str(e)}"})

if __name__ == '__main__':
    dash_log("🖥️ 대시보드 시작됨")
    # 컨테이너 부팅 시 봇 자동 시작 (재부팅/리빌드 후에도 스케줄 자동 실행 보장).
    # 끄려면 docker-compose 환경변수에 AUTOSTART=false 추가.
    if os.getenv("AUTOSTART", "true").lower() == "true":
        try:
            started, msg = bot_manager.start()
            print(f"[AUTOSTART] {msg}")
            dash_log(f"🚀 [AUTOSTART] {msg}")
        except Exception as e:
            print(f"[AUTOSTART] 봇 자동 시작 실패: {e}")
            dash_log(f"⚠️ [AUTOSTART] 봇 자동 시작 실패: {e}")
    else:
        dash_log("ℹ️ AUTOSTART=false (봇 자동 시작 안 함)")
        # 이전 실행의 bot.pid가 남아 있으면 감시가 '봇이 죽었다'고 보고 재시작해 버린다.
        if not bot_manager.is_running() and os.path.exists(bot_manager.pid_file):
            os.remove(bot_manager.pid_file)

    # 봇이 죽거나 멈추거나 예약 구매를 놓치면 디스코드로 알린다 (봇과 별개 프로세스라 봇 사망도 감지).
    import bot_watchdog
    bot_watchdog.start_in_background(bot_manager, dash_log, BOT_LOG_PATH)

    # use_reloader=False is required when running Playwright in the same process
    # to prevent the server from restarting and killing the browser.

    port = int(os.getenv('PORT', '5000'))
    # debug=True는 Werkzeug 디버거를 노출한다 (오류 페이지에서 서버 코드 실행 가능). 인터넷에 열린 포트라 절대 켜지 않는다.
    app.run(host='0.0.0.0', port=port, debug=False, use_reloader=False)
