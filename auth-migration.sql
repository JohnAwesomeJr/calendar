CREATE TABLE users (
    id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    failed_attempts INT NOT NULL DEFAULT 0,
    locked_until DATETIME DEFAULT NULL
) ENGINE=InnoDB;

CREATE TABLE account_setup (
    id INT NOT NULL PRIMARY KEY,
    legacy_owner_id INT DEFAULT NULL
) ENGINE=InnoDB;

INSERT INTO account_setup (id) VALUES (1);

ALTER TABLE days ADD COLUMN user_id INT DEFAULT NULL, ADD INDEX (user_id);
ALTER TABLE colors ADD COLUMN user_id INT DEFAULT NULL, ADD INDEX (user_id);
ALTER TABLE `day-notes` ADD COLUMN user_id INT DEFAULT NULL, ADD INDEX (user_id);
