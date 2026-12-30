ALTER TABLE colors
    ADD COLUMN calendar_year SMALLINT UNSIGNED DEFAULT NULL,
    ADD INDEX colors_user_year (user_id, calendar_year);
