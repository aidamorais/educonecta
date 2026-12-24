<?php
/**
 * Model: Notificações
 */
require_once __DIR__ . '/../config/database.php';

class NotificacaoModel
{
    public static function getByUser(int $userId, int $limit = 30): array
    {
        $stmt = db()->prepare("
            SELECT * FROM notificacoes
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ?
        ");
        $stmt->execute([$userId, $limit]);
        return $stmt->fetchAll();
    }

    public static function countUnread(int $userId): int
    {
        $stmt = db()->prepare("SELECT COUNT(*) FROM notificacoes WHERE user_id = ? AND lida = 0");
        $stmt->execute([$userId]);
        return (int) $stmt->fetchColumn();
    }

    public static function create(int $userId, string $tipo, string $titulo,
                                   ?string $descricao = null, ?string $link = null): int
    {
        $stmt = db()->prepare("
            INSERT INTO notificacoes (user_id, tipo, titulo, descricao, link)
            VALUES (?, ?, ?, ?, ?)
        ");
        $stmt->execute([$userId, $tipo, $titulo, $descricao, $link]);
        return (int) db()->lastInsertId();
    }

    public static function markRead(int $id, int $userId): bool
    {
        $stmt = db()->prepare("UPDATE notificacoes SET lida = 1 WHERE id = ? AND user_id = ?");
        return $stmt->execute([$id, $userId]);
    }

    public static function markAllRead(int $userId): bool
    {
        $stmt = db()->prepare("UPDATE notificacoes SET lida = 1 WHERE user_id = ? AND lida = 0");
        return $stmt->execute([$userId]);
    }
}
