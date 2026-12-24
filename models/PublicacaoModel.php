<?php
/**
 * Model: Publicações (Feed)
 */
require_once __DIR__ . '/../config/database.php';

class PublicacaoModel
{
    public static function getAll(int $limit = 20, int $offset = 0): array
    {
        $stmt = db()->prepare("
            SELECT p.*, u.nome AS autor_nome, u.avatar AS autor_avatar, u.role AS autor_role
            FROM publicacoes p
            JOIN users u ON u.id = p.autor_id
            ORDER BY p.created_at DESC
            LIMIT ? OFFSET ?
        ");
        $stmt->execute([$limit, $offset]);
        return $stmt->fetchAll();
    }

    public static function create(int $autorId, string $conteudo, ?string $imagem = null): int
    {
        $stmt = db()->prepare("INSERT INTO publicacoes (autor_id, conteudo, imagem) VALUES (?, ?, ?)");
        $stmt->execute([$autorId, $conteudo, $imagem]);
        return (int) db()->lastInsertId();
    }

    public static function toggleLike(int $publicacaoId, int $userId): array
    {
        $pdo = db();

        // Verificar se já deu like
        $check = $pdo->prepare("SELECT id FROM publicacao_likes WHERE publicacao_id = ? AND user_id = ?");
        $check->execute([$publicacaoId, $userId]);

        if ($check->fetch()) {
            // Remover like
            $pdo->prepare("DELETE FROM publicacao_likes WHERE publicacao_id = ? AND user_id = ?")->execute([$publicacaoId, $userId]);
            $pdo->prepare("UPDATE publicacoes SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = ?")->execute([$publicacaoId]);
            return ['liked' => false];
        } else {
            // Adicionar like
            $pdo->prepare("INSERT INTO publicacao_likes (publicacao_id, user_id) VALUES (?, ?)")->execute([$publicacaoId, $userId]);
            $pdo->prepare("UPDATE publicacoes SET likes_count = likes_count + 1 WHERE id = ?")->execute([$publicacaoId]);
            return ['liked' => true];
        }
    }

    public static function isLikedBy(int $publicacaoId, int $userId): bool
    {
        $stmt = db()->prepare("SELECT 1 FROM publicacao_likes WHERE publicacao_id = ? AND user_id = ?");
        $stmt->execute([$publicacaoId, $userId]);
        return (bool) $stmt->fetch();
    }

    public static function delete(int $id, int $autorId): bool
    {
        $stmt = db()->prepare("DELETE FROM publicacoes WHERE id = ? AND autor_id = ?");
        return $stmt->execute([$id, $autorId]);
    }

    public static function deleteById(int $id): bool
    {
        $stmt = db()->prepare("DELETE FROM publicacoes WHERE id = ?");
        return $stmt->execute([$id]);
    }

    public static function getComments(int $publicacaoId): array
    {
        $stmt = db()->prepare("
            SELECT c.*, u.nome AS user_nome, u.avatar AS user_avatar
            FROM comentarios c
            JOIN users u ON u.id = c.user_id
            WHERE c.publicacao_id = ?
            ORDER BY c.created_at ASC
        ");
        $stmt->execute([$publicacaoId]);
        $comments = $stmt->fetchAll();
        
        foreach ($comments as &$c) {
            $c['user_avatar_url'] = avatarUrl($c['user_avatar'], $c['user_nome']);
            $c['time_ago'] = tempoRelativo($c['created_at']);
        }
        
        return $comments;
    }

    public static function addComment(int $publicacaoId, int $userId, string $conteudo): int
    {
        $pdo = db();
        $stmt = $pdo->prepare("INSERT INTO comentarios (publicacao_id, user_id, conteudo) VALUES (?, ?, ?)");
        $stmt->execute([$publicacaoId, $userId, $conteudo]);
        $id = (int) $pdo->lastInsertId();
        
        // Incrementar contador de comentários na publicação
        $pdo->prepare("UPDATE publicacoes SET comments_count = comments_count + 1 WHERE id = ?")->execute([$publicacaoId]);
        
        return $id;
    }
}
