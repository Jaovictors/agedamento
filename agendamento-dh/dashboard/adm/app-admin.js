// ============================================
// BARBERFLOW ADMIN - LÓGICA DA INTERFACE
// ============================================

console.log('📱 Carregando interface admin...');

// ===== NAVEGAÇÃO =====

function switchTab(tabName) {
    // Esconder todas as tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });

    // Remover active de todos os links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    // Mostrar tab selecionada
    const selectedTab = document.getElementById('tab' + tabName.charAt(0).toUpperCase() + tabName.slice(1));
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }

    // Adicionar active no link clicado
    event.target.closest('.nav-link').classList.add('active');

    // Fechar sidebar no mobile
    if (window.innerWidth <= 1024) {
        closeSidebar();
    }

    // Carregar dados da tab
    carregarDadosTab(tabName);
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
}

// ===== CARREGAR DADOS =====

async function carregarDadosTab(tabName) {
    switch(tabName) {
        case 'dashboard':
            await carregarDashboard();
            break;
        case 'agendamentos':
            await renderizarTodosAgendamentos();
            break;
        case 'servicos':
            await renderizarServicos();
            break;
        case 'profissionais':
            await renderizarProfissionais();
            break;
        case 'produtos':
            await renderizarProdutos();
            break;
    }
}

// ===== DASHBOARD =====

async function carregarDashboard() {
    console.log('📊 Calculando estatísticas...');
    
    try {
        const stats = await calcularEstatisticas();
        
        if (stats) {
            document.getElementById('statAgendamentosHoje').textContent = stats.agendamentosHoje || 0;
            document.getElementById('statFaturamento').textContent = formatarValor(stats.faturamentoHoje || 0);
            document.getElementById('statTotal').textContent = stats.totalAgendamentos || 0;
            
            console.log('✅ Estatísticas atualizadas:', stats);
        }

        // Carregar próximos agendamentos
        console.log('🔄 Atualizando tabela de próximos agendamentos...');
        await renderizarProximosAgendamentos();
        console.log('✅ Tabela atualizada!');
    } catch (error) {
        console.error('❌ Erro ao carregar dashboard:', error);
    }
}

