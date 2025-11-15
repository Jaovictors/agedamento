// ===== APP STATE =====
const appState = {
    selectedService: null,
    selectedDate: null,
    selectedTime: null,
    selectedProfissional: null,
    modalMonth: new Date().getMonth(),
    modalYear: new Date().getFullYear(),
    currentUserUid: null, // NOVO: ID do usuário anônimo do Firebase
};

// ** FUNÇÕES GLOBAIS FIREBASE (assumem que foram injetadas no index.html) **
// const auth = firebase.auth();
// const db = firebase.firestore();

// ===== ÍCONES POR CATEGORIA (sem alteração) =====
const categoriaIcons = {
    'corte': '✂️',
    'barba': '🧔',
    'combo': '⭐',
    'coloração': '✨',
    'estética': '💆',
    'tratamento': '🌿'
};

// ===== SIDEBAR (sem alteração) =====
function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
}

function closeSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
}

// ===== TAB NAVIGATION (AGORA COM MEUS AGENDAMENTOS) =====
function switchTab(tabName) {
    // Esconde todas as tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });
    
    // Mostra a tab selecionada
    let targetTab;
    if (tabName === 'agendar') {
        targetTab = 'tabAgendar';
    } else if (tabName === 'servicos') {
        targetTab = 'tabServicos';
    } else if (tabName === 'produtos') {
        targetTab = 'tabProdutos';
    } else if (tabName === 'meusAgendamentos') { // NOVO
        targetTab = 'tabMeusAgendamentos';
        loadMeusAgendamentos(); // Chama a função de carregamento
    } else {
        return; // Retorna se a tab for inválida
    }
    document.getElementById(targetTab).classList.remove('hidden');
    
    // Atualiza nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    // Encontra o link correto usando o atributo onclick
    document.querySelector(`.nav-link[onclick="switchTab('${tabName}')"]`)?.classList.add('active');
    
    // Fecha sidebar no mobile
    if (window.innerWidth < 768) {
        closeSidebar();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== FUNÇÕES DE UTILIDADE GERAL (adiciona formatCurrency) =====
function formatCurrency(value) {
    // Garante que o valor seja um número antes de formatar
    const numberValue = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(numberValue)) return 'R$ 0,00';
    return numberValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatPhone(value) {
    let n = value.replace(/\D/g, '').substring(0, 11);
    if (n.length <= 10) {
        return n.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    }
    return n.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
}

function gerarId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).substring(2, 5);
}

