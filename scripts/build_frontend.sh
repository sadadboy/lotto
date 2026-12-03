#!/usr/bin/env bash
# React 대시보드를 빌드해 dashboard/static/app/ 에 넣는다.
# docker build 중에는 이 서버에서 DNS가 안 돼 npm을 못 쓰므로, 이미지를 만들기 전에 호스트에서 빌드한다.
#
#   bash scripts/build_frontend.sh && docker compose build && docker compose up -d
#
# 빌드 결과가 없으면 대시보드는 기존 화면(/legacy와 같은 화면)을 보여 준다.
set -euo pipefail
cd "$(dirname "$0")/../frontend"

if ! command -v npm >/dev/null 2>&1; then
  echo "❌ npm이 없습니다. Node.js 22 LTS를 설치하세요 (README '대시보드 화면 빌드' 참고)." >&2
  exit 1
fi

if [ -f package-lock.json ]; then npm ci; else npm install; fi
npm run build
echo "✅ 빌드 완료 → dashboard/static/app/"
