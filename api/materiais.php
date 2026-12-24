<?php
/**
 * API: Materiais
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/MaterialModel.php';
require_once __DIR__ . '/../helpers/upload.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'list';
$user   = currentUser();

switch ($action) {

    case 'list':
        $disciplinaId = (int) query('disciplina_id');
        $trimestreId  = (int) query('trimestre_id');
        
        if ($disciplinaId <= 0) jsonError('Disciplina não especificada.');
        
        $materiais = MaterialModel::getByDisciplina($disciplinaId, $trimestreId > 0 ? $trimestreId : null);
        jsonSuccess($materiais);
        break;

    case 'upload':
        if (!isPost()) jsonError('Método não permitido.', 405);
        requireRole('professor', 'coordenador', 'moderador');

        $disciplinaId = (int) input('disciplina_id');
        $trimestreId  = (int) input('trimestre_id');
        $titulo       = input('titulo');

        if ($disciplinaId <= 0 || $trimestreId <= 0 || empty($titulo)) {
            jsonError('Dados incompletos.');
        }

        if (empty($_FILES['ficheiro']['name'])) {
            jsonError('Nenhum ficheiro enviado.');
        }

        $url = uploadFile($_FILES['ficheiro'], 'materiais');
        if (!$url) jsonError('Erro ao processar upload.');

        $ext = strtolower(pathinfo($_FILES['ficheiro']['name'], PATHINFO_EXTENSION));
        $tipo = ($ext == 'pdf') ? 'pdf' : (in_array($ext, ['jpg', 'jpeg', 'png', 'webp']) ? 'imagem' : 'outro');

        $id = MaterialModel::create($disciplinaId, $trimestreId, $titulo, $tipo, $url, $user['id']);
        jsonSuccess(['id' => $id], 'Material enviado com sucesso!');
        break;

    default:
        jsonError('Acção inválida.', 404);
}
