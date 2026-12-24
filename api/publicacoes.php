<?php
/**
 * API: Publicações (Feed)
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/PublicacaoModel.php';
require_once __DIR__ . '/../helpers/upload.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'list';
$user   = currentUser();

switch ($action) {

    case 'list':
        $page   = max(1, (int) query('page', 1));
        $limit  = 20;
        $offset = ($page - 1) * $limit;

        $publicacoes = PublicacaoModel::getAll($limit, $offset);

        // Adicionar informação de like do utilizador actual
        foreach ($publicacoes as &$p) {
            $p['liked_by_me'] = PublicacaoModel::isLikedBy($p['id'], $user['id']);
            $p['time_ago']    = tempoRelativo($p['created_at']);
            $p['autor_avatar_url'] = avatarUrl($p['autor_avatar'], $p['autor_nome']);
        }

        jsonSuccess($publicacoes);
        break;

    case 'create':
        if (!isPost()) jsonError('Método não permitido.', 405);
        requireRole('professor', 'coordenador', 'moderador');

        $conteudo = input('conteudo');
        if (empty($conteudo)) jsonError('O conteúdo é obrigatório.');

        $imagem = null;
        if (!empty($_FILES['imagem']['name'])) {
            $imagem = uploadFile($_FILES['imagem'], 'publicacoes');
            if (!$imagem) jsonError('Erro ao fazer upload da imagem.');
        }

        $id = PublicacaoModel::create($user['id'], $conteudo, $imagem);
        jsonSuccess(['id' => $id], 'Publicação criada com sucesso!');
        break;

    case 'like':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $pubId = (int) input('publicacao_id');
        if ($pubId <= 0) jsonError('ID de publicação inválido.');

        $result = PublicacaoModel::toggleLike($pubId, $user['id']);
        jsonSuccess($result);
        break;

    case 'delete':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $pubId = (int) input('publicacao_id');

        // Coordenador pode apagar qualquer publicação; outros só a sua
        if ($user['role'] === 'coordenador') {
            PublicacaoModel::deleteById($pubId);
        } else {
            PublicacaoModel::delete($pubId, $user['id']);
        }
        jsonSuccess(null, 'Publicação apagada.');
        break;

    case 'comments':
        $pubId = (int) query('publicacao_id');
        if ($pubId <= 0) jsonError('ID de publicação inválido.');
        $comments = PublicacaoModel::getComments($pubId);
        jsonSuccess($comments);
        break;

    case 'add_comment':
        if (!isPost()) jsonError('Método não permitido.', 405);
        $pubId = (int) input('publicacao_id');
        $conteudo = input('conteudo');
        if ($pubId <= 0 || empty($conteudo)) jsonError('Dados inválidos.');
        
        $id = PublicacaoModel::addComment($pubId, $user['id'], $conteudo);
        jsonSuccess(['id' => $id], 'Comentário adicionado!');
        break;

    default:
        jsonError('Acção inválida.', 404);
}
