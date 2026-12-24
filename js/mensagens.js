// mensagens.js — Chat entre aluno e professor

const chatContainer = document.getElementById('chatContainer');
const messageInput  = document.getElementById('messageInput');
const sendBtn       = document.getElementById('sendBtn');
const attachBtn     = document.getElementById('attachBtn');
const attachmentMenu = document.getElementById('attachmentMenu');

let targetUserId     = null;
let currentUserId    = null;
let currentConversaId = null;
let lastMessageId    = 0;

// ─── INICIALIZAÇÃO ────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    targetUserId      = params.get('user');
    currentConversaId = params.get('conversa_id');

    // Auth
    const authRes = await fetch('../api/auth.php?action=me');
    if (authRes.status === 401) { window.location.href = 'index.html'; return; }
    const authData = await authRes.json();
    currentUserId = authData.data.id;

    // Carregar info do outro utilizador no header
    if (targetUserId) await loadUserHeader(targetUserId);

    // Se não temos conversa_id, tentamos encontrar pelo user
    if (!currentConversaId && targetUserId) {
        const resList = await fetch('../api/mensagens.php?action=conversas');
        const dataList = await resList.json();
        if (dataList.success) {
            const match = dataList.data.find(c => c.user_id == targetUserId);
            if (match) currentConversaId = match.id;
        }
    }

    if (currentConversaId) await loadMessages();

    initEventListeners();
    scrollToBottom();
    messageInput && messageInput.focus();

    setInterval(loadNewMessages, 3000);
});

