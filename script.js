// Função para obter a URL base da API
function getApiBaseUrl() {
    const domain = document.getElementById('apiDomain').value.trim();
    // Remove barra final se houver
    const cleanDomain = domain.replace(/\/$/, '');
    return `${cleanDomain}/webservice/v1`;
}

// Inicialização
document.addEventListener('DOMContentLoaded', () => {
    populateMonthYearSelect();
    setupForm();
});

// Popular o seletor de mês/ano
function populateMonthYearSelect() {
    const select = document.getElementById('monthYear');
    const currentYear = new Date().getFullYear();
    const months = [
        { value: '01', label: 'Janeiro' },
        { value: '02', label: 'Fevereiro' },
        { value: '03', label: 'Março' },
        { value: '04', label: 'Abril' },
        { value: '05', label: 'Maio' },
        { value: '06', label: 'Junho' },
        { value: '07', label: 'Julho' },
        { value: '08', label: 'Agosto' },
        { value: '09', label: 'Setembro' },
        { value: '10', label: 'Outubro' },
        { value: '11', label: 'Novembro' },
        { value: '12', label: 'Dezembro' }
    ];

    months.forEach(month => {
        const option = document.createElement('option');
        option.value = `${month.value}/${currentYear}`;
        option.textContent = `${month.label}/${currentYear}`;
        select.appendChild(option);
    });
}

// Configurar formulário
function setupForm() {
    const form = document.getElementById('configForm');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        await fetchNotasFiscais();
    });
}

// Criar Basic Auth header
function createBasicAuthHeader(username, password) {
    const credentials = btoa(`${username}:${password}`);
    return `Basic ${credentials}`;
}

// Obter datas do mês selecionado
function getMonthDates(monthYear) {
    const [month, year] = monthYear.split('/');
    const startDate = `01/${month}/${year}`;
    
    // Obter último dia do mês
    const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
    const endDate = `${lastDay.toString().padStart(2, '0')}/${month}/${year}`;
    
    return { startDate, endDate };
}

// Função para fazer requisição com tratamento de CORS
async function makeRequest(url, options) {
    const useProxy = document.getElementById('useCorsProxy').checked;
    
    if (useProxy) {
        // Usar proxy local
        const proxyUrl = `http://localhost:3000/proxy?url=${encodeURIComponent(url)}`;
        
        // Criar nova opção para o proxy
        const proxyOptions = {
            method: options.method || 'GET',
            headers: {
                ...options.headers
            }
        };
        
        // Se tiver body, incluir
        if (options.body) {
            proxyOptions.body = options.body;
        }
        
        try {
            const response = await fetch(proxyUrl, proxyOptions);
            return response;
        } catch (error) {
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                throw new Error('Erro ao conectar ao proxy local. Certifique-se de que o servidor proxy está rodando na porta 3000.\n\nExecute no terminal: node proxy-server.js');
            }
            throw error;
        }
    } else {
        // Tentar requisição direta
        try {
            const response = await fetch(url, options);
            return response;
        } catch (error) {
            // Verificar se é erro de CORS
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError') || error.name === 'TypeError') {
                throw new Error('Erro de CORS detectado. Marque a opção "Usar proxy CORS local" e execute o servidor proxy:\n\n1. Abra um terminal na pasta do projeto\n2. Execute: node proxy-server.js\n3. Mantenha o terminal aberto\n4. Marque a opção "Usar proxy CORS" no formulário');
            }
            throw error;
        }
    }
}

