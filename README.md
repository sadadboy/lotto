# 로또 자동 구매 봇 (동행복권)

Playwright 기반 동행복권 로또 6/45 자동 구매 봇입니다. 로그인 · 자동 구매 · 당첨 확인 ·
예치금 조회 · Discord 알림 · 웹 대시보드(포트 5000)를 제공하며 Docker로 배포합니다.

> ⚠️ **보안 원칙:** `config.json`, `secret.key`, `.env` 는 계정 정보/암호화 키가 들어있어
> **절대 git에 커밋하지 않습니다** (`.gitignore` 처리됨). 서버에는 로컬 PC에서 `scp`로 직접 전달합니다.

---

## 1. 준비물

### 코드
- GitHub: `https://github.com/sadadboy/lotto` (master 브랜치)

### 비밀 파일 2개 (git에 없음 — 로컬 PC에서 준비/보관)
| 파일 | 내용 |
|------|------|
| `config.json` | 계정/게임/스케줄/Discord 웹훅 설정. `user_pw`·`pay_pw`는 `secret.key`로 암호화되어 저장 |
| `secret.key` | 위 암호문을 복호화하는 Fernet 키. **이 파일이 없으면 로그인 불가** |

> `config.json` 최초 생성은 `python setup_auth.py` — 계정 정보를 암호화해 `config.json`에 저장하고, `secret.key`가 없으면 만듭니다.
> `config.json`과 `secret.key`는 **같은 키 쌍**이어야 복호화됩니다 (한 PC에서 만들어 함께 옮기세요).

---

## 2. 최초 배포 (Oracle Cloud / Ubuntu + Docker)

### 2-1. Docker 설치 (최초 1회)
```bash
bash setup_docker.sh      # Docker + Compose 설치 후 재로그인
```

### 2-2. 코드 받기 — 두 가지 경우

**A. 완전히 새로 받는 경우**
```bash
git clone https://github.com/sadadboy/lotto.git ~/lotto
cd ~/lotto
```

**B. 기존에 파일로 배포돼 있던 디렉토리를 git으로 전환하는 경우** (예: 기존 `~/lotto`)
```bash
cd ~/lotto
# (안전을 위해 비밀 파일 백업)
mkdir -p ~/lotto-backup && cp -f config.json secret.key ~/lotto-backup/ 2>/dev/null || true

git init
git remote add origin https://github.com/sadadboy/lotto.git
git fetch origin
git reset --hard origin/master
```
> `secret.key` / `config.json` / `status.json` 은 `.gitignore` 처리되어 **git이 건드리지 않습니다**
> (코드만 최신으로 교체되고 비밀·상태 파일은 그대로 보존 — 검증됨).

### 2-3. 비밀 파일 업로드 (로컬 PC → 서버)
로컬 PC(맥/윈도우)의 프로젝트 폴더에서:
```bash
scp config.json secret.key ubuntu@<서버IP>:~/lotto/
```
서버에서 존재 확인:
```bash
cd ~/lotto && ls -la config.json secret.key   # 두 개 모두 "파일"로 보여야 함
```

### 2-4. 빌드 & 실행
```bash
bash scripts/build_frontend.sh    # React 대시보드 화면 빌드 (Node 필요 — 아래 '대시보드 화면 빌드')
docker compose up -d --build
docker compose logs -f            # 로그 확인 (Ctrl+C로 빠져나오기)
```

### 2-5. 대시보드 비밀번호 설정 (최초 1회)
```bash
docker compose exec lotto-bot python dashboard/access.py set-password
```
비밀번호는 `config.json`에 해시로만 저장됩니다. 설정 전에는 대시보드에 들어갈 수 없습니다.

