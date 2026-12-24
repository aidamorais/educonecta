// gerir-turmas.js
let todasTurmas = [];

async function checkAuth() {
    const res = await fetch('../api/auth.php?action=me');
    if (res.status === 401) { window.location.href = 'index.html'; return false; }
    const data = await res.json();
    if (data.data.role !== 'coordenador') { window.location.href = 'pagina-inicial.html'; return false; }
    return true;
}

async function loadTurmas() {
    try {
        const res = await fetch('../api/coordenador.php?action=list_turmas');
        const data = await res.json();
        if (data.success) {
            todasTurmas = data.data;
            renderLista(todasTurmas);
        }
    } catch (e) { console.error(e); }
}

function renderLista(lista) {
    const container = document.getElementById('listaTurmas');
    const total = document.getElementById('totalCount');
    total.textContent = `${lista.length} turma(s)`;

    if (lista.length === 0) {
        container.innerHTML = '<p style="text-align:center; color:#94a3b8; padding:20px;">Nenhuma turma encontrada.</p>';
        return;
    }

    container.innerHTML = lista.map(t => `
        <div class="turma-card">
            <div class="turma-card-header">
                <div class="turma-icon"><i class="fas fa-users"></i></div>
                <div class="turma-info">
                    <h4>${t.nome}</h4>
                    <span>${t.sala || ''} · ${t.classe || ''} · ${t.total_alunos || 0} alunos</span>
                </div>
                <div class="turma-actions">
                    <button class="btn-editar" onclick="abrirEditar(${t.id})"><i class="fas fa-pen"></i></button>
                    <button class="btn-apagar-t" onclick="apagarTurma(${t.id}, '${t.nome}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>
    `).join('');
}

function abrirModal(titulo) {
    document.getElementById('modalTitulo').textContent = titulo;
    document.getElementById('modalTurma').classList.add('show');
}

function fecharModal() {
    document.getElementById('modalTurma').classList.remove('show');
    document.getElementById('editId').value = '';
    document.getElementById('inputNome').value = '';
    document.getElementById('inputSala').value = '';
    document.getElementById('inputClasse').value = '';
}

function abrirEditar(id) {
    const t = todasTurmas.find(x => x.id == id);
    if (!t) return;
    document.getElementById('editId').value = t.id;
    document.getElementById('inputNome').value = t.nome;
    document.getElementById('inputSala').value = t.sala || '';
    document.getElementById('inputClasse').value = t.classe || '';
    abrirModal('Editar Turma');
}

async function apagarTurma(id, nome) {
    if (!confirm(`Apagar a turma "${nome}"? Esta ação não pode ser desfeita.`)) return;
    try {
        const res = await fetch('../api/coordenador.php?action=delete_turma', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({ id })
        });
        const data = await res.json();
        if (data.success) {
            todasTurmas = todasTurmas.filter(t => t.id != id);
            renderLista(todasTurmas);
        } else {
            alert(data.message || 'Erro ao apagar.');
        }
    } catch (e) { alert('Erro de ligação.'); }
}

document.addEventListener('DOMContentLoaded', async () => {
    if (!await checkAuth()) return;
    loadTurmas();

    document.getElementById('btnNovaTurma').addEventListener('click', () => abrirModal('Nova Turma'));
    document.getElementById('btnCancelar').addEventListener('click', fecharModal);

    document.getElementById('btnGuardarTurma').addEventListener('click', async () => {
        const id = document.getElementById('editId').value;
        const nome = document.getElementById('inputNome').value.trim();
        const sala = document.getElementById('inputSala').value.trim();
        const classe = document.getElementById('inputClasse').value.trim();

        if (!nome) { alert('O nome da turma é obrigatório.'); return; }

        const action = id ? 'update_turma' : 'create_turma';
        const params = { nome, sala, classe };
        if (id) params.id = id;

        try {
            const res = await fetch(`../api/coordenador.php?action=${action}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams(params)
            });
            const data = await res.json();
            if (data.success) {
                fecharModal();
                loadTurmas();
            } else {
                alert(data.message || 'Erro ao guardar.');
            }
        } catch (e) { alert('Erro de ligação.'); }
    });
});
