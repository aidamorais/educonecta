<?php
/**
 * Model: Materiais
 */
require_once __DIR__ . '/../config/database.php';

class MaterialModel
{
    public static function getByDisciplina(int $disciplinaId, ?int $trimestreId = null): array
    {
        $sql = "
            SELECT m.*, d.nome AS disciplina_nome, u.nome AS professor_nome
            FROM materiais m
            JOIN disciplinas d ON d.id = m.disciplina_id
            LEFT JOIN users u ON u.id = m.professor_id
            WHERE m.disciplina_id = ?
        ";
        $params = [$disciplinaId];

        if ($trimestreId) {
            $sql .= " AND m.trimestre_id = ?";
            $params[] = $trimestreId;
        }

        $sql .= " ORDER BY m.created_at DESC";
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt->fetchAll();
    }

    public static function create(int $disciplinaId, int $trimestreId, string $titulo,
                                   string $tipo, string $ficheiroUrl, ?int $professorId = null): int
    {
        $stmt = db()->prepare("
            INSERT INTO materiais (disciplina_id, trimestre_id, titulo, tipo, ficheiro_url, professor_id)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([$disciplinaId, $trimestreId, $titulo, $tipo, $ficheiroUrl, $professorId]);
        return (int) db()->lastInsertId();
    }
}