### 2-6. 실행 확인
- 브라우저에서 **`http://<서버IP>:5000`** 접속 (Oracle 보안목록에서 5000 포트 허용 필요)
- 비밀번호를 한 번 입력하면 **그 기기는 1년간 기억**되어 다음부터 바로 들어갑니다 (접속할 때마다 기간 연장).
- **봇은 컨테이너가 뜨면 자동으로 시작됩니다** (`AUTOSTART=true`). 재부팅/리빌드 후에도 스케줄이 자동 실행돼요.
  - 자동 시작을 끄려면 `docker-compose.yml` 환경변수에서 `AUTOSTART=false`
  - 대시보드의 Start/Stop 버튼으로 수동 제어도 가능
- 시작 시 자동 로그인하여 현재 예치금이 대시보드에 표시됨

---

## 자동 실행 & 스케줄 변경

- **스케줄**(기본): 매주 **토요일 구매 11:44 / 당첨확인 22:40**. (충전은 `deposit_job`이 현재 비활성이라 자동 실행 안 함)
- **스케줄 시간 변경 시 봇 재시작 불필요** — `config.json`의 `schedule` 값을 바꾸면(대시보드 설정 저장 또는 파일 편집) 봇이 **5초 내에 감지하여 새 시간으로 자동 재등록**합니다.
- 계정/게임 설정 변경도 다음 작업 실행 때 자동 반영됩니다 (작업이 매번 config를 다시 읽음).
- **저장 전 검증**: 수동/반자동 번호(1~45, 중복 없음, 수동은 6개)와 요일·시간(HH:MM)이 틀리면 대시보드가 저장을 거부합니다.
  파일을 직접 고쳐 틀린 스케줄이 들어가면 봇은 **기존 일정을 유지**하고 디스코드로 알립니다.

---

## 대시보드 화면 빌드 (React)

대시보드 화면은 `frontend/`(React + TypeScript)에 있고, 빌드 결과(`dashboard/static/app/`)를 이미지에 넣습니다.
이 서버는 `docker build` 중 DNS가 안 돼 이미지 안에서 `npm install`을 할 수 없으므로 **호스트에서 먼저 빌드**합니다.

- Node.js 22 LTS가 필요합니다 (최초 1회 설치). 확인: `node -v`
- 빌드: `bash scripts/build_frontend.sh` → 그다음 `docker compose up -d --build`
- 빌드 결과가 없으면 대시보드는 **기존 화면**을 그대로 보여 줍니다 (끊기지 않음).
- 기존 화면은 검증 기간 동안 `/legacy` 에서 계속 볼 수 있습니다.
- **디자인 선택**: 화면 오른쪽 위 `클래식 / 모던` 스위치. 기기(브라우저)별로 기억합니다.
  모던은 기기의 라이트/다크 모드를 따릅니다.
- 개발: `cd frontend && npm run dev` → http://localhost:5173 (API는 로컬 Flask 5000으로 프록시)

## 대시보드 로그인

- 모든 화면과 API가 비밀번호를 요구합니다. 로그인한 기기는 서명된 쿠키로 1년간 기억됩니다.
- **비밀번호 변경**: `docker compose exec lotto-bot python dashboard/access.py set-password`
  → 바꾸면 기억된 **모든 기기가 로그아웃**됩니다 (기기를 잃어버렸을 때 이걸로 끊으세요).
- 같은 IP에서 5번 틀리면 15분간 차단하고 디스코드로 알립니다.
- 주의: `http://` 접속은 비밀번호가 암호화되지 않은 채 전송됩니다. 공용 와이파이에서는 접속하지 마세요.

**비밀번호를 잊었을 때** — 비밀번호를 바꾸면 기억된 모든 기기가 로그아웃되므로, 한 기기만 다시 들어가려면
일회용 로그인 링크를 만드세요 (10분 안에 1회, 비밀번호·다른 기기 로그인은 그대로):
```bash
docker exec lotto-bot python dashboard/access.py login-link     # 계정 2는 lotto-bot-2
```
출력된 `/login/link/...`를 대시보드 주소 뒤에 붙여 엽니다.

