#!/bin/zsh
set -e

PORT="${PORT:-3456}"
echo "=== COBBLEVERSE Battle Lab 외부 공유 링크 생성 (포트 ${PORT}) ==="

if command -v cloudflared >/dev/null 2>&1; then
  echo "cloudflared 터널로 공개 HTTPS 링크를 생성합니다..."
  exec cloudflared tunnel --url "http://127.0.0.1:${PORT}"
elif command -v brew >/dev/null 2>&1; then
  echo "cloudflared가 없어 Homebrew로 설치합니다 (최초 1회)..."
  brew install cloudflared
  exec cloudflared tunnel --url "http://127.0.0.1:${PORT}"
else
  echo "localhost.run 임시 공개 링크를 생성합니다..."
  exec ssh -o StrictHostKeyChecking=accept-new -R "80:127.0.0.1:${PORT}" nokey@localhost.run
fi
