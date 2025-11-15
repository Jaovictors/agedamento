// ============================================
// BARBERFLOW ADMIN - CONEXÃO COM FIREBASE
// Funções para o painel administrativo
// ============================================

console.log('🔥 Conectando painel admin ao Firebase...');

// ===== VARIÁVEIS GLOBAIS =====
let SERVICOS_CACHE = [];
let PRODUTOS_CACHE = [];
let PROFISSIONAIS_CACHE = [];
let AGENDAMENTOS_CACHE = [];
let CONFIGURACOES_CACHE = null;

// ===== AUTENTICAÇÃO ADMIN =====

/**
 * Verificar se está logado como admin
 */
function isAdmin() {
    // Por enquanto, qualquer usuário logado é considerado admin
    // Você pode implementar verificação de email específico depois
    return auth.currentUser !== null;
}

/**
 * Fazer login do admin
 */
async function loginAdmin(email, senha) {
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, senha);
        console.log('✅ Login admin realizado:', userCredential.user.email);
        return { success: true, user: userCredential.user };
    } catch (error) {
        console.error('❌ Erro no login:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Fazer logout
 */
async function logoutAdmin() {
    try {
        await auth.signOut();
        console.log('✅ Logout realizado');
        window.location.reload();
    } catch (error) {
        console.error('❌ Erro no logout:', error);
    }
}

// ===== FUNÇÕES DE CARREGAMENTO =====

/**
 * Carregar TODOS os serviços (incluindo inativos)
 */
async function carregarTodosServicos() {
    try {
        const snapshot = await db.collection('servicos')
            .orderBy('categoria')
            .orderBy('nome')
            .get();

        SERVICOS_CACHE = [];
        snapshot.forEach(doc => {
            SERVICOS_CACHE.push({ id: doc.id, ...doc.data() });
        });

        console.log(`✅ ${SERVICOS_CACHE.length} serviços carregados (admin)`);
        return SERVICOS_CACHE;
    } catch (error) {
        console.error('❌ Erro ao carregar serviços:', error);
        return [];
    }
}

/**
 * Carregar TODOS os produtos
 */
async function carregarTodosProdutos() {
    try {
        const snapshot = await db.collection('produtos')
            .orderBy('categoria')
            .orderBy('nome')
            .get();

        PRODUTOS_CACHE = [];
        snapshot.forEach(doc => {
            PRODUTOS_CACHE.push({ id: doc.id, ...doc.data() });
        });

        console.log(`✅ ${PRODUTOS_CACHE.length} produtos carregados (admin)`);
        return PRODUTOS_CACHE;
    } catch (error) {
        console.error('❌ Erro ao carregar produtos:', error);
        return [];
    }
}

/**
 * Carregar TODOS os profissionais
 */
async function carregarTodosProfissionais() {
    try {
        const snapshot = await db.collection('profissionais')
            .orderBy('nome')
            .get();

        PROFISSIONAIS_CACHE = [];
        snapshot.forEach(doc => {
            PROFISSIONAIS_CACHE.push({ id: doc.id, ...doc.data() });
        });

        console.log(`✅ ${PROFISSIONAIS_CACHE.length} profissionais carregados (admin)`);
        return PROFISSIONAIS_CACHE;
    } catch (error) {
        console.error('❌ Erro ao carregar profissionais:', error);
        return [];
    }
}

/**
 * Carregar TODOS os agendamentos
 */
async function carregarTodosAgendamentos(limite = 100) {
    try {
        console.log('🔍 Carregando agendamentos...');
        
        const snapshot = await db.collection('agendamentos')
            .limit(limite)
            .get();

        AGENDAMENTOS_CACHE = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            AGENDAMENTOS_CACHE.push({
                id: doc.id,
                ...data,
                dataHoraInicio: data.dataHoraInicio?.toDate(),
                dataHoraFim: data.dataHoraFim?.toDate(),
                criadoEm: data.criadoEm?.toDate()
            });
        });
        
        // Ordenar em memória por data e horário
        AGENDAMENTOS_CACHE.sort((a, b) => {
            if (a.data !== b.data) {
                return b.data.localeCompare(a.data); // Mais recente primeiro
            }
            return b.horario.localeCompare(a.horario);
        });

        console.log(`✅ ${AGENDAMENTOS_CACHE.length} agendamentos carregados (admin)`);
        return AGENDAMENTOS_CACHE;
    } catch (error) {
        console.error('❌ Erro ao carregar agendamentos:', error);
        console.error('Detalhes:', error.message);
        return [];
    }
}

