<?php
/**
 * API: Mensagens
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/MensagemModel.php';
require_once __DIR__ . '/../models/UserModel.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'conversas';
$user   = currentUser();

switch ($action) {

    case 'conversas':
        $conversasRaw = MensagemModel::getConversas($user['id']);
        $conversas = [];

        foreach ($conversasRaw as $c) {
            $other = $c['other_user'];
            $last  = $c['last_message'];

            // Prévia da última mensagem
            $preview = 'Nenhuma mensagem';
            if ($last) {
                if ($last['tipo'] === 'imagem') {
                    $preview = '📷 Imagem';
                } elseif ($last['tipo'] === 'ficheiro') {
                    $preview = '📎 ' . ($last['ficheiro_nome'] ?? 'Ficheiro');
                } else {
                    $preview = $last['conteudo'];
                }
            }

            $conversas[] = [
                'id'              => $c['id'],
                'user_id'         => $other['id'],
                'nome'            => $other['nome'],
                'avatar_url'      => avatarUrl($other['avatar'], $other['nome']),
                'ultima_mensagem' => $preview,
                'ultima_hora'     => $last ? formatarHora($last['created_at']) : '',
                'nao_lidas'       => $c['unread_count'],
                'online'          => false,
                'other_user'      => $other,
            ];
        }

        jsonSuccess($conversas);
        break;

    case 'mensagens':
        $conversaId = (int) query('conversa_id');
        if ($conversaId <= 0) jsonError('ID de conversa inválido.');

        MensagemModel::marcarLidas($conversaId, $user['id']);

        $mensagensRaw = MensagemModel::getMensagens($conversaId);
        $mensagens = [];

        foreach ($mensagensRaw as $m) {
            $mensagens[] = [
                'id'               => $m['id'],
                'remetente_id'     => $m['sender_id'],
                'remetente_nome'   => $m['sender_nome'],
                'remetente_avatar' => avatarUrl($m['sender_avatar'], $m['sender_nome']),
                'conteudo'         => $m['conteudo'],
                'tipo'             => $m['tipo'],
                'ficheiro_url'     => $m['ficheiro_url'] ?? null,
                'ficheiro_nome'    => $m['ficheiro_nome'] ?? null,
                'time_label'       => formatarHora($m['created_at']),
                'lida'             => $m['lida'],
                'is_mine'          => ($m['sender_id'] == $user['id']),
            ];
        }

        jsonSuccess($mensagens);
        break;

    case 'enviar':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $conversaId = (int) input('conversa_id');
        $conteudo   = input('conteudo') ?? '';
        $tipo       = 'texto';
        $ficheiroUrl  = null;
        $ficheiroNome = null;

        // Processar ficheiro se existir
        if (!empty($_FILES['ficheiro']) && $_FILES['ficheiro']['error'] === UPLOAD_ERR_OK) {
            try {
                $info = MensagemModel::processarFicheiro($_FILES['ficheiro']);
                $ficheiroUrl  = $info['url'];
                $ficheiroNome = $info['nome'];
                $tipo         = $info['tipo'];
                if (empty($conteudo)) $conteudo = $ficheiroNome;
            } catch (\Exception $e) {
                jsonError('Erro ao processar ficheiro: ' . $e->getMessage());
            }
        } elseif (empty($conteudo)) {
            jsonError('Mensagem vazia.');
        }

        // Criar conversa se não existir
        if ($conversaId <= 0) {
            $outroUserId = (int) input('user_id');
            if ($outroUserId <= 0) jsonError('Destinatário inválido.');
            $conversaId = MensagemModel::findOrCreateConversa($user['id'], $outroUserId);
        }

        $msgId = MensagemModel::enviar($conversaId, $user['id'], $conteudo, $tipo, $ficheiroUrl, $ficheiroNome);
        jsonSuccess(['id' => $msgId, 'conversa_id' => $conversaId], 'Mensagem enviada.');
        break;

    case 'grupo':
        $turmaId = (int) query('turma_id');
        if ($turmaId <= 0) jsonError('ID de turma inválido.');

        $mensagensRaw = MensagemModel::getMensagensGrupo($turmaId);
        $mensagens = [];

        foreach ($mensagensRaw as $m) {
            $mensagens[] = [
                'id'                => $m['id'],
                'remetente_id'      => $m['sender_id'],
                'sender_nome'       => $m['sender_nome'],
                'sender_avatar_url' => avatarUrl($m['sender_avatar'], $m['sender_nome']),
                'conteudo'          => $m['conteudo'],
                'time_label'        => formatarHora($m['created_at']),
                'is_mine'           => ($m['sender_id'] == $user['id']),
            ];
        }

        jsonSuccess($mensagens);
        break;

    case 'enviar_grupo':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $turmaId  = (int) input('turma_id');
        $conteudo = input('conteudo');

        if ($turmaId <= 0) jsonError('ID de turma inválido.');
        if (empty($conteudo)) jsonError('Mensagem vazia.');

        $msgId = MensagemModel::enviarGrupo($turmaId, $user['id'], $conteudo);
        jsonSuccess(['id' => $msgId], 'Mensagem enviada.');
        break;

    case 'apagar':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $mensagemId = (int) input('id');
        if ($mensagemId <= 0) jsonError('ID de mensagem inválido.');

        $ok = MensagemModel::apagar($mensagemId, $user['id']);
        if ($ok) {
            jsonSuccess([], 'Mensagem apagada.');
        } else {
            jsonError('Não foi possível apagar esta mensagem.', 403);
        }
        break;

    case 'apagar_grupo':
        if (!isPost()) jsonError('Método não permitido.', 405);

        $mensagemId = (int) input('id');
        if ($mensagemId <= 0) jsonError('ID de mensagem inválido.');

        $ok = MensagemModel::apagarGrupo($mensagemId, $user['id']);
        if ($ok) {
            jsonSuccess([], 'Mensagem apagada.');
        } else {
            jsonError('Não foi possível apagar esta mensagem.', 403);
        }
        break;

    case 'unread_count':
        $count = MensagemModel::countUnread($user['id']);
        jsonSuccess(['count' => $count]);
        break;

    default:
        jsonError('Acção inválida.', 404);
}