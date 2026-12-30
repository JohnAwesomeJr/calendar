START TRANSACTION;

CREATE TEMPORARY TABLE existing_color_key_years AS
SELECT user_id, calendar_year
FROM colors
WHERE calendar_year IN (2026, 2027)
GROUP BY user_id, calendar_year;

INSERT INTO colors (user_id, calendar_year, color, text, `text-color`)
SELECT c.user_id, years.calendar_year, c.color, c.text, c.`text-color`
FROM colors AS c
CROSS JOIN (SELECT 2026 AS calendar_year UNION ALL SELECT 2027) AS years
LEFT JOIN existing_color_key_years AS existing
    ON existing.user_id <=> c.user_id AND existing.calendar_year = years.calendar_year
WHERE c.calendar_year IS NULL AND existing.calendar_year IS NULL
ORDER BY c.id;

UPDATE colors
SET text = CASE WHEN color = 'reset' THEN 'Reset' ELSE '' END
WHERE calendar_year IS NULL OR calendar_year NOT IN (2026, 2027);

UPDATE colors
SET text = 'Reset'
WHERE calendar_year IN (2026, 2027) AND color = 'reset' AND text = 'reset';

DROP TEMPORARY TABLE existing_color_key_years;
COMMIT;
