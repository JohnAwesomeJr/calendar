<?php
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
session_set_cookie_params([
    'httponly' => true,
    'secure' => getenv('APP_SECURE_COOKIES') === '1',
    'samesite' => 'Lax',
    'path' => '/',
]);
session_start();

function csrfToken()
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function checkCsrf($token)
{
    if (!is_string($token) || !hash_equals(csrfToken(), $token)) {
        requestError(403, 'Invalid request token.');
    }
}

function requireLogin()
{
    if (empty($_SESSION['user_id'])) {
        if (wantsJsonResponse()) {
            requestError(401, 'Your session has expired. Please sign in again.');
        }
        header('Location: /login.php');
        exit;
    }
    return (int) $_SESSION['user_id'];
}

function wantsJsonResponse()
{
    return strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
}

function requestError($status, $message)
{
    http_response_code($status);
    if (wantsJsonResponse()) {
        header('Content-Type: application/json');
        exit(json_encode(['error' => $message]));
    }
    exit($message);
}

function escapeHtml($value)
{
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
