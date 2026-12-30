#!/usr/bin/env bash
# Run only against a disposable, freshly initialized calendar database.
set -eu

if [ "${CALENDAR_DISPOSABLE_TEST:-}" != 1 ]; then
    echo 'Set CALENDAR_DISPOSABLE_TEST=1 only for a disposable database.' >&2
    exit 1
fi
base=${1:?Pass the URL of a disposable calendar instance}
dir=$(mktemp -d)
trap 'rm -f "$dir/headers" "$dir/body" "$dir/first" "$dir/second"; rmdir "$dir"' EXIT
touch "$dir/first" "$dir/second"

request() {
    local cookie=$1
    shift
    curl -sS -D "$dir/headers" -o "$dir/body" -b "$dir/$cookie" -c "$dir/$cookie" "$@"
}

status() {
    grep -Eq "^HTTP/[0-9.]+ $1([[:space:]]|$)" "$dir/headers"
}

location() {
    grep -Fqi "Location: $1" "$dir/headers"
}

token() {
    sed -n 's/.*name="csrf" value="\([^"]*\)".*/\1/p' "$dir/body" | head -n 1
}

signup() {
    local cookie=$1 username=$2 csrf
    request "$cookie" "$base/login.php?signup=1"
    csrf=$(token)
    test -n "$csrf"
    request "$cookie" --data-urlencode "csrf=$csrf" --data-urlencode action=signup \
        --data-urlencode "username=$username" --data-urlencode password=isolated-test-password \
        "$base/login.php?signup=1"
    status 302
    location /
}

signup first year_test_first
request first "$base/"
status 302
location "/?year=$(date +%Y)"

request first "$base/?year=2032"
status 200
grep -q 'name="year" type="number"' "$dir/body"
grep -q 'value="Reset"' "$dir/body"
! grep -q 'value="Vacation"' "$dir/body"
csrf=$(token)

# Saved years have independent keys, and untouched years have blank labels.
request first -H 'Accept: application/json' --data-urlencode "csrf=$csrf" \
    --data-urlencode yearData=2040 \
    --data-urlencode 'jsonData=[{"date":"2040-02-01","backgroundColor":"red","textColor":"white"}]' \
    --data-urlencode 'colorKeyData=[{"background_color":"","text_color":"","text_value":"Clear day"},{"background_color":"red","text_color":"white","text_value":"Holiday 2040"}]' \
    "$base/update-cal.php"
status 200
grep -q '"ok":true' "$dir/body"
request first "$base/?year=2041"
grep -q 'value="Reset"' "$dir/body"
! grep -q 'value="Holiday 2040"' "$dir/body"
csrf=$(token)
request first -H 'Accept: application/json' --data-urlencode "csrf=$csrf" \
    --data-urlencode yearData=2041 --data-urlencode 'jsonData=[]' \
    --data-urlencode 'colorKeyData=[{"background_color":"","text_color":"","text_value":"reset"},{"background_color":"red","text_color":"white","text_value":"Work 2041"}]' \
    "$base/update-cal.php"
status 200
request first "$base/?year=2040"
grep -q 'value="Holiday 2040"' "$dir/body"
! grep -q 'id="show-month-colors"' "$dir/body"
grep -q 'data-color="reset"' "$dir/body"
grep -q 'value="Clear day"' "$dir/body"
grep -q 'data-day-id="2040-02-01" style="background-color: red;color: white;"' "$dir/body"
! grep -q 'value="Work 2041"' "$dir/body"
request first "$base/?year=2041"
grep -q 'value="Work 2041"' "$dir/body"
request first "$base/?year=2042"
grep -q 'value="Reset"' "$dir/body"
! grep -q 'value="Vacation"' "$dir/body"
request first "$base/?year=2026"
grep -q 'value="Vacation"' "$dir/body"
request first "$base/?year=2027"
grep -q 'value="Vacation"' "$dir/body"
csrf=$(token)
request first --data-urlencode "csrf=$csrf" --data-urlencode year=2040 "$base/set-year.php"
status 303
location '/?year=2040'
request first "$base/"
status 302
location '/?year=2040'

request first "$base/month/?month=2"
status 200
grep -q 'February 2040 War Map' "$dir/body"
grep -q '/?year=2040' "$dir/body"
grep -q 'id="show-month-colors"' "$dir/body"
grep -q 'data-date="2040-02-01"[^>]*data-day-color="red"' "$dir/body"
! grep -q 'data-date="2040-02-02"[^>]*data-day-color=' "$dir/body"
csrf=$(token)
request first -H 'Content-Type: application/json' -H "X-CSRF-Token: $csrf" \
    --data '{"input":"[{\"date\":\"2040-02-01\",\"note\":\"Test note\"}]"}' \
    "$base/month/uploadToServer.php"
status 200
grep -q '"ok":true' "$dir/body"
request first --data-urlencode "csrf=$csrf" --data-urlencode year=2052 \
    --data-urlencode month=2 "$base/set-year.php"
status 303
location '/month/?year=2052&month=2'

request first "$base/month/?year=2040&month=2"
status 200
grep -q 'value="Test note"' "$dir/body"
request first "$base/?year=2030"
request first "$base/"
location '/?year=2052'

request first "$base/?year=2052"
csrf=$(token)
for year in 999 10000 invalid; do
    request first --data-urlencode "csrf=$csrf" --data-urlencode "year=$year" "$base/set-year.php"
    status 400
done
request first --data-urlencode year=2030 "$base/set-year.php"
status 403
request first "$base/"
location '/?year=2052'

signup second year_test_second
request second "$base/?year=2040"
grep -q 'value="Reset"' "$dir/body"
! grep -q 'value="Vacation"' "$dir/body"
! grep -q 'value="Holiday 2040"' "$dir/body"
request second "$base/month/?year=2040&month=2"
! grep -q 'data-date="2040-02-01"[^>]*data-day-color=' "$dir/body"
request second "$base/"
location "/?year=$(date +%Y)"
request second "$base/?year=2030"
csrf=$(token)
request second --data-urlencode "csrf=$csrf" --data-urlencode year=2060 "$base/set-year.php"
status 303
request first "$base/"
location '/?year=2052'

request first "$base/?year=2052"
csrf=$(token)
request first --data-urlencode "csrf=$csrf" "$base/logout.php"
status 302
request first "$base/login.php"
csrf=$(token)
request first --data-urlencode "csrf=$csrf" --data-urlencode action=login \
    --data-urlencode username=year_test_first --data-urlencode password=isolated-test-password \
    "$base/login.php"
status 302
request first "$base/"
location '/?year=2052'

echo 'Year preference integration tests passed.'
