<?php
/**
 * API: Coordenador — Gestão de Utilizadores e Turmas
 */
require_once __DIR__ . '/../auth/auth.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();
requireRole('coordenador');

$action = $_GET['action'] ?? '';

function buildAvatarUrl(?string $avatar, string $nome): string {
    if (!empty($avatar)) {
        if (strpos($avatar, '/uploads/') === 0) {
            return '/PROJECTOEDU' . $avatar;
        }
        return $avatar;
    }
    return 'https://ui-avatars.com/api/?name=' . urlencode($nome) . '&background=4f46e5&color=fff&size=80';
}

switch ($action) {

    // ─── UTILIZADORES ────────────────────────────────────────────────────────

    case 'list_users':
        $stmt = db()->prepare("
            SELECT id, nome, email, role, numero, avatar
            FROM users
            ORDER BY role, nome
        ");
        $stmt->execute();
        $users = $stmt->fetchAll();

        foreach ($users as &$u) {
            $u['avatar_url'] = buildAvatarUrl($u['avatar'], $u['nome']);
        }

        jsonSuccess($users);
        break;

    case 'create_user':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $nome     = input('nome');
        $email    = input('email');
        $numero   = input('numero');
        $role     = input('role') ?? 'aluno';
        $password = $_POST['password'] ?? '';

        if (empty($nome) || empty($email)) jsonError('Nome e email são obrigatórios.');
        if (empty($password)) jsonError('Palavra-passe é obrigatória para criar utilizador.');
        if (strlen($password) < 6) jsonError('Palavra-passe deve ter pelo menos 6 caracteres.');

        $check = db()->prepare("SELECT id FROM users WHERE email = ?");
        $check->execute([$email]);
        if ($check->fetch()) jsonError('Este email já está registado.');

        $avatar = null;
        if (!empty($_FILES['avatar']['name'])) {
            require_once __DIR__ . '/../helpers/upload.php';
            $avatar = uploadFile($_FILES['avatar'], 'perfil');
            if (!$avatar) jsonError('Erro ao fazer upload da foto.');
        }

        $hash = password_hash($password, PASSWORD_DEFAULT, ['cost' => 12]);
        $stmt = db()->prepare("
            INSERT INTO users (nome, email, numero, role, password_hash, avatar)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$nome, $email, $numero, $role, $hash, $avatar]);
        $id = (int) db()->lastInsertId();

        jsonSuccess(['id' => $id], 'Utilizador criado com sucesso!');
        break;

    case 'update_user':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $id       = (int) input('id');
        $nome     = input('nome');
        $email    = input('email');
        $numero   = input('numero');
        $role     = input('role');
        $password = $_POST['password'] ?? '';

        if ($id <= 0) jsonError('ID inválido.');
        if (empty($nome) || empty($email)) jsonError('Nome e email são obrigatórios.');

        $check = db()->prepare("SELECT id FROM users WHERE email = ? AND id != ?");
        $check->execute([$email, $id]);
        if ($check->fetch()) jsonError('Este email já está em uso por outro utilizador.');

        $avatarSql = '';
        $avatarVal = null;
        if (!empty($_FILES['avatar']['name'])) {
            require_once __DIR__ . '/../helpers/upload.php';
            $avatarVal = uploadFile($_FILES['avatar'], 'perfil');
            if (!$avatarVal) jsonError('Erro ao fazer upload da foto.');
            $avatarSql = ', avatar = ?';
        }

        if (!empty($password)) {
            if (strlen($password) < 6) jsonError('Palavra-passe deve ter pelo menos 6 caracteres.');
            $hash = password_hash($password, PASSWORD_DEFAULT, ['cost' => 12]);
            $params = [$nome, $email, $numero, $role, $hash];
            if ($avatarVal) $params[] = $avatarVal;
            $params[] = $id;
            $stmt = db()->prepare("UPDATE users SET nome=?, email=?, numero=?, role=?, password_hash=?{$avatarSql} WHERE id=?");
            $stmt->execute($params);
        } else {
            $params = [$nome, $email, $numero, $role];
            if ($avatarVal) $params[] = $avatarVal;
            $params[] = $id;
            $stmt = db()->prepare("UPDATE users SET nome=?, email=?, numero=?, role=?{$avatarSql} WHERE id=?");
            $stmt->execute($params);
        }

        jsonSuccess(null, 'Utilizador atualizado com sucesso!');
        break;

    case 'delete_user':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $id = (int) input('id');
        if ($id <= 0) jsonError('ID inválido.');

        if ($id === currentUser()['id']) jsonError('Não podes apagar a tua própria conta.');

        $stmt = db()->prepare("DELETE FROM users WHERE id = ?");
        $stmt->execute([$id]);

        jsonSuccess(null, 'Utilizador apagado com sucesso!');
        break;

    // ─── TURMAS ──────────────────────────────────────────────────────────────

    case 'list_turmas':
        $stmt = db()->prepare("
            SELECT t.*, COUNT(ut.user_id) AS total_alunos
            FROM turmas t
            LEFT JOIN user_turma ut ON ut.turma_id = t.id
            GROUP BY t.id
            ORDER BY t.nome
        ");
        $stmt->execute();
        jsonSuccess($stmt->fetchAll());
        break;

    case 'create_turma':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $nome   = input('nome');
        $sala   = input('sala') ?? '';
        $classe = input('classe') ?? '';

        if (empty($nome)) jsonError('O nome da turma é obrigatório.');

        $check = db()->prepare("SELECT id FROM turmas WHERE nome = ?");
        $check->execute([$nome]);
        if ($check->fetch()) jsonError('Já existe uma turma com este nome.');

        $stmt = db()->prepare("INSERT INTO turmas (nome, sala, classe) VALUES (?, ?, ?)");
        $stmt->execute([$nome, $sala, $classe]);
        $id = (int) db()->lastInsertId();

        jsonSuccess(['id' => $id], 'Turma criada com sucesso!');
        break;

    case 'update_turma':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $id     = (int) input('id');
        $nome   = input('nome');
        $sala   = input('sala') ?? '';
        $classe = input('classe') ?? '';

        if ($id <= 0) jsonError('ID inválido.');
        if (empty($nome)) jsonError('O nome da turma é obrigatório.');

        $check = db()->prepare("SELECT id FROM turmas WHERE nome = ? AND id != ?");
        $check->execute([$nome, $id]);
        if ($check->fetch()) jsonError('Já existe outra turma com este nome.');

        $stmt = db()->prepare("UPDATE turmas SET nome=?, sala=?, classe=? WHERE id=?");
        $stmt->execute([$nome, $sala, $classe, $id]);

        jsonSuccess(null, 'Turma atualizada com sucesso!');
        break;

    case 'delete_turma':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $id = (int) input('id');
        if ($id <= 0) jsonError('ID inválido.');

        $stmt = db()->prepare("DELETE FROM turmas WHERE id = ?");
        $stmt->execute([$id]);

        jsonSuccess(null, 'Turma apagada com sucesso!');
        break;

    default:
        jsonError('Acção inválida.', 404);
}
