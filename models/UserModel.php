<?php
/**
 * Model: Utilizadores
 */
require_once __DIR__ . '/../config/database.php';

class UserModel
{
    public static function findById(int $id): ?array
    {
        $stmt = db()->prepare("SELECT id, numero, nome, email, role, avatar, classe, created_at FROM users WHERE id = ?");
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public static function findByEmail(string $email): ?array
    {
        $stmt = db()->prepare("SELECT * FROM users WHERE email = ? LIMIT 1");
        $stmt->execute([$email]);
        return $stmt->fetch() ?: null;
    }

    public static function findByNumero(string $numero): ?array
    {
        $stmt = db()->prepare("SELECT * FROM users WHERE numero = ? LIMIT 1");
        $stmt->execute([$numero]);
        return $stmt->fetch() ?: null;
    }

    public static function getTurmas(int $userId): array
    {
        $stmt = db()->prepare("
            SELECT t.* FROM turmas t
            JOIN user_turma ut ON ut.turma_id = t.id
            WHERE ut.user_id = ?
            ORDER BY t.nome
        ");
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public static function getTurmaMembers(int $turmaId): array
    {
        $stmt = db()->prepare("
            SELECT u.id, u.nome, u.role, u.avatar
            FROM users u
            JOIN user_turma ut ON ut.user_id = u.id
            WHERE ut.turma_id = ?
            ORDER BY u.role DESC, u.nome
        ");
        $stmt->execute([$turmaId]);
        return $stmt->fetchAll();
    }

    public static function countTurmaMembers(int $turmaId): int
    {
        $stmt = db()->prepare("SELECT COUNT(*) FROM user_turma WHERE turma_id = ?");
        $stmt->execute([$turmaId]);
        return (int) $stmt->fetchColumn();
    }

    public static function getAlunosByTurma(int $turmaId): array
    {
        $stmt = db()->prepare("
            SELECT u.id, u.nome, u.avatar
            FROM users u
            JOIN user_turma ut ON ut.user_id = u.id
            WHERE ut.turma_id = ? AND u.role = 'aluno'
            ORDER BY u.nome
        ");
        $stmt->execute([$turmaId]);
        return $stmt->fetchAll();
    }

    public static function updateAvatar(int $userId, string $avatarPath): bool
    {
        $stmt = db()->prepare("UPDATE users SET avatar = ? WHERE id = ?");
        return $stmt->execute([$avatarPath, $userId]);
    }
}
