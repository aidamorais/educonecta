// Verifica autenticação
async function checkAuth() {
    try {
        const res = await fetch('../api/auth.php?action=me');
        if (res.status === 401) {
            window.location.href = 'index.html';
            return null;
        }
        const data = await res.json();
        if(data.data.role !== 'professor' && data.data.role !== 'coordenador' && data.data.role !== 'moderador') {
            window.location.href = 'pagina-inicial.html';
            return null;
        }
        return data.data; // Retorna o usuário logado
    } catch (e) {
        console.error('Erro de autenticação', e);
        return null;
    }
}

// Carregar publicações
async function loadPublicacoes(currentUserId) {
    const list = document.querySelector('.publications-list');
    if (!list) return;

    try {
        const res = await fetch('../api/publicacoes.php?action=list');
        const data = await res.json();

        if (data.success) {
            list.innerHTML = ''; // Limpar estático
            data.data.forEach(pub => {
                const likedClass = pub.liked_by_me ? 'fas' : 'far';
                const likeColor = pub.liked_by_me ? 'style="color:red"' : '';
                
                const isMine = pub.autor_id == currentUserId;
                const menuBtn = isMine ? `<button class="card-menu-btn" data-id="${pub.id}" title="Opções">⋮</button>` : '';

                const article = document.createElement('article');
                article.className = 'publication-card';
                article.dataset.pubId = pub.id;
                article.innerHTML = `
                    <div class="publication-header">
                        <img src="${pub.autor_avatar_url}" alt="Avatar" class="author-avatar">
                        <div class="author-info">
                            <h4>${pub.autor_nome}</h4>
                        </div>
                        ${menuBtn}
                    </div>
                    <div class="publication-content">
                        <p>${pub.conteudo}</p>
                        ${pub.imagem ? `<img src="..${pub.imagem}" style="max-width:100%; border-radius:8px; margin-top:10px;">` : ''}
                    </div>
                    <div class="publication-footer">
                        <span class="time-ago">
                            <i class="far fa-clock"></i> ${pub.time_ago}
                        </span>
                        <div class="publication-actions">
                            <button class="action-btn like-btn" data-id="${pub.id}">
                                <i class="${likedClass} fa-heart" ${likeColor}></i>
                                <span>${pub.likes_count}</span>
                            </button>
                            <button class="action-btn comment-btn" data-id="${pub.id}">
                                <i class="far fa-comment"></i>
                                <span>${pub.comments_count}</span>
                            </button>
                        </div>
                    </div>
                    <div class="comments-section" id="comments-${pub.id}" style="display:none; padding: 10px; border-top: 1px solid #eee; background: #f9f9f9;">
                        <div class="comments-list" style="max-height: 200px; overflow-y: auto; margin-bottom: 10px;"></div>
                        <div class="comment-form" style="display: flex; gap: 10px;">
                            <input type="text" class="comment-input" placeholder="Escreva um comentário..." style="flex: 1; padding: 5px 10px; border: 1px solid #ddd; border-radius: 20px;">
                            <button class="send-comment-btn" data-id="${pub.id}" style="background: none; border: none; color: #0f782a; cursor: pointer;">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                        </div>
                    </div>
                `;
                list.appendChild(article);
            });

            // Atribuir eventos de like
            document.querySelectorAll('.like-btn').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const pubId = this.getAttribute('data-id');
                    const res = await fetch('../api/publicacoes.php?action=like', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                        body: new URLSearchParams({ publicacao_id: pubId })
                    });
                    const result = await res.json();
                    if (result.success) {
                        const icon = this.querySelector('i');
                        const span = this.querySelector('span');
                        const liked = result.data.liked;
                        
                        icon.classList.toggle('fas', liked);
                        icon.classList.toggle('far', !liked);
                        icon.style.color = liked ? 'red' : '';
                        span.textContent = liked ? parseInt(span.textContent) + 1 : parseInt(span.textContent) - 1;
                    }
                });
            });

            // Eventos de comentário
            document.querySelectorAll('.comment-btn').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const pubId = this.getAttribute('data-id');
                    const section = document.getElementById(`comments-${pubId}`);
                    if (section.style.display === 'none') {
                        section.style.display = 'block';
                        await loadComments(pubId);
                    } else {
                        section.style.display = 'none';
                    }
                });
            });

            document.querySelectorAll('.send-comment-btn').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const pubId = this.getAttribute('data-id');
                    const input = this.parentElement.querySelector('.comment-input');
                    const conteudo = input.value.trim();
                    if (!conteudo) return;

                    const res = await fetch('../api/publicacoes.php?action=add_comment', {
                        method: 'POST',
                        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                        body: new URLSearchParams({ publicacao_id: pubId, conteudo: conteudo })
                    });
                    const result = await res.json();
                    if (result.success) {
                        input.value = '';
                        await loadComments(pubId);
                        // Atualizar contador
                        const countSpan = document.querySelector(`.comment-btn[data-id="${pubId}"] span`);
                        countSpan.textContent = parseInt(countSpan.textContent) + 1;
                    }
                });
            });
            // Menu ⋮ — apagar publicação
            let activeMenu = null;
            document.querySelectorAll('.card-menu-btn').forEach(btn => {
                btn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    const pubId = this.getAttribute('data-id');
                    if (activeMenu) { activeMenu.remove(); activeMenu = null; }
                    const menu = document.createElement('div');
                    menu.className = 'pub-context-menu';
                    menu.innerHTML = `<button class="pub-delete-btn" data-id="${pubId}"><i class="fas fa-trash"></i> Apagar</button>`;
                    document.body.appendChild(menu);
                    activeMenu = menu;
                    const rect = this.getBoundingClientRect();
                    menu.style.top = `${rect.bottom + window.scrollY + 4}px`;
                    menu.style.left = `${Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8)}px`;
                    menu.querySelector('.pub-delete-btn').addEventListener('click', async () => {
                        menu.remove(); activeMenu = null;
                        if (!confirm('Apagar esta publicação?')) return;
                        try {
                            const res = await fetch('../api/publicacoes.php?action=delete', {
                                method: 'POST',
                                headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                                body: new URLSearchParams({ publicacao_id: pubId })
                            });
                            const result = await res.json();
                            if (result.success) {
                                document.querySelector(`[data-pub-id="${pubId}"]`)?.remove();
                            } else {
                                alert(result.message || 'Não foi possível apagar.');
                            }
                        } catch (err) {
                            alert('Erro de ligação. Tenta novamente.');
                        }
                    });
                    setTimeout(() => {
                        document.addEventListener('click', function closeMenu() {
                            if (activeMenu) { activeMenu.remove(); activeMenu = null; }
                            document.removeEventListener('click', closeMenu);
                        });
                    }, 0);
                });
            });

        }
    } catch (e) {
        console.error('Erro ao carregar publicações', e);
    }
}

