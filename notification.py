import requests
import json
import os
from loguru import logger
from datetime import datetime

# 현재 작업 태그 (예: "자동구매", "자동충전", "당첨확인").
# 작업 시작 시 set_default_tag()로 지정하면 이후 모든 알림 앞에 [태그]가 붙는다.
_default_tag = None

def set_default_tag(tag):
    """이후 전송되는 알림 앞에 자동으로 붙일 태그를 지정한다. None이면 해제."""
    global _default_tag
    _default_tag = tag

def _format_content(message, tag):
    """알림 내용 앞에 [계정 라벨][태그]와 시각을 붙인다.

    계정 라벨은 환경변수 BOT_LABEL (docker-compose에서 계정별로 지정).
    여러 계정 봇이 같은 웹훅을 써도 어느 계정 알림인지 구분된다.
    """
    effective = tag if tag is not None else _default_tag
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    label = os.getenv("BOT_LABEL", "").strip()
    prefix = f"[{label}] " if label else ""
    prefix += f"[{effective}] " if effective else ""
    return f"{prefix}[{ts}] {message}"

def load_webhook_url():
    """config.json에서 디스코드 웹훅 URL을 로드합니다."""
    try:
        config_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'config.json')
        with open(config_path, 'r', encoding='utf-8') as f:
            config = json.load(f)
            return config.get('system', {}).get('discord_webhook', '')
    except Exception as e:
        logger.error(f"설정 파일 로드 실패: {e}")
        return ''

def send_discord_message(message, webhook_url=None, tag=None):
    """
    디스코드 웹훅으로 메시지를 전송합니다.

    Args:
        message (str): 전송할 메시지 내용
        webhook_url (str, optional): 웹훅 URL. 없으면 config.json에서 로드함.
        tag (str, optional): 알림 앞에 붙일 태그(예: "자동구매"). 없으면 set_default_tag() 값 사용.
    """
    if not webhook_url:
        webhook_url = load_webhook_url()

    if not webhook_url:
        logger.warning("디스코드 웹훅 URL이 설정되지 않았습니다.")
        return False

    try:
        payload = {
            "content": _format_content(message, tag)
        }
        
        response = requests.post(webhook_url, json=payload, timeout=10)
        
        if response.status_code == 204:
            logger.info("디스코드 알림 전송 성공")
            return True
        else:
            logger.error(f"디스코드 알림 전송 실패: {response.status_code} - {response.text}")
            return False
            
    except Exception as e:
        logger.error(f"디스코드 알림 전송 중 오류 발생: {e}")
        return False

def debug_screenshots_enabled():
    """진행 단계 스크린샷을 디스코드로 보낼지 여부 (config.json의 system.debug_screenshots).

    기본값은 False다. 로그인/구매 진행 화면은 문제 없을 때도 매 작업마다 올라와
    채널을 채우고, 로그인한 계정 화면이 계속 쌓인다. 문제를 쫓을 때만 켠다.
    (스크린샷 파일 자체는 항상 로컬에 저장되므로 서버에서 확인할 수 있다.)
    """
    try:
        config_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'config.json')
        with open(config_path, 'r', encoding='utf-8') as f:
            config = json.load(f)
            return bool(config.get('system', {}).get('debug_screenshots', False))
    except Exception:
        return False

def send_debug_file(file_path, message=None, webhook_url=None, tag=None):
    """진행 단계 스크린샷 전송. debug_screenshots가 켜져 있을 때만 실제로 보낸다.

    오류 화면, 영수증, 당첨 결과처럼 항상 봐야 하는 이미지는 send_discord_file을 쓴다.
    """
    if not debug_screenshots_enabled():
        logger.debug(f"진행 단계 스크린샷 전송 생략 (debug_screenshots=off): {file_path}")
        return False
    return send_discord_file(file_path, message=message, webhook_url=webhook_url, tag=tag)

def send_discord_file(file_path, message=None, webhook_url=None, tag=None):
    """
    디스코드 웹훅으로 파일을 전송합니다.
    tag: 알림 앞에 붙일 태그(예: "자동구매"). 없으면 set_default_tag() 값 사용.
    """
    if not webhook_url:
        webhook_url = load_webhook_url()

    if not webhook_url:
        logger.warning("디스코드 웹훅 URL이 설정되지 않았습니다.")
        return False

    if not os.path.exists(file_path):
        logger.warning(f"전송할 파일이 없습니다: {file_path}")
        return False

    try:
        content = _format_content(message if message else "파일 업로드", tag)

        with open(file_path, 'rb') as f:
            files = {
                'file': (os.path.basename(file_path), f)
            }
            payload = {
                'content': content
            }
            
            response = requests.post(webhook_url, data=payload, files=files, timeout=30)
            
            if response.status_code in [200, 204]:
                logger.info(f"디스코드 파일 전송 성공: {file_path}")
                return True
            else:
                logger.error(f"디스코드 파일 전송 실패: {response.status_code} - {response.text}")
                return False
                
    except Exception as e:
        logger.error(f"디스코드 파일 전송 중 오류 발생: {e}")
        return False

if __name__ == "__main__":
    # 테스트
    send_discord_message("테스트 메시지입니다. 알림이 잘 오나요?")
