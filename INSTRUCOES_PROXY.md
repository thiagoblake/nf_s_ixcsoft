# Instruções para Usar o Proxy CORS Local

## Por que usar o proxy?

Quando você faz requisições de um navegador para uma API em outro domínio, o navegador aplica políticas de CORS (Cross-Origin Resource Sharing). Se o servidor não estiver configurado para permitir requisições do seu domínio, você receberá erros de CORS.

O proxy local resolve isso fazendo as requisições do servidor Node.js (que não tem restrições de CORS) e retornando os resultados para o navegador.

## Como usar

### Passo 1: Instalar Node.js (se ainda não tiver)

1. Baixe Node.js em: https://nodejs.org/
2. Instale seguindo as instruções
3. Verifique a instalação executando no terminal:
   ```bash
   node --version
   ```

### Passo 2: Executar o servidor proxy

1. Abra um terminal (PowerShell, CMD ou Terminal)
2. Navegue até a pasta do projeto:
   ```bash
   cd caminho/para/notas_fluctus
   ```
3. Execute o servidor proxy:
   ```bash
   node proxy-server.js
   ```
   
   Ou usando npm:
   ```bash
   npm start
   ```

4. Você verá a mensagem:
   ```
   🚀 Servidor Proxy CORS rodando em http://localhost:3000
   📝 Use este servidor para evitar erros de CORS
   ⚠️  Mantenha este terminal aberto enquanto usar a aplicação
   ```

### Passo 3: Usar na aplicação

1. **Mantenha o terminal com o proxy aberto**
2. Abra o arquivo `index.html` no navegador
3. Preencha os campos do formulário
4. **Marque a opção "Usar proxy CORS local"**
5. Clique em "Buscar Notas Fiscais"

## Solução de Problemas

### Erro: "Cannot find module"
- Certifique-se de estar na pasta correta do projeto
- Verifique se o arquivo `proxy-server.js` existe

### Erro: "Port 3000 already in use"
- Altere a porta no arquivo `proxy-server.js` (linha `const PORT = 3000;`)
- E também no arquivo `script.js` (procure por `localhost:3000`)

### Erro: "Failed to fetch" mesmo com proxy
- Verifique se o servidor proxy está rodando
- Verifique se a porta está correta
- Tente abrir `http://localhost:3000` no navegador para testar

### O proxy não resolve o problema
- Verifique se você marcou a opção "Usar proxy CORS local"
- Verifique se o servidor proxy está realmente rodando
- Veja os logs no terminal do proxy para identificar erros

## Como funciona

1. O navegador faz uma requisição para `http://localhost:3000/proxy?url=...`
2. O servidor proxy recebe a requisição
3. O servidor proxy faz a requisição real para a API externa
4. O servidor proxy retorna a resposta para o navegador com headers CORS permitidos

Dessa forma, o navegador não bloqueia a requisição porque ela vem do mesmo domínio (localhost).

