<?php
require_once 'auth.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}
checkCsrf($_POST['csrf'] ?? null);
$_SESSION = [];
session_destroy();
header('Location: /login.php');
exit;
