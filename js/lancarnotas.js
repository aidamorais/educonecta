// lancarnotas.js

document.addEventListener('DOMContentLoaded', async function() {
    // Verifica autenticação
    const authRes = await fetch('../api/auth.php?action=me');
    if (authRes.status === 401) {
        window.location.href = 'index.html';
        return;
    }
    const authData = await authRes.json();
    if (authData.data.role !== 'professor' && authData.data.role !== 'coordenador') {
        window.location.href = 'pagina-inicial.html';
        return;
    }

    const turmaSelect = document.getElementById('turma_id');
    const discSelect = document.getElementById('disciplina_id');
    const trimSelect = document.getElementById('trimestre_id');
    const tipoSelect = document.getElementById('tipo_avaliacao');
    const searchInput = document.getElementById('search_aluno');
    const publicationsList = document.querySelector('.publications-list');

    let currentAlunos = [];

    // Função para carregar alunos
    async function loadAlunos() {
        const turmaId = turmaSelect.value;
        const discId = discSelect.value;
        const trimId = trimSelect.value;
        const tipo = tipoSelect.value;

        if (!turmaId || !discId || !trimId || !tipo) {
            publicationsList.innerHTML = '<p style="text-align:center; padding:20px;">Selecione todos os filtros acima para listar os alunos.</p>';
            return;
        }

        try {
            publicationsList.innerHTML = '<p style="text-align:center; padding:20px;">A carregar alunos...</p>';
            const res = await fetch(`../api/notas.php?action=turma&turma_id=${turmaId}&disciplina_id=${discId}&trimestre_id=${trimId}&tipo=${tipo}`);
            const data = await res.json();

            if (data.success) {
                currentAlunos = data.data;
                renderAlunos(currentAlunos);
                updateCounts();
            } else {
                publicationsList.innerHTML = `<p style="text-align:center; color:red; padding:20px;">${data.message}</p>`;
            }
        } catch (e) {
            console.error(e);
            publicationsList.innerHTML = '<p style="text-align:center; color:red; padding:20px;">Erro ao carregar alunos.</p>';
        }
    }

    function renderAlunos(alunos) {
        if (alunos.length === 0) {
            publicationsList.innerHTML = '<p style="text-align:center; padding:20px;">Nenhum aluno encontrado nesta turma.</p>';
            return;
        }

        publicationsList.innerHTML = alunos.map(aluno => `
            <div class="alunos" data-id="${aluno.id}">
                <div class="publication-header">
                    <div class="foto_nome">
                        <img class="avatar_aluno" src="${aluno.avatar_url}" alt="${aluno.nome}">
                        <h4 class="conversation-name">${aluno.nome}</h4>
                    </div>
                </div>
                <div class="sucess">
                    <div class="sucesso" style="${aluno.valor !== null ? 'display:block' : 'display:none'}">
                        <i class="fa-solid fa-circle-check" style="color: green;"></i>
                    </div>
                    <span class="author-subject">
                        <input class="notas" min="0" max="20" step="0.1" type="number" 
                               value="${aluno.valor !== null ? aluno.valor : ''}" 
                               data-aluno-id="${aluno.id}">
                    </span>
                </div>
            </div>
        `).join('');

        // Adicionar listener nos inputs para mostrar o check verde ao digitar
        document.querySelectorAll('input.notas').forEach(input => {
            input.addEventListener('input', function() {
                const check = this.closest('.sucess').querySelector('.sucesso');
                check.style.display = this.value !== '' ? 'block' : 'none';
                updateCounts();
            });
        });
    }

    function updateCounts() {
        const total = document.querySelectorAll('input.notas').length;
        const filled = Array.from(document.querySelectorAll('input.notas')).filter(i => i.value !== '').length;
        
        const countEl = document.querySelector('.alunos-count');
        const preenchidasEl = document.querySelector('.preenchidas-count');
        
        if (countEl) countEl.textContent = `${total} alunos`;
        if (preenchidasEl) preenchidasEl.innerHTML = `<i class="fa-solid fa-circle-check" style="color: green;"></i> ${filled}/${total} preenchidas`;
    }

    // Eventos de filtro
    [turmaSelect, discSelect, trimSelect, tipoSelect].forEach(el => {
        el?.addEventListener('change', loadAlunos);
    });

    // Busca — ordena para que quem começa pelo termo digitado apareça primeiro
    searchInput?.addEventListener('input', function() {
        const query = this.value.toLowerCase().trim();

        if (!query) {
            renderAlunos(currentAlunos);
            return;
        }

        const startsWith = [];
        const contains = [];

        currentAlunos.forEach(a => {
            const nome = a.nome.toLowerCase();
            if (nome.startsWith(query)) {
                startsWith.push(a);
            } else if (nome.includes(query)) {
                contains.push(a);
            }
        });

        renderAlunos([...startsWith, ...contains]);
    });

    // Limpar tudo
    document.getElementById('btnLimpar').addEventListener('click', function() {
        if (confirm('Tem a certeza que deseja limpar todas as notas inseridas?')) {
            document.querySelectorAll('input.notas').forEach(input => {
                input.value = '';
                input.closest('.sucess').querySelector('.sucesso').style.display = 'none';
            });
            updateCounts();
        }
    });

    // Publicar
    document.getElementById('btnPublicar').addEventListener('click', async function() {
        const discId = discSelect.value;
        const trimId = trimSelect.value;
        const tipo = tipoSelect.value;

        const notasList = [];
        document.querySelectorAll('input.notas').forEach(input => {
            if (input.value !== '') {
                notasList.push({
                    aluno_id: input.getAttribute('data-aluno-id'),
                    valor: parseFloat(input.value)
                });
            }
        });

        if (notasList.length === 0) {
            alert('Nenhuma nota preenchida para lançar.');
            return;
        }

        const payload = {
            disciplina_id: discId,
            trimestre_id: trimId,
            tipo: tipo,
            notas: notasList
        };

        try {
            const btn = document.getElementById('btnPublicar');
            btn.disabled = true;
            btn.textContent = 'A publicar...';

            const res = await fetch('../api/notas.php?action=lancar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();
            if (data.success) {
                alert(data.message);
                await loadAlunos(); // Recarregar para confirmar
            } else {
                alert(data.message);
            }
        } catch (e) {
            console.error(e);
            alert('Erro de conexão ao lançar notas.');
        } finally {
            const btn = document.getElementById('btnPublicar');
            btn.disabled = false;
            btn.textContent = 'Publicar';
        }
    });
});
