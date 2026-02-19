let db = {
    bobinas: [{ id: 70, forn: 'Usiminas', peso: 5000 }],
    lotes: [], 
    estoqueFinal: [],
    desperdicios: [] // Registro de perdas
};

function navegar(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    document.getElementById(id).classList.remove('hidden');

    if(id === 'CadBobina') renderBobinas();
    if(id === 'BlankingLine') renderSelectBobinas();
    if(id === 'Tesoura') renderFila('Tesoura');
    if(id === 'Prensa') renderFila('Prensa');
    if(id === 'Desperdicio') renderDesperdicios();
    if(id === 'Estoque') renderEstoque();
    updateBadges();
}

// ==========================================
// 1. RECEBIMENTO E CRUD DE BOBINAS
// ==========================================
function actionSalvarBobina() {
    const forn = document.getElementById('f-forn').value;
    const peso = document.getElementById('f-peso').value;
    const index = document.getElementById('edit-bobina-index').value;

    if(!forn || !peso) return alert("Preencha fornecedor e peso.");

    if(index == "-1") {
        const novoId = db.bobinas.length > 0 ? db.bobinas[db.bobinas.length - 1].id + 1 : 70;
        db.bobinas.push({ id: novoId, forn, peso: parseFloat(peso) });
    } else {
        db.bobinas[index].forn = forn;
        db.bobinas[index].peso = parseFloat(peso);
    }
    limparFormBobina();
    renderBobinas();
}

function renderBobinas() {
    const container = document.getElementById('list-bobinas');
    container.innerHTML = db.bobinas.map((b, i) => `
        <div class="data-card">
            <h4>BOBINA ID: ${b.id}</h4>
            <p>Fornecedor: ${b.forn} | Capacidade: ${b.peso} kg</p>
            <div class="card-actions">
                <button class="btn-sm btn-edit" onclick="editBobina(${i})">EDITAR</button>
                <button class="btn-sm btn-del" onclick="deleteBobina(${i})">APAGAR</button>
            </div>
        </div>
    `).join('');
}

function editBobina(i) {
    document.getElementById('f-forn').value = db.bobinas[i].forn;
    document.getElementById('f-peso').value = db.bobinas[i].peso;
    document.getElementById('edit-bobina-index').value = i;
    document.getElementById('btn-save-bobina').innerText = "Atualizar";
    document.getElementById('btn-cancel-bobina').classList.remove('hidden');
}

function deleteBobina(i) {
    if(confirm("Excluir bobina permanentemente?")) {
        db.bobinas.splice(i, 1);
        renderBobinas();
    }
}

function limparFormBobina() {
    document.getElementById('f-forn').value = "";
    document.getElementById('f-peso').value = "";
    document.getElementById('edit-bobina-index').value = "-1";
    document.getElementById('btn-save-bobina').innerText = "Salvar Bobina";
    document.getElementById('btn-cancel-bobina').classList.add('hidden');
}

function renderSelectBobinas() {
    const sel = document.getElementById('sel-bobina-origem');
    sel.innerHTML = db.bobinas.length === 0 ? "<option>Sem bobinas em estoque</option>" : 
        db.bobinas.map(b => `<option value="${b.id}">ID ${b.id} (${b.forn} - ${b.peso}kg)</option>`).join('');
}

// ==========================================
// 2. BLANKING LINE & CÁLCULO DE PERDA INICIAL
// ==========================================
function actionGerarLote(destino) {
    const idMae = document.getElementById('sel-bobina-origem').value;
    const peca = document.getElementById('f-peca').value;
    const pesoBlank = parseFloat(document.getElementById('f-peso-blank').value);
    const qtdReal = parseInt(document.getElementById('f-qtd').value);

    if(!peca || !pesoBlank || isNaN(qtdReal)) return alert("Preencha todos os campos do blanking.");

    const bobina = db.bobinas.find(b => b.id == idMae);
    
    // Matemática do Desperdício
    const qtdEsperada = Math.floor(bobina.peso / pesoBlank);
    const perda = qtdEsperada - qtdReal;

    const loteId = 'L' + Math.floor(Math.random() * 10000);

    // Registra a perda caso a produção real seja menor que a esperada da bobina
    if(perda > 0) {
        db.desperdicios.push({
            etapa: 'Blanking', peca, loteRef: loteId, perda,
            motivo: 'Retalho / Ponta de Bobina',
            esperado: qtdEsperada, real: qtdReal
        });
    }

    db.lotes.push({ id: loteId, idMae, peca, qtd: qtdReal, status: destino });
    
    alert(`Lote gerado! Eficiência da Bobina: ${((qtdReal/qtdEsperada)*100).toFixed(1)}%`);
    document.getElementById('f-peca').value = "";
    document.getElementById('f-peso-blank').value = "";
    document.getElementById('f-qtd').value = "";
    navegar('Menu');
}

