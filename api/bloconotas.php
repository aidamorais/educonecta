<?php
/**
 * API: Bloco de Notas
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/BlocoNotasModel.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'list';
$user   = currentUser();

switch ($action) {

    case 'list':
        $notas = BlocoNotasModel::getByUser($user['id']);
        jsonSuccess($notas);
        break;

    case 'get':
        $id   = (int) query('id');
        $nota = BlocoNotasModel::findById($id, $user['id']);
        if (!$nota) jsonError('Nota não encontrada.', 404);
        jsonSuccess($nota);
        break;

    case 'create':
        if (!isPost()) jsonError('Método não permitido.', 405);
        $titulo   = input('titulo', 'Nova Nota');
        $conteudo = input('conteudo', '');
        $id = BlocoNotasModel::create($user['id'], $titulo, $conteudo);
        jsonSuccess(['id' => $id], 'Nota criada.');
        break;

    case 'update':
        if (!isPost()) jsonError('Método não permitido.', 405);
        $id       = (int) input('id');
        $titulo   = input('titulo', '');
        $conteudo = $_POST['conteudo'] ?? ''; // Sem sanitize para manter formatação
        BlocoNotasModel::update($id, $user['id'], $titulo, $conteudo);
        jsonSuccess(null, 'Nota guardada.');
        break;

    case 'delete':
        if (!isPost()) jsonError('Método não permitido.', 405);
        $id = (int) input('id');
        BlocoNotasModel::delete($id, $user['id']);
        jsonSuccess(null, 'Nota apagada.');
        break;

    default:
        jsonError('Acção inválida.', 404);
}
