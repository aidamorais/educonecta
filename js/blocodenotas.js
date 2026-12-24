// blocodenotas.js
let notas = [];

async function fetchNotas() {
    try {
        const res = await fetch('../api/bloconotas.php?action=list');
        const data = await res.json();
        if (data.success) {
            notas = data.data;
            renderizarLista();
        }
    } catch (e) {
        console.error('Erro ao carregar notas', e);
    }
}

function escapeHtml(texto) {
    const div = document.createElement('div');
    div.textContent = texto || '';
    return div.innerHTML;
}

function criarCartaoNota(nota) {
    const div = document.createElement('div');
    div.className = 'note-card';
    div.dataset.id = nota.id;
    div.innerHTML = `
        <div class="note-card-header">
            <span class="note-title-display">${escapeHtml(nota.titulo) || 'Sem título'}</span>
            <button class="meu-botao btn-apagar-item" data-id="${nota.id}" title="Apagar nota">
                <i class="fas fa-graphite fa-thin fa-trash"></i>
            </button>
        </div>
        <div class="note-card-content">${escapeHtml(nota.conteudo)}</div>
    `;

    // Clicar no cartão (fora do botão de apagar) expande/colapsa o conteúdo
    div.addEventListener('click', (e) => {
        if (e.target.closest('.btn-apagar-item')) return;
        div.classList.toggle('aberto');
    });

    div.querySelector('.btn-apagar-item').addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!confirm('Tem certeza que deseja apagar esta nota?')) return;
        try {
            await fetch('../api/bloconotas.php?action=delete', {
                method: 'POST',
                headers: {'Content-Type': 'application/x-www-form-urlencoded'},
                body: new URLSearchParams({ id: nota.id })
            });
            notas = notas.filter(n => String(n.id) !== String(nota.id));
            div.remove();
        } catch (err) {
            console.error('Erro ao apagar nota', err);
        }
    });

    return div;
}

function renderizarLista() {
    const lista = document.getElementById('listaNotas');
    if (!lista) return;

    // Remove os cartões dinâmicos antigos, mantendo o cartão fixo (data-fixo="1")
    lista.querySelectorAll('.note-card:not([data-fixo])').forEach(el => el.remove());

    notas.forEach(nota => {
        lista.appendChild(criarCartaoNota(nota));
    });
}

// Cartão fixo decorativo: também expande/colapsa ao clicar
document.querySelector('.note-card[data-fixo]')?.addEventListener('click', function (e) {
    if (e.target.closest('#btnApagarNota')) return;
    this.classList.toggle('aberto');
});

document.getElementById('btnApagarNota')?.addEventListener('click', function (e) {
    e.stopPropagation();
});

document.getElementById('btnNovaNota').addEventListener('click', function (e) {
    e.preventDefault();
    document.getElementById('tituloNota').value = '';
    document.getElementById('conteudoNota').value = '';
    document.getElementById('tituloNota').focus();
});

document.getElementById('btnGuardarNota').addEventListener('click', async function () {
    const btn = this;
    const tituloInput = document.getElementById('tituloNota');
    const conteudoInput = document.getElementById('conteudoNota');
    const titulo = tituloInput.value.trim();
    const conteudo = conteudoInput.value;

    if (!titulo && !conteudo.trim()) return; // nada para guardar

    const textoOriginal = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> A guardar...';

    try {
        const res = await fetch('../api/bloconotas.php?action=create', {
            method: 'POST',
            headers: {'Content-Type': 'application/x-www-form-urlencoded'},
            body: new URLSearchParams({
                titulo: titulo || 'Sem título',
                conteudo: conteudo
            })
        });
        const data = await res.json();
        if (data.success) {
            const novaNota = {
                id: data.data.id,
                titulo: titulo || 'Sem título',
                conteudo: conteudo
            };
            notas.push(novaNota);
            document.getElementById('listaNotas').appendChild(criarCartaoNota(novaNota));
            tituloInput.value = '';
            conteudoInput.value = '';
        }
    } catch (e) {
        console.error('Erro ao criar nota', e);
    }

    btn.innerHTML = '<i class="fas fa-check"></i> Guardado!';
    setTimeout(() => {
        btn.innerHTML = textoOriginal;
        btn.disabled = false;
    }, 1200);
});

document.addEventListener('DOMContentLoaded', async () => {
    // Check auth
    const authRes = await fetch('../api/auth.php?action=me');
    if (authRes.status === 401) {
        window.location.href = 'index.html';
        return;
    }

    fetchNotas();
});
