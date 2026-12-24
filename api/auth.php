<?php
/**
 * API: Autenticação (Login / Registo / Logout)
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/UserModel.php';

header('Content-Type: application/json; charset=utf-8');

$action = $_GET['action'] ?? '';

switch ($action) {

    case 'login':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $email    = input('email');
        $password = $_POST['password'] ?? '';

        if (empty($email) || empty($password)) {
            jsonError('Preencha todos os campos.');
        }

        $result = login($email, $password);

        if ($result['success']) {
            jsonResponse($result);
        } else {
            jsonError($result['message']);
        }
        break;

    case 'register':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $numero          = input('numero');
        $password        = $_POST['password'] ?? '';
        $confirmPassword = $_POST['confirm_password'] ?? '';

        if (empty($numero) || empty($password) || empty($confirmPassword)) {
            jsonError('Preencha todos os campos.');
        }

        $result = register($numero, $password, $confirmPassword);

        if ($result['success']) {
            jsonResponse($result);
        } else {
            jsonError($result['message']);
        }
        break;

    case 'recover':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $numero       = input('numero');
        $email        = input('email');
        $new_password = $_POST['new_password'] ?? '';

        if (empty($numero) || empty($email) || empty($new_password)) {
            jsonError('Preencha todos os campos.');
        }

        $result = recoverPassword($numero, $email, $new_password);

        if ($result['success']) {
            jsonResponse($result);
        } else {
            jsonError($result['message']);
        }
        break;

    case 'logout':
        logout();
        jsonSuccess(null, 'Sessão terminada.');
        break;

    case 'me':
        if (!isLoggedIn()) jsonError('Não autenticado.', 401);
        jsonSuccess(currentUser());
        break;

    case 'update_profile':
        if (!isPost()) jsonError('Método não permitido.', 405);
        if (!isLoggedIn()) jsonError('Não autenticado.', 401);
        
        $userId = currentUser()['id'];
        $nome   = input('nome');
        $email  = input('email');
        
        if (empty($nome) || empty($email)) {
            jsonError('Nome e Email são obrigatórios.');
        }

        $pdo = db();
        
        // Avatar upload
        $avatar = null;
        if (!empty($_FILES['avatar']['name'])) {
            require_once __DIR__ . '/../helpers/upload.php';
            $avatar = uploadFile($_FILES['avatar'], 'perfil');
            if ($avatar) {
                $stmt = $pdo->prepare("UPDATE users SET nome = ?, email = ?, avatar = ? WHERE id = ?");
                $stmt->execute([$nome, $email, $avatar, $userId]);
                $_SESSION['user_avatar'] = $avatar;
            } else {
                jsonError('Erro ao fazer upload do avatar.');
            }
        } else {
            $stmt = $pdo->prepare("UPDATE users SET nome = ?, email = ? WHERE id = ?");
            $stmt->execute([$nome, $email, $userId]);
        }
        
        // Atualizar sessão
        $_SESSION['user_nome'] = $nome;
        $_SESSION['user_email'] = $email;
        
        jsonSuccess(null, 'Perfil atualizado com sucesso!');
        break;

    case 'user':
        if (!isLoggedIn()) jsonError('Não autenticado.', 401);

        $targetId = (int) ($_GET['id'] ?? 0);
        if ($targetId <= 0) jsonError('ID inválido.');

        $u = UserModel::findById($targetId);
        if (!$u) jsonError('Utilizador não encontrado.', 404);

        // Buscar turmas do utilizador
        $turmasRaw = UserModel::getTurmas($targetId);
        $turmasNomes = array_column($turmasRaw, 'nome');

        $avatarUrl = !empty($u['avatar'])
            ? '../uploads/perfil/' . $u['avatar']
            : 'https://ui-avatars.com/api/?name=' . urlencode($u['nome']) . '&background=667eea&color=fff';

        jsonSuccess([
            'id'        => $u['id'],
            'nome'      => $u['nome'],
            'email'     => $u['email'],
            'role'      => $u['role'],
            'classe'    => $u['classe'] ?? null,
            'avatar'    => $u['avatar'],
            'avatar_url'=> $avatarUrl,
            'turmas'    => implode(', ', $turmasNomes),
        ]);
        break;

    default:
        jsonError('Acção inválida.', 404);
}