// ─── HEADER DINÂMICO ─────────────────────────────────────────────────────────
async function loadUserHeader(userId) {
    try {
        const res  = await fetch(`../api/auth.php?action=user&id=${userId}`);
        const data = await res.json();
        if (!data.success) return;
        const u = data.data;

        const avatar = document.querySelector('.header-avatar');
        const title  = document.querySelector('.header-title');
        const avatarUrl = u.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(u.nome)}&background=667eea&color=fff`;

        if (avatar) avatar.src = avatarUrl;
        if (title)  title.textContent = u.nome;
    } catch (e) { /* silêncio */ }
}

// ─── CARREGAR MENSAGENS ───────────────────────────────────────────────────────
async function loadMessages() {
    if (!currentConversaId) return;
    try {
        const res  = await fetch(`../api/mensagens.php?action=mensagens&conversa_id=${currentConversaId}`);
        const data = await res.json();
        if (data.success && data.data.length > 0) {
            chatContainer.innerHTML = '';
            data.data.forEach(msg => {
                appendMessage(msg);
                lastMessageId = Math.max(lastMessageId, msg.id);
            });
            scrollToBottom();
        } else if (data.success && data.data.length === 0) {
            chatContainer.innerHTML = '<p class="empty-chat">Sem mensagens ainda. Diz olá! 👋</p>';
        }
    } catch (e) { console.error('Erro ao carregar mensagens', e); }
}

async function loadNewMessages() {
    if (!currentConversaId) return;
    try {
        const res  = await fetch(`../api/mensagens.php?action=mensagens&conversa_id=${currentConversaId}`);
        const data = await res.json();
        if (data.success) {
            const novas = data.data.filter(m => m.id > lastMessageId);
            novas.forEach(msg => {
                appendMessage(msg);
                lastMessageId = Math.max(lastMessageId, msg.id);
            });
            if (novas.length > 0) scrollToBottom();
        }
    } catch (e) { /* silêncio */ }
}

// ─── ENVIAR MENSAGEM DE TEXTO ─────────────────────────────────────────────────
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    messageInput.value = '';
    messageInput.focus();
    if (sendBtn) sendBtn.disabled = true;

    try {
        const formData = new FormData();
        if (currentConversaId) {
            formData.append('conversa_id', currentConversaId);
        } else {
            formData.append('user_id', targetUserId);
        }
        formData.append('conteudo', text);

        const res  = await fetch('../api/mensagens.php?action=enviar', { method: 'POST', body: formData });
        const data = await res.json();

        if (data.success) {
            if (!currentConversaId) currentConversaId = data.data.conversa_id;
            await loadNewMessages();
        } else {
            alert(data.message || 'Erro ao enviar mensagem.');
        }
    } catch (e) {
        console.error('Erro ao enviar', e);
        alert('Erro de ligação. Tenta novamente.');
    } finally {
        if (sendBtn) sendBtn.disabled = false;
    }
}

// ─── ENVIAR FICHEIRO ──────────────────────────────────────────────────────────
async function sendFile(file) {
    if (!file) return;

    // Feedback visual imediato
    const previewId = 'preview-' + Date.now();
    const preview = document.createElement('div');
    preview.className = 'message-row sent';
    preview.id = previewId;
    preview.innerHTML = `
        <div class="message-content">
            <div class="message-bubble sent">
                <p class="message-text">
                    <i class="fas fa-spinner fa-spin"></i> A enviar: ${escapeHtml(file.name)}...
                </p>
            </div>
        </div>`;
    chatContainer.appendChild(preview);
    scrollToBottom();

    try {
        const formData = new FormData();
        if (currentConversaId) {
            formData.append('conversa_id', currentConversaId);
        } else {
            formData.append('user_id', targetUserId);
        }
        formData.append('ficheiro', file);
        formData.append('conteudo', file.name);
        formData.append('tipo', file.type.startsWith('image/') ? 'imagem' : 'ficheiro');

        const res  = await fetch('../api/mensagens.php?action=enviar', { method: 'POST', body: formData });
        const data = await res.json();

        // Remover preview
        document.getElementById(previewId)?.remove();

        if (data.success) {
            if (!currentConversaId) currentConversaId = data.data.conversa_id;
            await loadNewMessages();
        } else {
            alert(data.message || 'Erro ao enviar ficheiro.');
        }
    } catch (e) {
        document.getElementById(previewId)?.remove();
        console.error('Erro ao enviar ficheiro', e);
        alert('Erro ao enviar ficheiro. Tenta novamente.');
    }
}

// ─── RENDERIZAR MENSAGEM ──────────────────────────────────────────────────────
function appendMessage(msg) {
    if (document.querySelector(`[data-message-id="${msg.id}"]`)) return;

    // Remove placeholder vazio
    const empty = chatContainer.querySelector('.empty-chat');
    if (empty) empty.remove();

    const isMine = msg.remetente_id == currentUserId;
    const row    = document.createElement('div');
    row.className = `message-row ${isMine ? 'sent' : 'received'}`;
    row.dataset.messageId = msg.id;
    row.dataset.mine = isMine ? '1' : '0';

    const avatarHtml = !isMine
        ? `<img src="${msg.remetente_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.remetente_nome || 'User')}&background=667eea&color=fff`}" alt="Avatar" class="message-avatar">`
        : '';

    const statusIcon = isMine
        ? `<i class="fas ${msg.lida ? 'fa-check-double read' : 'fa-check'}"></i>`
        : '';

    // Conteúdo da bolha
    let bubbleContent = '';

    if (msg.tipo === 'imagem' && msg.ficheiro_url) {
        bubbleContent = `
            <img src="${msg.ficheiro_url}" alt="Imagem" class="message-image" onclick="openImage('${msg.ficheiro_url}')">
            <div class="message-time">${msg.time_label} ${statusIcon}</div>`;
    } else if (msg.tipo === 'ficheiro' && msg.ficheiro_url) {
        const ext = (msg.ficheiro_nome || '').split('.').pop().toLowerCase();
        const icon = ext === 'pdf' ? 'fa-file-pdf' : ext === 'doc' || ext === 'docx' ? 'fa-file-word' : 'fa-file';
        const iconColor = ext === 'pdf' ? '#e53e3e' : '#3182ce';
        bubbleContent = `
            <div class="message-attachment">
                <i class="fas ${icon}" style="color:${iconColor}; font-size:1.4rem;"></i>
                <div class="attachment-info">
                    <span class="attachment-name">${escapeHtml(msg.ficheiro_nome || msg.conteudo)}</span>
                </div>
                <a href="${msg.ficheiro_url}" download class="download-attachment" title="Descarregar">
                    <i class="fas fa-download"></i>
                </a>
            </div>
            <div class="message-time">${msg.time_label} ${statusIcon}</div>`;
    } else {
        bubbleContent = `
            <p class="message-text">${escapeHtml(msg.conteudo)}</p>
            <div class="message-time">${msg.time_label} ${statusIcon}</div>`;
    }

    row.innerHTML = `
        ${avatarHtml}
        <div class="message-content">
            <div class="message-bubble ${isMine ? 'sent' : 'received'}">
                ${bubbleContent}
            </div>
        </div>`;

    chatContainer.appendChild(row);
    attachLongPress(row, msg.id);
}

// ─── APAGAR MENSAGEM (duplo clique na própria mensagem) ──────────────────────
let contextMenuEl = null;

function attachLongPress(row, messageId) {
    if (row.dataset.mine !== '1') return; // só a própria mensagem pode ser apagada
    row.addEventListener('dblclick', () => showDeleteMenu(row, messageId));
}

function showDeleteMenu(row, messageId) {
    closeContextMenu();

    const menu = document.createElement('div');
    menu.className = 'msg-context-menu';
    menu.innerHTML = `<button class="msg-context-delete"><i class="fas fa-trash"></i> Apagar</button>`;

    document.body.appendChild(menu);
    contextMenuEl = menu;

    const rect = row.getBoundingClientRect();
    menu.style.top = `${rect.top + window.scrollY - menu.offsetHeight - 8}px`;
    menu.style.left = `${Math.min(rect.left + rect.width / 2 - menu.offsetWidth / 2, window.innerWidth - menu.offsetWidth - 8)}px`;

    menu.querySelector('.msg-context-delete').addEventListener('click', async () => {
        closeContextMenu();
        await apagarMensagem(messageId, row);
    });

    setTimeout(() => {
        document.addEventListener('click', closeContextMenuOnce);
    }, 0);
}

function closeContextMenuOnce(e) {
    if (contextMenuEl && !contextMenuEl.contains(e.target)) {
        closeContextMenu();
    }
}

function closeContextMenu() {
    if (contextMenuEl) {
        contextMenuEl.remove();
        contextMenuEl = null;
    }
    document.removeEventListener('click', closeContextMenuOnce);
}

async function apagarMensagem(messageId, row) {
    if (!confirm('Apagar esta mensagem?')) return;
    try {
        const formData = new FormData();
        formData.append('id', messageId);
        const res = await fetch('../api/mensagens.php?action=apagar', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.success) {
            row.remove();
        } else {
            alert(data.message || 'Não foi possível apagar esta mensagem.');
        }
    } catch (e) {
        console.error('Erro ao apagar mensagem', e);
        alert('Erro de ligação. Tenta novamente.');
    }
}

// ─── VER IMAGEM EM FULLSCREEN ─────────────────────────────────────────────────
function openImage(url) {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;z-index:9999;cursor:pointer;';
    overlay.innerHTML = `<img src="${url}" style="max-width:95%;max-height:95%;border-radius:8px;">`;
    overlay.addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);
}

// ─── EVENT LISTENERS ──────────────────────────────────────────────────────────
function initEventListeners() {
    if (sendBtn)      sendBtn.addEventListener('click', sendMessage);
    if (messageInput) messageInput.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });

    if (attachBtn && attachmentMenu) {
        attachBtn.addEventListener('click', e => {
            e.stopPropagation();
            attachmentMenu.classList.toggle('show');
            const icon = attachBtn.querySelector('i');
            if (icon) icon.style.transform = attachmentMenu.classList.contains('show') ? 'rotate(45deg)' : 'rotate(0deg)';
        });
        document.addEventListener('click', e => {
            if (!attachBtn.contains(e.target) && !attachmentMenu.contains(e.target)) {
                attachmentMenu.classList.remove('show');
                const icon = attachBtn.querySelector('i');
                if (icon) icon.style.transform = 'rotate(0deg)';
            }
        });
    }

    // Opções do menu de anexos
    document.querySelectorAll('.attachment-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            attachmentMenu.classList.remove('show');
            const icon = attachBtn?.querySelector('i');
            if (icon) icon.style.transform = 'rotate(0deg)';

            const input = document.createElement('input');
            input.type = 'file';

            if (type === 'camera' || type === 'gallery') {
                input.accept = 'image/*';
                if (type === 'camera') input.capture = 'environment';
            } else if (type === 'document') {
                input.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip';
            }

            input.addEventListener('change', () => {
                if (input.files[0]) sendFile(input.files[0]);
            });
            input.click();
        });
    });
}

// ─── UTILITÁRIOS ─────────────────────────────────────────────────────────────
function scrollToBottom() {
    if (chatContainer) chatContainer.scrollTop = chatContainer.scrollHeight;
}

function escapeHtml(text) {
    return (text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
