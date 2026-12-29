<?php
require_once '../auth.php';
$userId = requireLogin();
header('Content-Type: application/json');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit(json_encode(['error' => 'Method not allowed.']));
}
checkCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null);
$request = json_decode(file_get_contents('php://input'), true);
$notes = json_decode($request['input'] ?? '', true);
if (!is_array($notes) || count($notes) === 0 || count($notes) > 100) {
    http_response_code(400);
    exit(json_encode(['error' => 'Invalid notes.']));
}
$date = $notes[0]['date'] ?? '';
if (!is_string($date) || !preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/', $date, $parts) ||
    !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
    http_response_code(400);
    exit(json_encode(['error' => 'Invalid date.']));
}
foreach ($notes as $note) {
    if (!is_array($note) || ($note['date'] ?? null) !== $date || !isset($note['note']) ||
        !is_string($note['note']) || mb_strlen($note['note'], 'UTF-8') > 255) {
        http_response_code(400);
        exit(json_encode(['error' => 'Invalid note.']));
    }
}
require_once '../database-connect.php';
try {
    $connection->begin_transaction();
    $stmt = $connection->prepare('DELETE FROM `day-notes` WHERE user_id = ? AND date = ?');
    $stmt->bind_param('is', $userId, $date);
    $stmt->execute();
    $stmt = $connection->prepare('INSERT INTO `day-notes` (user_id, date, text) VALUES (?, ?, ?)');
    foreach ($notes as $note) {
        if ($note['note'] !== '') {
            $stmt->bind_param('iss', $userId, $date, $note['note']);
            $stmt->execute();
        }
    }
    $connection->commit();
} catch (mysqli_sql_exception $e) {
    $connection->rollback();
    error_log($e->getMessage());
    http_response_code(500);
    exit(json_encode(['error' => 'Unable to save notes.']));
}
echo json_encode(['ok' => true]);