// Buscar notas fiscais
async function fetchNotasFiscais() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const clientId = document.getElementById('clientId').value;
    const monthYear = document.getElementById('monthYear').value;

    // Esconder resultados anteriores
    document.getElementById('results').classList.add('hidden');
    document.getElementById('error').classList.add('hidden');
    
    // Mostrar loading
    document.getElementById('loading').classList.remove('hidden');

    try {
        const { startDate, endDate } = getMonthDates(monthYear);
        const authHeader = createBasicAuthHeader(username, password);
        const apiBaseUrl = getApiBaseUrl();

        const requestBody = {
            qtype: "vd_saida.id_cliente",
            query: clientId,
            oper: "=",
            page: "1",
            rp: "1000",
            sortname: "vd_saida.id",
            sortorder: "desc",
            grid_param: JSON.stringify([{
                "TB": "vd_saida.data_emissao",
                "OP": "BE",
                "P": startDate,
                "P2": endDate
            }])
        };

        const url = `${apiBaseUrl}/vd_saida`;
        const options = {
            method: 'POST',
            headers: {
                'ixcsoft': 'listar',
                'Content-Type': 'application/json',
                'Authorization': authHeader
            },
            body: JSON.stringify(requestBody)
        };

        const response = await makeRequest(url, options);

        if (!response.ok) {
            if (response.status === 401) {
                throw new Error('Erro de autenticação (401). Verifique suas credenciais.');
            } else if (response.status === 0 || response.type === 'opaque') {
                throw new Error('Erro de CORS. Tente marcar a opção "Usar proxy CORS local" e execute o servidor proxy.');
            }
            throw new Error(`Erro na API: ${response.status} - ${response.statusText}`);
        }

        // Verificar se a resposta é JSON
        const contentType = response.headers.get('content-type');
        let data;
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            // Tentar parsear como JSON mesmo assim
            const text = await response.text();
            try {
                data = JSON.parse(text);
            } catch (e) {
                throw new Error('Resposta da API não é JSON válido');
            }
        }
        
        if (data.registros && data.registros.length > 0) {
            await processNotasFiscais(data.registros, authHeader);
        } else {
            showError('Nenhuma nota fiscal encontrada para o período selecionado.');
        }

    } catch (error) {
        console.error('Erro ao buscar notas fiscais:', error);
        let errorMessage = error.message;
        
        // Tratamento específico para erros de CORS
        if (error.message.includes('CORS') || error.message.includes('Failed to fetch') || error.message.includes('NetworkError') || error.name === 'TypeError') {
            errorMessage = error.message; // A mensagem já vem formatada da função makeRequest
        }
        
        showError(errorMessage);
    } finally {
        document.getElementById('loading').classList.add('hidden');
    }
}

// Armazenar PDFs em memória (usando Map para evitar problemas com base64 no HTML)
const pdfStorage = new Map();

// Processar notas fiscais e tentar baixar PDFs
async function processNotasFiscais(notas, authHeader) {
    const notasComPDF = [];
    
    // Processar cada nota
    for (const nota of notas) {
        console.log(`Processando PDF para nota ${nota.id} (Modelo: ${nota.modelo_nf || 'N/A'})...`);
        const pdfData = await downloadPDF(nota.id, nota.modelo_nf, authHeader);
        if (pdfData) {
            console.log(`PDF obtido para nota ${nota.id}. Tamanho: ${pdfData.length} caracteres`);
            pdfStorage.set(nota.id, pdfData);
        } else {
            console.log(`PDF não disponível para nota ${nota.id} (Modelo: ${nota.modelo_nf || 'N/A'})`);
        }
        notasComPDF.push({
            ...nota,
            pdfBase64: pdfData
        });
    }
    
    console.log(`Processamento concluído. Total de PDFs obtidos: ${notasComPDF.filter(n => n.pdfBase64).length} de ${notas.length}`);

    displayResults(notasComPDF);
}