/**
 * Carregar agendamentos de uma data específica
 */
async function carregarAgendamentosPorData(data) {
    try {
        const snapshot = await db.collection('agendamentos')
            .where('data', '==', data)
            .get();

        const agendamentos = [];
        snapshot.forEach(doc => {
            const data = doc.data();
            agendamentos.push({
                id: doc.id,
                ...data,
                dataHoraInicio: data.dataHoraInicio?.toDate(),
                dataHoraFim: data.dataHoraFim?.toDate()
            });
        });
        
        // Ordenar por horário em memória
        agendamentos.sort((a, b) => a.horario.localeCompare(b.horario));

        return agendamentos;
    } catch (error) {
        console.error('❌ Erro ao carregar agendamentos por data:', error);
        return [];
    }
}

/**
 * Carregar configurações
 */
async function carregarConfiguracoes() {
    try {
        const doc = await db.collection('configuracoes').doc('config_principal').get();
        
        if (doc.exists) {
            CONFIGURACOES_CACHE = { id: doc.id, ...doc.data() };
            console.log('✅ Configurações carregadas (admin)');
            return CONFIGURACOES_CACHE;
        }
        return null;
    } catch (error) {
        console.error('❌ Erro ao carregar configurações:', error);
        return null;
    }
}

// ===== FUNÇÕES CRUD - SERVIÇOS =====

/**
 * Adicionar novo serviço
 */