## 봇 감시 (대시보드가 1분마다 확인)

| 상황 | 동작 |
|------|------|
| 봇 프로세스가 죽음 (Stop을 누른 게 아닌데) | 종료 원인·마지막 로그와 함께 알리고 자동 재시작. 6시간에 3번 넘게 죽으면 재시작을 멈추고 알림 |
| 스케줄러가 2시간 넘게 응답 없음 | 알림 (대시보드에서 Stop → Start 필요) |
| 예약 구매 시각 90분 뒤에도 구매 작업 기록이 없음 | "이번 주는 직접 구매" 알림 |

## 지출 한도

대시보드 **Limits**에서 설정합니다 (기본: 주간 구매 5,000원 / 월간 구매 25,000원 / 주간 충전 50,000원 / 월간 충전 100,000원, 0이면 무제한).
한도를 넘는 구매·충전(대시보드 충전 테스트 포함)은 실행하지 않고 디스코드로 알립니다. 주는 일~토(로또 판매 주간) 기준입니다.
기록은 `data/ledger.json`에 남아 배포해도 유지됩니다. "구매 버튼을 누른 뒤 오류"처럼 돈이 나갔을 수 있는 경우도 한도 계산에 포함합니다.

## 구매 검증 · 당첨 확인 · 통계

동행복권 구매내역 페이지가 내부적으로 쓰는 JSON API(`dh_history.py`)로 실제 영수증을 읽습니다.
사이트가 자동으로 고른 번호까지 게임별로 받아옵니다.

- **구매 검증**: 구매 직후 구매내역에서 이번 영수증을 찾아 회차·게임 수·지정 번호(수동/AI/1등최다)가
  요청과 맞는지 확인하고 디스코드로 보냅니다. 영수증이 2장이면 중복 구매 경고.
  "구매 버튼을 누른 뒤 오류"가 나면 구매내역을 조회해 실제 구매 여부를 스스로 판정합니다(재시도는 안 함).
- **당첨 확인**: 게임별 번호를 당첨번호와 대조해 `[일치]` `(보너스)` 표시와 일치 개수·등수를 보냅니다.
  사이트 영수증의 등수와 당첨번호 API로 직접 계산한 등수를 교차 확인하고, 다르면 당첨이라고 단정하지 않습니다.
  1~3등이면 수령 기한과 수령 방법을 안내하고, 기한 60일 전부터 매주 알립니다 (4·5등은 예치금 자동 지급).
- **통계**: 영수증을 `data/tickets.json`에 쌓아 누적 구매액·당첨금·회수율·등수·전략별 평균 일치를
  대시보드 **Stats**와 `!통계`로 보여줍니다. 사이트는 최근 3개월만 조회되지만 처음 한 번은 2년치를 받아옵니다.
  게임별 전략은 이 기능 이후 봇이 산 표부터 기록됩니다 (이전 표는 '자동/수동(전략 미기록)').
- 수동 동기화: `docker compose exec lotto-bot python dh_history.py sync`

## 일시정지 / 건너뛰기

대시보드의 **자동 실행** 카드 또는 디스코드 명령으로 제어합니다.
- **일시정지**: 자동 구매·충전을 멈춤 (당첨확인은 계속). 다시 켤 때까지 유지
- **다음 구매 건너뛰기**: 다음 예약 구매 한 번만 건너뛰고 자동으로 해제 (휴가 등)

## 디스코드 명령

디스코드 채널에서 `!도움말`을 치면 사용 가능한 명령이 나옵니다.

