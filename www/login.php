<?php
require_once 'auth.php';
if (!empty($_SESSION['user_id'])) {
    header('Location: /');
    exit;
}

$error = '';
$signup = isset($_GET['signup']);
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    checkCsrf($_POST['csrf'] ?? null);
    $signup = ($_POST['action'] ?? '') === 'signup';
    $username = strtolower(trim($_POST['username'] ?? ''));
    $password = $_POST['password'] ?? '';
    require_once 'database-connect.php';

    if (!preg_match('/\A[a-z0-9_@.+-]{3,254}\z/', $username) || !is_string($password) ||
        strlen($password) < 12 || strlen($password) > 72) {
        $error = 'Use a username of 3-254 letters, numbers, underscores, @, dots, plus signs or hyphens and a password of 12-72 bytes.';
    } elseif ($signup) {
        try {
            $connection->begin_transaction();
            $setup = $connection->query('SELECT legacy_owner_id FROM account_setup WHERE id = 1 FOR UPDATE')->fetch_assoc();
            $hash = password_hash($password, PASSWORD_DEFAULT);
            $stmt = $connection->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
            $stmt->bind_param('ss', $username, $hash);
            $stmt->execute();
            $userId = $connection->insert_id;
            if ($setup['legacy_owner_id'] === null) {
                foreach (['days', 'colors', 'day-notes'] as $table) {
                    $stmt = $connection->prepare("UPDATE `$table` SET user_id = ? WHERE user_id IS NULL");
                    $stmt->bind_param('i', $userId);
                    $stmt->execute();
                }
                $stmt = $connection->prepare('UPDATE account_setup SET legacy_owner_id = ? WHERE id = 1');
                $stmt->bind_param('i', $userId);
                $stmt->execute();
            } else {
                $defaultColors = [
                    ['reset', 'reset', 'reset'], ['red', 'Vacation', 'white'],
                    ['rgb(255, 255, 0)', '', 'black'], ['rgb(74, 133, 232)', '', 'white'],
                    ['rgb(255, 229, 152)', '', 'black'], ['rgb(240, 194, 49)', '', 'black'],
                    ['rgb(0, 255, 255)', '', 'black'], ['#4b85e8', '', 'white'],
                    ['#0000ff', '', 'white'], ['#9901ff', '', 'white'],
                    ['#ff00ff', '', 'black'], ['#c27ca1', '', 'white'],
                    ['#44818e', '', 'white'], ['#6aa84f', '', 'black'],
                ];
                $stmt = $connection->prepare('INSERT INTO colors (user_id, color, text, `text-color`) VALUES (?, ?, ?, ?)');
                foreach ($defaultColors as $color) {
                    $stmt->bind_param('isss', $userId, $color[0], $color[1], $color[2]);
                    $stmt->execute();
                }
            }
            $connection->commit();
            session_regenerate_id(true);
            $_SESSION['user_id'] = $userId;
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            header('Location: /');
            exit;
        } catch (mysqli_sql_exception $e) {
            $connection->rollback();
            if ($e->getCode() !== 1062) {
                error_log($e->getMessage());
                http_response_code(500);
                exit('Account creation failed. Please try again later.');
            }
            $error = 'That username is already in use.';
        }
    } else {
        $stmt = $connection->prepare('SELECT id, password_hash, failed_attempts, locked_until FROM users WHERE username = ?');
        $stmt->bind_param('s', $username);
        $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();
        if ($user && (!$user['locked_until'] || strtotime($user['locked_until']) <= time()) &&
            password_verify($password, $user['password_hash'])) {
            $stmt = $connection->prepare('UPDATE users SET failed_attempts = 0, locked_until = NULL WHERE id = ?');
            $stmt->bind_param('i', $user['id']);
            $stmt->execute();
            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $user['id'];
            $_SESSION['csrf'] = bin2hex(random_bytes(32));
            header('Location: /');
            exit;
        }
        if ($user && (!$user['locked_until'] || strtotime($user['locked_until']) <= time())) {
            $stmt = $connection->prepare('UPDATE users SET failed_attempts = IF(failed_attempts >= 5, 1, failed_attempts + 1), locked_until = IF(failed_attempts >= 5, DATE_ADD(NOW(), INTERVAL 15 MINUTE), NULL) WHERE id = ?');
            $stmt->bind_param('i', $user['id']);
            $stmt->execute();
        }
        $error = 'Invalid credentials or account temporarily locked. Try again later.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title><?= $signup ? 'Create account' : 'Sign in' ?></title>
    <style>
        body { font-family: sans-serif; max-width: 24rem; margin: 4rem auto; padding: 0 1rem; }
        label, input, button { display: block; width: 100%; box-sizing: border-box; margin: .75rem 0; }
        input, button { padding: .6rem; }
        .error { color: #a00000; }
    </style>
</head>
<body>
    <h1><?= $signup ? 'Create account' : 'Sign in' ?></h1>
    <?php if ($error): ?><p class="error"><?= escapeHtml($error) ?></p><?php endif; ?>
    <form method="post">
        <input type="hidden" name="csrf" value="<?= escapeHtml(csrfToken()) ?>">
        <input type="hidden" name="action" value="<?= $signup ? 'signup' : 'login' ?>">
        <label>Username or email <input name="username" required minlength="3" maxlength="254" autocomplete="username"></label>
        <label>Password <input type="password" name="password" required minlength="12" maxlength="72" autocomplete="<?= $signup ? 'new-password' : 'current-password' ?>"></label>
        <button type="submit"><?= $signup ? 'Create account' : 'Sign in' ?></button>
    </form>
    <a href="<?= $signup ? '/login.php' : '/login.php?signup=1' ?>"><?= $signup ? 'Already have an account? Sign in' : 'Create an account' ?></a>
</body>
</html>
