// ===== DADOS BARBERFLOW - VERSÃO FIREBASE =====
console.log('🔥 Carregando dados do Firebase...');

// Cache dos dados
let SERVICOS_CACHE = [];
let PRODUTOS_CACHE = [];
let PROFISSIONAIS_CACHE = [];
let AGENDAMENTOS_CACHE = [];

// Objeto principal (igual ao data.js original)
const BARBERFLOW_DATA = {
    // Horários estáticos (mantido igual)
    horariosDisponiveis: [
        '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
        '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
        '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
        '17:00', '17:30', '18:00', '18:30', '19:00', '19:30'
    ],
    
    // Arrays dinâmicos do Firebase
    get servicos() { return SERVICOS_CACHE; },
    get produtos() { return PRODUTOS_CACHE; },
    get profissionais() { return PROFISSIONAIS_CACHE; },
    get agendamentos() { return AGENDAMENTOS_CACHE; }
};

// ===== FUNÇÕES AUXILIARES (IGUAIS AO ORIGINAL) =====

// Gerar ID único
function gerarId(prefixo = 'id') {
    return `${prefixo}${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

// SERVIÇOS
function getServicosAtivos() {
    return BARBERFLOW_DATA.servicos.filter(s => s.ativo);
}

function getServicoPorId(id) {
    return BARBERFLOW_DATA.servicos.find(s => s.id === id);
}

function getServicosPorCategoria(categoria) {
    return BARBERFLOW_DATA.servicos.filter(s => s.ativo && s.categoria === categoria);
}

// PRODUTOS
function getProdutosDisponiveis() {
    return BARBERFLOW_DATA.produtos.filter(p => p.disponivel && p.estoque > 0);
}

function getProdutoPorId(id) {
    return BARBERFLOW_DATA.produtos.find(p => p.id === id);
}

// PROFISSIONAIS
function getProfissionaisAtivos() {
    return BARBERFLOW_DATA.profissionais.filter(p => p.ativo);
}

function getProfissionalPorId(id) {
    return BARBERFLOW_DATA.profissionais.find(p => p.id === id);
}

// AGENDAMENTOS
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

// ===== CARREGAR DO FIREBASE =====
async function inicializarDados() {
    try {
        // Login anônimo
        if (!auth.currentUser) {
            await auth.signInAnonymously();
        }
        
        // Carregar serviços
        const servicosSnap = await db.collection('servicos').where('ativo', '==', true).get();
        SERVICOS_CACHE = [];
        servicosSnap.forEach(doc => {
            SERVICOS_CACHE.push({ id: doc.id, ...doc.data() });
        });
        
        // Carregar profissionais
        const profsSnap = await db.collection('profissionais').where('ativo', '==', true).get();
        PROFISSIONAIS_CACHE = [];
        profsSnap.forEach(doc => {
            PROFISSIONAIS_CACHE.push({ id: doc.id, ...doc.data() });
        });
        
        // Carregar produtos
        const prodsSnap = await db.collection('produtos').where('disponivel', '==', true).get();
        PRODUTOS_CACHE = [];
        prodsSnap.forEach(doc => {
            PRODUTOS_CACHE.push({ id: doc.id, ...doc.data() });
        });
        
        console.log('✅ BARBERFLOW_DATA carregado com sucesso!');
        console.log(`📊 ${SERVICOS_CACHE.length} serviços | ${PRODUTOS_CACHE.length} produtos | ${PROFISSIONAIS_CACHE.length} profissionais`);
        
        // Disparar evento para app.js saber que dados carregaram
        window.dispatchEvent(new CustomEvent('dadosCarregados'));
        
    } catch (error) {
        console.error('❌ Erro ao carregar dados:', error);
    }
}

// Inicializar quando Firebase estiver pronto
if (typeof auth !== 'undefined') {
    inicializarDados();
} else {
    setTimeout(inicializarDados, 1000);
}