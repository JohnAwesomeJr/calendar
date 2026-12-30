<?php
require_once 'auth.php';
$userId = requireLogin();
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    requestError(405, 'Method not allowed.');
}
checkCsrf($_POST['csrf'] ?? null);
$year = filter_var($_POST['yearData'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 9999]]);
$data = json_decode($_POST['jsonData'] ?? '', true);
$colors = json_decode($_POST['colorKeyData'] ?? '', true);
if ($year === false || $year === null || !is_array($data) || !is_array($colors) || count($colors) === 0) {
    requestError(400, 'Invalid calendar data.');
}

function validColor($color)
{
    return is_string($color) && strlen($color) <= 45 &&
        ($color === '' || preg_match('/\A(?:#[a-f0-9]{3,8}|[a-z]+|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s]+\))\z/i', $color));
}

foreach ($data as $item) {
    if (!is_array($item) || !isset($item['date']) || !is_string($item['date']) ||
        !preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/', $item['date'], $parts) ||
        (int) $parts[1] !== $year || !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1]) ||
        !validColor($item['backgroundColor'] ?? null) || !validColor($item['textColor'] ?? null)) {
        requestError(400, 'Invalid calendar day.');
    }
}
foreach ($colors as $item) {
    if (!is_array($item) || !validColor($item['background_color'] ?? null) ||
        !validColor($item['text_color'] ?? null) || !isset($item['text_value']) ||
        !is_string($item['text_value']) || mb_strlen($item['text_value'], 'UTF-8') > 45) {
        requestError(400, 'Invalid color key.');
    }
}
$reset = array_shift($colors);
array_unshift($colors, ['background_color' => 'reset', 'text_color' => 'reset', 'text_value' => $reset['text_value']]);

require_once 'database-connect.php';
try {
    $connection->begin_transaction();
    $stmt = $connection->prepare('DELETE FROM days WHERE user_id = ? AND YEAR(date) = ?');
    $stmt->bind_param('ii', $userId, $year);
    $stmt->execute();
    $stmt = $connection->prepare('INSERT INTO days (user_id, date, color, `text-color`) VALUES (?, ?, ?, ?)');
    foreach ($data as $item) {
        $stmt->bind_param('isss', $userId, $item['date'], $item['backgroundColor'], $item['textColor']);
        $stmt->execute();
    }
    $stmt = $connection->prepare('DELETE FROM colors WHERE user_id = ? AND calendar_year = ?');
    $stmt->bind_param('ii', $userId, $year);
    $stmt->execute();
    $stmt = $connection->prepare('INSERT INTO colors (user_id, calendar_year, color, text, `text-color`) VALUES (?, ?, ?, ?, ?)');
    foreach ($colors as $item) {
        $stmt->bind_param('iisss', $userId, $year, $item['background_color'], $item['text_value'], $item['text_color']);
        $stmt->execute();
    }
    $connection->commit();
} catch (mysqli_sql_exception $e) {
    $connection->rollback();
    error_log($e->getMessage());
    requestError(500, 'Unable to save the calendar.');
}
if (wantsJsonResponse()) {
    header('Content-Type: application/json');
    exit(json_encode(['ok' => true]));
}
header('Location: /?year=' . $year);
