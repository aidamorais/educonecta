// gerir-utilizadores.js
let todosUtilizadores = [];

async function checkAuth() {
    const res = await fetch('../api/auth.php?action=me');
    if (res.status === 401) { window.location.href = 'index.html'; return false; }
    const data = await res.json();
    if (data.data.role !== 'coordenador') { window.location.href = 'pagina-inicial.html'; return false; }
    return true;
}

async function loadUtilizadores() {
    try {
        const res = await fetch('../api/coordenador.php?action=list_users');
        const data = await res.json();
        if (data.success) {
            todosUtilizadores = data.data;
            renderLista(todosUtilizadores);
        }
    } catch (e) { console.error(e); }
}

function renderLista(lista) {
    const container = document.getElementById('listaUtilizadores');
    const total = document.getElementById('totalCount');
    total.textContent = `${lista.length} utilizador(es)`;

    if (lista.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#94a3b8; padding:20px;">Nenhum utilizador encontrado.</p>';
        return;
    }

    container.innerHTML = lista.map(u => `
        <div class="utilizador-card">
            <img class="utilizador-avatar" src="${u.avatar_url}" alt="${u.nome}">
            <div class="utilizador-info">
                <h4>${u.nome} <span class="role-badge role-${u.role}">${u.role}</span></h4>
                <span>${u.email}</span>
            </div>
            <div class="utilizador-actions">
                <button class="btn-editar" onclick="abrirEditar(${u.id})"><i class="fas fa-pen"></i></button>
                <button class="btn-apagar-u" onclick="apagarUtilizador(${u.id}, '${u.nome}')"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

function abrirModal(titulo) {
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalUtilizador').classList.add('show');
}

function fecharModal() {
    document.getElementById('modalUtilizador').classList.remove('show');
    document.getElementById('editId').value = '';
    document.getElementById('inputNome').value = '';
    document.getElementById('inputEmail').value = '';
    document.getElementById('inputNumero').value = '';
    document.getElementById('inputPassword').value = '';
    document.getElementById('inputRole').value = 'aluno';
    document.getElementById('inputAvatar').value = '';
    document.getElementById('previewAvatar').src = 'https://ui-avatars.com/api/?name=Novo&background=4f46e5&color=fff&size=80';
}

function abrirEditar(id) {
    const u = todosUtilizadores.find(x => x.id == id);
    if (!u) return;
    document.getElementById('editId').value = u.id;
    document.getElementById('inputNome').value = u.nome;
    document.getElementById('inputEmail').value = u.email;
    document.getElementById('inputNumero').value = u.numero || '';
    document.getElementById('inputPassword').value = '';
    document.getElementById('inputRole').value = u.role;
    document.getElementById('previewAvatar').src = u.avatar_url;
    abrirModal('Editar Utilizador');
}

async function apagarUtilizador(id, nome) {
    if (!confirm(`Apagar o utilizador "${nome}"? Esta ação não pode ser desfeita.`)) return;
    try {
        const res = await fetch('../api/coordenador.php?action=delete_user', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ id })
        });
        const data = await res.json();
        if (data.success) {
            todosUtilizadores = todosUtilizadores.filter(u => u.id != id);
            renderLista(todosUtilizadores);
        } else {
            alert(data.message || 'Erro ao apagar.');
        }
    } catch (e) { alert('Erro de ligação.'); }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (!await checkAuth()) return;
    loadUtilizadores();

    document.getElementById('btnNovoUtilizador').addEventListener('click', () => abrirModal('Novo Utilizador'));
    document.getElementById('btnCancelar').addEventListener('click', fecharModal);

    // Preview da foto ao seleccionar
    document.getElementById('inputAvatar').addEventListener('change', function () {
        const file = this.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = e => document.getElementById('previewAvatar').src = e.target.result;
            reader.readAsDataURL(file);
        }
    });

    // Actualizar preview do nome em tempo real
    document.getElementById('inputNome').addEventListener('input', function () {
        const preview = document.getElementById('previewAvatar');
        const avatarFile = document.getElementById('inputAvatar').files[0];
        if (!avatarFile && this.value.trim()) {
            preview.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(this.value)}&background=4f46e5&color=fff&size=80`;
        }
    });

    document.getElementById('searchInput').addEventListener('input', function () {
        const q = this.value.toLowerCase().trim();
        const filtrado = todosUtilizadores.filter(u =>
            u.nome.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
        );
        renderLista(filtrado);
    });

    document.getElementById('btnGuardarUtilizador').addEventListener('click', async () => {
        const id = document.getElementById('editId').value;
        const nome = document.getElementById('inputNome').value.trim();
        const email = document.getElementById('inputEmail').value.trim();
        const numero = document.getElementById('inputNumero').value.trim();
        const password = document.getElementById('inputPassword').value;
        const role = document.getElementById('inputRole').value;
        const avatarFile = document.getElementById('inputAvatar').files[0];

        if (!nome || !email) { alert('Nome e email são obrigatórios.'); return; }

        const action = id ? 'update_user' : 'create_user';

        // Usar FormData para suportar upload de ficheiro
        const formData = new FormData();
        formData.append('nome', nome);
        formData.append('email', email);
        formData.append('numero', numero);
        formData.append('role', role);
        if (id) formData.append('id', id);
        if (password) formData.append('password', password);
        if (avatarFile) formData.append('avatar', avatarFile);

        try {
            const res = await fetch(`../api/coordenador.php?action=${action}`, {
                method: 'POST',
                body: formData // sem Content-Type, o browser define automaticamente com boundary
            });
            const data = await res.json();
            if (data.success) {
                fecharModal();
                loadUtilizadores();
            } else {
                alert(data.message || 'Erro ao guardar.');
            }
        } catch (e) { alert('Erro de ligação.'); }
    });
});
