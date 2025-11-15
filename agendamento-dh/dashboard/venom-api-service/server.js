// O App Runner inicia este arquivo e espera que ele escute na porta 8080.
const venom = require('venom-bot');
const express = require('express');

// A porta 8080 é obrigatória para o AWS App Runner
const PORT = process.env.PORT || 8080;
const app = express();

app.use(express.json());

let whatsappClient = null;
let qrCodeData = null; // Armazena o QR Code em base64
let connectionStatus = 'Inicializando'; // Status da conexão

// Inicia o servidor primeiro para passar no health check
startServer();

// --- 1. Inicializa o Venom-Bot ---
console.log('🚀 Iniciando Venom-Bot...');
venom
  .create({
    session: 'venom-app-runner',
    headless: true,
    autoClose: 0,
    logQR: false, // Não mostra QR no console, vamos capturar via callback
    disableWelcome: true,
    updatesLog: false,
    createPathFileToken: true,
    
    // Callbacks importantes para capturar QR Code e status
    catchQR: (base64Qr, asciiQR, attempts, urlCode) => {
      console.log('📱 QR Code gerado! Tentativa:', attempts);
      console.log('🔗 URL do QR Code:', urlCode);
      
      // Armazena o QR Code em base64 para exibir no navegador
      qrCodeData = base64Qr;
      connectionStatus = `Aguardando scan do QR Code (tentativa ${attempts}/5)`;
      
      // Também mostra o ASCII QR no log (opcional)
      console.log(asciiQR);
    },
    
    statusFind: (statusSession, session) => {
      console.log('📊 Status da sessão:', statusSession);
      connectionStatus = statusSession;
      
      // Quando conectar com sucesso, limpa o QR Code
      if (statusSession === 'isLogged' || statusSession === 'qrReadSuccess') {
        qrCodeData = null;
      }
    },
    
    // Força o uso do binário Chrome instalado no Dockerfile
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/usr/bin/google-chrome',
    
    // Args cruciais para Docker
    browserArgs: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage', // Previne problemas de memória compartilhada
      '--disable-accelerated-2d-canvas',
      '--no-first-run',
      '--no-zygote',
      '--disable-extensions'
    ]
  })
  .then((client) => {
    whatsappClient = client;
    connectionStatus = 'Conectado';
    console.log('✅ Venom-Bot conectado com sucesso!');
    
    // Listener para quando desconectar
    client.onStateChange((state) => {
      console.log('🔄 Estado mudou para:', state);
      connectionStatus = state;
      
      if (state === 'CONFLICT' || state === 'UNLAUNCHED') {
        console.log('⚠️ Conflito detectado ou navegador fechado. Pode ser necessário reiniciar.');
      }
    });
  })
  .catch((erro) => {
    console.error('❌ Erro ao inicializar o Venom:', erro);
    connectionStatus = `Erro: ${erro.message}`;
    // Não falha o servidor, mantém rodando para health check
  });

