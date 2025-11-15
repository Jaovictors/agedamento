// ===== DADOS BARBERFLOW - FIREBASE REAL =====
console.log('🔥 Carregando dados REAIS do Firebase...');

// Cache dos dados REAIS
let SERVICOS_CACHE = [];
let PRODUTOS_CACHE = [];
let PROFISSIONAIS_CACHE = [];
let AGENDAMENTOS_CACHE = [];

// Objeto principal (IGUAL ao data.js, mas com dados reais)
const BARBERFLOW_DATA = {
    // Horários (mantido igual)
    horariosDisponiveis: [
        '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
        '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
        '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
        '17:00', '17:30', '18:00', '18:30', '19:00', '19:30'
    ],
    
    // Arrays REAIS do Firebase
    get servicos() { return SERVICOS_CACHE; },
    get produtos() { return PRODUTOS_CACHE; },
    get profissionais() { return PROFISSIONAIS_CACHE; },
    get agendamentos() { return AGENDAMENTOS_CACHE; }
};

// ===== FUNÇÕES AUXILIARES (IGUAIS AO ORIGINAL) =====

function gerarId(prefixo = 'id') {
    return `${prefixo}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

function getServicosAtivos() {
    return BARBERFLOW_DATA.servicos.filter(s => s.ativo);
}

function getServicoPorId(id) {
    return BARBERFLOW_DATA.servicos.find(s => s.id === id);
}

function getServicosPorCategoria(categoria) {
    return BARBERFLOW_DATA.servicos.filter(s => s.ativo && s.categoria === categoria);
}

function getProdutosDisponiveis() {
    return BARBERFLOW_DATA.produtos.filter(p => p.disponivel && p.estoque > 0);
}

function getProdutoPorId(id) {
    return BARBERFLOW_DATA.produtos.find(p => p.id === id);
}

function getProfissionaisAtivos() {
    return BARBERFLOW_DATA.profissionais.filter(p => p.ativo);
}

function getProfissionalPorId(id) {
    return BARBERFLOW_DATA.profissionais.find(p => p.id === id);
}

function getAgendamentosPorData(data) {
    return BARBERFLOW_DATA.agendamentos.filter(a => a.data === data && a.status !== 'cancelado');
}

function getAgendamentosPorProfissional(profissionalId, data) {
    return BARBERFLOW_DATA.agendamentos.filter(a => 
        a.profissionalId === profissionalId && 
        a.data === data && 
        a.status !== 'cancelado'
    );
}

function adicionarAgendamento(agendamento) {
    BARBERFLOW_DATA.agendamentos.push(agendamento);
    return agendamento;
}

function cancelarAgendamento(id) {
    const agendamento = BARBERFLOW_DATA.agendamentos.find(a => a.id === id);
    if (agendamento) {
        agendamento.status = 'cancelado';
        return true;
    }
    return false;
}

// ===== NOVA FUNÇÃO: CALCULAR HORÁRIOS DISPONÍVEIS - CORRIGIDA =====
function calcularHorariosDisponiveis(data, servicoId, profissionalIdSelecionado = null) {
    console.log('🕐 Calculando horários para:', data);
    
    const diasSemana = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const dataObj = new Date(data + 'T12:00:00');
    const diaSemana = diasSemana[dataObj.getDay()];
    
    console.log('📅 Dia:', diaSemana);
    
    // Filtrar profissionais que trabalham nesse dia
    let profissionaisDisponiveis = PROFISSIONAIS_CACHE.filter(prof => {
        if (!prof.ativo) return false;
        if (!prof.horarioTrabalho || !prof.horarioTrabalho[diaSemana]) return false;
        if (!prof.horarioTrabalho[diaSemana].ativo) return false;
        if (profissionalIdSelecionado && prof.id !== profissionalIdSelecionado) return false;
        return true;
    });
    
    console.log(`👥 ${profissionaisDisponiveis.length} profissionais disponíveis na ${diaSemana}`);
    
    if (profissionaisDisponiveis.length === 0) {
        console.log('❌ Nenhum profissional trabalha neste dia');
        return [];
    }
    
    // ✅ CORREÇÃO 1: HORÁRIOS DINÂMICOS baseado nos profissionais
    // Pegar menor hora de início e maior hora de fim
    const horasInicio = profissionaisDisponiveis.map(p => {
        const hora = p.horarioTrabalho[diaSemana].inicio.split(':')[0];
        return parseInt(hora);
    });
    const horasFim = profissionaisDisponiveis.map(p => {
        const hora = p.horarioTrabalho[diaSemana].fim.split(':')[0];
        return parseInt(hora);
    });
    
    const horaInicio = Math.min(...horasInicio);
    const horaFim = Math.max(...horasFim);
    
    console.log(`⏰ Horários possíveis: ${horaInicio}:00 até ${horaFim}:00`);
    
    // Gerar todos os horários possíveis (a cada 30 min)
    const todosHorarios = [];
    for (let h = horaInicio; h < horaFim; h++) {
        todosHorarios.push(`${String(h).padStart(2, '0')}:00`);
        todosHorarios.push(`${String(h).padStart(2, '0')}:30`);
    }
    // Adicionar última hora cheia
    todosHorarios.push(`${String(horaFim).padStart(2, '0')}:00`);
    
    const horariosComVaga = [];
    
    todosHorarios.forEach(horario => {
        let vagasDisponiveis = 0;
        
        profissionaisDisponiveis.forEach(prof => {
            const horarioTrabalho = prof.horarioTrabalho[diaSemana];
            
            // Verificar se profissional trabalha neste horário
            if (horario < horarioTrabalho.inicio || horario >= horarioTrabalho.fim) {
                return;
            }
            
            // Verificar intervalo de almoço
            if (prof.intervalo && prof.intervalo.inicio && prof.intervalo.fim) {
                if (horario >= prof.intervalo.inicio && horario < prof.intervalo.fim) {
                    return;
                }
            }
            
            // ✅ CORREÇÃO 2: SÓ BLOQUEIA SE STATUS = "confirmado"
            const temAgendamento = AGENDAMENTOS_CACHE.some(ag => 
                ag.data === data && 
                ag.horario === horario && 
                ag.profissionalId === prof.id &&
                ag.status === 'confirmado'  // ✅ MUDOU AQUI
            );
            
            if (!temAgendamento) {
                vagasDisponiveis++;
            }
        });
        
        // Se tem pelo menos 1 vaga, adiciona o horário
        if (vagasDisponiveis > 0) {
            horariosComVaga.push({ horario, vagas: vagasDisponiveis });
        }
    });
    
    console.log(`✅ ${horariosComVaga.length} horários com vaga disponível`);
    return horariosComVaga;
}

// ===== CARREGAR DADOS REAIS DO FIREBASE =====
async function carregarDadosReais() {
    try {
        console.log('📡 Conectando ao Firebase...');
        
        // Login anônimo se necessário
        if (!auth.currentUser) {
            await auth.signInAnonymously();
            console.log('🔐 Login anônimo realizado');
        }
        
        // 1. CARREGAR SERVIÇOS REAIS
        console.log('📋 Carregando serviços do Firebase...');
        const servicosSnapshot = await db.collection('servicos').where('ativo', '==', true).get();
        SERVICOS_CACHE = [];
        servicosSnapshot.forEach(doc => {
            SERVICOS_CACHE.push({
                id: doc.id,
                ...doc.data()
            });
        });
        console.log(`✅ ${SERVICOS_CACHE.length} serviços REAIS carregados`);
        
        // 2. CARREGAR PROFISSIONAIS REAIS
        console.log('👨‍💼 Carregando profissionais do Firebase...');
        const profissionaisSnapshot = await db.collection('profissionais').where('ativo', '==', true).get();
        PROFISSIONAIS_CACHE = [];
        profissionaisSnapshot.forEach(doc => {
            PROFISSIONAIS_CACHE.push({
                id: doc.id,
                ...doc.data()
            });
        });
        console.log(`✅ ${PROFISSIONAIS_CACHE.length} profissionais REAIS carregados`);
        
        // 3. CARREGAR PRODUTOS REAIS
        console.log('🛍️ Carregando produtos do Firebase...');
        const produtosSnapshot = await db.collection('produtos').where('disponivel', '==', true).get();
        PRODUTOS_CACHE = [];
        produtosSnapshot.forEach(doc => {
            PRODUTOS_CACHE.push({
                id: doc.id,
                ...doc.data()
            });
        });
        console.log(`✅ ${PRODUTOS_CACHE.length} produtos REAIS carregados`);
        
        // 4. CARREGAR AGENDAMENTOS REAIS
        console.log('📅 Carregando agendamentos...');
        const agendamentosSnapshot = await db.collection('agendamentos').get();
        AGENDAMENTOS_CACHE = [];
        agendamentosSnapshot.forEach(doc => {
            AGENDAMENTOS_CACHE.push({ id: doc.id, ...doc.data() });
        });
        console.log(`✅ ${AGENDAMENTOS_CACHE.length} agendamentos carregados`);
        
        // 5. NOTIFICAR QUE DADOS ESTÃO PRONTOS
        console.log('🎉 DADOS REAIS CARREGADOS COM SUCESSO!');
        console.log(`📊 ${SERVICOS_CACHE.length} serviços | ${PRODUTOS_CACHE.length} produtos | ${PROFISSIONAIS_CACHE.length} profissionais`);
        
        // Disparar evento para o app.js saber que pode inicializar
        window.dispatchEvent(new CustomEvent('barberflowDadosCarregados'));
        
        // Log detalhado dos serviços
        SERVICOS_CACHE.forEach(s => {
            console.log(`📋 ${s.nome} - ${s.categoria} - R$ ${s.preco}`);
        });
        
        return true;
        
    } catch (error) {
        console.error('❌ Erro ao carregar dados REAIS:', error);
        return false;
    }
}

// ===== INICIALIZAÇÃO AUTOMÁTICA =====
function inicializar() {
    if (typeof auth !== 'undefined' && typeof db !== 'undefined') {
        console.log('🚀 Firebase disponível, carregando dados...');
        carregarDadosReais();
    } else {
        console.log('⏳ Aguardando Firebase...');
        setTimeout(inicializar, 500);
    }
}

// Auto-inicializar
inicializar();

// Log de confirmação
console.log('✅ firebase-data.js carregado! Dados REAIS do Firebase.');