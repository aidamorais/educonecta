// minhasnotas.js

document.addEventListener('DOMContentLoaded', async function() {
    // Seleciona todos os cards de publicação (que representam as disciplinas)
    const publicationCards = document.querySelectorAll('.publication-card');

    // Verifica autenticação
    const authRes = await fetch('../api/auth.php?action=me');
    if (authRes.status === 401) {
        window.location.href = 'index.html';
        return;
    }

    // Busca as notas reais
    const notasRes = await fetch('../api/notas.php?action=minhas');
    const notasData = await notasRes.json();
    
    const globalDisciplinasData = {};

    if (notasData.success) {
        notasData.data.forEach(nota => {
            const dName = nota.disciplina_nome;
            if (!globalDisciplinasData[dName]) {
                globalDisciplinasData[dName] = {
                    professor: nota.professor_nome || 'Professor(a)',
                    trimestres: [
                        { nome: '1º Trimestre', peso: 2, avaliacoes: { prova1: { nome: '1ª Prova', nota: null, peso: 1 }, prova2: { nome: '2ª Prova', nota: null, peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } },
                        { nome: '2º Trimestre', peso: 2, avaliacoes: { prova1: { nome: '1ª Prova', nota: null, peso: 1 }, prova2: { nome: '2ª Prova', nota: null, peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } },
                        { nome: '3º Trimestre', peso: 3, avaliacoes: { prova1: { nome: '1ª Prova', nota: null, peso: 1 }, prova2: { nome: '2ª Prova', nota: null, peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } }
                    ]
                };
            }

            // trimestres array is 0-indexed (1º = 0, 2º = 1, 3º = 2)
            const tIndex = nota.trimestre_id - 1;
            if (tIndex >= 0 && tIndex <= 2) {
                if (globalDisciplinasData[dName].trimestres[tIndex].avaliacoes[nota.tipo]) {
                    globalDisciplinasData[dName].trimestres[tIndex].avaliacoes[nota.tipo].nota = parseFloat(nota.valor);
                }
            }
        });
    }

    // Para cada card, adicionamos um evento de clique e criamos o conteúdo do dropdown
    publicationCards.forEach((card, index) => {
        // Evita adicionar múltiplos eventos ao mesmo card
        if (card.dataset.dropdownInitialized === 'true') return;
        card.dataset.dropdownInitialized = 'true';


        // Obtém o nome da disciplina
        const disciplinaNomeElement = card.querySelector('.author-info h4');
        let disciplinaNome = '';
        if (disciplinaNomeElement) {
            disciplinaNome = disciplinaNomeElement.textContent.trim();
        } else {
            const possibleTitle = card.querySelector('.qwert div h4');
            if (possibleTitle) disciplinaNome = possibleTitle.textContent.trim();
        }

        // Dados específicos da disciplina
        const dadosDisciplina = globalDisciplinasData[disciplinaNome] || {
            professor: 'Professor(a)',
            trimestres: [
                { nome: '1º Trimestre', peso: 2, avaliacoes: { prova1: { nome: '1ª Prova', nota: '--', peso: 1 }, prova2: { nome: '2ª Prova', nota: '--', peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } },
                { nome: '2º Trimestre', peso: 2, avaliacoes: { prova1: { nome: '1ª Prova', nota: '--', peso: 1 }, prova2: { nome: '2ª Prova', nota: '--', peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } },
                { nome: '3º Trimestre', peso: 3, avaliacoes: { prova1: { nome: '1ª Prova', nota: '--', peso: 1 }, prova2: { nome: '2ª Prova', nota: '--', peso: 1 }, exame: { nome: 'Exame', nota: null, peso: 0 } } }
            ]
        };

        // Calcula a nota do trimestre (média da prova1 e prova2)
        function calcularNotaTrimestre(avaliacoes) {
            const prova1Nota = typeof avaliacoes.prova1.nota === 'number' ? avaliacoes.prova1.nota : 0;
            const prova2Nota = typeof avaliacoes.prova2.nota === 'number' ? avaliacoes.prova2.nota : 0;
            const media = (prova1Nota + prova2Nota) / 2;
            return media;
        }

        // Calcula a média final ponderada
        let somaNotasPonderadas = 0;
        let somaPesos = 0;
        dadosDisciplina.trimestres.forEach(trimestre => {
            const notaTrimestre = calcularNotaTrimestre(trimestre.avaliacoes);
            if (notaTrimestre > 0) {
                somaNotasPonderadas += notaTrimestre * trimestre.peso;
                somaPesos += trimestre.peso;
            }
        });
        const mediaFinal = somaPesos > 0 ? (somaNotasPonderadas / somaPesos).toFixed(1) : '--';

        // Cria o elemento do dropdown principal
        const dropdownDiv = document.createElement('div');
        dropdownDiv.className = 'dropdown-trimestres';
        dropdownDiv.style.display = 'none';
        
        // Constrói o HTML do dropdown com trimestres que têm seus próprios dropdowns de avaliações
        let trimestresHtml = '';
        
        dadosDisciplina.trimestres.forEach((trimestre, tIndex) => {
            const notaTrimestre = calcularNotaTrimestre(trimestre.avaliacoes);
            const notaExibida = notaTrimestre > 0 ? notaTrimestre.toFixed(1) : '--';
            
            // Prepara as avaliações para o dropdown interno
            const avaliacoes = trimestre.avaliacoes;
            const avaliacoesList = [
                { nome: avaliacoes.prova1.nome, nota: avaliacoes.prova1.nota, peso: avaliacoes.prova1.peso },
                { nome: avaliacoes.prova2.nome, nota: avaliacoes.prova2.nota, peso: avaliacoes.prova2.peso },
                { nome: avaliacoes.exame.nome, nota: avaliacoes.exame.nota, peso: avaliacoes.exame.peso }
                
            ];
            
            // Gera o HTML do dropdown interno (avaliações)
            let avaliacoesHtml = '';
            avaliacoesList.forEach(avaliacao => {
                const notaValor = typeof avaliacao.nota === 'number' ? avaliacao.nota : avaliacao.nota;
                const notaClass = typeof avaliacao.nota === 'number' ? 
                    (avaliacao.nota >= 9.5 ? 'nota-aprovado' : 'nota-reprovado') : '';
                
                avaliacoesHtml += `
                    <div class="avaliacao-item">
                        <div class="avaliacao-info">
                            <span class="avaliacao-nome">${avaliacao.nome}</span>
                            ${avaliacao.peso > 0 ? `<span class="avaliacao-peso">(Peso ${avaliacao.peso})</span>` : ''}
                        </div>
                        <div class="avaliacao-nota">
                            <span class="nota-valor ${notaClass}">
                                ${notaValor !== null ? notaValor : '---'}
                            </span>
                        </div>
                    </div>
                `;
            });
            
            trimestresHtml += `
                <div class="trimestre-wrapper">
                    <div class="trimestre-header-dropdown" data-trimestre="${tIndex}">
                        <div class="trimestre-info-principal">
                            <span class="trimestre-nome">${trimestre.nome}</span>
                            <span class="trimestre-peso">(Peso ${trimestre.peso})</span>
                        </div>
                        <div class="trimestre-nota-principal">
                            <span class="nota-trimestre-valor ${notaTrimestre >= 9.5 ? 'nota-aprovado' : 'nota-reprovado'}">
                                ${notaExibida}
                            </span>
                            <i class="fas fa-chevron-down avaliacao-chevron"></i>
                        </div>
                    </div>
                    <div class="dropdown-avaliacoes" id="avaliacoes-${tIndex}" style="display: none;">
                        <div class="avaliacoes-content">
                            <div class="avaliacoes-header">
                                <h5>Avaliações do ${trimestre.nome}</h5>
                            </div>
                            <div class="avaliacoes-list">
                                ${avaliacoesHtml}
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        dropdownDiv.innerHTML = `
            <div class="dropdown-content">
                <div class="dropdown-header">
                    <h4>Notas por Trimestre</h4>
                    <button class="close-dropdown-btn" aria-label="Fechar">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="trimestres-container">
                    ${trimestresHtml}
                </div>
                <div class="dropdown-footer">
                    <div class="media-final">
                        <span class="media-label">Média Final:</span>
                        <span class="media-valor ${mediaFinal !== '--' && parseFloat(mediaFinal) >= 9.5 ? 'media-aprovado' : 'media-reprovado'}">
                            ${mediaFinal !== '--' ? mediaFinal + ' valores' : '--'}
                        </span>
                    </div>
                    <div class="situacao">
                        <span class="situacao-label">Situação:</span>
                        <span class="situacao-valor">
                            ${mediaFinal !== '--' ? (parseFloat(mediaFinal) >= 9.5 ? 'Aprovado' : 'Reprovado') : 'Pendente'}
                        </span>
                    </div>
                </div>
            </div>
        `;

        // Insere o dropdown após o card
        card.insertAdjacentElement('afterend', dropdownDiv);

        // Adiciona evento de clique no card para abrir/fechar o dropdown principal
        card.style.cursor = 'pointer';
        card.addEventListener('click', function(e) {
            if (e.target.closest('.close-dropdown-btn')) return;
            if (e.target.closest('.trimestre-header-dropdown')) return;
            
            document.querySelectorAll('.dropdown-trimestres').forEach(drop => {
                if (drop !== dropdownDiv && drop.style.display === 'block') {
                    drop.style.display = 'none';
                }
            });
            
            const isVisible = dropdownDiv.style.display === 'block';
            dropdownDiv.style.display = isVisible ? 'none' : 'block';
        });

        // Fecha o dropdown principal pelo botão X
        const closeBtn = dropdownDiv.querySelector('.close-dropdown-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', function(e) {
                e.stopPropagation();
                dropdownDiv.style.display = 'none';
            });
        }

        // Adiciona eventos para os dropdowns de avaliações (trimestres)
        const trimestreHeaders = dropdownDiv.querySelectorAll('.trimestre-header-dropdown');
        trimestreHeaders.forEach(header => {
            header.addEventListener('click', function(e) {
                e.stopPropagation();
                const trimestreIndex = this.dataset.trimestre;
                const avaliacoesDropdown = dropdownDiv.querySelector(`#avaliacoes-${trimestreIndex}`);
                
                if (avaliacoesDropdown) {
                    const isVisible = avaliacoesDropdown.style.display === 'block';
                    // Fecha todos os outros dropdowns de avaliação
                    dropdownDiv.querySelectorAll('.dropdown-avaliacoes').forEach(drop => {
                        drop.style.display = 'none';
                    });
                    // Alterna o atual
                    avaliacoesDropdown.style.display = isVisible ? 'none' : 'block';
                    
                    // Rotaciona o ícone
                    const chevron = this.querySelector('.avaliacao-chevron');
                    if (chevron) {
                        chevron.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
                    }
                }
            });
        });

        // Fecha dropdowns se clicar fora
        document.addEventListener('click', function(e) {
            if (!card.contains(e.target) && !dropdownDiv.contains(e.target) && dropdownDiv.style.display === 'block') {
                dropdownDiv.style.display = 'none';
                // Fecha também todos os dropdowns de avaliação
                dropdownDiv.querySelectorAll('.dropdown-avaliacoes').forEach(drop => {
                    drop.style.display = 'none';
                });
                dropdownDiv.querySelectorAll('.avaliacao-chevron').forEach(chevron => {
                    chevron.style.transform = 'rotate(0deg)';
                });
            }
        });
    });

    // Adiciona estilos CSS
    const style = document.createElement('style');
    style.textContent = `
        /* Dropdown principal */
        .dropdown-trimestres {
            margin: 0 16px 16px 16px;
            background-color: #ffffff;
            border-radius: 16px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            overflow: hidden;
            animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        .dropdown-content {
            padding: 16px;
        }
        
        .dropdown-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid #eef2f6;
        }
        
        .dropdown-header h4 {
            margin: 0;
            font-size: 16px;
            color: #1a2c3e;
            font-weight: 600;
        }
        
        .close-dropdown-btn {
            background: none;
            border: none;
            font-size: 18px;
            color: #8e9eae;
            cursor: pointer;
            padding: 4px;
            border-radius: 50%;
            transition: all 0.2s;
        }
        
        .close-dropdown-btn:hover {
            background-color: #f0f2f5;
            color: #5a6e7c;
        }
        
        /* Container dos trimestres */
        .trimestres-container {
            display: flex;
            flex-direction: column;
            gap: 8px;
            margin-bottom: 16px;
        }
        
        /* Cada wrapper de trimestre */
        .trimestre-wrapper {
            background-color: #f8fafc;
            border-radius: 12px;
            overflow: hidden;
        }
        
        /* Header clicável do trimestre */
        .trimestre-header-dropdown {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 14px 16px;
            cursor: pointer;
            transition: background-color 0.2s;
        }
        
        .trimestre-header-dropdown:hover {
            background-color: #f1f5f9;
        }
        
        .trimestre-info-principal {
            display: flex;
            gap: 8px;
            align-items: baseline;
        }
        
        .trimestre-nome {
            font-weight: 600;
            color: #1e293b;
            font-size: 15px;
        }
        
        .trimestre-peso {
            font-size: 12px;
            color: #8e9eae;
        }
        
        .trimestre-nota-principal {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .nota-trimestre-valor {
            font-weight: 700;
            font-size: 16px;
            padding: 4px 12px;
            border-radius: 20px;
            background-color: #eef2ff;
            color: #1e40af;
        }
        
        .avaliacao-chevron {
            font-size: 12px;
            color: #8e9eae;
            transition: transform 0.3s ease;
        }
        
        /* Dropdown de avaliações */
        .dropdown-avaliacoes {
            background-color: #ffffff;
            border-top: 1px solid #eef2f6;
            animation: slideDown 0.3s ease;
        }
        
        @keyframes slideDown {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        .avaliacoes-content {
            padding: 12px 16px;
        }
        
        .avaliacoes-header h5 {
            margin: 0 0 12px 0;
            font-size: 13px;
            color: #64748b;
            font-weight: 500;
        }
        
        .avaliacoes-list {
            display: flex;
            flex-direction: column;
            gap: 10px;
        }
        
        .avaliacao-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 12px;
            background-color: #f8fafc;
            border-radius: 10px;
        }
        
        .avaliacao-info {
            display: flex;
            gap: 8px;
            align-items: baseline;
        }
        
        .avaliacao-nome {
            font-size: 14px;
            color: #334155;
            font-weight: 500;
        }
        
        .avaliacao-peso {
            font-size: 11px;
            color: #94a3b8;
        }
        
        .avaliacao-nota .nota-valor {
            font-weight: 700;
            font-size: 15px;
            padding: 4px 12px;
            border-radius: 20px;
            background-color: #eef2ff;
            color: #1e40af;
        }
        
        .nota-aprovado {
            background-color: #dcfce7;
            color: #15803d;
        }
        
        .nota-reprovado {
            background-color: #fee2e2;
            color: #b91c1c;
        }
        
        /* Footer com média final */
        .dropdown-footer {
            background-color: #f8fafc;
            border-radius: 12px;
            padding: 12px;
            margin-top: 8px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .media-final, .situacao {
            display: flex;
            gap: 8px;
            align-items: baseline;
        }
        
        .media-label, .situacao-label {
            font-size: 14px;
            color: #64748b;
        }
        
        .media-valor {
            font-weight: 700;
            font-size: 16px;
            color: #1e293b;
        }
        
        .media-aprovado {
            color: #15803d;
        }
        
        .media-reprovado {
            color: #b91c1c;
        }
        
        .situacao-valor {
            font-weight: 600;
            font-size: 14px;
            padding: 4px 12px;
            border-radius: 20px;
            background-color: #eef2ff;
        }
        
        /* Efeito hover nos cards */
        .publication-card {
            transition: transform 0.2s, box-shadow 0.2s;
            cursor: pointer;
        }
        
        .publication-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }
        
        /* Responsividade */
        @media (max-width: 768px) {
            .dropdown-trimestres {
                margin: 0 12px 12px 12px;
            }
            
            .trimestre-header-dropdown {
                padding: 12px;
            }
            
            .trimestre-nome {
                font-size: 14px;
            }
            
            .nota-trimestre-valor {
                font-size: 14px;
                padding: 3px 10px;
            }
            
            .avaliacao-item {
                padding: 8px 10px;
            }
            
            .avaliacao-nome {
                font-size: 13px;
            }
        }
    `;
    document.head.appendChild(style);
});