| 명령 | 내용 |
|------|------|
| `!상태` | 봇 상태, 예치금, 일시정지 여부, 다음 일정, 이번 주/달 지출 |
| `!잔액` | 마지막으로 확인한 예치금 |
| `!일정` | 다음 구매·충전·당첨확인 시각 |
| `!이번주` | 이번 주 구매 기록과 최근 당첨 결과 |
| `!기록` | 최근 구매·충전 기록 10건 |
| `!한도` | 지출 한도와 사용액 |
| `!당첨` | 최근 추첨 회차의 게임별 번호 대조 결과 |
| `!통계` | 누적 구매액·당첨금·회수율, 전략별 성적 |
| `!일시정지` / `!재개` | 자동 구매·충전 멈춤 / 다시 시작 |
| `!건너뛰기` / `!건너뛰기취소` | 다음 예약 구매 한 번 건너뛰기 / 취소 |

**설정 방법** (웹훅은 보내기만 가능해서 명령을 받으려면 봇이 필요합니다)
1. https://discord.com/developers/applications → **New Application** → 왼쪽 **Bot** 메뉴
2. **Reset Token**으로 토큰 복사, 같은 화면에서 **Message Content Intent** 켜기
3. **OAuth2 → URL Generator**: Scopes `bot`, Permissions `View Channels`, `Send Messages`, `Read Message History` → 생성된 URL로 내 서버에 초대
4. 디스코드 설정 → 고급 → **개발자 모드** 켜기 → 명령을 받을 채널 우클릭 → **채널 ID 복사**
5. 대시보드 **System**에 봇 토큰·채널 ID 입력 후 저장 (토큰은 암호화 저장, 1분 안에 적용)
6. (선택) 명령 허용 사용자 ID에 내 디스코드 ID를 넣으면 다른 사람은 명령을 쓸 수 없습니다

구매·충전을 직접 실행하는 명령은 없습니다. 예약 작업과 동시에 로그인하면 세션이 서로 끊기기 때문입니다.

## 여러 계정 (계정 2)
계정마다 컨테이너를 하나씩 따로 돌립니다. 포트만 다른 게 아니라 `config.json`·`secret.key`·`data/`(지출 한도·구매 기록)·`logs/`가 모두 따로입니다.

| | 계정 1 | 계정 2 |
|---|---|---|
| 컨테이너 | `lotto-bot` | `lotto-bot-2` |
| 대시보드 | `:5000` | `:5001` |
| 파일 | `./config.json`, `./secret.key`, `./data`, `./logs` | `./accounts/2/` 아래 같은 이름 (git 제외) |

- 디스코드 알림 앞에 `[계정2]`가 붙으므로 같은 웹훅을 써도 구분됩니다. 대시보드 제목에도 표시됩니다.
- 디스코드 **명령 봇**(`!상태` 등)은 계정 1에만 둡니다. 같은 봇 토큰·채널을 넣으면 두 컨테이너가 모두 응답합니다.
- 예약 시각은 계정 1과 30분씩 어긋나게 두었습니다(크로미움 두 개가 동시에 뜨지 않도록, 집 IP에서 동시 로그인하지 않도록).
- 이미지는 하나를 같이 씁니다. `docker compose up -d --build`가 둘 다 갱신합니다.

최초 설정 (컨테이너를 멈춘 채로):
```bash
docker compose stop lotto-bot-2
docker compose run --rm lotto-bot-2 python setup_auth.py                    # 계정 2 아이디/비밀번호
docker compose run --rm lotto-bot-2 python dashboard/access.py set-password # 계정 2 대시보드 비밀번호
docker compose up -d lotto-bot-2
```
이후 게임 수·충전 금액·한도 등은 `http://서버:5001` 대시보드에서 바꿉니다. 클라우드 방화벽(Oracle 보안 목록)에서 5001 포트도 열어야 밖에서 접속됩니다.

---

## 3. 업데이트 (코드 개선분 받기)

git 저장소로 세팅돼 있으면 한 줄로 받습니다.
```bash
cd ~/lotto
git pull origin master           # 코드만 갱신 (비밀·상태 파일은 보존됨)
bash scripts/build_frontend.sh   # 대시보드 화면 빌드
docker compose up -d --build     # 재빌드 & 재시작
```
> 혹시 `git pull`이 로컬 변경 충돌로 막히면:
> ```bash
> git fetch origin && git reset --hard origin/master
> ```
> (비밀/상태 파일은 gitignore라 그대로 유지됩니다.)

