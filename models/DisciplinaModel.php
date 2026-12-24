<?php
/**
 * Model: Disciplinas e Materiais
 */
require_once __DIR__ . '/../config/database.php';

class DisciplinaModel
{
    public static function getByTurma(int $turmaId): array
    {
        $stmt = db()->prepare("
            SELECT d.*, u.nome AS professor_nome
            FROM disciplinas d
            LEFT JOIN users u ON u.id = d.professor_id
            WHERE d.turma_id = ?
            ORDER BY d.nome
        ");
        $stmt->execute([$turmaId]);
        return $stmt->fetchAll();
    }

    public static function getAll(): array
    {
        $stmt = db()->prepare("
            SELECT d.*, u.nome AS professor_nome
            FROM disciplinas d
            LEFT JOIN users u ON u.id = d.professor_id
            ORDER BY d.nome
        ");
        $stmt->execute();
        return $stmt->fetchAll();
    }

    public static function findById(int $id): ?array
    {
        $stmt = db()->prepare("
            SELECT d.*, u.nome AS professor_nome
            FROM disciplinas d
            LEFT JOIN users u ON u.id = d.professor_id
            WHERE d.id = ?
        ");
        $stmt->execute([$id]);
        return $stmt->fetch() ?: null;
    }

    public static function getMateriais(int $disciplinaId, ?int $trimestreId = null): array
    {
        $sql = "
            SELECT m.*, u.nome AS professor_nome, t.nome AS trimestre_nome
            FROM materiais m
            JOIN trimestres t ON t.id = m.trimestre_id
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

    public static function getTrimestres(): array
    {
        $stmt = db()->prepare("SELECT * FROM trimestres ORDER BY ordem");
        $stmt->execute();
        return $stmt->fetchAll();
    }
}
