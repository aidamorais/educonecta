<?php
/**
 * API: Notificações
 */
require_once __DIR__ . '/../auth/auth.php';
require_once __DIR__ . '/../models/NotificacaoModel.php';

header('Content-Type: application/json; charset=utf-8');
requireAuth();

$action = $_GET['action'] ?? 'list';
$user   = currentUser();

switch ($action) {

    case 'list':
        $notifs = NotificacaoModel::getByUser($user['id']);

        foreach ($notifs as &$n) {
            $n['time_label'] = tempoRelativo($n['created_at']);
        }

        jsonSuccess($notifs);
        break;

    case 'unread_count':
        $count = NotificacaoModel::countUnread($user['id']);
        jsonSuccess(['count' => $count]);
        break;

    case 'mark_read':
        if (!isPost()) jsonError('Método não permitido.', 405);
        $id = (int) input('id');
        NotificacaoModel::markRead($id, $user['id']);
        jsonSuccess(null, 'Notificação lida.');
        break;

    case 'mark_all_read':
        if (!isPost()) jsonError('Método não permitido.', 405);
        NotificacaoModel::markAllRead($user['id']);
        jsonSuccess(null, 'Todas as notificações lidas.');
        break;

    default:
        jsonError('Acção inválida.', 404);
}
