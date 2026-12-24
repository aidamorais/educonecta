<?php
/**
 * Model: Mensagens e Conversas
 */
require_once __DIR__ . '/../config/database.php';

class MensagemModel
{
    /**
     * Obter todas as conversas de um utilizador
     */
    public static function getConversas(int $userId): array
    {
        $stmt = db()->prepare("
            SELECT c.*,
                CASE WHEN c.user1_id = ? THEN c.user2_id ELSE c.user1_id END AS other_user_id
            FROM conversas c
            WHERE c.user1_id = ? OR c.user2_id = ?
            ORDER BY c.last_message_at DESC
        ");
        $stmt->execute([$userId, $userId, $userId]);
        $conversas = $stmt->fetchAll();

        foreach ($conversas as &$c) {
            $uStmt = db()->prepare("SELECT id, nome, avatar FROM users WHERE id = ?");
            $uStmt->execute([$c['other_user_id']]);
            $c['other_user'] = $uStmt->fetch();

            $mStmt = db()->prepare("
                SELECT conteudo, sender_id, lida, tipo, ficheiro_nome, created_at
                FROM mensagens WHERE conversa_id = ?
                ORDER BY created_at DESC LIMIT 1
            ");
            $mStmt->execute([$c['id']]);
            $c['last_message'] = $mStmt->fetch();

            $unread = db()->prepare("
                SELECT COUNT(*) FROM mensagens
                WHERE conversa_id = ? AND sender_id != ? AND lida = 0
            ");
            $unread->execute([$c['id'], $userId]);
            $c['unread_count'] = (int) $unread->fetchColumn();
        }

        return $conversas;
    }

    /**
     * Obter mensagens de uma conversa
     */
    public static function getMensagens(int $conversaId, int $limit = 50): array
    {
        $stmt = db()->prepare("
            SELECT m.*, u.nome AS sender_nome, u.avatar AS sender_avatar
            FROM mensagens m
            JOIN users u ON u.id = m.sender_id
            WHERE m.conversa_id = ?
            ORDER BY m.created_at ASC
            LIMIT ?
        ");
        $stmt->execute([$conversaId, $limit]);
        return $stmt->fetchAll();
    }

    /**
     * Enviar mensagem (texto ou ficheiro)
     */
    public static function enviar(int $conversaId, int $senderId, string $conteudo,
                                   string $tipo = 'texto', ?string $ficheiroUrl = null,
                                   ?string $ficheiroNome = null): int
    {
        $pdo = db();
        $stmt = $pdo->prepare("
            INSERT INTO mensagens (conversa_id, sender_id, conteudo, tipo, ficheiro_url, ficheiro_nome)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$conversaId, $senderId, $conteudo, $tipo, $ficheiroUrl, $ficheiroNome]);

        $pdo->prepare("UPDATE conversas SET last_message_at = NOW() WHERE id = ?")->execute([$conversaId]);

        return (int) $pdo->lastInsertId();
    }

    /**
     * Processar e guardar ficheiro enviado
     * Retorna ['url' => ..., 'nome' => ..., 'tipo' => ...]
     */
    public static function processarFicheiro(array $file): array
    {
        $uploadDir = __DIR__ . '/../uploads/mensagens/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        $ext      = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        $nomeSafe = preg_replace('/[^a-zA-Z0-9._-]/', '_', $file['name']);
        $filename = uniqid('msg_', true) . '_' . $nomeSafe;
        $destino  = $uploadDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $destino)) {
            throw new \RuntimeException('Erro ao guardar ficheiro.');
        }

        $imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
        $tipo = in_array($ext, $imageExts) ? 'imagem' : 'ficheiro';

        return [
            'url'  => '../uploads/mensagens/' . $filename,
            'nome' => $file['name'],
            'tipo' => $tipo,
        ];
    }

    /**
     * Marcar mensagens como lidas
     */
    public static function marcarLidas(int $conversaId, int $userId): void
    {
        db()->prepare("
            UPDATE mensagens SET lida = 1
            WHERE conversa_id = ? AND sender_id != ? AND lida = 0
        ")->execute([$conversaId, $userId]);
    }

    /**
     * Criar ou encontrar conversa entre dois utilizadores
     */
    public static function findOrCreateConversa(int $user1, int $user2): int
    {
        $pdo = db();
        $min = min($user1, $user2);
        $max = max($user1, $user2);

        $stmt = $pdo->prepare("
            SELECT id FROM conversas
            WHERE (user1_id = ? AND user2_id = ?) OR (user1_id = ? AND user2_id = ?)
            LIMIT 1
        ");
        $stmt->execute([$min, $max, $max, $min]);
        $row = $stmt->fetch();

        if ($row) return (int) $row['id'];

        $pdo->prepare("INSERT INTO conversas (user1_id, user2_id) VALUES (?, ?)")->execute([$min, $max]);
        return (int) $pdo->lastInsertId();
    }

    /**
     * Contar mensagens não lidas total
     */
    public static function countUnread(int $userId): int
    {
        $stmt = db()->prepare("
            SELECT COUNT(*) FROM mensagens m
            JOIN conversas c ON c.id = m.conversa_id
            WHERE (c.user1_id = ? OR c.user2_id = ?)
              AND m.sender_id != ? AND m.lida = 0
        ");
        $stmt->execute([$userId, $userId, $userId]);
        return (int) $stmt->fetchColumn();
    }

    /**
     * Apagar mensagem 1-para-1 (só o autor pode apagar a sua própria mensagem)
     * Retorna true se apagou, false se a mensagem não existe ou não pertence ao utilizador
     */
    public static function apagar(int $mensagemId, int $userId): bool
    {
        $stmt = db()->prepare("SELECT sender_id FROM mensagens WHERE id = ?");
        $stmt->execute([$mensagemId]);
        $row = $stmt->fetch();

        if (!$row || (int) $row['sender_id'] !== $userId) {
            return false;
        }

        $del = db()->prepare("DELETE FROM mensagens WHERE id = ? AND sender_id = ?");
        $del->execute([$mensagemId, $userId]);
        return $del->rowCount() > 0;
    }

    /**
     * Apagar mensagem de grupo (só o autor pode apagar a sua própria mensagem)
     */
    public static function apagarGrupo(int $mensagemId, int $userId): bool
    {
        $stmt = db()->prepare("SELECT sender_id FROM mensagens_grupo WHERE id = ?");
        $stmt->execute([$mensagemId]);
        $row = $stmt->fetch();

        if (!$row || (int) $row['sender_id'] !== $userId) {
            return false;
        }

        $del = db()->prepare("DELETE FROM mensagens_grupo WHERE id = ? AND sender_id = ?");
        $del->execute([$mensagemId, $userId]);
        return $del->rowCount() > 0;
    }

    /**
     * Mensagens de grupo
     */
    public static function getMensagensGrupo(int $turmaId, int $limit = 50): array
    {
        $stmt = db()->prepare("
            SELECT mg.*, u.nome AS sender_nome, u.avatar AS sender_avatar, u.role AS sender_role
            FROM mensagens_grupo mg
            JOIN users u ON u.id = mg.sender_id
            WHERE mg.turma_id = ?
            ORDER BY mg.created_at ASC
            LIMIT ?
        ");
        $stmt->execute([$turmaId, $limit]);
        return $stmt->fetchAll();
    }

    /**
     * Enviar mensagem de grupo
     */
    public static function enviarGrupo(int $turmaId, int $senderId, string $conteudo): int
    {
        $stmt = db()->prepare("
            INSERT INTO mensagens_grupo (turma_id, sender_id, conteudo) VALUES (?, ?, ?)
        ");
        $stmt->execute([$turmaId, $senderId, $conteudo]);
        return (int) db()->lastInsertId();
    }
}