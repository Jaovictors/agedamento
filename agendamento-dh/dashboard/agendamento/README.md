# 🔷 Barberflow - Portal do Cliente

Sistema web completo para agendamento de serviços de barbearia.

## 📁 Estrutura de Arquivos

```
barberflow/
├── index.html      # Estrutura HTML principal
├── styles.css      # Todos os estilos CSS
├── data.js         # Dados do sistema (serviços, produtos, profissionais)
├── app.js          # Lógica da aplicação
└── README.md       # Esta documentação
```

## 🚀 Como Usar

1. **Abra o arquivo `index.html`** em qualquer navegador moderno
2. Todos os arquivos devem estar na mesma pasta

## 📋 Funcionalidades

### ✅ Implementado

- **Agendamento de Serviços**
  - Escolha de serviço por categoria (Corte, Barba, Combo, Coloração, etc)
  - Carrossel de cards para serviços
  - Seleção de data (próximos 14 dias + calendário completo)
  - Escolha de horário disponível
  - Seleção de profissional (ou "qualquer um")
  - Formulário de dados do cliente com validação

- **Catálogo de Serviços**
  - Grid com todos os serviços disponíveis
  - Informações detalhadas (preço, duração, descrição)

- **Catálogo de Produtos**
  - Produtos disponíveis para compra
  - Informações de marca e categoria

- **Interface Responsiva**
  - Menu lateral (sidebar) para desktop
  - Menu mobile com hambúrguer
  - Design moderno com gradientes roxos

## 🎨 Estrutura do Código

### **index.html**
- Estrutura semântica do HTML
- Sidebar com navegação
- 3 seções principais: Agendar, Serviços, Produtos
- 4 steps do agendamento
- Modal de calendário completo

### **styles.css**
- Reset e variáveis globais
- Estilos da sidebar e navegação
- Cards de serviços e produtos
- Sistema de steps do agendamento
- Calendário e seleção de horários
- Modal de calendário completo
- Media queries para responsividade

### **data.js**
- Objeto `BARBERFLOW_DATA` com todos os dados:
  - 10 serviços (corte, barba, combos, coloração, etc)
  - 5 produtos (pomadas, óleos, shampoos)
  - 4 profissionais com avaliações
  - Horários disponíveis (08:00 às 19:30)
  - Sistema de agendamentos
- Funções auxiliares para manipular dados

### **app.js**
- Estado da aplicação (`appState`)
- Navegação entre tabs e steps
- Carregamento de serviços, produtos e profissionais
- Lógica do calendário (carrossel e modal)
- Seleção de horários disponíveis
- Validação e submissão do formulário
- Formatação de telefone

## 🛠️ Personalização

### Adicionar Novos Serviços

Edite o arquivo `data.js`, adicione no array `BARBERFLOW_DATA.servicos`:

```javascript
{
    id: 'srv011',
    nome: 'Nome do Serviço',
    categoria: 'corte', // corte, barba, combo, coloração, estética, tratamento
    descricao: 'Descrição do serviço',
    imagem: '✂️', // emoji
    preco: 50.00,
    duracao: 45, // minutos
    ativo: true
}
```

### Adicionar Novos Profissionais

Edite o array `BARBERFLOW_DATA.profissionais`:

```javascript
{
    id: 'prof005',
    nome: 'Nome Completo',
    apelido: 'Apelido',
    foto: '👨', // emoji
    especialidade: ['corte', 'barba'],
    avaliacao: 4.8,
    totalAvaliacoes: 50,
    ativo: true
}
```

### Modificar Horários Disponíveis

Edite o array `BARBERFLOW_DATA.horariosDisponiveis`:

```javascript
horariosDisponiveis: [
    '08:00', '08:30', '09:00', // ... adicione mais horários
]
```

### Mudar Cores do Tema

Edite as variáveis de gradiente no `styles.css`:

```css
background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
/* Altere #667eea e #764ba2 para suas cores */
```

## 📱 Compatibilidade

- ✅ Chrome, Firefox, Safari, Edge (versões recentes)
- ✅ Dispositivos móveis (iOS e Android)
- ✅ Tablets
- ✅ Desktop

## 🔧 Tecnologias Utilizadas

- HTML5 semântico
- CSS3 (Flexbox, Grid, Animations)
- JavaScript ES6+ (Vanilla - sem frameworks)
- Google Fonts (Inter)

## 📝 Observações

- Os dados são armazenados apenas em memória (LocalStorage não implementado)
- Ao recarregar a página, os agendamentos criados são perdidos
- Para produção, conecte a um backend para persistência de dados

## 🎯 Próximas Melhorias Sugeridas

1. Integração com backend/API
2. LocalStorage para persistência
3. Autenticação de usuários
4. Painel administrativo
5. Notificações por WhatsApp/SMS
6. Sistema de avaliações
7. Histórico de agendamentos
8. Cupons de desconto
9. Integração com pagamento online
10. PWA (Progressive Web App)

---

**Desenvolvido para Barberflow** 💈
