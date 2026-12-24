// Elementos do DOM
const chatContainer = document.getElementById('chatContainer');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const attachBtn = document.getElementById('attachBtn');
const attachmentMenu = document.getElementById('attachmentMenu');
const videoCallBtn = document.getElementById('videoCallBtn');
const callBtn = document.getElementById('callBtn');
const emojiBtn = document.querySelector('.emoji-btn');

// Estado do chat
let targetUserId = null;
let currentUserId = null;
let currentConversaId = null;
let lastMessageId = 0;

// Inicialização
document.addEventListener('DOMContentLoaded', async () => {
    // Pegar o ID do usuário destino da URL
    const params = new URLSearchParams(window.location.search);
    targetUserId = params.get('user');
    currentConversaId = params.get('conversa_id');
    
    if (!targetUserId && !currentConversaId) {
        alert('Conversa inválida!');
        window.history.back();
        return;
    }

    // Verificar auth
    const authRes = await fetch('../api/auth.php?action=me');
    if (authRes.status === 401) {
        window.location.href = 'index.html';
        return;
    }
    const authData = await authRes.json();
    currentUserId = authData.data.id;

    console.log('Chat carregado!');
    initializeEventListeners();
    
    // Se não temos conversa_id, enviamos um dummy message space ou buscamos conversas
    if (currentConversaId) {
        await loadMessages();
    } else {
        // Find conversaId by trying to fetch converas list
        const resList = await fetch('../api/mensagens.php?action=conversas');
        const dataList = await resList.json();
        if(dataList.success) {
            const match = dataList.data.find(c => c.other_user && c.other_user.id == targetUserId);
            if (match) {
                currentConversaId = match.id;
                await loadMessages();
            }
        }
    }
    
    scrollToBottom();
    focusInput();

    // Atualização em tempo real (polling)
    setInterval(loadNewMessages, 3000);
});

async function loadMessages() {
    if (!currentConversaId) return;
    try {
        const res = await fetch(`../api/mensagens.php?action=mensagens&conversa_id=${currentConversaId}`);
        const data = await res.json();
        
        if (data.success && data.data.length > 0) {
            chatContainer.innerHTML = ''; // Limpar estático
            data.data.forEach(msg => {
                addMessageToChat(msg);
                lastMessageId = Math.max(lastMessageId, msg.id);
            });
            scrollToBottom();
        }
    } catch (e) {
        console.error('Erro ao carregar mensagens', e);
    }
}

async function loadNewMessages() {
    if (!currentConversaId) return;
    try {
        const res = await fetch(`../api/mensagens.php?action=mensagens&conversa_id=${currentConversaId}`);
        const data = await res.json();
        
        if (data.success) {
            const novas = data.data.filter(m => m.id > lastMessageId);
            if (novas.length > 0) {
                novas.forEach(msg => {
                    addMessageToChat(msg);
                    lastMessageId = Math.max(lastMessageId, msg.id);
                });
                scrollToBottom();
            }
        }
    } catch (e) {
        console.error('Erro ao recarregar mensagens', e);
    }
}

// Inicializar event listeners
function initializeEventListeners() {
    if (sendBtn) {
        sendBtn.addEventListener('click', sendMessage);
    }

    if (messageInput) {
        messageInput.addEventListener('keypress', handleKeyPress);
    }

    if (attachBtn) {
        attachBtn.addEventListener('click', toggleAttachmentMenu);
    }
    
    // Fechar menu ao clicar fora
    document.addEventListener('click', (e) => {
        if (attachBtn && attachmentMenu && !attachBtn.contains(e.target) && !attachmentMenu.contains(e.target)) {
            attachmentMenu.classList.remove('show');
            attachmentMenu.classList.remove('visible');
        }
    });
}

// Enviar mensagem
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    messageInput.value = '';
    messageInput.focus();
    sendBtn.disabled = true;

    try {
        const formData = new FormData();
        if (currentConversaId) {
            formData.append('conversa_id', currentConversaId);
        } else {
            formData.append('user_id', targetUserId);
        }
        formData.append('conteudo', text);

        const res = await fetch('../api/mensagens.php?action=enviar', {
            method: 'POST',
            body: formData
        });
        
        const data = await res.json();
        if (data.success) {
            if (!currentConversaId) currentConversaId = data.data.conversa_id;
            // Carregar a nova mensagem recém enviada
            await loadNewMessages();
        } else {
            alert('Erro ao enviar.');
        }
    } catch(e) {
        console.error('Erro ao enviar', e);
    } finally {
        sendBtn.disabled = false;
    }
}

// Adicionar mensagem ao chat
function addMessageToChat(message) {
    // verifica se já existe
    if (document.querySelector(`[data-message-id="${message.id}"]`)) return;

    const isMine = message.remetente_id == currentUserId;
    const messageRow = document.createElement('div');
    messageRow.className = `message-row ${isMine ? 'sent' : 'received'}`;
    messageRow.dataset.messageId = message.id;
    
    if (!isMine) {
        messageRow.innerHTML = `
            <img src="${message.remetente_avatar}" alt="User" class="message-avatar">
            <div class="message-content">
                <div class="message-bubble received">
                    <p class="message-text">${escapeHtml(message.conteudo)}</p>
                    <div class="message-time">${message.time_label}</div>
                </div>
            </div>
        `;
    } else {
        const statusIcon = message.lida ? 'fa-check-double read' : 'fa-check';
        messageRow.innerHTML = `
            <div class="message-content">
                <div class="message-bubble sent">
                    <p class="message-text">${escapeHtml(message.conteudo)}</p>
                    <div class="message-time">
                        ${message.time_label}
                        <i class="fas ${statusIcon}"></i>
                    </div>
                </div>
            </div>
        `;
    }
    
    chatContainer.appendChild(messageRow);
}

function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
}

function toggleAttachmentMenu() {
    attachmentMenu.classList.toggle('show');
    attachmentMenu.classList.toggle('visible');
    const icon = attachBtn.querySelector('i');
    if (attachmentMenu.classList.contains('show')) {
        icon.style.transform = 'rotate(45deg)';
    } else {
        icon.style.transform = 'rotate(0deg)';
    }
}

function scrollToBottom() {
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

function focusInput() {
    messageInput.focus();
}

function escapeHtml(unsafe) {
    return (unsafe||'')
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}