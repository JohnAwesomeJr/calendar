<?php
$dbHostname = "calender_db";
$dbUsername = getenv('DB_USERNAME') ?: 'user';
$dbPassword = getenv('DB_PASSWORD') ?: 'test';
$dbDatabase = getenv('DB_DATABASE') ?: 'myDb';

// Create a database connection
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
$connection = new mysqli($dbHostname, $dbUsername, $dbPassword, $dbDatabase);

// Check if the connection was successful
if ($connection->connect_error) {
    die("Connection failed: " . $connection->connect_error);
}