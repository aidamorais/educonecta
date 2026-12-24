<?php
/**
 * EduConecta — Gestão de Sessão e Autenticação
 */

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../helpers/functions.php';

/**
 * Iniciar sessão segura
 */
function initSession(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        ini_set('session.cookie_httponly', '1');
        ini_set('session.cookie_samesite', 'Lax');
        ini_set('session.use_strict_mode', '1');
        ini_set('session.gc_maxlifetime', (string) SESSION_LIFETIME);
        session_name(SESSION_NAME);
        session_start();

        // Regenerar session ID periodicamente (anti-hijacking)
        if (!isset($_SESSION['_created'])) {
            $_SESSION['_created'] = time();
        } elseif (time() - $_SESSION['_created'] > 1800) { // 30 min
            session_regenerate_id(true);
            $_SESSION['_created'] = time();
        }
    }
}

/**
 * Fazer login (autenticar)
 */
function login(string $email, string $password): array
{
    $pdo = db();

    $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ? LIMIT 1");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    if (!$user) {
        return ['success' => false, 'message' => 'Email ou palavra-passe incorretos.'];
    }

    if (!password_verify($password, $user['password_hash'])) {
        return ['success' => false, 'message' => 'Email ou palavra-passe incorretos.'];
    }

    // Definir sessão
    initSession();
    $_SESSION['user_id']   = $user['id'];
    $_SESSION['user_nome'] = $user['nome'];
    $_SESSION['user_email'] = $user['email'];
    $_SESSION['user_role']  = $user['role'];
    $_SESSION['user_avatar'] = $user['avatar'];
    $_SESSION['logged_in']  = true;

    session_regenerate_id(true);

    // Determinar página de destino conforme role
    $redirect = match ($user['role']) {
        'professor'    => 'paginainicialprof.html',
        'coordenador'  => 'paginainicialcoordenador.html',
        'moderador'    => 'paginainicialprof.html',
        default        => 'pagina-inicial.html',
    };

    appLog("Login: {$user['email']} (role: {$user['role']})");

    return [
        'success'  => true,
        'message'  => 'Login bem-sucedido!',
        'redirect' => $redirect,
        'user'     => [
            'id'    => $user['id'],
            'nome'  => $user['nome'],
            'role'  => $user['role'],
        ],
    ];
}

/**
 * Registar novo utilizador
 */
function register(string $numero, string $password, string $confirmPassword): array
{
    if (strlen($password) < 6) {
        return ['success' => false, 'message' => 'A palavra-passe deve ter pelo menos 6 caracteres.'];
    }

    if ($password !== $confirmPassword) {
        return ['success' => false, 'message' => 'As palavras-passe não coincidem.'];
    }

    $pdo = db();

    // Verificar se o número já existe
    $stmt = $pdo->prepare("SELECT id, nome, email, role, classe FROM users WHERE numero = ? LIMIT 1");
    $stmt->execute([$numero]);
    $user = $stmt->fetch();

    if (!$user) {
        return ['success' => false, 'message' => 'Número não encontrado no sistema. Contacte o coordenador.'];
    }

    // Verificar se já tem password (já está registado)
    $stmt2 = $pdo->prepare("SELECT password_hash FROM users WHERE id = ?");
    $stmt2->execute([$user['id']]);
    $existing = $stmt2->fetch();

    if (!empty($existing['password_hash'])) {
        return ['success' => false, 'message' => 'Utilizador já registado. Por favor, inicie sessão.'];
    }

    // Atualizar a password
    $hash = password_hash($password, PASSWORD_DEFAULT, ['cost' => HASH_COST]);
    $stmt3 = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
    $stmt3->execute([$hash, $user['id']]);

    appLog("Registo: número {$numero}, user_id {$user['id']}");

    return [
        'success'  => true,
        'message'  => 'Conta criada com sucesso! Faça login.',
        'redirect' => 'index.html',
    ];
}

/**
 * Recuperar palavra-passe
 */
function recoverPassword(string $numero, string $email, string $newPassword): array
{
    if (strlen($newPassword) < 6) {
        return ['success' => false, 'message' => 'A nova palavra-passe deve ter pelo menos 6 caracteres.'];
    }

    $pdo = db();
    $stmt = $pdo->prepare("SELECT id FROM users WHERE numero = ? AND email = ? LIMIT 1");
    $stmt->execute([$numero, $email]);
    $user = $stmt->fetch();

    if (!$user) {
        return ['success' => false, 'message' => 'Número ou Email incorretos.'];
    }

    $hash = password_hash($newPassword, PASSWORD_DEFAULT, ['cost' => HASH_COST]);
    $stmt2 = $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?");
    $stmt2->execute([$hash, $user['id']]);

    appLog("Recuperação de senha: user_id {$user['id']}");

    return [
        'success'  => true,
        'message'  => 'Palavra-passe alterada com sucesso! Faça login.',
        'redirect' => 'index.html',
    ];
}

/**
 * Fazer logout
 */
function logout(): void
{
    initSession();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000,
            $params['path'], $params['domain'],
            $params['secure'], $params['httponly']
        );
    }
    session_destroy();
}

/**
 * Verificar se está autenticado
 */
function isLoggedIn(): bool
{
    initSession();
    return !empty($_SESSION['logged_in']) && !empty($_SESSION['user_id']);
}

/**
 * Obter utilizador atual da sessão
 */
function currentUser(): ?array
{
    if (!isLoggedIn()) return null;

    return [
        'id'         => $_SESSION['user_id'],
        'nome'       => $_SESSION['user_nome'],
        'email'      => $_SESSION['user_email'],
        'role'       => $_SESSION['user_role'],
        'avatar'     => $_SESSION['user_avatar'] ?? null,
        'avatar_url' => avatarUrl($_SESSION['user_avatar'] ?? null, $_SESSION['user_nome']),
    ];
}

/**
 * Obter utilizador completo do banco
 */
function currentUserFull(): ?array
{
    if (!isLoggedIn()) return null;

    $pdo = db();
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ? LIMIT 1");
    $stmt->execute([$_SESSION['user_id']]);
    $user = $stmt->fetch();

    if ($user) {
        unset($user['password_hash']); // Nunca expor hash
    }

    return $user ?: null;
}

/**
 * Exigir autenticação (redireciona se não logado)
 */
function requireAuth(): void
{
    if (!isLoggedIn()) {
        if (isAjax()) {
            jsonError('Não autenticado. Faça login.', 401);
        }
        redirect('../Pages/index.html');
    }
}

/**
 * Exigir role específico
 */
function requireRole(string ...$roles): void
{
    requireAuth();
    $user = currentUser();
    if (!in_array($user['role'], $roles)) {
        if (isAjax()) {
            jsonError('Acesso não autorizado.', 403);
        }
        redirect('../Pages/index.html');
    }
}

/**
 * Verificar se o utilizador tem determinado role
 */
function hasRole(string $role): bool
{
    $user = currentUser();
    return $user && $user['role'] === $role;
}
