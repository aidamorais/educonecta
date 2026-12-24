<?php
/**
 * Model: Notas / Avaliações
 */
require_once __DIR__ . '/../config/database.php';

class NotaModel
{
    /**
     * Obter notas de um aluno (todas as disciplinas)
     */
    public static function getByAluno(int $alunoId, ?int $trimestreId = null): array
    {
        $sql = "
            SELECT n.*, d.nome AS disciplina_nome, d.cor AS disciplina_cor,
                   u.nome AS professor_nome, t.nome AS trimestre_nome
            FROM notas n
            JOIN disciplinas d ON d.id = n.disciplina_id
            JOIN trimestres t ON t.id = n.trimestre_id
            LEFT JOIN users u ON u.id = n.professor_id
            WHERE n.aluno_id = ? AND n.publicado = 1
        ";
        $params = [$alunoId];

        if ($trimestreId) {
            $sql .= " AND n.trimestre_id = ?";
            $params[] = $trimestreId;
        }

        $sql .= " ORDER BY d.nome, n.tipo";
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    /**
     * Lançar nota para um aluno
     */
    public static function lancar(int $alunoId, int $disciplinaId, int $trimestreId,
                                   string $tipo, float $valor, int $professorId): bool
    {
        $stmt = db()->prepare("
            INSERT INTO notas (aluno_id, disciplina_id, trimestre_id, tipo, valor, publicado, professor_id)
            VALUES (?, ?, ?, ?, ?, 1, ?)
            ON DUPLICATE KEY UPDATE valor = VALUES(valor), professor_id = VALUES(professor_id), publicado = 1
        ");
        return $stmt->execute([$alunoId, $disciplinaId, $trimestreId, $tipo, $valor, $professorId]);
    }

    /**
     * Obter notas de uma turma para uma disciplina/avaliação
     */
    public static function getByTurmaDisciplina(int $turmaId, int $disciplinaId,
                                                 int $trimestreId, string $tipo): array
    {
        $stmt = db()->prepare("
            SELECT u.id, u.nome, u.avatar,
                   n.valor, n.publicado
            FROM users u
            JOIN user_turma ut ON ut.user_id = u.id
            LEFT JOIN notas n ON n.aluno_id = u.id
                AND n.disciplina_id = ? AND n.trimestre_id = ? AND n.tipo = ?
            WHERE ut.turma_id = ? AND u.role = 'aluno'
            ORDER BY u.nome
        ");
        $stmt->execute([$disciplinaId, $trimestreId, $tipo, $turmaId]);
        return $stmt->fetchAll();
    }
}
