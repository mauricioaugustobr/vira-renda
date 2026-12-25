/**
 * ViraRenda — 10 Novas Opções de UI/UX (Opções 04 a 13)
 * Cada opção possui arquitetura UX, paleta de cores e par tipográfico próprios.
 */

export const EXTRA_DESIGN_META = {
  suico: {
    name: '04 · Suíço Internacional',
    hint: 'Tabela comparativa suíça de alta densidade + decisão por números',
    themeColor: '#0047AB',
  },
  botanico: {
    name: '05 · Caderno Botânico',
    hint: 'Fluxo calmo em 3 passos + cartões serenos com anotações pessoais',
    themeColor: '#2D6A4F',
  },
  baralho: {
    name: '06 · Baralho de Oportunidades',
    hint: 'Triagem rápida em cartas (Pular / Salvar) + lista completa',
    themeColor: '#0F766E',
  },
  bussola: {
    name: '07 · Bússola de Decisão',
    hint: 'Quadrante 2×2 (Velocidade × Potencial) sincronizado com a lista',
    themeColor: '#0284C7',
  },
  papelaria: {
    name: '08 · Café & Papelaria',
    hint: 'Neo-brutalismo quente + checklist riscável de execução',
    themeColor: '#1A1614',
  },
  consultor: {
    name: '09 · Consultor Conversacional',
    hint: 'Assistente guiado em perguntas à esquerda + dossiê vivo à direita',
    themeColor: '#059669',
  },
  terminal: {
    name: '10 · Terminal Executivo',
    hint: 'Modo escuro monospace command-first + barras de potencial em R$',
    themeColor: '#0A0C0E',
  },
  oceano: {
    name: '11 · Oceano Profundo',
    hint: 'Modo escuro marinho + quadro Kanban (Explorar → 48h → Rodando)',
    themeColor: '#0B1320',
  },
  revista: {
    name: '12 · Revista Brasileira',
    hint: 'Capa editorial destacando o Top 3 para começar hoje + lista completa',
    themeColor: '#14261C',
  },
  bolso: {
    name: '13 · App Nativo de Bolso',
    hint: 'Experiência mobile-first com barra inferior fixa e Bottom Sheet',
    themeColor: '#007AFF',
  },
};

const EXTRA_STORAGE = {
  notes: 'virarenda_botanico_notes_v1',
  checked: 'virarenda_papelaria_checked_v1',
  kanban: 'virarenda_oceano_kanban_v1',
};

export const extraState = {
  deckIndex: 0,
  quadrant: 'all', // 'all' | 'fast_zero' | 'scale_on' | 'local_fast' | 'local_b2b'
  notes: loadJson(EXTRA_STORAGE.notes, {}),
  checked: new Set(loadJson(EXTRA_STORAGE.checked, [])),
  kanban: loadJson(EXTRA_STORAGE.kanban, {}), // id -> 'test48' | 'running'
  chatCapital: 'any', // 'any' | 'zero'
  chatGoal: 'any', // 'any' | 'fast' | 'recurring'
  chatChannel: 'all', // 'all' | 'online' | 'offline'
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage error
  }
}

function incomeBar(minVal) {
  if (minVal >= 4000) return '█████';
  if (minVal >= 3000) return '████░';
  if (minVal >= 2000) return '███░░';
  if (minVal >= 1200) return '██░░░';
  return '█░░░░';
}

/* ---------- 04 · Suíço Internacional (Swiss Data Matrix) ---------- */
function renderSuico(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const rows =
    state.activeTab === 'saved'
      ? savedList
      : state.activeTab === 'online'
        ? onlineList
        : state.activeTab === 'offline'
          ? offlineList
          : [...onlineList, ...offlineList];

  return `
    <div class="context-banner">
      <div class="context-banner-left">
        <span class="context-kicker">Matriz Comparativa · ${state.plan.skills.join(' + ')}</span>
        <span class="context-heading">30 Online + 30 Off-line estruturadas por retorno e investimento</span>
      </div>
      <div class="context-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar 60 ideias</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-print-plan">Imprimir / PDF</button>
      </div>
    </div>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div class="swiss-table-wrap">
      <table class="swiss-table">
        <thead>
          <tr>
            <th style="width:74px;">ID</th>
            <th>Oportunidade</th>
            <th style="width:168px;">Potencial (R$)</th>
            <th style="width:105px;">Invest.</th>
            <th style="width:105px;">Retorno</th>
            <th style="width:52px;text-align:center;">★</th>
          </tr>
        </thead>
        <tbody>
          ${
            rows.length === 0
              ? `<tr><td colspan="6" style="text-align:center;padding:30px;">Nenhuma oportunidade encontrada com esses filtros.</td></tr>`
              : rows
                  .map((idea) => {
                    const isSaved = state.savedIds.has(idea.id);
                    const isOff = idea.mode === 'offline';
                    return `
                  <tr data-open-detail="${idea.id}">
                    <td>
                      <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'OFF' : 'ON'} ${idea.numberLabel}</span>
                    </td>
                    <td class="swiss-title-cell">
                      <strong>${escapeHtml(idea.title)}</strong>
                      <span>${escapeHtml(idea.category)}${idea.isSynergy ? ' · COMBO' : ''} — ${escapeHtml(idea.summary.slice(0, 110))}${idea.summary.length > 110 ? '…' : ''}</span>
                    </td>
                    <td><span class="idea-income">${escapeHtml(idea.income)}</span></td>
                    <td><span class="badge badge--neutral">${escapeHtml(idea.investment)}</span></td>
                    <td><span class="badge badge--neutral">${escapeHtml(idea.speed)}</span></td>
                    <td style="text-align:center;">
                      <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}" aria-label="Salvar">
                        ${starIconSvg(isSaved)}
                      </button>
                    </td>
                  </tr>`;
                  })
                  .join('')
          }
        </tbody>
      </table>
    </div>
  `;
}

