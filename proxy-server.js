// Servidor Proxy CORS Local
// Execute: node proxy-server.js

const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3000;

// Função para fazer requisição HTTP/HTTPS
function makeRequest(reqUrl, options, body) {
    return new Promise((resolve, reject) => {
        const parsedUrl = url.parse(reqUrl);
        const protocol = parsedUrl.protocol === 'https:' ? https : http;
        
        const requestOptions = {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port || (parsedUrl.protocol === 'https:' ? 443 : 80),
            path: parsedUrl.path,
            method: options.method || 'GET',
            headers: options.headers || {}
        };

        const req = protocol.request(requestOptions, (res) => {
            let data = '';
            
            res.on('data', (chunk) => {
                data += chunk;
            });
            
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    headers: res.headers,
                    body: data
                });
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        if (body) {
            req.write(body);
        }
        
        req.end();
    });
}

// Criar servidor HTTP
const server = http.createServer(async (req, res) => {
    // Habilitar CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, ixcsoft');
    
    // Tratar preflight OPTIONS
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    // Obter URL de destino dos query params
    const parsedUrl = url.parse(req.url, true);
    const targetUrl = parsedUrl.query.url;

    if (!targetUrl) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Parâmetro "url" é obrigatório' }));
        return;
    }

    try {
        // Obter body da requisição
        let body = '';
        req.on('data', (chunk) => {
            body += chunk.toString();
        });

        req.on('end', async () => {
            try {
                // Obter headers da requisição original
                const headers = {};
                if (req.headers['content-type']) {
                    headers['Content-Type'] = req.headers['content-type'];
                }
                if (req.headers['authorization']) {
                    headers['Authorization'] = req.headers['authorization'];
                }
                if (req.headers['ixcsoft']) {
                    headers['ixcsoft'] = req.headers['ixcsoft'];
                }

                // Fazer requisição para a API de destino
                const response = await makeRequest(targetUrl, {
                    method: req.method,
                    headers: headers
                }, body);

                // Retornar resposta preservando headers importantes
                const responseHeaders = {
                    'Content-Type': response.headers['content-type'] || 'text/plain'
                };
                
                // Preservar outros headers se necessário
                if (response.headers['content-disposition']) {
                    responseHeaders['Content-Disposition'] = response.headers['content-disposition'];
                }
                
                // Preservar encoding se necessário
                if (response.headers['content-encoding']) {
                    responseHeaders['Content-Encoding'] = response.headers['content-encoding'];
                }
                
                res.writeHead(response.statusCode, responseHeaders);
                // Retornar o body como está (pode ser texto, JSON, base64, etc)
                res.end(response.body);
            } catch (error) {
                console.error('Erro ao fazer requisição:', error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            }
        });
    } catch (error) {
        console.error('Erro:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: error.message }));
    }
});

server.listen(PORT, () => {
    console.log(`🚀 Servidor Proxy CORS rodando em http://localhost:${PORT}`);
    console.log(`📝 Use este servidor para evitar erros de CORS`);
    console.log(`⚠️  Mantenha este terminal aberto enquanto usar a aplicação`);
});

