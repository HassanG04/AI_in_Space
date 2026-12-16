#!/usr/bin/env bash
set -euo pipefail
: "${NVIP_CHECKPOINT_TOKEN:?Azure App Service access token required}"
: "${NVIP_PAPER_PUSH_TOKEN:?Paper publishing token required}"
: "${RUNNER_TEMP:?Runner temporary directory required}"

cd "$(dirname "$0")"
work="$(mktemp -d "$RUNNER_TEMP/nvip-papers.XXXXXXXX")"
umask 077
auth="$work/azure-header"
printf 'Authorization: Bearer %s\n' "$NVIP_CHECKPOINT_TOKEN" > "$auth"
checkpoint=https://ai-in-space.scm.azurewebsites.net/api/vfs/data/nvip/papers.checkpoint
dump="$work/papers.dump"
export PAPER_DB_PASSWORD FEED_DB_PASSWORD NVIP_PAPER_TOKEN
PAPER_DB_PASSWORD="$(openssl rand -hex 32)"
FEED_DB_PASSWORD="$(openssl rand -hex 32)"
NVIP_PAPER_TOKEN="$(openssl rand -hex 32)"
compose=(docker compose --project-name nvip-cloud -f compose.yaml -f compose.cloud.yaml)
db() { "${compose[@]}" exec -T database "$@"; }
finish() {
  "${compose[@]}" down --volumes --timeout 3 >/dev/null 2>&1 || :
  rm -f -- "$auth" "$dump" "$work/headers"
}
trap finish EXIT

curl --fail --silent --show-error --max-time 45 --retry 2 \
  --header "@$auth" --dump-header "$work/headers" --output "$dump" "$checkpoint"
test "$(stat -c %s "$dump")" -le 12582912
etag="$(awk 'tolower($1)=="etag:" {sub(/\r$/,"",$2); value=$2} END{print value}' "$work/headers")"
test -n "$etag"
"${compose[@]}" up -d --build --wait --wait-timeout 120 database encoder feed
db pg_restore --single-transaction --exit-on-error --no-owner --no-privileges --dbname=papers --username=postgres < "$dump"
echo "Restored private collection checkpoint."

# Run the same imported n8n workflow and its existing catch-up job. Credentials stay in the feed process.
"${compose[@]}" run --rm --no-deps n8n import:workflow --input=/workflows/resume.json
"${compose[@]}" run --rm --no-deps n8n execute --id=ab20e6fd-0052-5df1-ba3a-9b1d66ad0382 --rawOutput \
  | python3 -c '
import json, sys
def find(value):
    if isinstance(value, dict):
        candidate=value.get("snapshot")
        if isinstance(candidate,dict) and candidate.get("status") in ("published","unchanged"):
            return candidate
        for child in value.values():
            if result := find(child):
                return result
    elif isinstance(value,list):
        for child in value:
            if result := find(child):
                return result
raw=sys.stdin.read()
decoder=json.JSONDecoder()
for i,char in enumerate(raw):
    if char not in "{[":
        continue
    try:
        parsed,_=decoder.raw_decode(raw,i)
    except ValueError:
        continue
    if receipt := find(parsed):
        print("n8n published",receipt["papers"],"papers and",receipt["passages"],"passages.")
        break
else:
    raise SystemExit("The n8n execution did not return a publishing receipt.")'

db pg_dump -Fc --data-only --no-owner --no-privileges --dbname=papers --username=postgres \
  -t nvip.papers -t nvip.paper_history -t nvip.harvest -t nvip.retracted \
  -t nvip.paper_notices -t nvip.feed_jobs -t nvip.feed_vectors > "$dump"
test "$(stat -c %s "$dump")" -le 12582912
curl --fail --silent --show-error --max-time 60 --retry 2 -X PUT --header "@$auth" \
  --header "If-Match: $etag" --upload-file "$dump" "$checkpoint" > /dev/null
curl --fail --silent --show-error --max-time 20 https://ai-in-space.azurewebsites.net/api/health \
  | python3 -c 'import json,sys; result=json.load(sys.stdin)["paper_snapshot"]; assert result["current"]; print("Live index",result)'
echo "Saved the updated collection checkpoint in Azure."