// Função auxiliar para processar resposta e extrair base64
async function processPDFResponse(response, endpoint) {
    if (!response.ok) {
        console.log(`  Resposta não OK: ${response.status} ${response.statusText}`);
        return null;
    }

    const contentType = response.headers.get('content-type') || '';
    let data;
    
    console.log(`  Content-Type: ${contentType}`);
    
    // Se for JSON, tentar parsear
    if (contentType.includes('application/json')) {
        try {
            const jsonData = await response.json();
            console.log(`  Resposta JSON recebida, chaves:`, Object.keys(jsonData));
            // Se retornou um objeto com propriedade, pode ser que o base64 esteja dentro
            if (jsonData && typeof jsonData === 'object') {
                data = jsonData.base64 || jsonData.data || jsonData.pdf || jsonData.arquivo || jsonData.conteudo;
                // Se ainda não encontrou, tentar pegar a primeira propriedade string longa
                if (!data) {
                    for (const key in jsonData) {
                        if (typeof jsonData[key] === 'string' && jsonData[key].length > 100) {
                            data = jsonData[key];
                            break;
                        }
                    }
                }
                if (!data) {
                    data = JSON.stringify(jsonData);
                }
            } else {
                data = jsonData;
            }
        } catch (e) {
            console.log(`  Erro ao parsear JSON, tentando como texto:`, e.message);
            data = await response.text();
        }
    } else {
        data = await response.text();
    }
    
    // Converter para string se necessário
    if (typeof data !== 'string') {
        data = String(data);
    }
    
    console.log(`  Tamanho da resposta: ${data.length} caracteres`);
    console.log(`  Primeiros 100 caracteres: ${data.substring(0, 100)}`);
    
    // Verificar se retornou erro HTML
    if (data && data.includes('Este documento não está vinculado')) {
        console.log(`  Erro: Documento não vinculado`);
        return null;
    }
    
    // Verificar se é HTML de erro
    if (data && (data.includes('<style') || data.includes('<div') || data.includes('<!DOCTYPE'))) {
        console.log(`  Resposta parece ser HTML, não PDF`);
        return null;
    }
    
    // Se retornou base64 válido (não é HTML e não é JSON vazio)
    if (data && data.trim().length > 0 && !data.startsWith('{') && !data.startsWith('[')) {
        const trimmed = data.trim();
        // Validar se parece base64 (caracteres alfanuméricos, +, /, =)
        if (/^[A-Za-z0-9+/=]+$/.test(trimmed.replace(/\s/g, ''))) {
            console.log(`  ✓ Base64 válido encontrado!`);
            return trimmed;
        } else {
            console.log(`  Resposta não parece ser base64 válido`);
        }
    }
    
    return null;
}

// Tentar baixar PDF usando múltiplos endpoints
async function downloadPDF(notaId, modeloNF, authHeader) {
    const apiBaseUrl = getApiBaseUrl();
    
    console.log(`Tentando baixar PDF para nota ${notaId} (Modelo: ${modeloNF || 'N/A'})`);
    
    // Lista de endpoints para tentar
    const endpoints = [
        // Endpoint padrão
        `${apiBaseUrl}/imprimir_nota`,
        // Endpoint específico por ID
        `${apiBaseUrl}/vd_saida_${notaId}`,
        // Endpoint alternativo
        `${apiBaseUrl}/imprimir_nota/${notaId}`,
        // Para modelos específicos, tentar endpoints alternativos
    ];
    
    // Se for modelo ND ou 62, adicionar endpoints específicos
    if (modeloNF === 'ND' || modeloNF === '62' || modeloNF === '13' || !modeloNF || modeloNF === '') {
        endpoints.push(
            `${apiBaseUrl}/imprimir_documento`,
            `${apiBaseUrl}/imprimir_documento/${notaId}`,
            `${apiBaseUrl}/documento/${notaId}/pdf`,
            `${apiBaseUrl}/vd_saida/${notaId}/pdf`,
            `${apiBaseUrl}/imprimir_nota_personalizada`,
            `${apiBaseUrl}/imprimir_nota_personalizada/${notaId}`,
            `${apiBaseUrl}/nota_personalizada/${notaId}`,
            `${apiBaseUrl}/vd_saida/${notaId}/imprimir`
        );
    }
    
    // Tentar cada endpoint
    for (let i = 0; i < endpoints.length; i++) {
        const endpoint = endpoints[i];
        try {
            console.log(`Tentativa ${i + 1}/${endpoints.length}: ${endpoint}`);
            
            const options = {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': authHeader
                },
                body: JSON.stringify({
                    id: notaId,
                    base64: "S"
                })
            };

            const response = await makeRequest(endpoint, options);
            const pdfData = await processPDFResponse(response, endpoint);
            
            if (pdfData) {
                console.log(`✓ PDF obtido com sucesso do endpoint: ${endpoint}`);
                return pdfData;
            } else {
                console.log(`✗ Endpoint ${endpoint} não retornou PDF válido`);
            }
        } catch (error) {
            console.log(`✗ Erro no endpoint ${endpoint}:`, error.message);
        }
    }
    
    // Se nenhum endpoint funcionou, tentar GET como último recurso
    console.log('Tentando método GET como último recurso...');
    const getEndpoints = [
        `${apiBaseUrl}/vd_saida_${notaId}?base64=S`,
        `${apiBaseUrl}/imprimir_nota/${notaId}?base64=S`,
    ];
    
    for (const endpoint of getEndpoints) {
        try {
            console.log(`Tentando GET: ${endpoint}`);
            const response = await makeRequest(endpoint, {
                method: 'GET',
                headers: {
                    'Authorization': authHeader
                }
            });
            
            const pdfData = await processPDFResponse(response, endpoint);
            if (pdfData) {
                console.log(`✓ PDF obtido com sucesso via GET: ${endpoint}`);
                return pdfData;
            }
        } catch (error) {
            console.log(`✗ Erro no GET ${endpoint}:`, error.message);
        }
    }

    console.log(`✗ Nenhum endpoint funcionou para nota ${notaId}`);
    return null;
}