// ===== LOAD SERVIÇOS POR CATEGORIA (sem alteração) =====
function loadServicosPorCategoria() {
    const container = document.getElementById('categoriaContainer');
    const servicos = getServicosAtivos();
    
    // Agrupa por categoria
    const categorias = {};
    servicos.forEach(s => {
        if (!categorias[s.categoria]) {
            categorias[s.categoria] = [];
        }
        categorias[s.categoria].push(s);
    });

    let html = '';
    
    for (const [categoria, items] of Object.entries(categorias)) {
        const icon = categoriaIcons[categoria] || '📦';
        
        html += `
            <div class="categoria-section">
                <div class="categoria-header">
                    <div class="categoria-icon">${icon}</div>
                    <div class="categoria-title">${categoria}</div>
                </div>
                <div class="categoria-carousel">
        `;
        
        items.forEach(s => {
            html += `
                <div class="service-card-carousel" onclick="selectServiceAndAdvance('${s.id}')">
                    <div class="service-card-top">
                        <div class="service-image-small">
                            <img src="${s.imagem}" alt="${s.nome}" />
                        </div>
                        <div class="service-info">
                            <div class="service-name">${s.nome}</div>
                            <div class="service-price">R$ ${s.preco.toFixed(2)}</div>
                        </div>
                    </div>
                    <div class="service-description">${s.descricao}</div>
                    <div class="service-footer">
                        <div class="service-duration">⏱️ ${s.duracao}min</div>
                        <div class="service-arrow">→</div>
                    </div>
                </div>
            `;
        });
        
        html += `
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

// ===== LOAD SERVIÇOS TAB (sem alteração) =====
function loadServicosTab() {
    const servicos = getServicosAtivos();
    const grid = document.getElementById('servicosGrid');
    
    grid.innerHTML = servicos.map(s => `
        <div class="service-card">
            <div class="service-card-header">
                <div class="service-icon">
                    <img src="${s.imagem}" alt="${s.nome}" />
                </div>
                <div class="service-details">
                    <h3>${s.nome}</h3>
                    <div class="service-meta">
                        <span>${s.categoria}</span> • <span>⏱️ ${s.duracao}min</span>
                    </div>
                </div>
            </div>
            <p>${s.descricao}</p>
            <div class="service-price-tag">R$ ${s.preco.toFixed(2)}</div>
        </div>
    `).join('');
}

// ===== LOAD PRODUTOS (sem alteração) =====
function loadProdutos() {
    const produtos = getProdutosDisponiveis();
    const grid = document.getElementById('produtosGrid');
    
    if (produtos.length === 0) {
        grid.innerHTML = '<p style="color: white; text-align: center;">Nenhum produto disponível no momento.</p>';
        return;
    }
    
    grid.innerHTML = produtos.map(p => `
        <div class="produto-card">
            <div class="produto-image">
                <img src="${p.imagem}" alt="${p.nome}" />
            </div>
            <h3>${p.nome}</h3>
            <p>${p.descricao}</p>
            <div style="font-size: 0.875rem; color: #64748b; margin-bottom: 0.5rem;">
                ${p.marca} • ${p.categoria}
            </div>
            <div class="produto-price">R$ ${p.preco.toFixed(2)}</div>
        </div>
    `).join('');
}

// ===== SELECT SERVICE E AVANÇA (sem alteração) =====
function selectServiceAndAdvance(id) {
    appState.selectedService = id;
    const servico = getServicoPorId(id);
    
    // Atualiza info do serviço selecionado
    document.getElementById('selectedServiceName').textContent = servico.nome;
    document.getElementById('selectedServicePrice').textContent = `R$ ${servico.preco.toFixed(2)} • ${servico.duracao}min`;
    
    // Atualiza resumo também
    document.getElementById('resumoServico').textContent = servico.nome;
    document.getElementById('resumoValor').textContent = `R$ ${servico.preco.toFixed(2)}`;
    
    generateCalendar();
    goToStep(2);
}

// ===== GENERATE CALENDAR (sem alteração) =====
function generateCalendar() {
    const carousel = document.getElementById('dateCarousel');
    const today = new Date();
    let html = '';
    let selectedIndex = -1;
    let dateOutOfRange = false;

    for (let i = 0; i < 14; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() + i);
        const dateStr = formatDateISO(date);
        const weekday = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'][date.getDay()];
        const dayNum = date.getDate();
        const isSelected = appState.selectedDate === dateStr;
        
        if (isSelected) {
            selectedIndex = i;
        }

        html += `
            <div class="day-card ${isSelected ? 'selected' : ''}" onclick="selectDate('${dateStr}')" data-date="${dateStr}">
                <div class="day-name">${weekday}</div>
                <div class="day-number">${dayNum}</div>
            </div>
        `;
    }
    
    // Verifica se a data selecionada está fora do range
    if (appState.selectedDate) {
        const selectedDate = new Date(appState.selectedDate + 'T00:00:00');
        const lastVisibleDate = new Date(today);
        lastVisibleDate.setDate(today.getDate() + 13);
        
        if (selectedDate > lastVisibleDate) {
            dateOutOfRange = true;
        }
    }
    
    carousel.innerHTML = html;
    
    // Adiciona badge se data está fora do range
    updateDateRangeBadge(dateOutOfRange);
    
    // Seleciona hoje por padrão se nada estiver selecionado
    if (!appState.selectedDate) {
        const todayStr = formatDateISO(today);
        selectDate(todayStr);
    }
    
    // Scroll automático até o card selecionado (com delay para renderizar)
    if (selectedIndex >= 0) {
        setTimeout(() => {
            const selectedCard = carousel.children[selectedIndex];
            if (selectedCard) {
                selectedCard.scrollIntoView({ 
                    behavior: 'smooth', 
                    block: 'nearest', 
                    inline: 'center' 
                });
            }
        }, 100);
    }
}

// ===== ATUALIZA BADGE DE DATA FORA DO RANGE (sem alteração) =====
function updateDateRangeBadge(show) {
    let badge = document.getElementById('selectedDateBadge');
    
    if (show && appState.selectedDate) {
        const date = new Date(appState.selectedDate + 'T00:00:00');
        const formatted = date.toLocaleDateString('pt-BR', { 
            day: '2-digit', 
            month: 'long',
            year: 'numeric'
        });
        
        if (!badge) {
            badge = document.createElement('div');
            badge.id = 'selectedDateBadge';
            badge.className = 'selected-date-badge';
            document.querySelector('.date-carousel-wrapper').insertBefore(
                badge, 
                document.getElementById('dateCarousel')
            );
        }
        
        badge.innerHTML = `
            <span>📅 Data selecionada: <strong>${formatted}</strong></span>
        `;
        badge.style.display = 'flex';
    } else if (badge) {
        badge.style.display = 'none';
    }
}

// ===== SELECT DATE (sem alteração) =====
function selectDate(dateStr) {
    appState.selectedDate = dateStr;
    appState.selectedTime = null;
    
    document.querySelectorAll('.day-card').forEach(card => card.classList.remove('selected'));
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('selected');
    } else {
        // Se chamado programaticamente, seleciona o primeiro
        document.querySelector(`.day-card`)?.classList.add('selected');
    }
    
    // Atualiza resumo
    const date = new Date(dateStr + 'T00:00:00');
    const dateFormatted = date.toLocaleDateString('pt-BR');
    document.getElementById('resumoData').textContent = dateFormatted;
    
    loadHorarios();
}

// ===== LOAD HORARIOS (CORRIGIDO - USA HORÁRIOS DINÂMICOS) =====
function loadHorarios() {
    const grid = document.getElementById('horariosGrid');
    
    // ✅ CORREÇÃO 3: Verificar se data foi selecionada PRIMEIRO
    if (!appState.selectedDate) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 64px; height: 64px; margin: 0 auto 1rem; color: #94a3b8;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                </svg>
                <p style="color: #64748b; font-size: 1.125rem; margin: 0;">Escolha uma data primeiro</p>
                <p style="color: #94a3b8; font-size: 0.875rem; margin-top: 0.5rem;">⬆️ Selecione uma data acima para ver os horários disponíveis</p>
            </div>
        `;
        return;
    }
    
    // Usar nova função que calcula horários baseado em profissionais
    const horariosDisponiveis = calcularHorariosDisponiveis(
        appState.selectedDate, 
        appState.selectedService,
        appState.selectedProfissional // null se ainda não selecionou
    );
    
    if (horariosDisponiveis.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width: 64px; height: 64px; margin: 0 auto 1rem; color: #ef4444;">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <p style="color: #ef4444; font-size: 1.125rem; margin: 0;">Nenhum horário disponível</p>
                <p style="color: #94a3b8; font-size: 0.875rem; margin-top: 0.5rem;">Nenhum profissional trabalha neste dia. Tente outra data.</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = horariosDisponiveis.map(({ horario, vagas }) => {
        const badgeVagas = vagas > 1 ? `<span style="font-size: 0.75rem; opacity: 0.7; display: block; margin-top: 0.25rem;">${vagas} ${vagas === 1 ? 'vaga' : 'vagas'}</span>` : '';
        return `
            <button class="horario-btn" onclick="selectTimeAndAdvance('${horario}')">
                <div style="font-weight: 600; font-size: 1.125rem;">${horario}</div>
                ${badgeVagas}
            </button>
        `;
    }).join('');
    
    console.log(`✅ Renderizados ${horariosDisponiveis.length} horários disponíveis`);
}

// ===== SELECT TIME E AVANÇA (NOVO - ADICIONADO) =====
function selectTimeAndAdvance(time) {
    appState.selectedTime = time;
    
    // Remove seleção anterior
    document.querySelectorAll('.horario-btn').forEach(btn => btn.classList.remove('selected'));
    
    // Adiciona seleção no botão clicado
    if (event && event.currentTarget) {
        event.currentTarget.classList.add('selected');
    }
    
    // Atualiza resumo
    document.getElementById('resumoHorario').textContent = time;
    
    console.log('⏰ Horário selecionado:', time);
    
    // Pequeno delay para feedback visual
    setTimeout(() => {
        loadProfissionais();
        goToStep(3);
    }, 300);
}

// ===== LOAD PROFISSIONAIS (sem alteração) =====
function loadProfissionais() {
    const carousel = document.getElementById('profissionaisCarousel');
    const profissionais = getProfissionaisAtivos();

    // Adiciona opção "Qualquer um"
    let html = `
        <div class="profissional-card selected" onclick="selectProfissional('qualquer')">
            <div class="profissional-foto">👤</div>
            <div class="profissional-nome">Qualquer um</div>
            <div class="profissional-avaliacao">Sem preferência</div>
            <div class="profissional-especialidades">Disponibilidade maior</div>
        </div>
    `;
    
    html += profissionais.map(p => `
        <div class="profissional-card" onclick="selectProfissional('${p.id}')">
            <div class="profissional-foto">
                <img src="${p.foto}" alt="${p.nome}" />
            </div>
            <div class="profissional-nome">${p.apelido}</div>
            <div class="profissional-avaliacao">
                ⭐ ${p.avaliacao} (${p.totalAvaliacoes})
            </div>
            <div class="profissional-especialidades">
                ${(p.especialidades || p.especialidade || []).join ? (p.especialidades || p.especialidade || []).join(', ') : ''}
            </div>
        </div>
    `).join('');

    carousel.innerHTML = html;
    
    // Seleciona "Qualquer um" por padrão
    appState.selectedProfissional = 'qualquer';
    document.getElementById('resumoProfissional').textContent = 'Qualquer profissional';
}

// ===== SELECT PROFISSIONAL (CORRIGIDO) =====
function selectProfissional(id, eventParam) {
    appState.selectedProfissional = id;
    document.querySelectorAll('.profissional-card').forEach(card => card.classList.remove('selected'));
    
    // Usar parâmetro ou event global (se disponível)
    const eventToUse = eventParam || (typeof event !== 'undefined' ? event : null);
    
    if (eventToUse && eventToUse.currentTarget) {
        eventToUse.currentTarget.classList.add('selected');
        
        // Animação de feedback visual verde
        eventToUse.currentTarget.style.animation = 'pulseGreen 0.6s ease';
        setTimeout(() => {
            if (eventToUse.currentTarget) {
                eventToUse.currentTarget.style.animation = '';
            }
        }, 600);
    } else {
        // Fallback: encontrar e selecionar por ID
        const targetCard = document.querySelector(`[onclick*="selectProfissional('${id}')"]`);
        if (targetCard) {
            targetCard.classList.add('selected');
        }
    }
    
    // Atualiza resumo
    if (id === 'qualquer') {
        document.getElementById('resumoProfissional').textContent = 'Qualquer profissional';
    } else {
        const prof = getProfissionalPorId(id);
        if (prof) {
            document.getElementById('resumoProfissional').textContent = prof.nome;
        }
    }
    
    console.log('✅ Profissional selecionado:', id);
}

// ===== MODAL CALENDÁRIO COMPLETO (sem alteração) =====
function openCalendarioModal() {
    appState.modalMonth = new Date().getMonth();
    appState.modalYear = new Date().getFullYear();
    generateModalCalendar();
    document.getElementById('calendarioModal').classList.add('active');
}

function closeCalendarioModal() {
    document.getElementById('calendarioModal').classList.remove('active');
}

function changeModalMonth(delta) {
    appState.modalMonth += delta;
    if (appState.modalMonth < 0) {
        appState.modalMonth = 11;
        appState.modalYear--;
    } else if (appState.modalMonth > 11) {
        appState.modalMonth = 0;
        appState.modalYear++;
    }
    generateModalCalendar();
}

function generateModalCalendar() {
    const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
        'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
    
    document.getElementById('modalMonthTitle').textContent = 
        `${monthNames[appState.modalMonth]} ${appState.modalYear}`;
    
    const firstDay = new Date(appState.modalYear, appState.modalMonth, 1);
    const lastDay = new Date(appState.modalYear, appState.modalMonth + 1, 0);
    const firstDayIndex = firstDay.getDay();
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const container = document.getElementById('modalCalendarDays');
    let html = '';
    
    // Dias vazios do início
    for (let i = 0; i < firstDayIndex; i++) {
        html += '<div class="modal-day empty"></div>';
    }
    
    // Dias do mês
    for (let i = 1; i <= lastDay.getDate(); i++) {
        const currentDate = new Date(appState.modalYear, appState.modalMonth, i);
        currentDate.setHours(0, 0, 0, 0);
        const dateStr = formatDateISO(currentDate);
        
        let classes = 'modal-day';
        
        if (currentDate.getTime() === today.getTime()) {
            classes += ' today';
        }
        
        if (currentDate < today) {
            classes += ' disabled';
        }
        
        if (appState.selectedDate === dateStr) {
            classes += ' selected';
        }
        
        const onclick = currentDate < today ? '' : `onclick="selectDateFromModal('${dateStr}')"`;
        
        html += `<div class="${classes}" ${onclick}>${i}</div>`;
    }
    
    container.innerHTML = html;
}

function selectDateFromModal(dateStr) {
    appState.selectedDate = dateStr;
    appState.selectedTime = null;
    
    // Fecha o modal primeiro
    closeCalendarioModal();
    
    // Atualiza carrossel (vai destacar o dia selecionado e fazer scroll)
    generateCalendar();
    
    // Atualiza resumo
    const date = new Date(dateStr + 'T00:00:00');
    const dateFormatted = date.toLocaleDateString('pt-BR');
    document.getElementById('resumoData').textContent = dateFormatted;
    
    // Carrega horários disponíveis
    loadHorarios();
    
    // Adiciona feedback visual extra: anima o card selecionado
    setTimeout(() => {
        const selectedCard = document.querySelector('.day-card.selected');
        if (selectedCard) {
            selectedCard.style.animation = 'pulseSelect 0.6s ease';
            setTimeout(() => {
                selectedCard.style.animation = '';
            }, 600);
        }
    }, 200);
}

function formatDateISO(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// ===== SUBMIT FORM (AGORA COM FIREBASE) =====
function handleFormSubmit(e) {
    e.preventDefault();
    
    if (!appState.currentUserUid) {
        alert('Aguarde, a conexão do sistema está sendo estabelecida. Tente novamente em alguns segundos.');
        return;
    }
    
    const servico = getServicoPorId(appState.selectedService);
    const profissional = appState.selectedProfissional !== 'qualquer' 
        ? getProfissionalPorId(appState.selectedProfissional)
        : null;

    const agendamento = {
        userId: appState.currentUserUid, // ID anônimo do cliente
        clienteNome: document.getElementById('clientName').value,
        clienteTelefone: document.getElementById('clientPhone').value.replace(/\D/g, ''),
        servicoId: appState.selectedService,
        servicoNome: servico.nome,
        servicoPreco: servico.preco,
        profissionalId: appState.selectedProfissional,
        profissionalNome: profissional ? profissional.nome : 'Qualquer um',
        data: appState.selectedDate,
        horario: appState.selectedTime,
        status: 'pendente', // Status inicial, para o Admin confirmar
        criadoEm: firebase.firestore.FieldValue.serverTimestamp(), // Timestamp do servidor - ADMIN USA ESTE
        dataCriacao: firebase.firestore.FieldValue.serverTimestamp() // Backup compatibility
    };

    // 1. Salva o agendamento no Firestore
    db.collection('agendamentos').add(agendamento)
        .then(() => {
            console.log('✅ Agendamento salvo no Firestore!');
            
            // 2. Adiciona ao array local APENAS para bloqueio imediato de horário na sessão atual
            BARBERFLOW_DATA.agendamentos.push(agendamento);

            alert('🎉 Agendamento enviado! Você pode ver o status na aba "Meus Agendamentos".');
            resetApp();
            switchTab('meusAgendamentos'); // Leva o usuário para a aba de status
        })
        .catch(error => {
            console.error("❌ Erro ao salvar agendamento no Firestore:", error);
            alert("Erro ao finalizar o agendamento. Tente novamente.");
        });
}

// ===== CARREGAR AGENDAMENTOS DO CLIENTE (FIREBASE) =====
function loadMeusAgendamentos() {
    const grid = document.getElementById('meusAgendamentosGrid');
    grid.innerHTML = '<div style="text-align: center; color: white;">Carregando seus agendamentos...</div>';
    
    if (!appState.currentUserUid) {
        grid.innerHTML = '<div style="text-align: center; color: white;">Aguardando conexão com o servidor.</div>';
        return;
    }

    // Consulta: filtra por user ID e ordena por data/horário
    db.collection('agendamentos')
      .where('userId', '==', appState.currentUserUid)
      .orderBy('data', 'desc')
      .orderBy('horario', 'desc')
      .get()
      .then(snapshot => {
          const meusAgendamentos = snapshot.docs.map(doc => ({
              id: doc.id, // O ID real do Firestore
              ...doc.data()
          }));
          
          if (meusAgendamentos.length === 0) {
              grid.innerHTML = '<p style="color: white; text-align: center;">Você ainda não possui agendamentos conosco.</p>';
              return;
          }

          // Geração do HTML (adaptação do estilo)
          grid.innerHTML = meusAgendamentos.map(ag => {
              const statusColor = ag.status === 'confirmado' ? '#10b981' : (ag.status === 'pendente' ? '#f59e0b' : '#ef4444');
              const statusText = ag.status.toUpperCase();
              
              const servico = getServicoPorId(ag.servicoId);
              
              return `
                  <div class="service-card" style="border-left: 5px solid ${statusColor};">
                      <div class="service-details">
                          <h3>${ag.servicoNome}</h3>
                          <div class="service-meta">
                              <span>${new Date(ag.data + 'T00:00:00').toLocaleDateString('pt-BR')}</span> • <span>${ag.horario}</span>
                          </div>
                      </div>
                      <p>Com: <strong>${ag.profissionalNome || 'Qualquer um'}</strong></p>
                      <div class="resumo-agendamento" style="padding: 1rem; margin: 0;">
                          <p>Status: <strong style="color: ${statusColor}; text-transform: uppercase;">${statusText}</strong></p>
                          <p>Duração: <strong>${servico ? servico.duracao : '--'} min</strong></p>
                          <p>Valor: <strong>${formatCurrency(ag.servicoPreco)}</strong></p>
                      </div>
                  </div>
              `;
          }).join('');
      })
      .catch(error => {
          console.error("❌ Erro ao carregar agendamentos do cliente:", error);
          grid.innerHTML = '<p style="color: red; text-align: center;">Erro ao carregar seu histórico. Tente recarregar a página.</p>';
      });
}

// ===== NAVEGAÇÃO ENTRE STEPS (sem alteração) =====
function goToStep(n) {
    for (let i = 1; i <= 4; i++) {
        document.getElementById('step' + i).classList.add('hidden-step');
    }
    document.getElementById('step' + n).classList.remove('hidden-step');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ===== RESET APP (sem alteração) =====
function resetApp() {
    appState.selectedService = null;
    appState.selectedDate = null;
    appState.selectedTime = null;
    appState.selectedProfissional = null;
    document.getElementById('clientForm').reset();
    goToStep(1);
}

// ===== INIT (FIREBASE INTEGRATION) =====
document.addEventListener('DOMContentLoaded', function() {
    // Verifica se Firebase foi carregado
    if (typeof firebase === 'undefined') {
        console.error('❌ ERRO: Firebase não foi carregado! Verifique o index.html.');
        alert('Erro ao carregar Firebase. Recarregue a página.');
        return;
    }

    // AGUARDAR DADOS DO FIREBASE CARREGAREM
    console.log('⏳ Aguardando dados do Firebase...');
    
    function aguardarDadosFirebase() {
        if (typeof SERVICOS_CACHE !== 'undefined' && SERVICOS_CACHE.length > 0) {
            console.log('🎉 Dados Firebase prontos! Inicializando app...');
            inicializarAppComDadosReais();
        } else {
            setTimeout(aguardarDadosFirebase, 500);
        }
    }
    
    // Iniciar verificação após 1 segundo
    setTimeout(aguardarDadosFirebase, 1000);
});

// ===== INICIALIZAÇÃO COM DADOS REAIS =====
function inicializarAppComDadosReais() {
    // --- FIREBASE AUTH ---
    auth.onAuthStateChanged(user => {
        if (user) {
            appState.currentUserUid = user.uid;
            console.log("Firebase User ID carregado:", user.uid);
        } else {
            auth.signInAnonymously()
                .then(cred => {
                    appState.currentUserUid = cred.user.uid;
                    console.log("Novo Login Anônimo:", cred.user.uid);
                })
                .catch(error => {
                    console.error("Erro ao fazer login anônimo:", error);
                });
        }
    });
    
    // Carrega conteúdo inicial COM DADOS REAIS
    loadServicosPorCategoria();
    loadServicosTab();
    loadProdutos();
    
    // Configura eventos
    document.getElementById('clientPhone').oninput = function(e) {
        e.target.value = formatPhone(e.target.value);
    };
    
    document.getElementById('clientForm').onsubmit = handleFormSubmit;
    
    // Fecha modal ao clicar fora
    document.getElementById('calendarioModal').onclick = function(e) {
        if (e.target === this) {
            closeCalendarioModal();
        }
    };
    
    console.log('✅ App Barberflow iniciado com sucesso!');
}