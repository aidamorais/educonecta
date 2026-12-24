<?php
/**
 * API: Notas / Avaliações
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/NotaModel.php';
require_once __DIR__ . '/../models/DisciplinaModel.php';
require_once __DIR__ . '/../models/UserModel.php';
require_once __DIR__ . '/../models/NotificacaoModel.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'minhas';
$user   = currentUser();

switch ($action) {

    case 'minhas':
        // Notas do aluno autenticado
        $trimestreId = query('trimestre_id') ? (int) query('trimestre_id') : null;
        $notas = NotaModel::getByAluno($user['id'], $trimestreId);
        jsonSuccess($notas);
        break;

    case 'turma':
        // Notas de uma turma/disciplina para o professor
        requireRole('professor', 'coordenador', 'moderador');

        $turmaId      = (int) query('turma_id');
        $disciplinaId = (int) query('disciplina_id');
        $trimestreId  = (int) query('trimestre_id', 1);
        $tipo         = query('tipo', 'prova1');

        if ($turmaId <= 0 || $disciplinaId <= 0) {
            jsonError('Parâmetros inválidos.');
        }

        $alunos = NotaModel::getByTurmaDisciplina($turmaId, $disciplinaId, $trimestreId, $tipo);

        foreach ($alunos as &$a) {
            $a['avatar_url'] = avatarUrl($a['avatar'], $a['nome']);
        }

        jsonSuccess($alunos);
        break;

    case 'lancar':
        // Lançar notas (professor)
        if (!isPost()) jsonError('Método não permitido.', 405);
        requireRole('professor', 'coordenador', 'moderador');

        $notas = jsonInput();

        if (empty($notas['notas']) || !is_array($notas['notas'])) {
            jsonError('Dados de notas inválidos.');
        }

        $disciplinaId = (int) ($notas['disciplina_id'] ?? 0);
        $trimestreId  = (int) ($notas['trimestre_id'] ?? 1);
        $tipo         = $notas['tipo'] ?? 'prova1';

        if ($disciplinaId <= 0) jsonError('Disciplina inválida.');

        $count = 0;
        foreach ($notas['notas'] as $item) {
            $alunoId = (int) ($item['aluno_id'] ?? 0);
            $valor   = isset($item['valor']) ? (float) $item['valor'] : null;

            if ($alunoId <= 0 || $valor === null) continue;
            if ($valor < 0 || $valor > 20) continue;

            NotaModel::lancar($alunoId, $disciplinaId, $trimestreId, $tipo, $valor, $user['id']);

            // Criar notificação para o aluno
            $disciplina = DisciplinaModel::findById($disciplinaId);
            NotificacaoModel::create(
                $alunoId,
                'nota',
                'Nota disponível',
                '- ' . ($disciplina['nome'] ?? 'Disciplina'),
                'minhasnotas.html'
            );

            $count++;
        }

        jsonSuccess(['count' => $count], "Notas lançadas com sucesso! ($count alunos)");
        break;

    case 'trimestres':
        $trimestres = DisciplinaModel::getTrimestres();
        jsonSuccess($trimestres);
        break;

    default:
        jsonError('Acção inválida.', 404);
}
