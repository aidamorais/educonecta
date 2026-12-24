// Verifica autenticação e carrega notificações
async function loadNotifications() {
    try {
        // Verifica auth
        const authRes = await fetch('../api/auth.php?action=me');
        if (authRes.status === 401) {
            window.location.href = 'index.html';
            return;
        }

        // Busca notificações
        const res = await fetch('../api/notificacoes.php?action=list');
        const data = await res.json();
        
        if (data.success) {
            renderNotifications(data.data);
            updateBadges(data.data);
        }
    } catch (e) {
        console.error('Erro ao carregar notificações', e);
    }
}

// Renderiza notificações
function renderNotifications(notifs) {
    const list = document.querySelector('.notifications-list');
    if (!list) return;

    list.innerHTML = ''; // Limpar mock

    if (notifs.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <i class="far fa-bell-slash"></i>
                <h3>Sem notificações</h3>
                <p>Nenhuma notificação por agora.</p>
            </div>
        `;
        return;
    }

    const typeIcons = {
        'material': 'fa-book',
        'turma': 'fa-users',
        'nota': 'fa-clipboard-check',
        'evento': 'fa-calendar',
        'sistema': 'fa-info-circle'
    };

    notifs.forEach(notif => {
        const item = document.createElement('div');
        item.className = `notification-item ${notif.lida == 0 ? 'unread' : ''}`;
        
        item.innerHTML = `
            <div class="notification-icon" style="background:#eef2ff; color:#6366f1;">
                <i class="fas ${typeIcons[notif.tipo] || 'fa-bell'}"></i>
            </div>
            <div class="notification-content">
                <div class="notification-title">${notif.titulo}</div>
                <div class="notification-text">${notif.descricao || ''}</div>
                <div class="notification-time">${notif.time_label}</div>
            </div>
            ${notif.lida == 0 ? `<div class="badge-dot"></div>` : ''}
        `;

        item.addEventListener('click', async () => {
            if (notif.lida == 0) {
                await fetch('../api/notificacoes.php?action=mark_read', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                    body: new URLSearchParams({ id: notif.id })
                });
                item.classList.remove('unread');
                const badge = item.querySelector('.badge-dot');
                if (badge) badge.remove();
                loadUnreadCount(); // update app header badge
            }
            if (notif.link) {
                window.location.href = notif.link;
            }
        });

        list.appendChild(item);
    });
}

function updateBadges(notifs) {
    const unreadCount = notifs.filter(n => n.lida == 0).length;
    
    // Atualiza tab "Não lidas" (se existir)
    const unreadTabBadge = document.querySelector('[data-tab="unread"] .tab-badge');
    if(unreadTabBadge) unreadTabBadge.textContent = unreadCount;
    
    // Atualiza tab "Todas"
    const allTabBadge = document.querySelector('[data-tab="all"] .tab-badge');
    if(allTabBadge) allTabBadge.textContent = notifs.length;
}

// Marcar todas como lidas
document.getElementById('markAllRead')?.addEventListener('click', async () => {
    try {
        await fetch('../api/notificacoes.php?action=mark_all_read', { method: 'POST' });
        loadNotifications(); // Recarrega
        loadUnreadCount();
    } catch(e) {
        console.error(e);
    }
});

// Contador de header partilhado
async function loadUnreadCount() {
    try {
        const res = await fetch('../api/notificacoes.php?action=unread_count');
        const data = await res.json();
        const headerBadge = document.querySelector('.header-actions .badge');
        if (headerBadge) {
            headerBadge.textContent = data.data.count;
            headerBadge.style.display = data.data.count > 0 ? 'inline-block' : 'none';
        }
    } catch(e) {}
}

document.addEventListener('DOMContentLoaded', () => {
    loadNotifications();
    loadUnreadCount();
});