<?php
/**
 * Model: Bloco de Notas
 */
require_once __DIR__ . '/../config/database.php';

class BlocoNotasModel
{
    public static function getByUser(int $userId): array
    {
        $stmt = db()->prepare("
            SELECT * FROM bloco_notas WHERE user_id = ? ORDER BY updated_at DESC
        ");
        $stmt->execute([$userId]);
        return $stmt->fetchAll();
    }

    public static function findById(int $id, int $userId): ?array
    {
        $stmt = db()->prepare("SELECT * FROM bloco_notas WHERE id = ? AND user_id = ?");
        $stmt->execute([$id, $userId]);
        return $stmt->fetch() ?: null;
    }

    public static function create(int $userId, string $titulo = 'Nova Nota', string $conteudo = ''): int
    {
        $stmt = db()->prepare("INSERT INTO bloco_notas (user_id, titulo, conteudo) VALUES (?, ?, ?)");
        $stmt->execute([$userId, $titulo, $conteudo]);
        return (int) db()->lastInsertId();
    }

    public static function update(int $id, int $userId, string $titulo, string $conteudo): bool
    {
        $stmt = db()->prepare("UPDATE bloco_notas SET titulo = ?, conteudo = ? WHERE id = ? AND user_id = ?");
        return $stmt->execute([$titulo, $conteudo, $id, $userId]);
    }

    public static function delete(int $id, int $userId): bool
    {
        $stmt = db()->prepare("DELETE FROM bloco_notas WHERE id = ? AND user_id = ?");
        return $stmt->execute([$id, $userId]);
    }
}
