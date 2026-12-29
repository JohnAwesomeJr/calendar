<?php
require_once 'auth.php';
$userId = requireLogin();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    requestError(405, 'Method not allowed.');
}
checkCsrf($_POST['csrf'] ?? null);
$year = filter_var($_POST['year'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1000, 'max_range' => 9999]]);
$month = isset($_POST['month'])
    ? filter_var($_POST['month'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 12]])
    : null;
if ($year === false || $year === null || $month === false) {
    requestError(400, 'Invalid date.');
}

require_once 'database-connect.php';
$stmt = $connection->prepare('UPDATE users SET preferred_year = ? WHERE id = ?');
$stmt->bind_param('ii', $year, $userId);
$stmt->execute();

$location = $month === null ? '/?year=' . $year : '/month/?year=' . $year . '&month=' . $month;
header('Location: ' . $location, true, 303);