---

## 4. 예치금(잔액) 표시

대시보드의 예치금은 `status.json`에 저장된 값을 보여줍니다. 값은 봇이 **로그인할 때** 갱신됩니다.
- **봇 Start** 시 자동 1회 갱신됨
- 봇을 켜지 않고 즉시 갱신만 하려면:
  ```bash
  docker compose exec lotto-bot python scripts/update_balance.py
  ```
> 참고: 동행복권 메인 헤더의 예치금 값은 실제 잔액과 다르게 표시될 수 있어, 봇은
> 구매 게임 페이지의 실제 보유예치금(`#moneyBalance`)을 조회합니다.

---

## 5. 보안 체크리스트

- [ ] `config.json`, `secret.key`, `.env` 는 **절대 git에 커밋하지 않는다** (`.gitignore` 확인)
- [ ] 새 서버로 옮길 때는 `scp` 로 직접 전달한다
- [ ] `secret.key`가 유출되면 새로 발급 후 자격증명을 재암호화한다
- [ ] 결제/충전 비밀번호(`pay_pw`)는 주기적으로 변경한다

---

## 6. 주요 파일

| 파일 | 역할 |
|------|------|
| `main.py` | 스케줄러 (시작 시 잔액 1회 갱신 → 예약 시각에 구매/당첨확인) |
| `auth.py` | 로그인 (데스크탑 모드 강제, 로그인 후 잔액 갱신) |
| `buy_lotto.py` | 자동 구매 (모바일 리다이렉트 방어 가드 포함) |
| `lotto.py` | 예치금 조회 (`get_reliable_balance` = 게임 프레임 `#moneyBalance`) |
| `history.py` | 당첨/영수증 확인 (티켓 팝업 캡처 + 회차/발행일 파싱) |
| `deposit.py` | 예치금 충전 (간편충전 + OCR 결제) |
| `dashboard/app.py` | 웹 대시보드 (봇 start/stop, 상태 표시) — 컨테이너 진입점 |
| `dashboard/access.py` | 대시보드 로그인 (기기 기억) / 비밀번호 설정 |
| `bot_watchdog.py` | 봇 사망·멈춤·구매 누락 감시 (대시보드 프로세스에서 실행) |
| `ledger.py` | 구매·충전 기록, 지출 한도, 일시정지/건너뛰기 상태 (`data/ledger.json`) |
| `discord_commands.py` | 디스코드 채널 명령 (`!도움말` 등) |
| `dh_history.py` | 동행복권 구매내역 API — 동기화, 구매 검증, 당첨 대조 |
| `tickets.py` | 영수증 저장소(`data/tickets.json`), 등수 계산, 누적 통계 |
| `security.py` | 비밀번호 암호화 (`secret.key`). 암호문이 있는데 키가 없으면 새 키를 만들지 않고 멈춤 |
| `setup_auth.py` | 최초 설정 — 계정 정보를 암호화해 `config.json`에 저장 |
| `scripts/update_balance.py` | 잔액 수동 갱신 스크립트 |
| `scripts/check_notification.py` | 디스코드 웹훅 점검 (실제 전송) |
| `tests/` | 자동 테스트 (네트워크·브라우저 없이 동작) |

---

## 7. 테스트

```bash
pip install -r requirements-dev.txt
python -m pytest
```
번호 검증·지출 한도·스케줄 검증·당첨 판정·감시·대시보드 설정 저장을 확인합니다.
네트워크와 디스코드 전송은 막혀 있고, 실제 `config.json`·`data/`·`logs/`는 건드리지 않습니다.

---

_※ 실행 환경: Docker(`mcr.microsoft.com/playwright/python`) · `HEADLESS=true` · `TZ=Asia/Seoul`_
