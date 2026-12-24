// turmaconversas.js
const btnSend = document.getElementById('btnSend');
const msgInput = document.getElementById('msgInput');
const chatBody = document.getElementById('chatBody');
const attachBtn = document.getElementById('attachBtn');
const attachmentMenu = document.getElementById('attachmentMenu');

let currentTurmaId = null;
let lastMessageId = 0;
let currentUserId = null;

document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    currentTurmaId = params.get('id') || 1;

    // Atualizar header com o nome correto da turma
    const turmas = {
        1: { nome: 'Sala 03 - Turma I12AT', membros: '35 membros' },
        2: { nome: 'Sala 01 - Turma I10AM', membros: '30 membros' },
        3: { nome: 'Sala 06 - Turma I12CT', membros: '20 membros' },
        4: { nome: 'Sala 02 - Turma I10BA', membros: '34 membros' },
    };
    const turma = turmas[currentTurmaId];
    if (turma) {
        const nomeEl = document.querySelector('.turma-nome');
        const subEl  = document.querySelector('.turma-sub');
        if (nomeEl) nomeEl.textContent = turma.nome;
        if (subEl)  subEl.textContent  = turma.membros;
    }

    // Auth
    const authRes = await fetch('../api/auth.php?action=me', { credentials: 'include' });
    if (authRes.status === 401) {
        window.location.href = 'index.html';
        return;
    }
    const authData = await authRes.json();
    currentUserId = authData.data.id;

    await loadMessages();

    if (btnSend) btnSend.addEventListener('click', enviarMensagem);
    if (msgInput) {
        msgInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                enviarMensagem();
            }
        });
    }

    initAttachmentMenu();

    setInterval(loadNewMessages, 3000);
});

function initAttachmentMenu() {
    if (!attachBtn || !attachmentMenu) return;

    attachBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        attachmentMenu.classList.toggle('show');
        const icon = attachBtn.querySelector('i');
        if (icon) icon.style.transform = attachmentMenu.classList.contains('show') ? 'rotate(45deg)' : 'rotate(0deg)';
    });

    document.addEventListener('click', (e) => {
        if (!attachBtn.contains(e.target) && !attachmentMenu.contains(e.target)) {
            attachmentMenu.classList.remove('show');
            const icon = attachBtn.querySelector('i');
            if (icon) icon.style.transform = 'rotate(0deg)';
        }
    });

    document.querySelectorAll('.attachment-option').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            attachmentMenu.classList.remove('show');
            const icon = attachBtn.querySelector('i');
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
                if (input.files[0]) enviarFicheiro(input.files[0]);
            });
            input.click();
        });
    });
}

async function loadMessages() {
    try {
        const res = await fetch(`../api/mensagens.php?action=grupo&turma_id=${currentTurmaId}`, {
            credentials: 'include'
        });
        const data = await res.json();

        if (data.success && data.data.length > 0) {
            if (chatBody) chatBody.innerHTML = '';
            data.data.forEach(msg => {
                appendMessage(msg);
                lastMessageId = Math.max(lastMessageId, msg.id);
            });
            if (chatBody) chatBody.scrollTop = chatBody.scrollHeight;
        } else if (data.success && data.data.length === 0) {
            if (chatBody) chatBody.innerHTML = '<p style="text-align:center; padding:2rem; color:#888;">Sem mensagens ainda. Sê o primeiro a escrever!</p>';
        }
    } catch (e) {
        console.error('Erro ao carregar mensagens de grupo:', e);
    }
}

async function loadNewMessages() {
    try {
        const res = await fetch(`../api/mensagens.php?action=grupo&turma_id=${currentTurmaId}`, {
            credentials: 'include'
        });
        const data = await res.json();

        if (data.success) {
            const novas = data.data.filter(m => m.id > lastMessageId);
            novas.forEach(msg => {
                appendMessage(msg);
                lastMessageId = Math.max(lastMessageId, msg.id);
            });
            if (novas.length > 0 && chatBody) {
                chatBody.scrollTop = chatBody.scrollHeight;
            }
        }
    } catch (e) {
        console.error('Erro ao atualizar mensagens:', e);
    }
}

async function enviarMensagem() {
    if (!msgInput) return;
    const texto = msgInput.value.trim();
    if (!texto) return;

    msgInput.value = '';
    msgInput.focus();
    if (btnSend) btnSend.disabled = true;

    try {
        const formData = new FormData();
        formData.append('turma_id', currentTurmaId);
        formData.append('conteudo', texto);

        const res = await fetch('../api/mensagens.php?action=enviar_grupo', {
            method: 'POST',
            credentials: 'include',
            body: formData
        });

        const data = await res.json();
        if (data.success) {
            await loadNewMessages();
        } else {
            alert(data.message || 'Erro ao enviar mensagem.');
        }
    } catch (e) {
        console.error('Erro ao enviar:', e);
        alert('Erro de ligação. Tenta novamente.');
    } finally {
        if (btnSend) btnSend.disabled = false;
    }
}