/* ---------- 05 · Caderno Botânico (Organic Calm + Notas Pessoais) ---------- */
function renderBotanico(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const renderCard = (idea) => {
    const isSaved = state.savedIds.has(idea.id);
    const isOff = idea.mode === 'offline';
    const note = extraState.notes[idea.id] || '';
    return `
      <article class="botanico-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} · ${idea.numberLabel}</span>
            <span class="badge badge--neutral">${escapeHtml(idea.category)}</span>
          </div>
          <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}" aria-label="Salvar">
            ${starIconSvg(isSaved)}
          </button>
        </div>
        <h3 data-open-detail="${idea.id}">${escapeHtml(idea.title)}</h3>
        <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${escapeHtml(idea.summary)}</p>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;">
          <span class="idea-income">${escapeHtml(idea.income)}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-open-detail="${idea.id}">Abrir plano 48h →</button>
        </div>
        <input
          type="text"
          class="botanico-note-input"
          data-note-id="${idea.id}"
          placeholder="Anotação pessoal (ex.: oferecer primeiro para clínica X)..."
          value="${escapeHtml(note)}"
        />
      </article>
    `;
  };

  const showOnline = state.activeTab === 'all' || state.activeTab === 'online';
  const showOffline = state.activeTab === 'all' || state.activeTab === 'offline';

  return `
    <div class="botanico-steps">
      <div class="botanico-step">
        <span class="botanico-step-num">1</span>
        <div><strong style="font-size:13px;display:block;">Suas habilidades</strong><span style="font-size:12px;color:var(--text-muted);">${escapeHtml(state.plan.skills.join(', '))}</span></div>
      </div>
      <div class="botanico-step">
        <span class="botanico-step-num">2</span>
        <div><strong style="font-size:13px;display:block;">Ritmo sugerido</strong><span style="font-size:12px;color:var(--text-muted);">${state.plan.stats.zeroInvestmentCount} ideias com investimento R$ 0</span></div>
      </div>
      <div class="botanico-step">
        <span class="botanico-step-num">3</span>
        <div><strong style="font-size:13px;display:block;">Curadoria com notas</strong><span style="font-size:12px;color:var(--text-muted);">Escreva ideias direto em cada cartão</span></div>
      </div>
    </div>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    ${
      state.activeTab === 'saved'
        ? `<div class="botanico-grid">${savedList.map(renderCard).join('') || '<div class="empty-state"><p>Salve ideias na estrela para vê-las aqui.</p></div>'}</div>`
        : `
          ${showOnline ? `<section class="ideas-section-group"><div class="section-header-bar"><div class="section-title-wrap"><span class="mode-dot mode-dot--online"></span><h2 class="section-heading">30 Caminhos Online</h2></div><span class="section-subcount">${onlineList.length}/30</span></div><div class="botanico-grid">${onlineList.map(renderCard).join('')}</div></section>` : ''}
          ${showOffline ? `<section class="ideas-section-group"><div class="section-header-bar"><div class="section-title-wrap"><span class="mode-dot mode-dot--offline"></span><h2 class="section-heading">30 Caminhos Off-line</h2></div><span class="section-subcount">${offlineList.length}/30</span></div><div class="botanico-grid">${offlineList.map(renderCard).join('')}</div></section>` : ''}
        `
    }
  `;
}