async function adicionarServico(servico) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        const novoServico = {
            ...servico,
            ativo: servico.ativo !== false,
            criadoEm: timestamp,
            atualizadoEm: timestamp
        };

        const docRef = await db.collection('servicos').add(novoServico);
        
        console.log('✅ Serviço adicionado:', docRef.id);
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error('❌ Erro ao adicionar serviço:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Atualizar serviço existente
 */
async function atualizarServico(id, dados) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('servicos').doc(id).update({
            ...dados,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Serviço atualizado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao atualizar serviço:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Deletar serviço
 */
async function deletarServico(id) {
    try {
        await db.collection('servicos').doc(id).delete();
        console.log('✅ Serviço deletado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao deletar serviço:', error);
        return { success: false, error: error.message };
    }
}

// ===== FUNÇÕES CRUD - PROFISSIONAIS =====

/**
 * Adicionar novo profissional
 */
async function adicionarProfissional(profissional) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        const novoProfissional = {
            ...profissional,
            ativo: profissional.ativo !== false,
            avaliacao: profissional.avaliacao || 5.0,
            totalAvaliacoes: profissional.totalAvaliacoes || 0,
            criadoEm: timestamp,
            atualizadoEm: timestamp
        };

        const docRef = await db.collection('profissionais').add(novoProfissional);
        
        console.log('✅ Profissional adicionado:', docRef.id);
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error('❌ Erro ao adicionar profissional:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Atualizar profissional
 */
async function atualizarProfissional(id, dados) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('profissionais').doc(id).update({
            ...dados,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Profissional atualizado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao atualizar profissional:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Deletar profissional
 */
async function deletarProfissional(id) {
    try {
        await db.collection('profissionais').doc(id).delete();
        console.log('✅ Profissional deletado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao deletar profissional:', error);
        return { success: false, error: error.message };
    }
}

// ===== FUNÇÕES CRUD - PRODUTOS =====

/**
 * Adicionar novo produto
 */
async function adicionarProduto(produto) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        const novoProduto = {
            ...produto,
            disponivel: produto.disponivel !== false,
            estoque: produto.estoque || 0,
            criadoEm: timestamp,
            atualizadoEm: timestamp
        };

        const docRef = await db.collection('produtos').add(novoProduto);
        
        console.log('✅ Produto adicionado:', docRef.id);
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error('❌ Erro ao adicionar produto:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Atualizar produto
 */
async function atualizarProduto(id, dados) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('produtos').doc(id).update({
            ...dados,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Produto atualizado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao atualizar produto:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Deletar produto
 */
async function deletarProduto(id) {
    try {
        await db.collection('produtos').doc(id).delete();
        console.log('✅ Produto deletado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao deletar produto:', error);
        return { success: false, error: error.message };
    }
}

// ===== FUNÇÕES - AGENDAMENTOS =====

/**
 * Atualizar status do agendamento
 */
async function atualizarStatusAgendamento(id, novoStatus) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('agendamentos').doc(id).update({
            status: novoStatus,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Status atualizado:', id, novoStatus);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao atualizar status:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Cancelar agendamento
 */
async function cancelarAgendamentoAdmin(id, motivo = '') {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('agendamentos').doc(id).update({
            status: 'cancelado',
            motivoCancelamento: motivo,
            canceladoEm: timestamp,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Agendamento cancelado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao cancelar:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Concluir agendamento
 */
async function concluirAgendamento(id) {
    return await atualizarStatusAgendamento(id, 'concluido');
}

/**
 * Confirmar agendamento
 */
async function confirmarAgendamento(id) {
    return await atualizarStatusAgendamento(id, 'confirmado');
}

/**
 * Deletar agendamento
 */
async function deletarAgendamento(id) {
    try {
        await db.collection('agendamentos').doc(id).delete();
        console.log('✅ Agendamento deletado:', id);
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao deletar agendamento:', error);
        return { success: false, error: error.message };
    }
}

// ===== FUNÇÕES - CONFIGURAÇÕES =====

/**
 * Atualizar configurações
 */
async function atualizarConfiguracoes(dados) {
    try {
        const timestamp = firebase.firestore.FieldValue.serverTimestamp();
        
        await db.collection('configuracoes').doc('config_principal').update({
            ...dados,
            atualizadoEm: timestamp
        });
        
        console.log('✅ Configurações atualizadas');
        return { success: true };
    } catch (error) {
        console.error('❌ Erro ao atualizar configurações:', error);
        return { success: false, error: error.message };
    }
}

// ===== ESTATÍSTICAS =====

/**
 * Calcular estatísticas do dashboard
 */
async function calcularEstatisticas() {
    try {
        // Recarregar agendamentos para garantir dados atualizados
        await carregarTodosAgendamentos();
        
        console.log(`📊 Total de agendamentos no banco: ${AGENDAMENTOS_CACHE.length}`);
        
        // Contar por status
        const pendentes = AGENDAMENTOS_CACHE.filter(a => a.status === 'pendente').length;
        const confirmados = AGENDAMENTOS_CACHE.filter(a => a.status === 'confirmado').length;
        const concluidos = AGENDAMENTOS_CACHE.filter(a => a.status === 'concluido').length;
        const cancelados = AGENDAMENTOS_CACHE.filter(a => a.status === 'cancelado').length;
        
        console.log(`📈 Status: ${pendentes} pendentes | ${confirmados} confirmados | ${concluidos} concluídos | ${cancelados} cancelados`);
        
        // Calcular faturamento de confirmados e concluídos
        const faturamentoTotal = AGENDAMENTOS_CACHE
            .filter(a => a.status === 'confirmado' || a.status === 'concluido')
            .reduce((total, a) => {
                const valor = parseFloat(a.servicoPreco) || 0;
                return total + valor;
            }, 0);
        
        console.log(`💰 Faturamento total: R$ ${faturamentoTotal}`);
        
        const result = {
            agendamentosHoje: pendentes + confirmados, // Só ativos
            agendamentosConfirmados: confirmados + concluidos,
            faturamentoHoje: faturamentoTotal,
            totalAgendamentos: AGENDAMENTOS_CACHE.length
        };
        
        console.log('📈 Estatísticas calculadas:', result);
        return result;
    } catch (error) {
        console.error('❌ Erro ao calcular estatísticas:', error);
        return {
            agendamentosHoje: 0,
            agendamentosConfirmados: 0,
            faturamentoHoje: 0,
            totalAgendamentos: 0
        };
    }
}

// ===== FUNÇÕES AUXILIARES =====

/**
 * Formatar data
 */
function formatarData(data) {
    if (!data) return '-';
    if (typeof data === 'string') {
        data = new Date(data + 'T12:00:00');
    }
    return data.toLocaleDateString('pt-BR');
}

/**
 * Formatar data e hora
 */
function formatarDataHora(data) {
    if (!data) return '-';
    if (!(data instanceof Date)) {
        data = new Date(data);
    }
    return data.toLocaleString('pt-BR');
}

/**
 * Formatar valor
 */
function formatarValor(valor) {
    if (!valor) return 'R$ 0,00';
    return valor.toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

// ===== INICIALIZAÇÃO =====

/**
 * Inicializar painel admin
 */
async function inicializarPainelAdmin() {
    console.log('🚀 Inicializando painel admin...');
    
    try {
        // Verificar se está logado
        if (!auth.currentUser) {
            console.warn('⚠️ Usuário não está logado');
            // Redirecionar para página de login (se tiver)
            return false;
        }

        // Carregar dados em paralelo
        await Promise.all([
            carregarTodosServicos(),
            carregarTodosProfissionais(),
            carregarTodosProdutos(),
            carregarTodosAgendamentos(),
            carregarConfiguracoes()
        ]);

        console.log('✅ Painel admin inicializado!');
        console.log(`📊 ${SERVICOS_CACHE.length} serviços | ${PROFISSIONAIS_CACHE.length} profissionais | ${PRODUTOS_CACHE.length} produtos | ${AGENDAMENTOS_CACHE.length} agendamentos`);
        
        return true;
    } catch (error) {
        console.error('❌ Erro ao inicializar painel admin:', error);
        return false;
    }
}

// Observar mudanças de autenticação
auth.onAuthStateChanged((user) => {
    if (user) {
        console.log('👤 Admin logado:', user.email || user.uid);
        // Inicializar automaticamente quando logar
        inicializarPainelAdmin();
        
        // ATIVAR ALERTAS EM TEMPO REAL
        ativarAlertasTempoReal();
        
        // ATIVAR AUTO-REFRESH DO DASHBOARD
        ativarAutoRefreshDashboard();
    } else {
        console.log('👤 Admin não está logado');
    }
});

/**
 * Auto-refresh do dashboard a cada 3 segundos
 * Usa listener do Firebase que só consome quando há mudanças reais
 */
let unsubscribeAutoRefresh = null;

function ativarAutoRefreshDashboard() {
    console.log('🔄 Auto-refresh ativado (3s)');
    
    // Usar onSnapshot que só notifica quando há mudanças
    unsubscribeAutoRefresh = db.collection('agendamentos')
        .onSnapshot((snapshot) => {
            if (!snapshot.metadata.fromCache) {
                console.log('🔄 Mudança detectada, atualizando...');
                
                // Atualizar cache local
                AGENDAMENTOS_CACHE = [];
                snapshot.forEach(doc => {
                    const data = doc.data();
                    AGENDAMENTOS_CACHE.push({
                        id: doc.id,
                        ...data
                    });
                });
                
                console.log(`✅ Cache atualizado: ${AGENDAMENTOS_CACHE.length} agendamentos`);
                
                // Renderizar dashboard (só visual, sem consultar banco)
                renderizarDashboardLocal();
            }
        }, (error) => {
            console.error('❌ Erro no auto-refresh:', error);
        });
}

/**
 * Renderizar dashboard usando cache local (SEM consultar Firebase)
 */
async function renderizarDashboardLocal() {
    try {
        // Calcular stats do cache local
        const pendentes = AGENDAMENTOS_CACHE.filter(a => a.status === 'pendente').length;
        const confirmados = AGENDAMENTOS_CACHE.filter(a => a.status === 'confirmado').length;
        const concluidos = AGENDAMENTOS_CACHE.filter(a => a.status === 'concluido').length;
        
        const faturamento = AGENDAMENTOS_CACHE
            .filter(a => a.status === 'confirmado' || a.status === 'concluido')
            .reduce((total, a) => total + (parseFloat(a.servicoPreco) || 0), 0);
        
        // Atualizar cards
        document.getElementById('statAgendamentosHoje').textContent = pendentes + confirmados;
        document.getElementById('statFaturamento').textContent = formatarValor(faturamento);
        document.getElementById('statTotal').textContent = AGENDAMENTOS_CACHE.length;
        
        // Atualizar tabela
        const tbody = document.getElementById('tabelaProximosAgendamentos');
        if (!tbody) return;
        
        const agendamentos = AGENDAMENTOS_CACHE
            .filter(a => a.status === 'pendente' || a.status === 'confirmado')
            .sort((a, b) => {
                if (a.data !== b.data) return a.data.localeCompare(b.data);
                return a.horario.localeCompare(b.horario);
            })
            .slice(0, 10);
        
        if (agendamentos.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 2rem;">Nenhum agendamento pendente</td></tr>';
            return;
        }
        
        tbody.innerHTML = '';
        agendamentos.forEach(agd => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${formatarData(agd.data)}</td>
                <td>${agd.horario}</td>
                <td>${agd.clienteNome}</td>
                <td>${agd.servicoNome}</td>
                <td>${agd.profissionalNome}</td>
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
        
        // Flash visual
        tbody.style.background = 'rgba(102, 126, 234, 0.05)';
        setTimeout(() => tbody.style.background = '', 200);
        
    } catch (error) {
        console.error('❌ Erro ao renderizar:', error);
    }
}

/**
 * Ativar alertas de novos agendamentos em tempo real
 */
function ativarAlertasTempoReal() {
    console.log('🔔 Ativando alertas em tempo real...');
    
    // Escutar novos agendamentos
    db.collection('agendamentos')
        .where('status', '==', 'pendente')
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    const agendamento = change.doc.data();
                    
                    // Só notificar se não for do cache inicial
                    if (!snapshot.metadata.fromCache) {
                        console.log('🔔 NOVO AGENDAMENTO!', agendamento);
                        
                        // Mostrar notificação
                        mostrarAlertaNovoAgendamento(agendamento);
                        
                        // Tocar som
                        tocarSomNotificacao();
                    }
                }
            });
        }, (error) => {
            console.error('❌ Erro no listener de agendamentos:', error);
        });
}

/**
 * Mostrar alerta de novo agendamento
 */
function mostrarAlertaNovoAgendamento(agendamento) {
    const notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1.5rem;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-radius: 1rem;
        box-shadow: 0 10px 40px rgba(102, 126, 234, 0.4);
        z-index: 9999;
        min-width: 320px;
        animation: slideInBounce 0.5s ease-out, pulse 2s infinite;
        border: 2px solid rgba(255,255,255,0.3);
    `;
    
    notif.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 0.75rem;">
            <div style="background: rgba(255,255,255,0.2); padding: 0.75rem; border-radius: 0.75rem;">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 24px; height: 24px;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
                </svg>
            </div>
            <div style="flex: 1;">
                <div style="font-weight: 700; font-size: 1.125rem; margin-bottom: 0.25rem;">
                    🎉 Novo Agendamento!
                </div>
                <div style="opacity: 0.95; font-size: 0.875rem;">
                    <strong>${agendamento.clienteNome}</strong><br>
                    ${agendamento.servicoNome} - ${agendamento.data} às ${agendamento.horario}
                </div>
            </div>
        </div>
        <button onclick="pararSomNotificacao(); this.parentElement.remove();" style="
            position: absolute;
            top: 0.5rem;
            right: 0.5rem;
            background: rgba(255,255,255,0.2);
            border: none;
            color: white;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            cursor: pointer;
            font-size: 18px;
            line-height: 1;
        ">×</button>
    `;
    
    document.body.appendChild(notif);
    
    // Iniciar som repetitivo
    iniciarSomRepetitivo();
    
    // Parar som automaticamente após 2 minutos
    setTimeout(() => {
        pararSomNotificacao();
    }, 120000); // 2 minutos
    
    // Remover notificação após 2 minutos
    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => notif.remove(), 300);
    }, 120000);
}

/**
 * Variáveis globais para controle de som
 */
let intervalSom = null;
let audioContextGlobal = null;

/**
 * Tocar som de notificação UMA VEZ
 */
function tocarSomNotificacao() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // Tom mais alto e perceptível
        oscillator.frequency.value = 1000;
        oscillator.type = 'sine';
        
        // Volume mais alto
        gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.2);
        
        // Segundo beep mais agudo
        setTimeout(() => {
            const osc2 = audioContext.createOscillator();
            const gain2 = audioContext.createGain();
            
            osc2.connect(gain2);
            gain2.connect(audioContext.destination);
            
            osc2.frequency.value = 1200;
            osc2.type = 'sine';
            
            gain2.gain.setValueAtTime(0.5, audioContext.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            osc2.start(audioContext.currentTime);
            osc2.stop(audioContext.currentTime + 0.2);
        }, 250);
        
    } catch (error) {
        console.log('🔇 Som não disponível:', error);
    }
}

/**
 * Iniciar som repetitivo a cada 5 segundos
 */
function iniciarSomRepetitivo() {
    console.log('🔊 Iniciando som repetitivo...');
    
    // Tocar imediatamente
    tocarSomNotificacao();
    
    // Repetir a cada 5 segundos
    intervalSom = setInterval(() => {
        tocarSomNotificacao();
        console.log('🔔 Beep!');
    }, 5000);
}

/**
 * Parar som repetitivo
 */
function pararSomNotificacao() {
    if (intervalSom) {
        clearInterval(intervalSom);
        intervalSom = null;
        console.log('🔇 Som parado');
    }
}

console.log('✅ firebase-admin.js carregado!');