async function enviarFicheiro(file) {
    const previewId = 'preview-' + Date.now();
    const preview = document.createElement('div');
    preview.className = 'msg-row sent';
    preview.id = previewId;
    preview.innerHTML = `
        <div class="msg-content">
            <div class="bubble sent-bubble">
                <i class="fas fa-spinner fa-spin"></i> A enviar: ${escapeHtml(file.name)}...
            </div>
        </div>`;
    if (chatBody) {
        chatBody.appendChild(preview);
        chatBody.scrollTop = chatBody.scrollHeight;
    }

    try {
        const formData = new FormData();
        formData.append('turma_id', currentTurmaId);
        formData.append('ficheiro', file);
        formData.append('conteudo', file.name);

        const res = await fetch('../api/mensagens.php?action=enviar_grupo', {
            method: 'POST',
            credentials: 'include',
            body: formData
        });

        const data = await res.json();
        document.getElementById(previewId)?.remove();

        if (data.success) {
            await loadNewMessages();
        } else {
            alert(data.message || 'Erro ao enviar ficheiro.');
        }
    } catch (e) {
        document.getElementById(previewId)?.remove();
        console.error('Erro ao enviar ficheiro:', e);
        alert('Erro de ligação. Tenta novamente.');
    }
}

function appendMessage(msg) {
    if (!chatBody) return;
    if (document.querySelector(`[data-msg-id="${msg.id}"]`)) return;

    // Remove mensagem vazia se existir
    const empty = chatBody.querySelector('p');
    if (empty) empty.remove();

    const isMine = msg.remetente_id == currentUserId;
    const msgRow = document.createElement('div');
    msgRow.classList.add('msg-row', isMine ? 'sent' : 'received');
    msgRow.dataset.msgId = msg.id;
    msgRow.dataset.mine = isMine ? '1' : '0';

    let bubbleInner = '';
    if (msg.tipo === 'imagem' && msg.ficheiro_url) {
        bubbleInner = `<img src="${msg.ficheiro_url}" class="msg-image" onclick="window.open('${msg.ficheiro_url}', '_blank')">`;
    } else if (msg.tipo === 'ficheiro' && msg.ficheiro_url) {
        const ext = (msg.ficheiro_nome || '').split('.').pop().toLowerCase();
        const icon = ext === 'pdf' ? 'fa-file-pdf' : (ext === 'doc' || ext === 'docx') ? 'fa-file-word' : 'fa-file';
        const color = ext === 'pdf' ? '#e53e3e' : '#3182ce';
        bubbleInner = `
            <div class="msg-attachment">
                <i class="fas ${icon}" style="color:${color};"></i>
                <span class="msg-attachment-name">${escapeHtml(msg.ficheiro_nome || msg.conteudo)}</span>
                <a href="${msg.ficheiro_url}" download class="msg-attachment-download"><i class="fas fa-download"></i></a>
            </div>`;
    } else {
        bubbleInner = escapeHtml(msg.conteudo);
    }

    if (isMine) {
        msgRow.innerHTML = `
            <div class="msg-content">
                <div class="bubble sent-bubble">${bubbleInner}</div>
                <div class="msg-time right">${msg.time_label}</div>
            </div>
        `;
    } else {
        const avatar = msg.sender_avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(msg.sender_nome)}&background=667eea&color=fff`;
        msgRow.innerHTML = `
            <img src="${avatar}" alt="Avatar" class="msg-avatar">
            <div class="msg-content">
                <span class="msg-author-name">${escapeHtml(msg.sender_nome)}</span>
                <div class="bubble received-bubble">${bubbleInner}</div>
                <div class="msg-time left">${msg.time_label}</div>
            </div>
        `;
    }

    chatBody.appendChild(msgRow);
    attachLongPress(msgRow, msg.id);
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
        await apagarMensagemGrupo(messageId, row);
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

async function apagarMensagemGrupo(messageId, row) {
    if (!confirm('Apagar esta mensagem?')) return;
    try {
        const formData = new FormData();
        formData.append('id', messageId);
        const res = await fetch('../api/mensagens.php?action=apagar_grupo', {
            method: 'POST',
            credentials: 'include',
            body: formData
        });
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

function escapeHtml(text) {
    return (text || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