/* ---------- 06 · Baralho de Oportunidades (Swipe Deck Triage) ---------- */
function renderBaralho(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const pool =
    state.activeTab === 'online'
      ? onlineList
      : state.activeTab === 'offline'
        ? offlineList
        : state.activeTab === 'saved'
          ? savedList
          : [...onlineList, ...offlineList];

  if (extraState.deckIndex >= pool.length) extraState.deckIndex = 0;
  const current = pool[extraState.deckIndex] || null;
  const upcoming = pool.slice(extraState.deckIndex + 1, extraState.deckIndex + 6);

  return `
    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    ${
      current
        ? `
      <section class="deck-stage" aria-label="Triagem rápida por cartas">
        <div class="deck-card-spotlight">
          <div class="deck-progress">
            <span>CARTA ${extraState.deckIndex + 1} DE ${pool.length}</span>
            <span>${current.mode === 'offline' ? 'OFF-LINE' : 'ONLINE'} #${current.numberLabel}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="badge ${current.mode === 'offline' ? 'badge--offline' : 'badge--online'}">${current.mode === 'offline' ? 'Off-line' : 'Online'}</span>
            <span class="badge badge--neutral">${escapeHtml(current.category)}</span>
            <span class="badge badge--neutral">Invest. ${escapeHtml(current.investment)}</span>
            <span class="badge badge--neutral">Retorno ${escapeHtml(current.speed)}</span>
          </div>
          <h2 class="deck-card-title">${escapeHtml(current.title)}</h2>
          <p style="margin:0;font-size:14.5px;color:var(--text-secondary);">${escapeHtml(current.summary)}</p>
          <div class="first-step-box ${current.mode === 'offline' ? 'first-step-box--offline' : ''}">
            <h4 style="margin:0 0 4px;font-size:11.5px;text-transform:uppercase;">Primeiro passo em 48h</h4>
            <p style="margin:0;font-size:13.5px;">${escapeHtml(current.firstStep)}</p>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
            <span class="idea-income" style="font-size:15px;">${escapeHtml(current.income)}</span>
            <span style="font-size:12px;color:var(--text-muted);">${escapeHtml(current.channels.join(' · '))}</span>
          </div>
          <div class="deck-actions">
            <button type="button" class="deck-btn-skip" id="btn-deck-prev">← Anterior</button>
            <button type="button" class="deck-btn-skip" id="btn-deck-skip">Pular →</button>
            <button type="button" class="deck-btn-save" id="btn-deck-save" data-deck-id="${current.id}">★ Salvar e Próxima</button>
          </div>
        </div>

        <aside class="deck-side-queue">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--text-muted);margin-bottom:10px;">Próximas no baralho</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${upcoming
              .map(
                (item, offset) => `
              <button type="button" data-deck-jump="${extraState.deckIndex + 1 + offset}" style="text-align:left;padding:10px;border-radius:10px;border:1px solid var(--border);background:var(--bg);">
                <div style="font-size:11px;font-weight:700;color:${item.mode === 'offline' ? 'var(--offline)' : 'var(--online)'};">${item.mode === 'offline' ? 'OFF-LINE' : 'ONLINE'} #${item.numberLabel} · ${escapeHtml(item.income)}</div>
                <div style="font-size:13px;font-weight:600;margin-top:2px;">${escapeHtml(item.title)}</div>
              </button>
            `,
              )
              .join('')}
          </div>
          <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar todas (60)</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
          </div>
        </aside>
      </section>
    `
        : `<div class="empty-state"><p>Nenhuma carta neste filtro.</p></div>`
    }

    <section class="ideas-section-group">
      <div class="section-header-bar">
        <div class="section-title-wrap"><h2 class="section-heading">Índice Completo do Baralho (${pool.length})</h2></div>
        <span class="section-subcount">Clique para abrir ou favoritar</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px;">
        ${pool
          .map((idea) => {
            const isSaved = state.savedIds.has(idea.id);
            const isOff = idea.mode === 'offline';
            return `
            <article data-open-detail="${idea.id}" style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:14px;cursor:pointer;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
                <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
              </div>
              <strong style="font-family:var(--font-display);font-size:15px;line-height:1.25;">${escapeHtml(idea.title)}</strong>
              <span class="idea-income">${escapeHtml(idea.income)}</span>
            </article>`;
          })
          .join('')}
      </div>
    </section>
  `;
}

