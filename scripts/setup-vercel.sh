#!/usr/bin/env bash
# Links the project to Vercel, pushes env vars from .env.local, then deploys.
#
#   vercel login          (once, opens the browser)
#   bash scripts/setup-vercel.sh
#
# Safe to run again: variables already on Vercel are not added twice.

set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE=".env.local"
ENVIRONMENTS=(production preview development)

if ! command -v vercel >/dev/null; then
  echo "Chưa có Vercel CLI. Cài bằng:  npm i -g vercel"
  exit 1
fi

if ! vercel whoami >/dev/null 2>&1; then
  echo "Chưa đăng nhập Vercel. Chạy:  vercel login"
  exit 1
fi

if [ ! -f "$ENV_FILE" ]; then
  echo "Thiếu $ENV_FILE. Copy từ .env.example rồi điền config Firebase."
  exit 1
fi

echo "→ Đăng nhập với: $(vercel whoami)"

# --- 1. Link this folder to the Vercel project ---
if [ ! -f .vercel/project.json ]; then
  echo "→ Nối project…"
  vercel link --yes
else
  echo "→ Đã nối sẵn với project trên Vercel"
fi

# --- 2. Push each variable to all 3 environments ---
# Skips blank and comment lines. The value is everything after the first =, so
# values containing = (such as appId) are not cut.
existing=$(vercel env ls 2>/dev/null || true)

while IFS= read -r line; do
  [[ -z "$line" || "$line" == \#* ]] && continue
  key="${line%%=*}"
  value="${line#*=}"
  [[ -z "$value" ]] && { echo "  ⚠ $key để trống, bỏ qua"; continue; }

  for env in "${ENVIRONMENTS[@]}"; do
    if grep -q "$key" <<<"$existing" && grep -q "$env" <<<"$existing"; then
      echo "  = $key ($env) đã có"
      continue
    fi
    printf '%s' "$value" | vercel env add "$key" "$env" >/dev/null 2>&1 \
      && echo "  + $key ($env)" \
      || echo "  = $key ($env) đã có hoặc lỗi"
  done
done <"$ENV_FILE"

# --- 3. Deploy ---
echo "→ Deploy production…"
vercel --prod

echo
echo "✓ Xong. Nhớ kiểm tra trên Firebase Console:"
echo "  - Authentication → Sign-in method → bật Anonymous"
echo "  - Firestore → Rules → dán nội dung firestore.rules rồi Publish"
