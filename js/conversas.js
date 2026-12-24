// conversas.js
async function loadConversations() {
    try {
        const authRes = await fetch('../api/auth.php?action=me');
        if (authRes.status === 401) {
            window.location.href = 'index.html';
            return;
        }
        const res = await fetch('../api/mensagens.php?action=conversas');
        const data = await res.json();

        if (data.success) {
            const list = document.querySelector('.conversations-list');
            if (list) {
                list.innerHTML = '';

                if (data.data.length === 0) {
                    list.innerHTML = '<p style="text-align:center; padding:2rem; color:#888;">Sem conversas ainda.</p>';
                    return;
                }

                data.data.forEach(conv => {
                    const unreadHtml = conv.nao_lidas > 0
                        ? `<span class="unread-badge">${conv.nao_lidas}</span>`
                        : '';

                    const isGroup = conv.is_grupo || (conv.nome && conv.nome.startsWith('Turma'));
                    const link = isGroup
                        ? `turmaconversas.html?id=${conv.id}`
                        : `mensagens.html?user=${conv.user_id}&conversa_id=${conv.id}`;

                    const item = document.createElement('div');
                    item.className = `conversation-item ${conv.nao_lidas > 0 ? 'unread' : ''}`;
                    item.setAttribute('data-user', conv.id);
                    item.innerHTML = `
                        <div class="avatar-container">
                            <img src="${conv.avatar_url}" alt="Avatar" class="avatar">
                            <div class="status-indicator ${conv.online ? 'online' : 'offline'}"></div>
                        </div>
                        <div class="conversation-info">
                            <div class="conversation-header">
                                <h4 class="conversation-name">${conv.nome}</h4>
                                <span class="conversation-time">${conv.ultima_hora}</span>
                            </div>
                            <div class="conversation-preview">
                                <p class="last-message">${conv.ultima_mensagem}</p>
                                ${unreadHtml}
                            </div>
                        </div>
                    `;
                    item.addEventListener('click', () => {
                        window.location.href = link;
                    });

                    list.appendChild(item);
                });
            }
        }
    } catch (e) {
        console.error('Erro ao carregar conversas', e);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadConversations();
    // Atualiza a lista a cada 5 segundos
    setInterval(loadConversations, 5000);
});