// Exibir resultados na tabela
function displayResults(notas) {
    const tbody = document.getElementById('notasTableBody');
    tbody.innerHTML = '';

    const total = notas.length;
    const comPDF = notas.filter(n => n.pdfBase64).length;
    
    document.getElementById('summary').innerHTML = `
        <strong>Total de notas encontradas:</strong> ${total} | 
        <strong>Com PDF disponível:</strong> ${comPDF}
    `;

    notas.forEach(nota => {
        const row = document.createElement('tr');
        
        const numeroNF = nota.numero_nf || '-';
        const modeloNF = nota.modelo_nf || '-';
        const serie = nota.serie || '-';
        const dataEmissao = formatDate(nota.data_emissao);
        const valorTotal = formatCurrency(nota.valor_total);
        const status = nota.status || '-';
        const temPDF = nota.pdfBase64 ? true : false;
        
        const nomeArquivo = numeroNF !== '-' 
            ? `NF_${numeroNF}_${modeloNF}_${serie}.pdf`
            : `NF_${nota.id}.pdf`;

        row.innerHTML = `
            <td>${nota.id}</td>
            <td>${numeroNF}</td>
            <td>${modeloNF}</td>
            <td>${serie}</td>
            <td>${dataEmissao}</td>
            <td>R$ ${valorTotal}</td>
            <td><span class="status-badge status-${status}">${status}</span></td>
            <td>
                ${temPDF 
                    ? `<button class="btn-download" data-nota-id="${nota.id}" data-filename="${nomeArquivo.replace(/"/g, '&quot;')}">Download PDF</button>`
                    : '<span style="color: #999;">PDF não disponível</span>'
                }
            </td>
        `;
        
        tbody.appendChild(row);
        
        // Adicionar event listener ao botão de download se existir
        if (temPDF) {
            const downloadBtn = row.querySelector('.btn-download');
            if (downloadBtn) {
                downloadBtn.addEventListener('click', () => {
                    const notaId = downloadBtn.getAttribute('data-nota-id');
                    const filename = downloadBtn.getAttribute('data-filename');
                    downloadPDFFile(filename, notaId);
                });
            }
        }
    });

    document.getElementById('results').classList.remove('hidden');
}

// Formatar data
function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
}

// Formatar moeda
function formatCurrency(value) {
    if (!value) return '0,00';
    return parseFloat(value).toFixed(2).replace('.', ',');
}

// Validar base64
function isValidBase64(str) {
    if (!str || typeof str !== 'string') return false;
    const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
    const cleanStr = str.replace(/\s/g, '');
    return base64Regex.test(cleanStr) && cleanStr.length > 0;
}

// Download do arquivo PDF
function downloadPDFFile(filename, notaId) {
    try {
        console.log(`Iniciando download do PDF - Nota ID: ${notaId}, Arquivo: ${filename}`);
        
        const base64Data = pdfStorage.get(notaId);
        if (!base64Data) {
            console.error('PDF não encontrado no storage para nota:', notaId);
            alert('PDF não encontrado. Por favor, busque novamente.');
            return;
        }

        console.log('Base64 encontrado, tamanho:', base64Data.length);

        // Validar se é base64 válido
        if (typeof base64Data !== 'string' || base64Data.trim().length === 0) {
            console.error('Dados do PDF inválidos - não é string ou está vazio');
            alert('Dados do PDF inválidos. Por favor, busque novamente.');
            return;
        }

        // Limpar o base64 (remover espaços e quebras de linha)
        const cleanBase64 = base64Data.trim().replace(/\s/g, '');
        
        // Validar formato base64
        if (!isValidBase64(cleanBase64)) {
            console.error('Formato base64 inválido. Primeiros caracteres:', cleanBase64.substring(0, 50));
            alert('Formato do PDF inválido. O arquivo pode estar corrompido.');
            return;
        }

        // Tentar converter base64 para blob
        let byteCharacters;
        try {
            byteCharacters = atob(cleanBase64);
            console.log('Base64 decodificado com sucesso. Tamanho em bytes:', byteCharacters.length);
        } catch (error) {
            console.error('Erro ao decodificar base64:', error);
            console.error('Base64 problemático (primeiros 100 chars):', cleanBase64.substring(0, 100));
            alert('Erro ao processar o PDF. O arquivo pode estar corrompido ou em formato inválido.');
            return;
        }

        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });

        console.log('Blob criado. Tamanho:', blob.size, 'bytes');

        // Validar se o blob foi criado corretamente
        if (blob.size === 0) {
            console.error('Blob criado mas está vazio');
            alert('Erro: PDF vazio. Por favor, tente novamente.');
            return;
        }

        // Verificar se começa com o header PDF (PDF files start with %PDF)
        const reader = new FileReader();
        reader.onload = function(e) {
            const arrayBuffer = e.target.result;
            const uint8Array = new Uint8Array(arrayBuffer);
            const pdfHeader = String.fromCharCode(uint8Array[0], uint8Array[1], uint8Array[2], uint8Array[3]);
            
            if (pdfHeader !== '%PDF') {
                console.warn('Arquivo não parece ser um PDF válido. Header:', pdfHeader);
                // Continuar mesmo assim, pode ser que funcione
            }
        };
        reader.readAsArrayBuffer(blob.slice(0, 4));

        // Criar link de download
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.style.display = 'none';
        document.body.appendChild(link);
        
        console.log('Iniciando download...');
        link.click();
        
        // Limpar após um tempo
        setTimeout(() => {
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            console.log('Download concluído e recursos liberados');
        }, 100);
    } catch (error) {
        console.error('Erro ao fazer download:', error);
        console.error('Detalhes do erro:', {
            message: error.message,
            stack: error.stack,
            notaId: notaId,
            filename: filename,
            base64Length: base64Data ? base64Data.length : 0
        });
        alert(`Erro ao fazer download do PDF: ${error.message}\n\nPor favor, verifique o console do navegador (F12) para mais detalhes.`);
    }
}

// Mostrar erro
function showError(message) {
    const errorDiv = document.getElementById('error');
    // Substituir quebras de linha por <br> para exibição HTML
    errorDiv.innerHTML = message.replace(/\n/g, '<br>');
    errorDiv.classList.remove('hidden');
}