async function loadComments(pubId) {
    const list = document.querySelector(`#comments-${pubId} .comments-list`);
    if (!list) return;

    try {
        const res = await fetch(`../api/publicacoes.php?action=comments&publicacao_id=${pubId}`);
        const data = await res.json();
        if (data.success) {
            list.innerHTML = data.data.map(c => `
                <div class="comment-item" style="margin-bottom: 8px; font-size: 0.9rem;">
                    <div style="display: flex; gap: 8px;">
                        <img src="${c.user_avatar_url}" style="width: 24px; height: 24px; border-radius: 50%;">
                        <div>
                            <strong>${c.user_nome}</strong>
                            <p style="margin: 2px 0;">${c.conteudo}</p>
                            <small style="color: #888;">${c.time_ago}</small>
                        </div>
                    </div>
                </div>
            `).join('');
            list.scrollTop = list.scrollHeight;
        }
    } catch (e) {
        console.error('Erro ao carregar comentários', e);
    }
}

let currentUserId = null;

// Criar publicação
document.getElementById('btnPublicar')?.addEventListener('click', async () => {
    const conteudo = document.getElementById('textoPublicacao').value.trim();
    const fileInput = document.getElementById('file-upload');
    const file = fileInput.files[0];

    if (!conteudo) {
        alert('Escreva algo para publicar.');
        return;
    }

    const formData = new FormData();
    formData.append('conteudo', conteudo);
    if (file) {
        formData.append('imagem', file);
    }

    try {
        const btn = document.getElementById('btnPublicar');
        btn.disabled = true;
        btn.textContent = 'A publicar...';

        const res = await fetch('../api/publicacoes.php?action=create', {
            method: 'POST',
            body: formData
        });
        const result = await res.json();

        if (result.success) {
            document.getElementById('textoPublicacao').value = '';
            fileInput.value = '';
            loadPublicacoes(currentUserId); // Recarregar feed
        } else {
            alert(result.message);
        }
    } catch (e) {
        alert('Erro ao publicar.');
        console.error(e);
    } finally {
        const btn = document.getElementById('btnPublicar');
        btn.disabled = false;
        btn.textContent = 'PUBLICAR';
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (user) {
        currentUserId = user.id;
        loadPublicacoes(currentUserId);
    }

    // Menu hambúrguer
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) {
        menuBtn.addEventListener('click', function (e) {
            e.stopPropagation();

            let menu = document.getElementById('hamburgerMenu');
            if (menu) { menu.remove(); return; }

            menu = document.createElement('div');
            menu.id = 'hamburgerMenu';
            menu.style.cssText = `
                position: fixed; top: 56px; left: 50px; z-index: 1000;
                background: white; border: 1px solid #e2e8f0;
                border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,0.12);
                overflow: hidden; min-width: 180px;
            `;
            menu.innerHTML = `
                <button id="btnLogout" style="display:flex; align-items:center; gap:10px; width:100%; padding:14px 18px; font-size:0.9rem; font-weight:500; color:#ef4444; background:none; border:none; cursor:pointer; text-align:left;">
                    <i class="fas fa-sign-out-alt"></i> Terminar sessão
                </button>
            `;
            document.body.appendChild(menu);

            menu.querySelector('#btnLogout').addEventListener('click', async () => {
                menu.remove();
                await fetch('../api/auth.php?action=logout', { method: 'POST' });
                window.location.href = 'landpage.html';
            });

            setTimeout(() => {
                document.addEventListener('click', function closeMenu() {
                    document.getElementById('hamburgerMenu')?.remove();
                    document.removeEventListener('click', closeMenu);
                });
            }, 0);
        });
    }
});
// Estilos do menu de contexto das publicações
(function() {
    const style = document.createElement('style');
    style.textContent = `
        .card-menu-btn {
            margin-left: auto;
            background: none;
            border: none;
            font-size: 1.3rem;
            color: var(--text-tertiary, #94a3b8);
            cursor: pointer;
            padding: 0 4px;
            line-height: 1;
            border-radius: 4px;
        }
        .card-menu-btn:hover { color: var(--text-primary, #1e293b); background: var(--gray-100, #f1f5f9); }
        .pub-context-menu {
            position: absolute;
            z-index: 1000;
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            box-shadow: 0 4px 16px rgba(0,0,0,0.12);
            overflow: hidden;
            min-width: 130px;
        }
        .pub-delete-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            width: 100%;
            padding: 10px 16px;
            font-size: 0.875rem;
            font-weight: 500;
            color: #ef4444;
            background: none;
            border: none;
            cursor: pointer;
            text-align: left;
        }
        .pub-delete-btn:hover { background: #fef2f2; }
    `;
    document.head.appendChild(style);
})();
