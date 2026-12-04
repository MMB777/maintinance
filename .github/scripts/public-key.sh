#!/usr/bin/env bash
# يجلب عنوان مشروع Supabase ومفتاحه العام ويضعهما لخطوات البناء التالية.
# المفتاح العام يظهر داخل التطبيق نفسه، ويُقرأ هنا بالرمز الشخصي SUPABASE_ACCESS_TOKEN.
set -uo pipefail
ref="${PROJECT_REF:?}"
url="${SUPABASE_URL:-https://$ref.supabase.co}"
key="${SUPABASE_ANON_KEY:-}"
if [ -z "$key" ] && [ -n "${SUPABASE_ACCESS_TOKEN:-}" ]; then
  key=$(curl -sf -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" "https://api.supabase.com/v1/projects/$ref/api-keys" \
    | jq -r 'if type == "array" then ([.[] | select(.type == "publishable")][0].api_key) // ([.[] | select(.name == "anon")][0].api_key) // empty else empty end' 2>/dev/null || true)
fi
case "$key" in
  "" | sb_secret_*) echo "::error::تعذر الحصول على المفتاح العام، تحقق من السر SUPABASE_ACCESS_TOKEN"; exit 1 ;;
esac
{
  echo "EXPO_PUBLIC_SUPABASE_URL=$url"
  echo "EXPO_PUBLIC_SUPABASE_ANON_KEY=$key"
  echo "VITE_SUPABASE_URL=$url"
  echo "VITE_SUPABASE_ANON_KEY=$key"
} >> "$GITHUB_ENV"
echo "المشروع: $url"
