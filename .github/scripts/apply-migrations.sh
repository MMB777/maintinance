#!/usr/bin/env bash
# يطبّق ملفات الجداول الجديدة عبر واجهة إدارة Supabase بالرمز الشخصي، دون كلمة مرور القاعدة.
# يسجّل كل ملف بعد تطبيقه في الجدول نفسه الذي تستخدمه أداة Supabase، فلا يُطبَّق مرتين.
set -euo pipefail
api="https://api.supabase.com/v1/projects/${PROJECT_REF:?}/database/query"

sql() {
  local body res code
  body=$(jq -n --arg q "$1" '{query: $q}')
  res=$(curl -sS -w '\n%{http_code}' -X POST "$api" \
    -H "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN:?}" -H "Content-Type: application/json" -d "$body")
  code=$(tail -n1 <<<"$res")
  res=$(sed '$d' <<<"$res")
  if [ "${code:0:1}" != "2" ]; then echo "$res" >&2; return 1; fi
  printf '%s' "$res"
}

sql "create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text not null primary key, statements text[], name text);" >/dev/null
applied=$(sql "select version from supabase_migrations.schema_migrations" | jq -r 'if type == "array" then .[].version else empty end')

count=0
for f in $(ls supabase/migrations/*.sql | sort); do
  base=$(basename "$f" .sql)
  version=${base%%_*}
  name=${base#*_}
  if grep -qx "$version" <<<"$applied"; then echo "مطبّق سابقًا: $base"; continue; fi
  echo "تطبيق: $base"
  # الملف كله مع تسجيله في معاملة واحدة: إما يُطبَّق كاملًا أو لا شيء
  sql "$(cat "$f")
;
insert into supabase_migrations.schema_migrations (version, name) values ('$version', '$name');" >/dev/null
  count=$((count + 1))
done
echo "اكتمل: $count ملف جديد"
