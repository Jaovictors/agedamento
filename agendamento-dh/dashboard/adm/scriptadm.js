 // --- Importações do Firebase ---
        import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import { getFirestore, collection, addDoc, onSnapshot, doc, updateDoc, deleteDoc, setLogLevel, serverTimestamp, query } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        // --- Variáveis Globais do App ---
        let db, auth, userId, appId;
        let services = [];
        let appointments = [];
        let onConfirmCallback = null; // Armazena a ação de exclusão

        // --- Cache de Elementos da UI (preenchidos no DOMContentLoaded) ---
        let appointmentModalEl, confirmModalEl, notificationModalEl, notificationMessageEl;
        let appointmentsTableBodyEl, servicesTableBodyEl, navLinksEl;
        let serviceFormEl, appointmentFormEl;
        let statsTodayEl, statsMonthEl, statsTopServiceEl, statsTotalServicesEl;

        // --- Configuração e Inicialização do Firebase (executa imediatamente) ---
        try {
            const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
            appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

            const app = initializeApp(firebaseConfig);
            db = getFirestore(app);
            auth = getAuth(app);
            setLogLevel('Debug');
        } catch (e) {
            console.error("Erro ao inicializar Firebase:", e);
            // Tenta mostrar notificação, mas o DOM pode não estar pronto
            alert("Erro fatal ao inicializar o Firebase. Verifique o console.");
        }

        // --- Carregamento de Dados (Firestore) ---
        function loadAllData() {
            // Esta função só é chamada DEPOIS do DOM estar pronto E o user estar logado
            if (!userId || !appId || !db) {
                console.error("Firebase não está pronto, dados não podem ser carregados.");
                return;
            }

            const servicesQuery = query(collection(db, 'artifacts', appId, 'users', userId, 'management_services'));
            const appointmentsQuery = query(collection(db, 'artifacts', appId, 'users', userId, 'management_appointments'));

            // Ouvinte de Serviços
            onSnapshot(servicesQuery, (snapshot) => {
                services = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderServices();
                updateServiceDropdowns();
                updateDashboardStats();
                console.log("Serviços carregados:", services.length);
            }, (error) => console.error("Erro ao carregar serviços:", error));

            // Ouvinte de Agendamentos
            onSnapshot(appointmentsQuery, (snapshot) => {
                appointments = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
                renderAppointments();
                updateDashboardStats();
                console.log("Agendamentos carregados:", appointments.length);
            }, (error) => console.error("Erro ao carregar agendamentos:", error));
        }

        // --- Renderização (Atualização da UI) ---

        function renderServices() {
            if (!servicesTableBodyEl) return; 
            servicesTableBodyEl.innerHTML = ''; // Limpa a tabela

            if (services.length === 0) {
                servicesTableBodyEl.innerHTML = '<tr><td colspan="4" class="p-6 text-center text-slate-500">Nenhum serviço cadastrado.</td></tr>';
                return;
            }

            services.forEach(service => {
                const row = servicesTableBodyEl.insertRow();
                row.className = "border-b border-gray-200/30 hover:bg-white/10";
                row.innerHTML = `
                    <td class="p-4 font-medium text-slate-800">${service.name}</td>
                    <td class="p-4 text-slate-600">${service.duration} min</td>
                    <td class="p-4 text-slate-600">R$ ${Number(service.price).toFixed(2)}</td>
                    <td class="p-4 flex space-x-2">
                        <button class="btn-icon btn-icon-blue edit-btn" data-id="${service.id}" data-type="service" aria-label="Editar">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="pointer-events: none;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                        </button>
                        <button class="btn-icon btn-icon-red delete-btn" data-id="${service.id}" data-type="service" aria-label="Excluir">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="pointer-events: none;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </td>
                `;
            });
        }

        function renderAppointments() {
            if (!appointmentsTableBodyEl) return;
            appointmentsTableBodyEl.innerHTML = ''; // Limpa a tabela

            if (appointments.length === 0) {
                appointmentsTableBodyEl.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-500">Nenhum agendamento encontrado.</td></tr>';
                return;
            }
            
            const sortedAppointments = [...appointments].sort((a, b) => new Date(b.dateTime) - new Date(a.dateTime));

            sortedAppointments.forEach(appt => {
                let displayDate = 'Data inválida';
                let displayTime = 'Hora inválida';
                if (appt.dateTime) {
                    try {
                        const date = new Date(appt.dateTime);
                        displayDate = date.toLocaleDateString('pt-BR');
                        displayTime = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                    } catch (e) {
                        console.warn("Data de agendamento inválida:", appt.dateTime);
                    }
                }

                const statusColor = {
                    'Agendado': 'text-blue-600',
                    'Confirmado': 'text-green-600',
                    'Concluído': 'text-slate-500',
                    'Cancelado': 'text-red-600'
                }[appt.status] || 'text-yellow-600';

                const row = appointmentsTableBodyEl.insertRow();
                row.className = "border-b border-gray-200/30 hover:bg-white/10";
                row.innerHTML = `
                    <td class="p-4 text-slate-600">${displayDate}</td>
                    <td class="p-4 text-slate-600">${displayTime}</td>
                    <td class="p-4 font-medium text-slate-800">${appt.clientName}</td>
                    <td class="p-4 text-slate-600">${appt.serviceName}</td>
                    <td class="p-4 text-slate-600">${appt.staffName}</td>
                    <td class="p-4 font-medium ${statusColor}">${appt.status}</td>
                    <td class="p-4 flex space-x-2">
                        <button class="btn-icon btn-icon-blue edit-btn" data-id="${appt.id}" data-type="appointment" aria-label="Editar">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="pointer-events: none;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                        </button>
                        <button class="btn-icon btn-icon-red delete-btn" data-id="${appt.id}" data-type="appointment" aria-label="Excluir">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" style="pointer-events: none;"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </td>
                `;
            });
        }

        function updateServiceDropdowns() {
            const dropdowns = document.querySelectorAll('.service-dropdown');
            dropdowns.forEach(dropdown => {
                const currentValue = dropdown.value;
                dropdown.innerHTML = '<option value="" disabled>Selecione um Serviço</option>';
                services.forEach(service => {
                    dropdown.innerHTML += `<option value="${service.id}">${service.name} (R$ ${Number(service.price).toFixed(2)})</option>`;
                });
                if (currentValue && services.find(s => s.id === currentValue)) {
                    dropdown.value = currentValue;
                } else {
                    dropdown.value = ""; 
                }
            });
        }

        function updateDashboardStats() {
            if (!statsTotalServicesEl) return; 

            try {
                statsTotalServicesEl.textContent = services.length;

                const today = new Date().toISOString().split('T')[0];
                const thisMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"

                const todayAppointments = appointments.filter(a => a.dateTime && a.dateTime.startsWith(today) && a.status !== 'Cancelado').length;
                const monthAppointments = appointments.filter(a => a.dateTime && a.dateTime.startsWith(thisMonth) && a.status !== 'Cancelado').length;

                statsTodayEl.textContent = todayAppointments;
                statsMonthEl.textContent = monthAppointments;

                const serviceCount = appointments
                    .filter(a => a.dateTime && a.dateTime.startsWith(thisMonth) && a.status !== 'Cancelado')
                    .reduce((acc, appt) => {
                        acc[appt.serviceName] = (acc[appt.serviceName] || 0) + 1;
                        return acc;
                    }, {});
                
                let topService = 'Nenhum';
                let maxCount = 0;
                for (const serviceName in serviceCount) {
                    if (serviceCount[serviceName] > maxCount) {
                        maxCount = serviceCount[serviceName];
                        topService = serviceName;
                    }
                }
                statsTopServiceEl.textContent = topService;

            } catch(e) {
                console.error("Erro ao atualizar dashboard:", e);
            }
        }


        // --- Gestão de Abas (Tabs) ---
        function showTab(tabId) {
            try {
                document.querySelectorAll('.tab-content').forEach(tab => {
                    tab.classList.add('hidden');
                });
                
                const tabToShow = document.getElementById('tab-' + tabId);
                if (tabToShow) {
                    tabToShow.classList.remove('hidden');
                } else {
                    console.warn(`Aba com ID "tab-${tabId}" não encontrada.`);
                }
                
                document.querySelectorAll('#nav-links .nav-link').forEach(link => {
                    link.classList.remove('active');
                    if (link.dataset.tab === tabId) {
                        link.classList.add('active');
                    }
                });
            } catch (e) {
                console.error("Erro ao trocar de aba:", e);
            }
        }

        // --- Gestão de Modais ---
        function openAppointmentModal(appointmentId = null) {
            if (!appointmentModalEl || !appointmentFormEl) return;
            
            appointmentFormEl.reset(); 
            const titleEl = document.getElementById('appointmentFormTitle');

            if (appointmentId) {
                // Modo Edição
                const appt = appointments.find(a => a.id === appointmentId);
                if (!appt) {
                    showNotification("Agendamento não encontrado.", true);
                    return;
                }
                
                if (titleEl) titleEl.textContent = "Editar Agendamento";
                document.getElementById('appointmentId').value = appt.id;
                document.getElementById('appointmentClientName').value = appt.clientName;
                document.getElementById('appointmentClientPhone').value = appt.clientPhone;
                document.getElementById('appointmentService').value = appt.serviceId;
                document.getElementById('appointmentStaff').value = appt.staffName;
                
                if (appt.dateTime) {
                    try {
                        const date = new Date(appt.dateTime);
                        document.getElementById('appointmentDate').value = date.toISOString().split('T')[0];
                        document.getElementById('appointmentTime').value = date.toTimeString().split(' ')[0].substring(0, 5);
                    } catch (e) {
                         console.error("Erro ao formatar data/hora para edição:", e);
                         document.getElementById('appointmentDate').value = '';
                         document.getElementById('appointmentTime').value = '';
                    }
                }
                
                document.getElementById('appointmentStatus').value = appt.status;
                document.getElementById('appointmentObservations').value = appt.observations || '';
                
            } else {
                // Modo Criação
                if (titleEl) titleEl.textContent = "Novo Agendamento";
                document.getElementById('appointmentId').value = '';
                document.getElementById('appointmentDate').value = new Date().toISOString().split('T')[0];
            }
            
            appointmentModalEl.classList.remove('hidden');
        }

        function closeAppointmentModal() {
            if (appointmentModalEl) {
                appointmentModalEl.classList.add('hidden');
            }
        }

        function showConfirmModal(callback) {
            if (!confirmModalEl) return;
            
            onConfirmCallback = callback; 
            confirmModalEl.classList.remove('hidden');
        }

        function closeConfirmModal() {
            if (confirmModalEl) {
                confirmModalEl.classList.add('hidden');
                onConfirmCallback = null; 
            }
        }

        function showNotification(message, isError = false) {
            const modal = notificationModalEl || document.getElementById('notificationModal');
            const msg = notificationMessageEl || document.getElementById('notificationMessage');
            if (!modal || !msg) {
                 console.log("Notificação (fallback):", message);
                 return;
            }

            msg.textContent = message;
            
            modal.classList.remove('bg-red-200', 'border-red-400', 'text-red-800');
            if (isError) {
                modal.classList.add('bg-red-200', 'border-red-400', 'text-red-800');
            }

            modal.classList.remove('hidden');
            
            setTimeout(() => {
                modal.classList.add('hidden');
            }, 3000);
        }


        // --- Funções CRUD (Serviços) ---
        
        async function handleServiceFormSubmit(e) {
            e.preventDefault();
            const id = document.getElementById('serviceId').value;
            const name = document.getElementById('serviceName').value;
            const duration = parseInt(document.getElementById('serviceDuration').value);
            const price = parseFloat(document.getElementById('servicePrice').value);

            if (!name || isNaN(duration) || isNaN(price) || duration <= 0 || price < 0) {
                showNotification("Dados do serviço inválidos.", true);
                return;
            }

            const serviceData = {
                name,
                duration,
                price,
                updatedAt: serverTimestamp()
            };

            try {
                if (id) {
                    const serviceDoc = doc(db, 'artifacts', appId, 'users', userId, 'management_services', id);
                    await updateDoc(serviceDoc, serviceData);
                    showNotification("Serviço atualizado com sucesso!");
                } else {
                    serviceData.createdAt = serverTimestamp();
                    await addDoc(collection(db, 'artifacts', appId, 'users', userId, 'management_services'), serviceData);
                    showNotification("Serviço adicionado com sucesso!");
                }
                resetServiceForm();
            } catch (error) {
                console.error("Erro ao salvar serviço:", error);
                showNotification("Erro ao salvar serviço.", true);
            }
        }

        function editService(id) {
            const service = services.find(s => s.id === id);
            if (!service) return;

            document.getElementById('serviceId').value = service.id;
            document.getElementById('serviceName').value = service.name;
            document.getElementById('serviceDuration').value = service.duration;
            document.getElementById('servicePrice').value = service.price;
            
            document.getElementById('serviceFormTitle').textContent = "Editar Serviço";
            document.getElementById('serviceSubmitBtn').textContent = "Atualizar Serviço";
            document.getElementById('serviceCancelBtn').classList.remove('hidden');
            
            if (serviceFormEl) serviceFormEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        function resetServiceForm() {
            if (serviceFormEl) serviceFormEl.reset();
            document.getElementById('serviceId').value = '';
            
            const titleEl = document.getElementById('serviceFormTitle');
            if (titleEl) titleEl.textContent = "Adicionar Novo Serviço";
            
            const submitBtnEl = document.getElementById('serviceSubmitBtn');
            if (submitBtnEl) submitBtnEl.textContent = "Adicionar Serviço";
            
            const cancelBtnEl = document.getElementById('serviceCancelBtn');
            if (cancelBtnEl) cancelBtnEl.classList.add('hidden');
        }

        async function deleteService(id) {
            try {
                await deleteDoc(doc(db, 'artifacts', appId, 'users', userId, 'management_services', id));
                showNotification("Serviço excluído com sucesso!");
            } catch (error) {
                console.error("Erro ao excluir serviço:", error);
                showNotification("Erro ao excluir serviço.", true);
            }
        }

        // --- Funções CRUD (Agendamentos) ---

        async function handleAppointmentFormSubmit(e) {
            e.preventDefault();
            const id = document.getElementById('appointmentId').value;
            
            const serviceId = document.getElementById('appointmentService').value;
            const service = services.find(s => s.id === serviceId);
            const clientName = document.getElementById('appointmentClientName').value;
            const clientPhone = document.getElementById('appointmentClientPhone').value;
            const date = document.getElementById('appointmentDate').value;
            const time = document.getElementById('appointmentTime').value;

            if (!clientName || !clientPhone || !serviceId || !date || !time) {
                showNotification("Preencha todos os campos obrigatórios.", true);
                return;
            }
            
            let isoDateTime;
            try {
                 isoDateTime = new Date(`${date}T${time}`).toISOString();
                 if (isoDateTime === "Invalid Date") throw new Error("Data ou hora inválida");
            } catch (e) {
                showNotification("Data ou hora inválida.", true);
                return;
            }

            const appointmentData = {
                clientName: clientName,
                clientPhone: clientPhone,
                serviceId: serviceId,
                serviceName: service ? service.name : 'N/A',
                staffName: document.getElementById('appointmentStaff').value,
                dateTime: isoDateTime,
                status: document.getElementById('appointmentStatus').value,
                observations: document.getElementById('appointmentObservations').value || '',
                updatedAt: serverTimestamp()
            };

            try {
                if (id) {
                    const apptDoc = doc(db, 'artifacts', appId, 'users', userId, 'management_appointments', id);
                    await updateDoc(apptDoc, appointmentData);
                    showNotification("Agendamento atualizado com sucesso!");
                } else {
                    appointmentData.createdAt = serverTimestamp();
                    await addDoc(collection(db, 'artifacts', appId, 'users', userId, 'management_appointments'), appointmentData);
                    showNotification("Agendamento criado com sucesso!");
                }
                closeAppointmentModal();
            } catch (error) {
                console.error("Erro ao salvar agendamento:", error);
                showNotification("Erro ao salvar agendamento.", true);
            }
        }

        function editAppointment(id) {
            const appt = appointments.find(a => a.id === id);
            if (appt) {
                openAppointmentModal(id);
            } else {
                showNotification("Agendamento não encontrado.", true);
            }
        }

        async function deleteAppointment(id) {
            try {
                await deleteDoc(doc(db, 'artifacts', appId, 'users', userId, 'management_appointments', id));
                showNotification("Agendamento excluído com sucesso!");
            } catch (error) {
                console.error("Erro ao excluir agendamento:", error);
                showNotification("Erro ao excluir agendamento.", true);
            }
        }


        // --- Event Listeners (Ações da UI) ---
        document.addEventListener('DOMContentLoaded', () => {
            
            // --- Cache de Elementos da UI ---
            appointmentModalEl = document.getElementById('appointmentModal');
            confirmModalEl = document.getElementById('confirmModal');
            notificationModalEl = document.getElementById('notificationModal');
            notificationMessageEl = document.getElementById('notificationMessage');
            appointmentsTableBodyEl = document.getElementById('appointmentsTableBody');
            servicesTableBodyEl = document.getElementById('servicesTableBody');
            navLinksEl = document.getElementById('nav-links');
            serviceFormEl = document.getElementById('serviceForm');
            appointmentFormEl = document.getElementById('appointmentForm');
            statsTodayEl = document.getElementById('stats-today');
            statsMonthEl = document.getElementById('stats-month');
            statsTopServiceEl = document.getElementById('stats-top-service');
            statsTotalServicesEl = document.getElementById('stats-total-services');

            // --- Navegação das Abas (Sidebar) ---
            if (navLinksEl) {
                navLinksEl.addEventListener('click', (e) => {
                    const link = e.target.closest('a[data-tab]');
                    if (link) {
                        e.preventDefault();
                        const tabId = link.dataset.tab;
                        showTab(tabId);
                    }
                });
            }

            // --- Botões Estáticos (Modais, Forms) ---
            const openAppointmentModalBtn = document.getElementById('openAppointmentModalBtn');
            if (openAppointmentModalBtn) {
                openAppointmentModalBtn.addEventListener('click', () => openAppointmentModal());
            }

            const appointmentModalCloseBtn = document.getElementById('appointmentModalCloseBtn');
            if (appointmentModalCloseBtn) {
                appointmentModalCloseBtn.addEventListener('click', closeAppointmentModal);
            }

            const confirmModalCloseBtn = document.getElementById('confirmModalCloseBtn');
            if (confirmModalCloseBtn) {
                confirmModalCloseBtn.addEventListener('click', closeConfirmModal);
            }
            
            const confirmModalDeleteBtn = document.getElementById('confirmModalDeleteBtn');
            if (confirmModalDeleteBtn) {
                confirmModalDeleteBtn.addEventListener('click', () => {
                    if (typeof onConfirmCallback === 'function') {
                        onConfirmCallback();
                    }
                    closeConfirmModal();
                });
            }
            
            const serviceCancelBtn = document.getElementById('serviceCancelBtn');
            if(serviceCancelBtn) {
                serviceCancelBtn.addEventListener('click', resetServiceForm);
            }

            // --- Formulários ---
            if (serviceFormEl) {
                serviceFormEl.addEventListener('submit', handleServiceFormSubmit);
            }
            
            if (appointmentFormEl) {
                appointmentFormEl.addEventListener('submit', handleAppointmentFormSubmit);
            }

            // --- Delegação de Eventos para Tabelas Dinâmicas ---
            // (Assegura que os botões funcionam mesmo se a tabela for redesenhada)

            if (servicesTableBodyEl) {
                servicesTableBodyEl.addEventListener('click', (e) => {
                    const editBtn = e.target.closest('.edit-btn[data-type="service"]');
                    if (editBtn) {
                        editService(editBtn.dataset.id);
                        return;
                    }
                    
                    const deleteBtn = e.target.closest('.delete-btn[data-type="service"]');
                    if (deleteBtn) {
                        showConfirmModal(() => {
                            deleteService(deleteBtn.dataset.id);
                        });
                        return;
                    }
                });
            }

            if (appointmentsTableBodyEl) {
                appointmentsTableBodyEl.addEventListener('click', (e) => {
                    const editBtn = e.target.closest('.edit-btn[data-type="appointment"]');
                    if (editBtn) {
                        editAppointment(editBtn.dataset.id);
                        return;
                    }
                    
                    const deleteBtn = e.target.closest('.delete-btn[data-type="appointment"]');
                    if (deleteBtn) {
                        showConfirmModal(() => {
                            deleteAppointment(deleteBtn.dataset.id);
                        });
                        return;
                    }
                });
            }
            
            // --- INICIA A AUTENTICAÇÃO DEPOIS QUE A UI ESTIVER PRONTA ---
            onAuthStateChanged(auth, async (user) => {
                if (user) {
                    userId = user.uid;
                    const displayEl = document.getElementById('displayUserId');
                    if (displayEl) displayEl.textContent = userId;
                    
                    console.log("Autenticado:", userId);
                    loadAllData(); // Carrega os dados APÓS autenticar
                } else {
                    try {
                        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                            await signInWithCustomToken(auth, __initial_auth_token);
                        } else {
                            await signInAnonymously(auth);
                        }
                    } catch (error) {
                        console.error("Erro na autenticação:", error);
                        showNotification("Erro de autenticação.", true);
                    }
                }
            });

            // Define a aba inicial
            showTab('meu-negocio');
        });