// --- 2. Servidor Express ---
function startServer() {
  // Rota de saúde (Health Check) - ESSENCIAL para o App Runner
  app.get('/health', (req, res) => {
    res.status(200).json({ 
      status: 'OK',
      whatsapp: connectionStatus,
      timestamp: new Date().toISOString()
    });
  });

  // 🆕 Rota para visualizar o QR Code no navegador
  app.get('/qrcode', (req, res) => {
    if (!qrCodeData) {
      return res.send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>WhatsApp QR Code</title>
          <meta charset="utf-8">
          <meta http-equiv="refresh" content="3">
          <style>
            body { font-family: Arial; text-align: center; padding: 50px; background: #f0f0f0; }
            .status { font-size: 24px; color: #333; margin: 20px; }
            .info { color: #666; margin: 10px; }
          </style>
        </head>
        <body>
          <h1>🔄 WhatsApp Connection Status</h1>
          <div class="status">${connectionStatus}</div>
          <div class="info">
            ${whatsappClient ? '✅ Cliente conectado!' : '⏳ Aguardando conexão...'}
          </div>
          <p>Esta página atualiza automaticamente a cada 3 segundos</p>
        </body>
        </html>
      `);
    }

    // Exibe o QR Code
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Escanear QR Code - WhatsApp</title>
        <meta charset="utf-8">
        <meta http-equiv="refresh" content="5">
        <style>
          body { 
            font-family: Arial; 
            text-align: center; 
            padding: 20px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
          }
          .container {
            background: white;
            padding: 30px;
            border-radius: 20px;
            display: inline-block;
            margin-top: 20px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.3);
          }
          h1 { margin-bottom: 10px; color: #333; }
          .status { color: #666; margin: 15px 0; }
          img { 
            max-width: 400px; 
            border: 3px solid #25D366; 
            border-radius: 10px;
            padding: 10px;
            background: white;
          }
          .instructions {
            color: #555;
            margin-top: 20px;
            text-align: left;
            max-width: 400px;
            margin-left: auto;
            margin-right: auto;
          }
          .instructions li {
            margin: 8px 0;
          }
        </style>
      </head>
      <body>
        <h1>📱 Escanear QR Code</h1>
        <div class="container">
          <div class="status">Status: ${connectionStatus}</div>
          <img src="${qrCodeData}" alt="QR Code do WhatsApp" />
          <div class="instructions">
            <h3>Como conectar:</h3>
            <ol>
              <li>Abra o WhatsApp no seu celular</li>
              <li>Toque em Menu ou Configurações</li>
              <li>Toque em "Aparelhos conectados"</li>
              <li>Toque em "Conectar um aparelho"</li>
              <li>Aponte seu celular para esta tela</li>
            </ol>
          </div>
          <p style="color: #999; font-size: 12px; margin-top: 20px;">
            Página atualiza a cada 5 segundos
          </p>
        </div>
      </body>
      </html>
    `);
  });

  // Rota de status detalhado
  app.get('/status', (req, res) => {
    res.json({
      connected: !!whatsappClient,
      status: connectionStatus,
      hasQRCode: !!qrCodeData,
      timestamp: new Date().toISOString()
    });
  });

  // Rota principal da API para enviar mensagens
  app.post('/api/send-message', async (req, res) => {
    const { to, message } = req.body;

    if (!whatsappClient) {
      return res.status(503).json({ 
        error: 'WhatsApp Client não está conectado.',
        status: connectionStatus,
        qrCodeAvailable: !!qrCodeData,
        qrCodeUrl: qrCodeData ? '/qrcode' : null
      });
    }

    if (!to || !message) {
      return res.status(400).json({ 
        error: 'Campos "to" e "message" são obrigatórios no corpo da requisição.' 
      });
    }
    
    // Formata o número
    const receiver = to.includes('@c.us') ? to : `${to}@c.us`;

    try {
      const result = await whatsappClient.sendText(receiver, message);
      res.status(200).json({ 
        success: true, 
        messageId: result.id.id, 
        receiver: receiver 
      });
    } catch (error) {
      console.error('Erro no envio:', error);
      res.status(500).json({ 
        success: false, 
        error: error.message 
      });
    }
  });

  // Rota raiz com instruções
  app.get('/', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>WhatsApp API - Venom Bot</title>
        <meta charset="utf-8">
        <style>
          body { 
            font-family: Arial; 
            max-width: 800px; 
            margin: 50px auto; 
            padding: 20px;
            background: #f5f5f5;
          }
          .card {
            background: white;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            margin-bottom: 20px;
          }
          h1 { color: #25D366; }
          .endpoint {
            background: #f0f0f0;
            padding: 10px;
            border-radius: 5px;
            margin: 10px 0;
            font-family: monospace;
          }
          .status {
            display: inline-block;
            padding: 5px 15px;
            border-radius: 20px;
            font-weight: bold;
          }
          .connected { background: #25D366; color: white; }
          .disconnected { background: #ff6b6b; color: white; }
          .qr-button {
            display: inline-block;
            background: #25D366;
            color: white;
            padding: 15px 30px;
            text-decoration: none;
            border-radius: 5px;
            font-weight: bold;
            margin: 20px 0;
          }
          .qr-button:hover {
            background: #128C7E;
          }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>📱 WhatsApp API - Venom Bot</h1>
          <p>Status: <span class="status ${whatsappClient ? 'connected' : 'disconnected'}">
            ${connectionStatus}
          </span></p>
          
          ${!whatsappClient && qrCodeData ? 
            '<a href="/qrcode" class="qr-button">🔗 Ver QR Code para Conectar</a>' : 
            ''}
        </div>

        <div class="card">
          <h2>🔗 Endpoints Disponíveis</h2>
          
          <h3>GET /qrcode</h3>
          <p>Visualize o QR Code para conectar seu WhatsApp</p>
          
          <h3>GET /status</h3>
          <p>Retorna o status atual da conexão (JSON)</p>
          
          <h3>POST /api/send-message</h3>
          <p>Envia uma mensagem pelo WhatsApp</p>
          <div class="endpoint">
{
  "to": "5511999999999",
  "message": "Olá, mensagem de teste!"
}
          </div>
        </div>

        <div class="card">
          <h2>📖 Como usar</h2>
          <ol>
            <li>Acesse <code>/qrcode</code> para ver o QR Code</li>
            <li>Escaneie com seu WhatsApp</li>
            <li>Aguarde a confirmação da conexão</li>
            <li>Use o endpoint <code>/api/send-message</code> para enviar mensagens</li>
          </ol>
        </div>
      </body>
      </html>
    `);
  });

  app.listen(PORT, () => {
    console.log(`🌍 Servidor Express escutando na porta ${PORT}`);
    console.log(`📱 Acesse http://localhost:${PORT}/qrcode para ver o QR Code`);
  });
}