/* ---------- 07 · Bússola de Decisão (Quadrante 2×2 Esforço × Retorno) ---------- */
function renderBussola(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const allNow = [...onlineList, ...offlineList];

  const qFastZero = onlineList.filter((i) => i.investment === 'Zero' && i.speed === 'Rápido');
  const qScaleOn = onlineList.filter((i) => i.recurring || i.speed === 'Escala');
  const qLocalFast = offlineList.filter((i) => i.speed === 'Rápido');
  const qLocalB2b = offlineList.filter((i) => i.incomeMin >= 2500);

  let shown =
    extraState.quadrant === 'fast_zero'
      ? qFastZero
      : extraState.quadrant === 'scale_on'
        ? qScaleOn
        : extraState.quadrant === 'local_fast'
          ? qLocalFast
          : extraState.quadrant === 'local_b2b'
            ? qLocalB2b
            : state.activeTab === 'online'
              ? onlineList
              : state.activeTab === 'offline'
                ? offlineList
                : state.activeTab === 'saved'
                  ? savedList
                  : allNow;

  return `
    <section class="quadrant-grid" aria-label="Quadrante de decisão">
      <button type="button" class="quadrant-box" data-quadrant="fast_zero" aria-pressed="${extraState.quadrant === 'fast_zero'}">
        <div class="quadrant-top"><span class="quadrant-title" style="color:var(--online);">⚡ Online · Rápido &amp; R$ 0</span><span class="quadrant-count">${qFastZero.length}</span></div>
        <span class="quadrant-desc">Comece hoje sem capital inicial para validar primeiras vendas digitais.</span>
      </button>
      <button type="button" class="quadrant-box" data-quadrant="scale_on" aria-pressed="${extraState.quadrant === 'scale_on'}">
        <div class="quadrant-top"><span class="quadrant-title" style="color:var(--online);">📈 Online · Escala &amp; Recorrência</span><span class="quadrant-count">${qScaleOn.length}</span></div>
        <span class="quadrant-desc">Infoprodutos, assinaturas, conteúdo e contratos mensais digitais.</span>
      </button>
      <button type="button" class="quadrant-box quadrant-box--offline" data-quadrant="local_fast" aria-pressed="${extraState.quadrant === 'local_fast'}">
        <div class="quadrant-top"><span class="quadrant-title" style="color:var(--offline);">📍 Off-line · Caixa Rápido Local</span><span class="quadrant-count">${qLocalFast.length}</span></div>
        <span class="quadrant-desc">Serviços diretos no bairro, condomínios e indicações imediatas.</span>
      </button>
      <button type="button" class="quadrant-box quadrant-box--offline" data-quadrant="local_b2b" aria-pressed="${extraState.quadrant === 'local_b2b'}">
        <div class="quadrant-top"><span class="quadrant-title" style="color:var(--offline);">🏢 Off-line · Alto Ticket / B2B</span><span class="quadrant-count">${qLocalB2b.length}</span></div>
        <span class="quadrant-desc">Empresas, eventos, contratos corporativos e parcerias recorrentes.</span>
      </button>
    </section>

    ${
      extraState.quadrant !== 'all'
        ? `<div style="margin-bottom:14px;"><button type="button" class="btn btn-secondary btn-sm" data-quadrant="all">Mostrar todos os 4 quadrantes (60 ideias)</button></div>`
        : ''
    }

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:14px;">
      ${shown
        .map((idea) => {
          const isSaved = state.savedIds.has(idea.id);
          const isOff = idea.mode === 'offline';
          return `
          <article data-open-detail="${idea.id}" style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;cursor:pointer;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
              <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
            </div>
            <h3 style="margin:0;font-family:var(--font-display);font-size:16px;line-height:1.28;">${escapeHtml(idea.title)}</h3>
            <p style="margin:0;font-size:13px;color:var(--text-secondary);">${escapeHtml(idea.summary)}</p>
            <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;">
              <span class="idea-income">${escapeHtml(idea.income)}</span>
              <span style="font-size:12px;font-weight:700;color:${isOff ? 'var(--offline)' : 'var(--online)'};">Roteiro →</span>
            </div>
          </article>`;
        })
        .join('')}
    </div>
  `;
}

/* ---------- 08 · Café & Papelaria (Neo-Brutalismo + Checklist Riscável) ---------- */
function renderPapelaria(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const list =
    state.activeTab === 'online'
      ? onlineList
      : state.activeTab === 'offline'
        ? offlineList
        : state.activeTab === 'saved'
          ? savedList
          : [...onlineList, ...offlineList];

  return `
    <div class="context-banner">
      <div class="context-banner-left">
        <span class="context-kicker">Caderno de Ação · ${extraState.checked.size} marcadas como testadas</span>
        <span class="context-heading">60 ideias para ${escapeHtml(state.plan.skills.join(' + '))}</span>
      </div>
      <div class="context-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar 60 ideias</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
      </div>
    </div>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div class="papelaria-grid">
      ${list
        .map((idea) => {
          const isSaved = state.savedIds.has(idea.id);
          const isChecked = extraState.checked.has(idea.id);
          const isOff = idea.mode === 'offline';
          return `
          <article class="papelaria-card ${isChecked ? 'is-checked' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}" style="border:1.5px solid #1a1614;">${isOff ? 'OFF-LINE' : 'ONLINE'} #${idea.numberLabel}</span>
                ${idea.isSynergy ? '<span class="badge badge--synergy" style="border:1.5px solid #1a1614;">COMBO</span>' : `<span class="badge badge--neutral">${escapeHtml(idea.category)}</span>`}
              </div>
              <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
            </div>
            <h3 data-open-detail="${idea.id}" style="margin:0;font-family:var(--font-display);font-size:17px;line-height:1.25;cursor:pointer;">${escapeHtml(idea.title)}</h3>
            <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${escapeHtml(idea.summary)}</p>
            <div class="papelaria-check-row">
              <label class="papelaria-check-label">
                <input type="checkbox" data-toggle-check="${idea.id}" ${isChecked ? 'checked' : ''} />
                <span>${isChecked ? 'Testada!' : 'Marcar testada'}</span>
              </label>
              <span class="idea-income">${escapeHtml(idea.income)}</span>
            </div>
          </article>`;
        })
        .join('')}
    </div>
  `;
}

