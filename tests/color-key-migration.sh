#!/usr/bin/env bash
# Run only against a disposable database initialized with the earlier migrations.
set -eu

if [ "${CALENDAR_DISPOSABLE_TEST:-}" != 1 ]; then
    echo 'Set CALENDAR_DISPOSABLE_TEST=1 only for a disposable database.' >&2
    exit 1
fi
db=${1:?Pass the disposable MySQL container name}

mysql_test() {
    docker exec -i "$db" sh -c 'exec mysql -N -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
}

mysql_test <<'SQL'
INSERT INTO colors (user_id, calendar_year, color, text, `text-color`) VALUES
    (2147483600, NULL, 'reset', 'reset', 'reset'),
    (2147483600, NULL, 'red', 'Template one', 'white'),
    (2147483600, 2026, 'reset', 'reset', 'reset'),
    (2147483600, 2026, 'red', 'Saved 2026', 'white'),
    (2147483600, 2030, 'reset', 'reset', 'reset'),
    (2147483600, 2030, 'red', 'Clear 2030', 'white'),
    (2147483601, NULL, 'reset', 'reset', 'reset'),
    (2147483601, NULL, 'red', 'Template two', 'white'),
    (2147483601, 2027, 'reset', 'reset', 'reset'),
    (2147483601, 2027, 'red', 'Saved 2027', 'white');
INSERT INTO days (user_id, date, color, `text-color`)
VALUES (2147483600, '2030-01-01', 'red', 'white');
SQL

mysql_test < blank-color-key-labels-migration.sql

mysql_test <<'SQL' | grep -qx 'ok'
SELECT IF(
    (SELECT COUNT(*) FROM colors WHERE user_id = 2147483600 AND calendar_year = 2026 AND text = 'Saved 2026') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483600 AND calendar_year = 2027 AND text = 'Template one') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483601 AND calendar_year = 2026 AND text = 'Template two') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483601 AND calendar_year = 2027 AND text = 'Saved 2027') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483600 AND calendar_year = 2030 AND color = 'red' AND text = '') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483600 AND calendar_year = 2030 AND color = 'reset' AND BINARY text = 'Reset') = 1
    AND (SELECT COUNT(*) FROM colors WHERE user_id = 2147483600 AND calendar_year IS NULL AND color = 'red' AND text = '') = 1
    AND (SELECT COUNT(*) FROM days WHERE user_id = 2147483600 AND date = '2030-01-01' AND color = 'red') = 1,
    'ok', 'fail');
SQL

mysql_test <<'SQL'
DELETE FROM colors WHERE user_id IN (2147483600, 2147483601);
DELETE FROM days WHERE user_id = 2147483600;
SQL
echo 'Color-key migration tests passed.'