// ==========================================
// 3. FILAS DE PROCESSO (TESOURA E PRENSA) & BAIXAS
// ==========================================
function renderFila(etapa) {
    const container = document.getElementById(`queue-${etapa.toLowerCase()}`);
    const itens = db.lotes.filter(l => l.status === etapa);

    container.innerHTML = itens.length === 0 ? 
        "<p style='text-align:center; padding:30px; color:#64748b; font-size:12px;'>Fila limpa. Nenhum lote aguardando.</p>" : 
        itens.map(l => `
            <div class="data-card" style="border-left: 4px solid var(--primary)">
                <span class="tag-step">LOTE: ${l.id}</span>
                <h4>${l.peca}</h4>
                <p>Qtd Recebida: ${l.qtd} un | Origem: Bobina ${l.idMae}</p>
                
                <div class="work-input-group">
                    <label style="font-size:10px; font-weight:bold; color:var(--text-light)">QTD APROVADA NESSA ETAPA:</label>
                    <input type="number" id="aprovado-${l.id}" value="${l.qtd}" max="${l.qtd}">
                    <input type="text" id="motivo-${l.id}" placeholder="Se houver refugo, digite o motivo">
                </div>
                
                <button onclick="concluirEtapa('${etapa}', '${l.id}')" class="btn-fill" style="padding: 12px; font-size: 12px;">
                    ${etapa === 'Tesoura' ? 'CONCLUIR P/ PRENSA' : 'FINALIZAR PRODUÇÃO'}
                </button>
            </div>
        `).join('');
}

function concluirEtapa(etapa, loteId) {
    const index = db.lotes.findIndex(l => l.id === loteId);
    const lote = db.lotes[index];
    
    const qtdAprovada = parseInt(document.getElementById(`aprovado-${loteId}`).value);
    const motivo = document.getElementById(`motivo-${loteId}`).value || 'Refugo de Processo';

    if(qtdAprovada < 0 || qtdAprovada > lote.qtd) return alert("Quantidade inválida.");

    // Calcula se houve perda na etapa atual (Tesoura ou Prensa)
    const perdaEtapa = lote.qtd - qtdAprovada;
    if(perdaEtapa > 0) {
        db.desperdicios.push({
            etapa: etapa, peca: lote.peca, loteRef: lote.id, 
            perda: perdaEtapa, motivo: motivo,
            esperado: lote.qtd, real: qtdAprovada
        });
    }

    // Atualiza a quantidade do lote para a próxima etapa
    lote.qtd = qtdAprovada;

    if(etapa === 'Tesoura') {
        lote.status = 'Prensa';
        alert("Lote processado. Perdas registradas e saldo enviado à Prensa.");
    } else {
        lote.status = 'Finalizado';
        db.estoqueFinal.push(lote);
        db.lotes.splice(index, 1);
        alert("Produção finalizada com sucesso!");
    }
    navegar(etapa);
}

// ==========================================
// 4. DESPERDÍCIO E INVENTÁRIO (DASHBOARDS)
// ==========================================
function renderDesperdicios() {
    const totalPerdas = db.desperdicios.reduce((acc, curr) => acc + curr.perda, 0);
    document.getElementById('dash-waste-count').innerText = totalPerdas;

    const container = document.getElementById('view-waste-list');
    container.innerHTML = db.desperdicios.length === 0 ? 
        "<p style='text-align:center; padding:20px; color:#64748b; font-size:12px'>Nenhuma perda registrada no turno.</p>" :
        db.desperdicios.map(d => `
            <div class="data-card" style="border-left: 4px solid var(--danger)">
                <span class="tag-waste">PERDA NA ETAPA: ${d.etapa.toUpperCase()}</span>
                <h4>${d.peca} (Ref: ${d.loteRef})</h4>
                <p><strong>Motivo:</strong> ${d.motivo}</p>
                <div style="display:flex; justify-content:space-between; font-size:11px; margin-top:10px; padding-top:10px; border-top:1px solid #e2e8f0;">
                    <span>Qtd Esperada: ${d.esperado}</span>
                    <span>Produzido: ${d.real}</span>
                    <strong style="color:var(--danger)">Perda: -${d.perda} un</strong>
                </div>
            </div>
        `).join('');
}

function renderEstoque() {
    document.getElementById('dash-bob-count').innerText = db.bobinas.length;
    document.getElementById('dash-final-count').innerText = db.estoqueFinal.reduce((acc, curr) => acc + curr.qtd, 0);

    const container = document.getElementById('view-estoque-blanks');
    container.innerHTML = db.estoqueFinal.length === 0 ? 
        "<p style='text-align:center; padding:20px; color:#64748b; font-size:12px'>Nenhuma peça aprovada em estoque.</p>" :
        db.estoqueFinal.map(e => `
            <div class="data-card" style="border-left: 5px solid var(--success)">
                <span class="tag-step">APROVADO E LIBERADO</span>
                <h4>${e.peca}</h4>
                <p>Lote Final: ${e.id} | Origem: Bobina ${e.idMae}</p>
                <strong style="color:var(--success); font-size:18px;">${e.qtd} un</strong>
            </div>
        `).join('');
}

function updateBadges() {
    document.getElementById('badge-t').innerText = db.lotes.filter(l => l.status === 'Tesoura').length;
    document.getElementById('badge-p').innerText = db.lotes.filter(l => l.status === 'Prensa').length;
}

navegar('Menu');