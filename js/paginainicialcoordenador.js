// paginainicialcoordenador.js

async function checkAuth() {
    try {
        const res = await fetch('../api/auth.php?action=me');
        if (res.status === 401) { window.location.href = 'index.html'; return null; }
        const data = await res.json();
        if (data.data.role !== 'coordenador') {
            window.location.href = 'pagina-inicial.html';
            return null;
        }
        return data.data;
    } catch (e) { return null; }
}

async function loadPublicacoes(currentUserId) {
    const list = document.querySelector('.publications-list');
    if (!list) return;

    try {
        const res = await fetch('../api/publicacoes.php?action=list');
        const data = await res.json();

        if (data.success) {
            list.innerHTML = '';
            data.data.forEach(pub => {
                const likedClass = pub.liked_by_me ? 'fas' : 'far';
                const likeColor = pub.liked_by_me ? 'style="color:red"' : '';

                // Coordenador pode apagar qualquer publicação
                const menuBtn = `<button class="card-menu-btn" data-id="${pub.id}" title="Opções">⋮</button>`;

                const article = document.createElement('article');
                article.className = 'publication-card';
                article.dataset.pubId = pub.id;
                article.innerHTML = `
                    <div class="publication-header">
                        <img src="${pub.autor_avatar_url}" alt="Avatar" class="author-avatar">
                        <div class="author-info"><h4>${pub.autor_nome}</h4></div>
                        ${menuBtn}
                    </div>
                    <div class="publication-content">
                        <p>${pub.conteudo}</p>
                        ${pub.imagem ? `<img src="..${pub.imagem}" style="max-width:100%; border-radius:8px; margin-top:10px;">` : ''}
                    </div>
                    <div class="publication-footer">
                        <span class="time-ago"><i class="far fa-clock"></i> ${pub.time_ago}</span>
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
                `;
                list.appendChild(article);
            });

            // Likes
            document.querySelectorAll('.like-btn').forEach(btn => {
                btn.addEventListener('click', async function () {
                    const pubId = this.getAttribute('data-id');
                    const res = await fetch('../api/publicacoes.php?action=like', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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

            // Menu ⋮ apagar publicação
            let activeMenu = null;
            document.querySelectorAll('.card-menu-btn').forEach(btn => {
                btn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    const pubId = this.getAttribute('data-id');
                    if (activeMenu) { activeMenu.remove(); activeMenu = null; }

                    const menu = document.createElement('div');
                    menu.style.cssText = `position:absolute; z-index:1000; background:white; border:1px solid #e2e8f0; border-radius:8px; box-shadow:0 4px 16px rgba(0,0,0,0.12); overflow:hidden; min-width:130px;`;
                    menu.innerHTML = `<button style="display:flex; align-items:center; gap:8px; width:100%; padding:10px 16px; font-size:0.875rem; font-weight:500; color:#ef4444; background:none; border:none; cursor:pointer;"><i class="fas fa-trash"></i> Apagar</button>`;
                    document.body.appendChild(menu);
                    activeMenu = menu;

                    const rect = this.getBoundingClientRect();
                    menu.style.top = `${rect.bottom + window.scrollY + 4}px`;
                    menu.style.left = `${Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 8)}px`;

                    menu.querySelector('button').addEventListener('click', async () => {
                        menu.remove(); activeMenu = null;
                        if (!confirm('Apagar esta publicação?')) return;
                        try {
                            const res = await fetch('../api/publicacoes.php?action=delete', {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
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
                        document.addEventListener('click', function close() {
                            activeMenu?.remove(); activeMenu = null;
                            document.removeEventListener('click', close);
                        });
                    }, 0);
                });
            });
        }
    } catch (e) { console.error('Erro ao carregar publicações', e); }
}

document.addEventListener('DOMContentLoaded', async () => {
    const user = await checkAuth();
    if (!user) return;
    loadPublicacoes(user.id);

    // Menu hambúrguer
    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) {
        menuBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            let menu = document.getElementById('hamburgerMenu');
            if (menu) { menu.remove(); return; }
            menu = document.createElement('div');
            menu.id = 'hamburgerMenu';
            menu.style.cssText = `position:fixed; top:56px; left:50px; z-index:1000; background:white; border:1px solid #e2e8f0; border-radius:10px; box-shadow:0 4px 16px rgba(0,0,0,0.12); overflow:hidden; min-width:180px;`;
            menu.innerHTML = `<button id="btnLogout" style="display:flex; align-items:center; gap:10px; width:100%; padding:14px 18px; font-size:0.9rem; font-weight:500; color:#ef4444; background:none; border:none; cursor:pointer;"><i class="fas fa-sign-out-alt"></i> Terminar sessão</button>`;
            document.body.appendChild(menu);
            menu.querySelector('#btnLogout').addEventListener('click', async () => {
                menu.remove();
                await fetch('../api/auth.php?action=logout', { method: 'POST' });
                window.location.href = 'landpage.html';
            });
            setTimeout(() => {
                document.addEventListener('click', function close() {
                    document.getElementById('hamburgerMenu')?.remove();
                    document.removeEventListener('click', close);
                });
            }, 0);
        });
    }
});
