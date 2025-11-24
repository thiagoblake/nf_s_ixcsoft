# Consulta de Notas Fiscais - Exemplo de Implementação

Aplicação web simples em HTML e JavaScript para consultar e baixar notas fiscais através de API.

## Funcionalidades

- ✅ Interface responsiva e moderna
- ✅ Autenticação Basic Auth
- ✅ Seleção de mês/ano para filtrar notas fiscais
- ✅ Consulta de notas fiscais por cliente e período
- ✅ Download automático de PDFs das notas fiscais
- ✅ Tentativa em múltiplos endpoints para garantir disponibilidade do PDF

## Como Usar

1. Abra o arquivo `index.html` em um navegador moderno
2. Preencha o **domínio da API** (ex: `https://sistema.meudominio.com`)
3. Preencha as credenciais de Basic Auth (usuário e senha)
4. Informe o ID do cliente
5. Selecione o mês/ano desejado
6. (Opcional) Marque "Usar proxy CORS" se estiver enfrentando erros de CORS
7. Clique em "Buscar Notas Fiscais"
8. Aguarde o processamento (a aplicação tentará baixar os PDFs automaticamente)
9. Clique em "Download PDF" para baixar cada nota fiscal

## Sobre Erros de CORS

Se você encontrar erros de CORS ao fazer requisições, use o **servidor proxy local** incluído:

### Solução: Proxy CORS Local

1. **Instale Node.js** (se ainda não tiver): https://nodejs.org/

2. **Execute o servidor proxy** em um terminal:
   ```bash
   node proxy-server.js
   ```
   
   Ou usando npm:
   ```bash
   npm start
   ```

3. **Mantenha o terminal aberto** enquanto usa a aplicação

4. **Marque a opção "Usar proxy CORS local"** no formulário da aplicação

5. Use a aplicação normalmente - as requisições passarão pelo proxy local

📖 **Veja instruções detalhadas em:** `INSTRUCOES_PROXY.md`

### Por que usar o proxy?

O navegador bloqueia requisições para outros domínios por segurança (política CORS). O proxy local faz as requisições do servidor Node.js (sem restrições) e retorna os resultados para o navegador, evitando assim os erros de CORS.

## Estrutura de Arquivos

```
notas_fluctus/
├── index.html      # Estrutura HTML da aplicação
├── styles.css      # Estilos CSS responsivos
├── script.js       # Lógica JavaScript
└── README.md       # Este arquivo
```

## Requisitos

- Navegador moderno com suporte a:
  - ES6+ (async/await, arrow functions)
  - Fetch API
  - Blob API

## API Endpoints Utilizados

1. **GET /vd_saida** - Lista notas fiscais do cliente no período selecionado
2. **POST /imprimir_nota** - Primeira tentativa de download do PDF
3. **POST /vd_saida_{id}** - Segunda tentativa de download do PDF (fallback)

## Observações

- Os PDFs são armazenados em memória durante a sessão
- Se um PDF não estiver disponível, a nota será exibida mas sem opção de download
- A aplicação tenta automaticamente os dois endpoints para maximizar a disponibilidade dos PDFs