async function renderizarProximosAgendamentos() {
    const tbody = document.getElementById('tabelaProximosAgendamentos');
    
    if (!tbody) {
        console.error('❌ Elemento tabelaProximosAgendamentos não encontrado');
        return;
    }
    
    try {
        console.log(`📋 Cache atual: ${AGENDAMENTOS_CACHE.length} agendamentos`);
        
        // Dashboard: só pendentes e confirmados
        const agendamentos = AGENDAMENTOS_CACHE
            .filter(a => {
                const isPendente = a.status === 'pendente';
                const isConfirmado = a.status === 'confirmado';
                console.log(`  - ${a.clienteNome}: ${a.status} (mostrar: ${isPendente || isConfirmado})`);
                return isPendente || isConfirmado;
            })
            .sort((a, b) => {
                if (a.data !== b.data) {
                    return a.data.localeCompare(b.data);
                }
                return a.horario.localeCompare(b.horario);
            })
            .slice(0, 10);

        console.log(`📋 Agendamentos filtrados (pendentes/confirmados): ${agendamentos.length}`);

        if (agendamentos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">Nenhum agendamento pendente ou confirmado</td></tr>';
            console.log('ℹ️ Nenhum agendamento para mostrar no dashboard');
            return;
        }

        tbody.innerHTML = '';
        
        agendamentos.forEach(agd => {
            const tr = document.createElement('tr');
            tr.setAttribute('data-id', agd.id);
            tr.setAttribute('data-update', Date.now()); // Força novo render
            tr.innerHTML = `
                <td>${formatarData(agd.data)}</td>
                <td>${agd.horario}</td>
                <td>${agd.clienteNome}</td>
                <td>${agd.servicoNome}</td>
                <td>${agd.profissionalNome}</td>
                <td><span class="badge badge-${agd.status}">${agd.status}</span></td>
                <td>
                    ${agd.status === 'pendente' ? `
                        <button class="btn-icon btn-icon-green" onclick="confirmarAgendamento('${agd.id}')" title="Confirmar">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </button>
                    ` : ''}
                    ${agd.status === 'confirmado' ? `
                        <button class="btn-icon btn-icon-blue" onclick="concluirAgendamento('${agd.id}')" title="Concluir">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                        </button>
                    ` : ''}
                    <button class="btn-icon btn-icon-red" onclick="cancelarAgendamentoPrompt('${agd.id}')" title="Cancelar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
        // FORÇAR REPAINT DO BROWSER
        tbody.style.opacity = '0.95';
        tbody.offsetHeight; // Force reflow  
        tbody.style.opacity = '1';
        
        // Adicionar classe de update para trigger visual
        tbody.classList.add('table-updated');
        setTimeout(() => tbody.classList.remove('table-updated'), 500);
        
        console.log(`✅ ${agendamentos.length} agendamentos renderizados na tabela!`);
        
    } catch (error) {
        console.error('Erro ao renderizar agendamentos:', error);
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #ef4444;">Erro ao carregar</td></tr>';
    }
}

// ===== AGENDAMENTOS =====

async function renderizarTodosAgendamentos() {
    const tbody = document.getElementById('tabelaTodosAgendamentos');
    
    try {
        await carregarTodosAgendamentos();

        if (AGENDAMENTOS_CACHE.length === 0) {
            tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 2rem;">Nenhum agendamento encontrado</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        
        AGENDAMENTOS_CACHE.forEach(agd => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${formatarData(agd.data)}</td>
                <td>${agd.horario}</td>
                <td>${agd.clienteNome}</td>
                <td>${agd.clienteTelefone}</td>
                <td>${agd.servicoNome}</td>
                <td>${agd.profissionalNome}</td>
                <td>${formatarValor(agd.servicoPreco)}</td>
                <td><span class="badge badge-${agd.status}">${agd.status}</span></td>
                <td>
                    ${agd.status === 'pendente' ? `
                        <button class="btn-icon btn-icon-green" onclick="confirmarAgendamentoAction('${agd.id}')" title="Confirmar">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                            </svg>
                        </button>
                    ` : ''}
                    ${agd.status === 'confirmado' ? `
                        <button class="btn-icon btn-icon-blue" onclick="concluirAgendamentoAction('${agd.id}')" title="Concluir">
                            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                            </svg>
                        </button>
                    ` : ''}
                    <button class="btn-icon btn-icon-red" onclick="cancelarAgendamentoPrompt('${agd.id}')" title="Cancelar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                        </svg>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (error) {
        console.error('Erro ao renderizar agendamentos:', error);
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center; padding: 2rem; color: #ef4444;">Erro ao carregar</td></tr>';
    }
}

async function confirmarAgendamentoAction(id) {
    if (!confirm('Confirmar este agendamento?')) return;
    
    console.log('🔄 Confirmando agendamento:', id);
    
    const result = await confirmarAgendamento(id);
    if (result.success) {
        console.log('✅ Status atualizado no Firebase');
        mostrarMensagem('Agendamento confirmado!', 'success');
        
        // Aguardar Firebase sincronizar
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Limpar cache
        AGENDAMENTOS_CACHE = [];
        
        // Recarregar dados
        await carregarTodosAgendamentos();
        
        // RECONSTRUIR TABELA DO ZERO
        const tbody = document.getElementById('tabelaProximosAgendamentos');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;">Atualizando...</td></tr>';
            
            // Aguardar um frame
            await new Promise(resolve => requestAnimationFrame(resolve));
            
            // Renderizar novamente
            await renderizarProximosAgendamentos();
        }
        
        // Atualizar stats
        await calcularEstatisticas().then(stats => {
            if (stats) {
                document.getElementById('statAgendamentosHoje').textContent = stats.agendamentosHoje || 0;
                document.getElementById('statFaturamento').textContent = formatarValor(stats.faturamentoHoje || 0);
                document.getElementById('statTotal').textContent = stats.totalAgendamentos || 0;
            }
        });
        
        console.log('✅ Atualização completa!');
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

async function concluirAgendamentoAction(id) {
    if (!confirm('Marcar como concluído?')) return;
    
    console.log('🔄 Concluindo agendamento:', id);
    
    const result = await concluirAgendamento(id);
    if (result.success) {
        console.log('✅ Status atualizado no Firebase');
        mostrarMensagem('Agendamento concluído!', 'success');
        
        // Aguardar Firebase sincronizar
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Limpar cache
        AGENDAMENTOS_CACHE = [];
        
        // Recarregar dados
        await carregarTodosAgendamentos();
        
        // RECONSTRUIR TABELA DO ZERO
        const tbody = document.getElementById('tabelaProximosAgendamentos');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;">Atualizando...</td></tr>';
            
            // Aguardar um frame
            await new Promise(resolve => requestAnimationFrame(resolve));
            
            // Renderizar novamente
            await renderizarProximosAgendamentos();
        }
        
        // Atualizar stats
        await calcularEstatisticas().then(stats => {
            if (stats) {
                document.getElementById('statAgendamentosHoje').textContent = stats.agendamentosHoje || 0;
                document.getElementById('statFaturamento').textContent = formatarValor(stats.faturamentoHoje || 0);
                document.getElementById('statTotal').textContent = stats.totalAgendamentos || 0;
            }
        });
        
        console.log('✅ Atualização completa!');
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

async function cancelarAgendamentoPrompt(id) {
    const motivo = prompt('Motivo do cancelamento (opcional):');
    if (motivo === null) return;
    
    console.log('🔄 Cancelando agendamento:', id);
    
    const result = await cancelarAgendamentoAdmin(id, motivo);
    if (result.success) {
        console.log('✅ Status atualizado no Firebase');
        mostrarMensagem('Agendamento cancelado!', 'success');
        
        // Aguardar Firebase sincronizar
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        // Limpar cache
        AGENDAMENTOS_CACHE = [];
        
        // Recarregar dados
        await carregarTodosAgendamentos();
        
        // RECONSTRUIR TABELA DO ZERO
        const tbody = document.getElementById('tabelaProximosAgendamentos');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2rem;">Atualizando...</td></tr>';
            
            // Aguardar um frame
            await new Promise(resolve => requestAnimationFrame(resolve));
            
            // Renderizar novamente
            await renderizarProximosAgendamentos();
        }
        
        // Atualizar stats
        await calcularEstatisticas().then(stats => {
            if (stats) {
                document.getElementById('statAgendamentosHoje').textContent = stats.agendamentosHoje || 0;
                document.getElementById('statFaturamento').textContent = formatarValor(stats.faturamentoHoje || 0);
                document.getElementById('statTotal').textContent = stats.totalAgendamentos || 0;
            }
        });
        
        console.log('✅ Atualização completa!');
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

// Função para mostrar mensagens (toast)
function mostrarMensagem(mensagem, tipo = 'success') {
    const notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        background: ${tipo === 'success' ? '#10b981' : '#ef4444'};
        color: white;
        border-radius: 0.75rem;
        box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        z-index: 9999;
        font-weight: 600;
        animation: slideIn 0.3s ease-out;
    `;
    notif.textContent = mensagem;
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// ===== SERVIÇOS =====

async function renderizarServicos() {
    const tbody = document.getElementById('tabelaServicos');
    
    try {
        await carregarTodosServicos();

        if (SERVICOS_CACHE.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem;">Nenhum serviço encontrado</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        
        SERVICOS_CACHE.forEach(srv => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${srv.nome}</td>
                <td>${srv.categoria}</td>
                <td>${formatarValor(srv.preco)}</td>
                <td>${srv.duracao} min</td>
                <td><span class="badge badge-${srv.ativo ? 'confirmado' : 'cancelado'}">${srv.ativo ? 'Ativo' : 'Inativo'}</span></td>
                <td>
                    <button class="btn-icon btn-icon-blue" onclick="editarServico('${srv.id}')" title="Editar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="btn-icon btn-icon-red" onclick="deletarServicoPrompt('${srv.id}')" title="Deletar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (error) {
        console.error('Erro ao renderizar serviços:', error);
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #ef4444;">Erro ao carregar</td></tr>';
    }
}

// ===== SERVIÇOS - CRUD =====

function previewImagemUpload(input) {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const preview = document.getElementById('previewImagem');
            preview.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
            
            // Salvar base64 no campo hidden
            document.getElementById('servicoImagem').value = e.target.result;
        };
        
        reader.readAsDataURL(input.files[0]);
    }
}

function abrirModalNovoServico() {
    document.getElementById('modalServicoTitulo').textContent = 'Novo Serviço';
    document.getElementById('formServico').reset();
    document.getElementById('servicoId').value = '';
    
    // Resetar preview
    document.getElementById('previewImagem').innerHTML = `
        <div id="previewContent" style="text-align: center; color: #64748b;">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 48px; height: 48px; margin: 0 auto 0.5rem;">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
            <p style="margin: 0;">Clique para adicionar imagem</p>
            <small style="color: #94a3b8;">ou cole uma URL abaixo</small>
        </div>
    `;
    
    document.getElementById('modalServico').classList.add('active');
}

async function editarServico(id) {
    const servico = SERVICOS_CACHE.find(s => s.id === id);
    if (!servico) return;
    
    document.getElementById('modalServicoTitulo').textContent = 'Editar Serviço';
    document.getElementById('servicoId').value = servico.id;
    document.getElementById('servicoNome').value = servico.nome;
    document.getElementById('servicoCategoria').value = servico.categoria;
    document.getElementById('servicoDescricao').value = servico.descricao || '';
    document.getElementById('servicoPreco').value = servico.preco;
    document.getElementById('servicoDuracao').value = servico.duracao;
    document.getElementById('servicoImagem').value = servico.imagem || '';
    document.getElementById('servicoAtivo').checked = servico.ativo;
    
    // Preview da imagem existente
    if (servico.imagem) {
        document.getElementById('previewImagem').innerHTML = `<img src="${servico.imagem}" style="width: 100%; height: 100%; object-fit: cover;">`;
    }
    
    document.getElementById('modalServico').classList.add('active');
}

async function salvarServico(event) {
    event.preventDefault();
    
    const id = document.getElementById('servicoId').value;
    const imagem = document.getElementById('servicoImagem').value || 'https://images.unsplash.com/photo-1622287162716-f311baa1a2b8?w=400';
    
    const dados = {
        nome: document.getElementById('servicoNome').value,
        categoria: document.getElementById('servicoCategoria').value,
        descricao: document.getElementById('servicoDescricao').value,
        preco: parseFloat(document.getElementById('servicoPreco').value),
        duracao: parseInt(document.getElementById('servicoDuracao').value),
        imagem: imagem,
        ativo: document.getElementById('servicoAtivo').checked
    };
    
    let result;
    if (id) {
        // Editar
        result = await atualizarServico(id, dados);
    } else {
        // Criar
        result = await adicionarServico(dados);
    }
    
    if (result.success) {
        mostrarMensagem(id ? '✅ Serviço atualizado!' : '✅ Serviço criado!', 'success');
        fecharModalServico();
        await renderizarServicos();
    } else {
        mostrarMensagem('❌ Erro: ' + result.error, 'error');
    }
}

async function deletarServicoPrompt(id) {
    if (!confirm('Tem certeza que deseja deletar este serviço?')) return;
    
    const result = await deletarServico(id);
    if (result.success) {
        mostrarMensagem('Serviço deletado!', 'success');
        await renderizarServicos();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

function fecharModalServico() {
    document.getElementById('modalServico').classList.remove('active');
}

// Função para preview de imagem
function previewImagemUpload(input) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById('previewImagem');
            preview.innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
            
            // Salvar base64 no campo hidden
            document.getElementById('servicoImagem').value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// ===== PROFISSIONAIS =====

async function renderizarProfissionais() {
    const tbody = document.getElementById('tabelaProfissionais');
    
    try {
        await carregarTodosProfissionais();

        if (PROFISSIONAIS_CACHE.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem;">Nenhum profissional encontrado</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        
        PROFISSIONAIS_CACHE.forEach(prof => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${prof.nome}</td>
                <td>${prof.especialidades ? prof.especialidades.join(', ') : '-'}</td>
                <td>⭐ ${prof.avaliacao} (${prof.totalAvaliacoes})</td>
                <td><span class="badge badge-${prof.ativo ? 'confirmado' : 'cancelado'}">${prof.ativo ? 'Ativo' : 'Inativo'}</span></td>
                <td>
                    <button class="btn-icon btn-icon-blue" onclick="editarProfissional('${prof.id}')" title="Editar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="btn-icon btn-icon-red" onclick="deletarProfissionalPrompt('${prof.id}')" title="Deletar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (error) {
        console.error('Erro ao renderizar profissionais:', error);
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem; color: #ef4444;">Erro ao carregar</td></tr>';
    }
}

// ===== PROFISSIONAIS - CRUD =====

function abrirModalNovoProfissional() {
    document.getElementById('modalProfissionalTitulo').textContent = 'Novo Profissional';
    document.getElementById('formProfissional').reset();
    document.getElementById('profissionalId').value = '';
    
    // Limpar preview
    const preview = document.getElementById('previewImagemProfissional');
    if (preview) {
        preview.innerHTML = `
            <div style="text-align: center; color: #64748b;">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 48px; height: 48px; margin: 0 auto 0.5rem;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
                <p style="margin: 0;">Clique para adicionar foto</p>
            </div>
        `;
    }
    
    document.getElementById('modalProfissional').classList.add('active');
}

async function editarProfissional(id) {
    const prof = PROFISSIONAIS_CACHE.find(p => p.id === id);
    if (!prof) return;
    
    document.getElementById('modalProfissionalTitulo').textContent = 'Editar Profissional';
    document.getElementById('profissionalId').value = prof.id;
    document.getElementById('profissionalNome').value = prof.nome;
    document.getElementById('profissionalApelido').value = prof.apelido || '';
    
    // Especialidades
    ['corte', 'barba', 'combo', 'tratamento', 'estetica'].forEach(esp => {
        const checkbox = document.getElementById(`esp_${esp}`);
        if (checkbox) {
            checkbox.checked = prof.especialidades && prof.especialidades.includes(esp);
        }
    });
    
    // Horários
    const dias = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
    dias.forEach(dia => {
        const horario = prof.horarioTrabalho && prof.horarioTrabalho[dia];
        if (horario && horario.ativo) {
            document.getElementById(`${dia}_ativo`).checked = true;
            document.getElementById(`${dia}_inicio`).value = horario.inicio || '';
            document.getElementById(`${dia}_fim`).value = horario.fim || '';
        }
    });
    
    // Intervalo
    if (prof.intervalo) {
        document.getElementById('intervalo_inicio').value = prof.intervalo.inicio || '';
        document.getElementById('intervalo_fim').value = prof.intervalo.fim || '';
    }
    
    // Foto
    if (prof.foto) {
        document.getElementById('profissionalFoto').value = prof.foto;
        document.getElementById('previewImagemProfissional').innerHTML = 
            `<img src="${prof.foto}" style="width: 100%; height: 100%; object-fit: cover;">`;
    }
    
    document.getElementById('profissionalAtivo').checked = prof.ativo;
    document.getElementById('modalProfissional').classList.add('active');
}

async function salvarProfissional(event) {
    event.preventDefault();
    
    const id = document.getElementById('profissionalId').value;
    
    // Coletar especialidades
    const especialidades = [];
    ['corte', 'barba', 'combo', 'tratamento', 'estetica'].forEach(esp => {
        if (document.getElementById(`esp_${esp}`)?.checked) {
            especialidades.push(esp);
        }
    });
    
    // Coletar horários
    const horarioTrabalho = {};
    const dias = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
    dias.forEach(dia => {
        const ativo = document.getElementById(`${dia}_ativo`)?.checked;
        if (ativo) {
            horarioTrabalho[dia] = {
                ativo: true,
                inicio: document.getElementById(`${dia}_inicio`).value,
                fim: document.getElementById(`${dia}_fim`).value
            };
        } else {
            horarioTrabalho[dia] = { ativo: false };
        }
    });
    
    const dados = {
        nome: document.getElementById('profissionalNome').value,
        apelido: document.getElementById('profissionalApelido').value,
        especialidades: especialidades,
        foto: document.getElementById('profissionalFoto').value || 'https://ui-avatars.com/api/?name=' + encodeURIComponent(document.getElementById('profissionalNome').value),
        horarioTrabalho: horarioTrabalho,
        intervalo: {
            inicio: document.getElementById('intervalo_inicio').value,
            fim: document.getElementById('intervalo_fim').value
        },
        ativo: document.getElementById('profissionalAtivo').checked
    };
    
    // Manter avaliação existente ou criar nova
    if (!id) {
        dados.avaliacao = 5.0;
        dados.totalAvaliacoes = 0;
    }
    
    let result;
    if (id) {
        result = await atualizarProfissional(id, dados);
    } else {
        result = await adicionarProfissional(dados);
    }
    
    if (result.success) {
        mostrarMensagem(id ? 'Profissional atualizado!' : 'Profissional criado!', 'success');
        fecharModalProfissional();
        await renderizarProfissionais();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

async function deletarProfissionalPrompt(id) {
    if (!confirm('Tem certeza que deseja deletar este profissional?')) return;
    
    const result = await deletarProfissional(id);
    if (result.success) {
        mostrarMensagem('Profissional deletado!', 'success');
        await renderizarProfissionais();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

function fecharModalProfissional() {
    document.getElementById('modalProfissional').classList.remove('active');
}

function previewImagemProfissional(input) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewImagemProfissional').innerHTML = 
                `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
            document.getElementById('profissionalFoto').value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// ===== PROFISSIONAIS - CRUD =====

function abrirModalNovoProfissional() {
    document.getElementById('modalProfissionalTitulo').textContent = 'Novo Profissional';
    document.getElementById('formProfissional').reset();
    document.getElementById('profissionalId').value = '';
    
    // Limpar foto
    document.getElementById('previewFotoProfissional').innerHTML = `
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 48px; height: 48px; color: #cbd5e1;">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
        </svg>
    `;
    
    // Desmarcar especialidades
    document.querySelectorAll('.especialidade-check').forEach(cb => cb.checked = false);
    
    document.getElementById('modalProfissional').classList.add('active');
}

async function editarProfissional(id) {
    const prof = PROFISSIONAIS_CACHE.find(p => p.id === id);
    if (!prof) return;
    
    document.getElementById('modalProfissionalTitulo').textContent = 'Editar Profissional';
    document.getElementById('profissionalId').value = prof.id;
    document.getElementById('profissionalNome').value = prof.nome;
    document.getElementById('profissionalApelido').value = prof.apelido || prof.nome;
    document.getElementById('profissionalAtivo').checked = prof.ativo;
    
    // Foto
    if (prof.foto) {
        document.getElementById('previewFotoProfissional').innerHTML = `<img src="${prof.foto}" style="width: 100%; height: 100%; object-fit: cover;">`;
        document.getElementById('profissionalFoto').value = prof.foto;
    }
    
    // Especialidades
    document.querySelectorAll('.especialidade-check').forEach(cb => {
        cb.checked = prof.especialidades && prof.especialidades.includes(cb.value);
    });
    
    // Horários
    if (prof.horarioTrabalho) {
        const dias = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
        const nomeDias = ['segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo'];
        
        dias.forEach((dia, i) => {
            const horario = prof.horarioTrabalho[nomeDias[i]];
            if (horario) {
                document.getElementById(`${dia}_ativo`).checked = horario.ativo || false;
                document.getElementById(`${dia}_inicio`).value = horario.inicio || '09:00';
                document.getElementById(`${dia}_fim`).value = horario.fim || '18:00';
            }
        });
    }
    
    // Intervalo
    if (prof.intervalo) {
        document.getElementById('intervalo_ativo').checked = true;
        document.getElementById('intervalo_inicio').value = prof.intervalo.inicio || '12:00';
        document.getElementById('intervalo_fim').value = prof.intervalo.fim || '13:00';
    }
    
    document.getElementById('modalProfissional').classList.add('active');
}

async function salvarProfissional(event) {
    event.preventDefault();
    
    const id = document.getElementById('profissionalId').value;
    
    // Coletar especialidades
    const especialidades = [];
    document.querySelectorAll('.especialidade-check:checked').forEach(cb => {
        especialidades.push(cb.value);
    });
    
    if (especialidades.length === 0) {
        alert('Selecione pelo menos uma especialidade!');
        return;
    }
    
    // Coletar horários
    const horarioTrabalho = {
        segunda: {
            ativo: document.getElementById('seg_ativo').checked,
            inicio: document.getElementById('seg_inicio').value,
            fim: document.getElementById('seg_fim').value
        },
        terca: {
            ativo: document.getElementById('ter_ativo').checked,
            inicio: document.getElementById('ter_inicio').value,
            fim: document.getElementById('ter_fim').value
        },
        quarta: {
            ativo: document.getElementById('qua_ativo').checked,
            inicio: document.getElementById('qua_inicio').value,
            fim: document.getElementById('qua_fim').value
        },
        quinta: {
            ativo: document.getElementById('qui_ativo').checked,
            inicio: document.getElementById('qui_inicio').value,
            fim: document.getElementById('qui_fim').value
        },
        sexta: {
            ativo: document.getElementById('sex_ativo').checked,
            inicio: document.getElementById('sex_inicio').value,
            fim: document.getElementById('sex_fim').value
        },
        sabado: {
            ativo: document.getElementById('sab_ativo').checked,
            inicio: document.getElementById('sab_inicio').value,
            fim: document.getElementById('sab_fim').value
        },
        domingo: {
            ativo: document.getElementById('dom_ativo').checked,
            inicio: document.getElementById('dom_inicio').value,
            fim: document.getElementById('dom_fim').value
        }
    };
    
    // Intervalo
    let intervalo = null;
    if (document.getElementById('intervalo_ativo').checked) {
        intervalo = {
            inicio: document.getElementById('intervalo_inicio').value,
            fim: document.getElementById('intervalo_fim').value
        };
    }
    
    const dados = {
        nome: document.getElementById('profissionalNome').value,
        apelido: document.getElementById('profissionalApelido').value,
        foto: document.getElementById('profissionalFoto').value || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
        especialidades: especialidades,
        horarioTrabalho: horarioTrabalho,
        intervalo: intervalo,
        ativo: document.getElementById('profissionalAtivo').checked,
        avaliacao: 5.0,
        totalAvaliacoes: 0
    };
    
    let result;
    if (id) {
        result = await atualizarProfissional(id, dados);
    } else {
        result = await adicionarProfissional(dados);
    }
    
    if (result.success) {
        mostrarMensagem(id ? 'Profissional atualizado!' : 'Profissional criado!', 'success');
        fecharModalProfissional();
        await renderizarProfissionais();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

async function deletarProfissionalPrompt(id) {
    if (!confirm('Tem certeza que deseja deletar este profissional?')) return;
    
    const result = await deletarProfissional(id);
    if (result.success) {
        mostrarMensagem('Profissional deletado!', 'success');
        await renderizarProfissionais();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

function fecharModalProfissional() {
    document.getElementById('modalProfissional').classList.remove('active');
}

function previewFotoProfissionalUpload(input) {
    const file = input.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewFotoProfissional').innerHTML = `<img src="${e.target.result}" style="width: 100%; height: 100%; object-fit: cover;">`;
            document.getElementById('profissionalFoto').value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// Habilitar/desabilitar campos de horário conforme checkbox
document.addEventListener('DOMContentLoaded', () => {
    const dias = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
    dias.forEach(dia => {
        const checkbox = document.getElementById(`${dia}_ativo`);
        if (checkbox) {
            checkbox.addEventListener('change', (e) => {
                document.getElementById(`${dia}_inicio`).disabled = !e.target.checked;
                document.getElementById(`${dia}_fim`).disabled = !e.target.checked;
            });
        }
    });
    
    const intervaloCheckbox = document.getElementById('intervalo_ativo');
    if (intervaloCheckbox) {
        intervaloCheckbox.addEventListener('change', (e) => {
            document.getElementById('intervalo_inicio').disabled = !e.target.checked;
            document.getElementById('intervalo_fim').disabled = !e.target.checked;
        });
    }
});

// ===== PRODUTOS - CRUD =====

async function renderizarProdutos() {
    const tbody = document.getElementById('tabelaProdutos');
    
    try {
        await carregarTodosProdutos();

        if (PRODUTOS_CACHE.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">Nenhum produto encontrado</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        
        PRODUTOS_CACHE.forEach(prod => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${prod.nome}</td>
                <td>${prod.categoria}</td>
                <td>${prod.marca}</td>
                <td>${formatarValor(prod.preco)}</td>
                <td>${prod.estoque}</td>
                <td><span class="badge badge-${prod.disponivel ? 'confirmado' : 'cancelado'}">${prod.disponivel ? 'Disponível' : 'Indisponível'}</span></td>
                <td>
                    <button class="btn-icon btn-icon-blue" onclick="editarProduto('${prod.id}')" title="Editar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path>
                        </svg>
                    </button>
                    <button class="btn-icon btn-icon-red" onclick="deletarProdutoPrompt('${prod.id}')" title="Deletar">
                        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                        </svg>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
        
    } catch (error) {
        console.error('Erro ao renderizar produtos:', error);
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem; color: #ef4444;">Erro ao carregar</td></tr>';
    }
}

function abrirModalNovoProduto() {
    document.getElementById('modalProdutoTitulo').textContent = 'Novo Produto';
    document.getElementById('formProduto').reset();
    document.getElementById('produtoId').value = '';
    
    // Limpar preview
    document.getElementById('previewImagemProduto').style.display = 'none';
    document.getElementById('placeholderImagemProduto').style.display = 'block';
    
    document.getElementById('modalProduto').classList.add('active');
}

async function editarProduto(id) {
    const prod = PRODUTOS_CACHE.find(p => p.id === id);
    if (!prod) return;
    
    document.getElementById('modalProdutoTitulo').textContent = 'Editar Produto';
    document.getElementById('produtoId').value = prod.id;
    document.getElementById('produtoNome').value = prod.nome;
    document.getElementById('produtoMarca').value = prod.marca;
    document.getElementById('produtoCategoria').value = prod.categoria;
    document.getElementById('produtoDescricao').value = prod.descricao || '';
    document.getElementById('produtoPreco').value = prod.preco;
    document.getElementById('produtoEstoque').value = prod.estoque;
    document.getElementById('produtoImagem').value = prod.imagem || '';
    document.getElementById('produtoDisponivel').checked = prod.disponivel;
    
    // Preview da imagem
    if (prod.imagem) {
        document.getElementById('previewImagemProduto').src = prod.imagem;
        document.getElementById('previewImagemProduto').style.display = 'block';
        document.getElementById('placeholderImagemProduto').style.display = 'none';
    }
    
    document.getElementById('modalProduto').classList.add('active');
}

async function salvarProduto(event) {
    event.preventDefault();
    
    const id = document.getElementById('produtoId').value;
    const dados = {
        nome: document.getElementById('produtoNome').value,
        marca: document.getElementById('produtoMarca').value,
        categoria: document.getElementById('produtoCategoria').value,
        descricao: document.getElementById('produtoDescricao').value,
        preco: parseFloat(document.getElementById('produtoPreco').value),
        estoque: parseInt(document.getElementById('produtoEstoque').value),
        imagem: document.getElementById('produtoImagem').value || 'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=400',
        disponivel: document.getElementById('produtoDisponivel').checked
    };
    
    let result;
    if (id) {
        // Editar
        result = await atualizarProduto(id, dados);
    } else {
        // Criar
        result = await adicionarProduto(dados);
    }
    
    if (result.success) {
        mostrarMensagem(id ? 'Produto atualizado!' : 'Produto criado!', 'success');
        fecharModalProduto();
        await renderizarProdutos();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

async function deletarProdutoPrompt(id) {
    if (!confirm('Tem certeza que deseja deletar este produto?')) return;
    
    const result = await deletarProduto(id);
    if (result.success) {
        mostrarMensagem('Produto deletado!', 'success');
        await renderizarProdutos();
    } else {
        mostrarMensagem('Erro: ' + result.error, 'error');
    }
}

function fecharModalProduto() {
    document.getElementById('modalProduto').classList.remove('active');
}

function handleImagemProdutoUpload(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('previewImagemProduto').src = e.target.result;
            document.getElementById('previewImagemProduto').style.display = 'block';
            document.getElementById('placeholderImagemProduto').style.display = 'none';
            document.getElementById('produtoImagem').value = e.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// ===== INICIALIZAÇÃO =====

// Adaptar sidebar em desktop
if (window.innerWidth > 1024) {
    document.getElementById('sidebar').style.transform = 'translateX(0)';
}

// Inicializar dashboard quando estiver pronto
auth.onAuthStateChanged(async (user) => {
    if (user) {
        console.log('✅ Admin autenticado:', user.email || user.uid);
        
        // AGUARDAR inicialização terminar
        const checkInit = setInterval(async () => {
            if (SERVICOS_CACHE.length > 0 && PROFISSIONAIS_CACHE.length > 0) {
                clearInterval(checkInit);
                console.log('🔄 Carregando dashboard...');
                await carregarDashboard();
                console.log('✅ Dashboard carregado!');
            }
        }, 500);
        
        // Timeout de segurança (10s)
        setTimeout(() => clearInterval(checkInit), 10000);
    } else {
        console.log('⚠️ Nenhum usuário logado');
    }
});

console.log('✅ app-admin.js carregado!');