/* ---------- 09 · Consultor Conversacional (Guided Chat + Dossiê Vivo) ---------- */
function renderConsultor(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg } = ctx;
  const applyChatFilters = (arr) =>
    arr.filter((item) => {
      if (extraState.chatCapital === 'zero' && item.investment !== 'Zero') return false;
      if (extraState.chatGoal === 'fast' && item.speed !== 'Rápido') return false;
      if (extraState.chatGoal === 'recurring' && !item.recurring) return false;
      return true;
    });

  const chatOnline = applyChatFilters(onlineList);
  const chatOffline = applyChatFilters(offlineList);
  const displayed =
    extraState.chatChannel === 'online'
      ? chatOnline
      : extraState.chatChannel === 'offline'
        ? chatOffline
        : [...chatOnline, ...chatOffline];

  return `
    <div class="consultor-split">
      <aside class="consultor-chat-panel" aria-label="Consultor interativo">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--online);letter-spacing:0.05em;">Consultor ViraRenda</div>
        <div class="chat-bubble-bot">
          Analisei suas habilidades: <strong>${escapeHtml(state.plan.skills.join(' + '))}</strong>. Preparei <strong>30 caminhos online</strong> e <strong>30 off-line</strong>. Quer que eu filtre pelo seu momento atual?
        </div>
        <div class="chat-bubble-user">Sim! Vamos calibrar meu plano.</div>

        <div class="chat-bubble-bot">
          <div style="font-weight:700;margin-bottom:6px;">1. Quanto você quer investir agora?</div>
          <div class="chat-quick-replies">
            <button type="button" class="chat-reply-btn" data-chat-capital="zero" aria-pressed="${extraState.chatCapital === 'zero'}">Quero começar com R$ 0</button>
            <button type="button" class="chat-reply-btn" data-chat-capital="any" aria-pressed="${extraState.chatCapital === 'any'}">Qualquer investimento</button>
          </div>
        </div>

        <div class="chat-bubble-bot">
          <div style="font-weight:700;margin-bottom:6px;">2. Qual sua prioridade principal?</div>
          <div class="chat-quick-replies">
            <button type="button" class="chat-reply-btn" data-chat-goal="fast" aria-pressed="${extraState.chatGoal === 'fast'}">Dinheiro rápido</button>
            <button type="button" class="chat-reply-btn" data-chat-goal="recurring" aria-pressed="${extraState.chatGoal === 'recurring'}">Renda recorrente</button>
            <button type="button" class="chat-reply-btn" data-chat-goal="any" aria-pressed="${extraState.chatGoal === 'any'}">Ver todas</button>
          </div>
        </div>

        <div class="chat-bubble-bot">
          <div style="font-weight:700;margin-bottom:6px;">3. Onde prefere atuar primeiro?</div>
          <div class="chat-quick-replies">
            <button type="button" class="chat-reply-btn" data-chat-channel="all" aria-pressed="${extraState.chatChannel === 'all'}">Online + Off-line (${chatOnline.length + chatOffline.length})</button>
            <button type="button" class="chat-reply-btn" data-chat-channel="online" aria-pressed="${extraState.chatChannel === 'online'}">Só Online (${chatOnline.length})</button>
            <button type="button" class="chat-reply-btn" data-chat-channel="offline" aria-pressed="${extraState.chatChannel === 'offline'}">Só Off-line (${chatOffline.length})</button>
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:6px;">
          <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar 60 ideias</button>
          <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
        </div>
      </aside>

      <div>
        <div class="section-header-bar">
          <div class="section-title-wrap"><h2 class="section-heading">Recomendações ao vivo (${displayed.length})</h2></div>
          <span class="section-subcount">Salvas: ${savedList.length}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${displayed
            .map((idea) => {
              const isSaved = state.savedIds.has(idea.id);
              const isOff = idea.mode === 'offline';
              return `
              <article data-open-detail="${idea.id}" style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:15px 16px;cursor:pointer;display:flex;justify-content:space-between;gap:14px;align-items:flex-start;">
                <div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                    <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
                    <span class="badge badge--neutral">${escapeHtml(idea.category)}</span>
                    <span class="badge badge--neutral">Invest. ${escapeHtml(idea.investment)}</span>
                  </div>
                  <h3 style="margin:0 0 4px;font-family:var(--font-display);font-size:16px;">${escapeHtml(idea.title)}</h3>
                  <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${escapeHtml(idea.summary)}</p>
                </div>
                <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0;">
                  <span class="idea-income">${escapeHtml(idea.income)}</span>
                  <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
                </div>
              </article>`;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

/* ---------- 10 · Terminal Executivo (Monospace Dark · Command-First) ---------- */
function renderTerminal(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const rows =
    state.activeTab === 'online'
      ? onlineList
      : state.activeTab === 'offline'
        ? offlineList
        : state.activeTab === 'saved'
          ? savedList
          : [...onlineList, ...offlineList];

  return `
    <div class="terminal-bar-hint">
      <span><strong style="color:var(--online);">$</strong> virarenda --skills "${escapeHtml(state.plan.skills.join(', '))}"</span>
      <span><span class="terminal-kbd">ON:30</span> <span class="terminal-kbd">OFF:30</span></span>
      <span style="margin-left:auto;display:flex;gap:8px;">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">cp --all-60</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">export .txt</button>
      </span>
    </div>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div class="terminal-list">
      ${rows
        .map((idea) => {
          const isSaved = state.savedIds.has(idea.id);
          const isOff = idea.mode === 'offline';
          return `
          <div class="terminal-row ${isOff ? 'terminal-row--offline' : ''}" data-open-detail="${idea.id}">
            <span class="terminal-code">[${isOff ? 'OF' : 'ON'}-${idea.numberLabel}]</span>
            <div style="min-width:0;">
              <div style="font-weight:600;font-size:14.5px;color:var(--text);">${escapeHtml(idea.title)}</div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${escapeHtml(idea.category)} · Invest. ${escapeHtml(idea.investment)} · ${escapeHtml(idea.channels.slice(0, 3).join(', '))}</div>
            </div>
            <span class="idea-income terminal-income-col">${escapeHtml(idea.income)}</span>
            <span class="terminal-meter" title="Potencial relativo">${incomeBar(idea.incomeMin)}</span>
            <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
          </div>`;
        })
        .join('')}
    </div>
  `;
}

/* ---------- 11 · Oceano Profundo (Nordic Navy · Quadro Kanban 3 Colunas) ---------- */
function renderOceano(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, renderControlsHtml } = ctx;
  const source =
    state.activeTab === 'online'
      ? onlineList
      : state.activeTab === 'offline'
        ? offlineList
        : state.activeTab === 'saved'
          ? savedList
          : [...onlineList, ...offlineList];

  const colExplore = [];
  const colTest = [];
  const colRunning = [];

  source.forEach((idea) => {
    const stage = extraState.kanban[idea.id];
    if (stage === 'running') colRunning.push(idea);
    else if (stage === 'test48') colTest.push(idea);
    else colExplore.push(idea);
  });

  const renderKanbanCard = (idea, stage) => {
    const isOff = idea.mode === 'offline';
    return `
      <article class="kanban-card ${isOff ? 'kanban-card--offline' : ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
          <span class="idea-income" style="font-size:12px;">${escapeHtml(idea.income)}</span>
        </div>
        <h3 data-open-detail="${idea.id}">${escapeHtml(idea.title)}</h3>
        <div class="kanban-move-row">
          ${stage !== 'explore' ? `<button type="button" class="btn btn-ghost btn-sm" data-kanban-move="${idea.id}:explore">← Voltar</button>` : ''}
          ${stage !== 'test48' ? `<button type="button" class="btn btn-secondary btn-sm" data-kanban-move="${idea.id}:test48">Testar 48h →</button>` : ''}
          ${stage !== 'running' ? `<button type="button" class="btn btn-primary btn-sm" data-kanban-move="${idea.id}:running">Rodando ✓</button>` : ''}
        </div>
      </article>
    `;
  };

  return `
    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div class="kanban-board">
      <section class="kanban-col">
        <div class="kanban-col-head">
          <h2>Explorar Oportunidades</h2>
          <span class="badge badge--neutral">${colExplore.length}</span>
        </div>
        <div class="kanban-list">${colExplore.map((i) => renderKanbanCard(i, 'explore')).join('')}</div>
      </section>

      <section class="kanban-col">
        <div class="kanban-col-head">
          <h2 style="color:var(--online);">Testar em 48h</h2>
          <span class="badge badge--online">${colTest.length}</span>
        </div>
        <div class="kanban-list">
          ${colTest.length ? colTest.map((i) => renderKanbanCard(i, 'test48')).join('') : `<p style="font-size:12.5px;color:var(--text-muted);margin:8px 0;">Clique em "Testar 48h →" em qualquer ideia para trazer para cá.</p>`}
        </div>
      </section>

      <section class="kanban-col">
        <div class="kanban-col-head">
          <h2 style="color:var(--offline);">Em Execução</h2>
          <span class="badge badge--offline">${colRunning.length}</span>
        </div>
        <div class="kanban-list">
          ${colRunning.length ? colRunning.map((i) => renderKanbanCard(i, 'running')).join('') : `<p style="font-size:12.5px;color:var(--text-muted);margin:8px 0;">Mova para cá as ideias que você já colocou no ar.</p>`}
        </div>
      </section>
    </div>
  `;
}

/* ---------- 12 · Revista Brasileira (Top 3 em Destaque + Editorial) ---------- */
function renderRevista(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const topCombo = state.plan.online.find((i) => i.isSynergy) || state.plan.online[0];
  const topOnline = state.plan.online.find((i) => i.id !== topCombo?.id) || state.plan.online[1];
  const topOffline = state.plan.offline[0];

  const list =
    state.activeTab === 'online'
      ? onlineList
      : state.activeTab === 'offline'
        ? offlineList
        : state.activeTab === 'saved'
          ? savedList
          : [...onlineList, ...offlineList];

  return `
    <section class="revista-top3" aria-label="Top 3 para começar hoje">
      ${
        topCombo
          ? `<article class="revista-feature-card revista-feature-card--hero" data-open-detail="${topCombo.id}">
              <span class="revista-gold-tag">Destaque Nº 1 · Para começar hoje</span>
              <h3>${escapeHtml(topCombo.title)}</h3>
              <p class="revista-feature-desc">${escapeHtml(topCombo.summary)}</p>
              <div style="margin-top:auto;font-family:var(--font-mono);font-size:13.5px;color:#eab308;font-weight:700;">${escapeHtml(topCombo.income)} · Ver roteiro →</div>
            </article>`
          : ''
      }
      ${
        topOnline
          ? `<article class="revista-feature-card" data-open-detail="${topOnline.id}">
              <span class="badge badge--online">Top Online #${topOnline.numberLabel}</span>
              <h3>${escapeHtml(topOnline.title)}</h3>
              <p class="revista-feature-desc">${escapeHtml(topOnline.summary)}</p>
              <div style="margin-top:auto;" class="idea-income">${escapeHtml(topOnline.income)}</div>
            </article>`
          : ''
      }
      ${
        topOffline
          ? `<article class="revista-feature-card" data-open-detail="${topOffline.id}">
              <span class="badge badge--offline">Top Off-line #${topOffline.numberLabel}</span>
              <h3>${escapeHtml(topOffline.title)}</h3>
              <p class="revista-feature-desc">${escapeHtml(topOffline.summary)}</p>
              <div style="margin-top:auto;" class="idea-income">${escapeHtml(topOffline.income)}</div>
            </article>`
          : ''
      }
    </section>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}

    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;">
      ${list
        .map((idea) => {
          const isSaved = state.savedIds.has(idea.id);
          const isOff = idea.mode === 'offline';
          return `
          <article data-open-detail="${idea.id}" style="background:var(--surface);border:1px solid var(--border);border-radius:14px;padding:16px;cursor:pointer;display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
              <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
            </div>
            <h3 style="margin:0;font-family:var(--font-display);font-size:18px;line-height:1.24;">${escapeHtml(idea.title)}</h3>
            <p style="margin:0;font-size:13.5px;color:var(--text-secondary);">${escapeHtml(idea.summary)}</p>
            <div style="margin-top:auto;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;">
              <span class="idea-income">${escapeHtml(idea.income)}</span>
              <span style="font-size:12px;color:var(--text-muted);">Invest. ${escapeHtml(idea.investment)}</span>
            </div>
          </article>`;
        })
        .join('')}
    </div>
  `;
}

/* ---------- 13 · App Nativo de Bolso (Mobile-First + Bottom Sheet) ---------- */
function renderBolso(ctx) {
  const { onlineList, offlineList, savedList, state, escapeHtml, starIconSvg, renderControlsHtml } = ctx;
  const renderRows = (items) => `
    <div class="bolso-group-card">
      ${items
        .map((idea) => {
          const isSaved = state.savedIds.has(idea.id);
          const isOff = idea.mode === 'offline';
          return `
          <article class="bolso-list-row" data-open-detail="${idea.id}">
            <div style="min-width:0;">
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                <span class="badge ${isOff ? 'badge--offline' : 'badge--online'}">${isOff ? 'Off-line' : 'Online'} ${idea.numberLabel}</span>
                <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:var(--text-secondary);">${escapeHtml(idea.income)}</span>
              </div>
              <h3 class="bolso-row-title">${escapeHtml(idea.title)}</h3>
              <div style="font-size:12.5px;color:var(--text-muted);">${escapeHtml(idea.category)} · Invest. ${escapeHtml(idea.investment)} · Toque para plano 48h</div>
            </div>
            <button type="button" class="fav-btn" data-toggle-save="${idea.id}" aria-pressed="${isSaved}">${starIconSvg(isSaved)}</button>
          </article>`;
        })
        .join('')}
    </div>
  `;

  const showOnline = state.activeTab === 'all' || state.activeTab === 'online';
  const showOffline = state.activeTab === 'all' || state.activeTab === 'offline';

  return `
    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}
    ${
      state.activeTab === 'saved'
        ? savedList.length
          ? renderRows(savedList)
          : `<div class="empty-state"><h3>Meu Plano vazio</h3><p>Toque na estrela nas ideias para salvar aqui.</p></div>`
        : `
          ${showOnline ? `<section class="ideas-section-group"><div class="section-header-bar"><div class="section-title-wrap"><span class="mode-dot mode-dot--online"></span><h2 class="section-heading">Online (30)</h2></div><span class="section-subcount">${onlineList.length}/30</span></div>${renderRows(onlineList)}</section>` : ''}
          ${showOffline ? `<section class="ideas-section-group"><div class="section-header-bar"><div class="section-title-wrap"><span class="mode-dot mode-dot--offline"></span><h2 class="section-heading">Off-line (30)</h2></div><span class="section-subcount">${offlineList.length}/30</span></div>${renderRows(offlineList)}</section>` : ''}
        `
    }
  `;
}

export function renderExtraDesignView(designKey, ctx) {
  switch (designKey) {
    case 'suico': return renderSuico(ctx);
    case 'botanico': return renderBotanico(ctx);
    case 'baralho': return renderBaralho(ctx);
    case 'bussola': return renderBussola(ctx);
    case 'papelaria': return renderPapelaria(ctx);
    case 'consultor': return renderConsultor(ctx);
    case 'terminal': return renderTerminal(ctx);
    case 'oceano': return renderOceano(ctx);
    case 'revista': return renderRevista(ctx);
    case 'bolso': return renderBolso(ctx);
    default: return null;
  }
}

export function bindExtraDesignEvents(rootEl, { renderResults, toggleSaveIdea, showToast }) {
  // Botânico inline notes
  rootEl.querySelectorAll('[data-note-id]').forEach((input) => {
    input.addEventListener('input', (e) => {
      extraState.notes[input.dataset.noteId] = e.target.value;
      saveJson(EXTRA_STORAGE.notes, extraState.notes);
    });
  });

  // Baralho controls
  const deckPrev = document.getElementById('btn-deck-prev');
  if (deckPrev) {
    deckPrev.addEventListener('click', () => {
      extraState.deckIndex = Math.max(0, extraState.deckIndex - 1);
      renderResults();
    });
  }
  const deckSkip = document.getElementById('btn-deck-skip');
  if (deckSkip) {
    deckSkip.addEventListener('click', () => {
      extraState.deckIndex += 1;
      renderResults();
    });
  }
  const deckSave = document.getElementById('btn-deck-save');
  if (deckSave) {
    deckSave.addEventListener('click', () => {
      toggleSaveIdea(deckSave.dataset.deckId);
      extraState.deckIndex += 1;
      renderResults();
    });
  }
  rootEl.querySelectorAll('[data-deck-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      extraState.deckIndex = Number(btn.dataset.deckJump);
      renderResults();
    });
  });

  // Bússola quadrant selector
  rootEl.querySelectorAll('[data-quadrant]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.quadrant;
      extraState.quadrant = extraState.quadrant === q ? 'all' : q;
      renderResults();
    });
  });

  // Papelaria checkable execution boxes
  rootEl.querySelectorAll('[data-toggle-check]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const id = cb.dataset.toggleCheck;
      if (cb.checked) extraState.checked.add(id);
      else extraState.checked.delete(id);
      saveJson(EXTRA_STORAGE.checked, Array.from(extraState.checked));
      renderResults();
    });
  });

  // Consultor chat quick replies
  rootEl.querySelectorAll('[data-chat-capital]').forEach((btn) => {
    btn.addEventListener('click', () => {
      extraState.chatCapital = btn.dataset.chatCapital;
      renderResults();
    });
  });
  rootEl.querySelectorAll('[data-chat-goal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      extraState.chatGoal = btn.dataset.chatGoal;
      renderResults();
    });
  });
  rootEl.querySelectorAll('[data-chat-channel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      extraState.chatChannel = btn.dataset.chatChannel;
      renderResults();
    });
  });

  // Oceano Kanban stage moves
  rootEl.querySelectorAll('[data-kanban-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [id, stage] = btn.dataset.kanbanMove.split(':');
      if (stage === 'explore') delete extraState.kanban[id];
      else extraState.kanban[id] = stage;
      saveJson(EXTRA_STORAGE.kanban, extraState.kanban);
      showToast(stage === 'running' ? 'Movida para Em Execução!' : stage === 'test48' ? 'Movida para Testar em 48h' : 'Voltou para Explorar');
      renderResults();
    });
  });
}
