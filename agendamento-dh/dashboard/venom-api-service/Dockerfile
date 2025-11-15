# Usa uma imagem Node.js base
FROM node:20-bullseye-slim

# Instala as dependências do sistema operacional necessárias para o Puppeteer/Chromium.
# ESSENCIAL para que o Venom-Bot consiga rodar o navegador no ambiente AWS.
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    ca-certificates \
    fonts-liberation \
    libnss3 \
    libappindicator3-1 \
    libxtst6 \
    xdg-utils \
    libasound2 \
    libatk-bridge2.0-0 \
    libgtk-3-0 \
    libxcomposite1 \
    libxdamage1 \
    libxkbcommon0 \
    libxrandr2 \
    libgbm-dev \
    libglib2.0-0 \
    libpangocairo-1.0-0 \
    libatk1.0-0 \
    libpango-1.0-0 \
    libgdk-pixbuf2.0-0 \
    libxcursor1 \
    libxfixes3 \
    libxi6 \
    libxext6 \
    --no-install-recommends && \
    rm -rf /var/lib/apt/lists/*

# Instala o Google Chrome (versão estável)
RUN wget -q -O - https://dl-ssl.google.com/linux/linux_signing_key.pub | apt-key add - \
    && echo "deb http://dl.google.com/linux/chrome/deb/ stable main" >> /etc/apt/sources.list.d/google.list \
    && apt-get update \
    && apt-get install -y google-chrome-stable \
    && rm -rf /var/lib/apt/lists/*

# Define a variável de ambiente para o Puppeteer usar o Chrome instalado
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/google-chrome-stable

# Define o diretório de trabalho dentro do contêiner
WORKDIR /usr/src/app

# Copia os arquivos de definição de dependência e instala
COPY package*.json ./
RUN npm install

# Copia todo o código do seu projeto (server.js, etc.) para o contêiner
COPY . .

# Informa ao App Runner que o contêiner expõe a porta 8080
EXPOSE 8080

# Comando para iniciar sua aplicação
CMD [ "node", "server.js" ]