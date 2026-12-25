/**
 * ViraRenda — Controlador Interativo das 3 Opções de UX e UI
 * Designs:
 *  1. editorial — Relatório Editorial Financeiro + Gaveta Lateral (Slide-over Drawer)
 *  2. estudio   — Estúdio Tátil em Grade de Cartões + Modal Focado
 *  3. noturno   — Ateliê Noturno Split-View + Comparação Lado a Lado + Acordeão Inline
 */

import { QUICK_EXAMPLES, POPULAR_SKILLS } from './domains.js';
import { generateMonetizationPlan, parseSkillsInput, normalizeText } from './engine.js';
import { EXTRA_DESIGN_META, renderExtraDesignView, bindExtraDesignEvents } from './extra-designs.js';

const STORAGE_KEYS = {
  design: 'virarenda_design_v1',
  skills: 'virarenda_skills_v1',
  saved: 'virarenda_saved_v1',
};

const DESIGN_META = {
  editorial: {
    name: '01 · Editorial Financeiro',
    hint: 'Relatório guiado em lista editorial + gaveta lateral de 48h',
    themeColor: '#0D6A4E',
  },
  estudio: {
    name: '02 · Estúdio Tátil',
    hint: 'Grade escaneável de cartões + filtros rápidos + modal focado',
    themeColor: '#1D4ED8',
  },
  noturno: {
    name: '03 · Ateliê Noturno',
    hint: 'Painel dividido + Online vs. Off-line lado a lado + expansão inline',
    themeColor: '#0D1014',
  },
  ...EXTRA_DESIGN_META,
};

const state = {
  design: 'editorial',
  skills: [],
  isDemo: false,
  plan: null,
  activeTab: 'all', // 'all' | 'online' | 'offline' | 'saved'
  filters: {
    zeroInvest: false,
    fastReturn: false,
    recurring: false,
    synergyOnly: false,
  },
  searchQuery: '',
  sortBy: 'relevance', // 'relevance' | 'income_desc' | 'fast_first' | 'zero_first'
  savedIds: new Set(),
  expandedIds: new Set(),
  activeDetailId: null,
};

// DOM References
const els = {
  body: document.body,
  switcherHint: document.getElementById('switcher-ux-hint'),
  designSelect: document.getElementById('design-select'),
  bolsoNavBtns: Array.from(document.querySelectorAll('[data-bolso-tab]')),
  bolsoSavedCount: document.getElementById('bolso-saved-count'),
  skillForm: document.getElementById('skill-form'),
  skillInputWrap: document.getElementById('skill-input-wrap'),
  skillTagsContainer: document.getElementById('skill-tags-container'),
  skillTextInput: document.getElementById('skill-text-input'),
  quickExamples: document.getElementById('quick-examples'),
  demoNotice: document.getElementById('demo-notice'),
  btnClearSkills: document.getElementById('btn-clear-skills'),
  btnShareLink: document.getElementById('btn-share-link'),
  btnOpenSavedTab: document.getElementById('btn-open-saved-tab'),
  headerSavedCount: document.getElementById('header-saved-count'),
  resultsRoot: document.getElementById('results-root'),
  detailOverlay: document.getElementById('detail-overlay'),
  detailBadges: document.getElementById('detail-badges'),
  detailTitle: document.getElementById('detail-title'),
  detailBody: document.getElementById('detail-body'),
  detailFooter: document.getElementById('detail-footer'),
  btnCloseDetail: document.getElementById('btn-close-detail'),
  planDock: document.getElementById('plan-dock'),
  planDockText: document.getElementById('plan-dock-text'),
  btnDockView: document.getElementById('btn-dock-view'),
  btnDockCopy: document.getElementById('btn-dock-copy'),
  btnDockDownload: document.getElementById('btn-dock-download'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    els.toast.classList.remove('is-visible');
  }, 2600);
}

function starIconSvg(filled) {
  if (filled) {
    return `<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
}

function chevronSvg() {
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`;
}

function searchSvg() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`;
}

/* ---------- Persistence & URL Sync ---------- */

function syncUrl() {
  const url = new URL(window.location.href);
  url.searchParams.set('design', state.design);
  if (state.skills.length > 0 && !state.isDemo) {
    url.searchParams.set('habilidades', state.skills.join(', '));
  } else {
    url.searchParams.delete('habilidades');
  }
  window.history.replaceState({}, '', url.toString());
}

function saveLocalState() {
  try {
    localStorage.setItem(STORAGE_KEYS.design, state.design);
    if (!state.isDemo && state.skills.length > 0) {
      localStorage.setItem(STORAGE_KEYS.skills, JSON.stringify(state.skills));
    }
    localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(Array.from(state.savedIds)));
  } catch {
    // Ignore storage quota errors
  }
}

function setDesign(designKey, announce = false) {
  if (!DESIGN_META[designKey]) return;
  state.design = designKey;
  els.body.setAttribute('data-design', designKey);
  els.switcherHint.textContent = DESIGN_META[designKey].hint;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', DESIGN_META[designKey].themeColor);

  if (els.designSelect) {
    els.designSelect.value = designKey;
  }

  if (state.activeDetailId && designKey === 'noturno') {
    closeDetailOverlay();
  }

  saveLocalState();
  syncUrl();
  renderResults();
  if (announce) {
    showToast(`Design ativo: ${DESIGN_META[designKey].name}`);
  }
}

/* ---------- Skill Tag Management ---------- */

function renderSkillTags() {
  els.skillTagsContainer.innerHTML = state.skills
    .map(
      (skill, idx) => `
      <span class="skill-tag">
        <span>${escapeHtml(skill)}</span>
        <button type="button" class="skill-tag-remove" data-remove-skill-idx="${idx}" aria-label="Remover ${escapeHtml(skill)}">×</button>
      </span>
    `,
    )
    .join('');

  els.demoNotice.hidden = !state.isDemo;
  els.skillTextInput.placeholder =
    state.skills.length === 0
      ? 'Ex.: Excel, inglês, cozinhar, design, cortar cabelo...'
      : 'Adicionar outra habilidade...';
}

function commitInputTextToTags() {
  const raw = els.skillTextInput.value.trim();
  if (!raw) return false;
  const parsed = parseSkillsInput(raw);
  if (parsed.length === 0) return false;

  if (state.isDemo) {
    state.skills = [];
    state.isDemo = false;
  }

  const combined = parseSkillsInput([...state.skills, ...parsed]);
  state.skills = combined;
  els.skillTextInput.value = '';
  renderSkillTags();
  return true;
}

function runGeneration({ isDemo = false, keepSaved = false } = {}) {
  if (state.skills.length === 0) {
    state.plan = null;
    renderResults();
    updateSavedIndicators();
    return;
  }

  const prevSkillsKey = state.plan ? state.plan.skills.join('|') : '';
  const plan = generateMonetizationPlan(state.skills);
  state.plan = plan;
  state.isDemo = isDemo;

  if (!keepSaved && prevSkillsKey && prevSkillsKey !== plan.skills.join('|')) {
    // Mantém apenas favoritos que ainda existem no novo plano
    const validIds = new Set([...plan.online, ...plan.offline].map((i) => i.id));
    state.savedIds = new Set(Array.from(state.savedIds).filter((id) => validIds.has(id)));
  }

  // No Ateliê Noturno, deixa o primeiro item de cada lado pré-expandido para mostrar a UX inline
  state.expandedIds = new Set();
  if (plan.online[0]) state.expandedIds.add(plan.online[0].id);
  if (plan.offline[0]) state.expandedIds.add(plan.offline[0].id);

  renderSkillTags();
  saveLocalState();
  syncUrl();
  updateSavedIndicators();
  renderResults();
}

/* ---------- Filtering & Sorting ---------- */

function getAllIdeas() {
  if (!state.plan) return [];
  return [...state.plan.online, ...state.plan.offline];
}

function findIdeaById(id) {
  return getAllIdeas().find((item) => item.id === id) || null;
}

function filterAndSort(list) {
  const q = normalizeText(state.searchQuery);

  let filtered = list.filter((item) => {
    if (state.filters.zeroInvest && item.investment !== 'Zero') return false;
    if (state.filters.fastReturn && item.speed !== 'Rápido') return false;
    if (state.filters.recurring && !item.recurring) return false;
    if (state.filters.synergyOnly && !item.isSynergy) return false;

    if (q) {
      const hay = normalizeText(
        `${item.title} ${item.category} ${item.summary} ${item.firstStep} ${item.channels.join(' ')} ${item.skillFocus}`,
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const speedRank = { Rápido: 3, Médio: 2, Escala: 1 };
  const invRank = { Zero: 3, Baixo: 2, Médio: 1 };

  filtered = [...filtered];
  if (state.sortBy === 'income_desc') {
    filtered.sort((a, b) => b.incomeMin - a.incomeMin || a.number - b.number);
  } else if (state.sortBy === 'fast_first') {
    filtered.sort((a, b) => (speedRank[b.speed] || 0) - (speedRank[a.speed] || 0) || b.incomeMin - a.incomeMin);
  } else if (state.sortBy === 'zero_first') {
    filtered.sort((a, b) => (invRank[b.investment] || 0) - (invRank[a.investment] || 0) || b.incomeMin - a.incomeMin);
  } else {
    filtered.sort((a, b) => a.number - b.number);
  }

  return filtered;
}

/* ---------- Favorites & Plan Export ---------- */

function toggleSaveIdea(id) {
  if (state.savedIds.has(id)) {
    state.savedIds.delete(id);
    showToast('Removida do Meu Plano');
  } else {
    state.savedIds.add(id);
    showToast('Salva no Meu Plano');
  }
  saveLocalState();
  updateSavedIndicators();
  renderResults();
  if (state.activeDetailId === id) {
    renderDetailContent(findIdeaById(id));
  }
}

function getSavedIdeas() {
  return getAllIdeas().filter((item) => state.savedIds.has(item.id));
}

function updateSavedIndicators() {
  const saved = getSavedIdeas();
  const count = saved.length;
  els.headerSavedCount.textContent = String(count);
  if (els.bolsoSavedCount) els.bolsoSavedCount.textContent = String(count);
  els.bolsoNavBtns.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.bolsoTab === state.activeTab));
  });
  els.planDockText.textContent =
    count === 1 ? '1 ideia salva no Meu Plano' : `${count} ideias salvas no Meu Plano`;

  // No Ateliê Noturno, o resumo do plano já fica sempre visível na sidebar esquerda (no desktop)
  const hideDockInNoturno = state.design === 'noturno' && window.innerWidth > 920;
  els.planDock.classList.toggle('is-visible', count > 0 && !hideDockInNoturno);
}

function buildPlainTextExport(onlySaved = false) {
  if (!state.plan) return '';
  const skillsLabel = state.plan.skills.join(', ');
  const lines = [
    `VIRARENDA — PLANO DE MONETIZAÇÃO`,
    `Habilidades: ${skillsLabel}`,
    `Gerado em: ${new Date().toLocaleDateString('pt-BR')}`,
    `============================================================`,
    ``,
  ];

  const renderBlock = (heading, items) => {
    lines.push(heading);
    lines.push(`------------------------------------------------------------`);
    items.forEach((item) => {
      lines.push(
        `[${item.mode === 'online' ? 'ONLINE' : 'OFF-LINE'} #${item.numberLabel}] ${item.title}`,
      );
      lines.push(`Potencial: ${item.income} | Investimento: ${item.investment} | Retorno: ${item.speed}`);
      lines.push(`Como funciona: ${item.summary}`);
      lines.push(`Primeiro passo (48h): ${item.firstStep}`);
      lines.push(`Canais: ${item.channels.join(', ')}`);
      lines.push(``);
    });
  };

  if (onlySaved) {
    const saved = getSavedIdeas();
    if (saved.length === 0) return '';
    renderBlock(`MEU PLANO SELECIONADO (${saved.length} IDEIAS)`, saved);
  } else {
    renderBlock(`30 FORMAS DE GANHAR DINHEIRO ONLINE`, state.plan.online);
    renderBlock(`30 FORMAS DE GANHAR DINHEIRO OFF-LINE`, state.plan.offline);
  }

  return lines.join('\n');
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg);
  }
}

function downloadTxt(onlySaved = false) {
  const content = buildPlainTextExport(onlySaved);
  if (!content) {
    showToast('Salve pelo menos uma ideia primeiro');
    return;
  }
  const slug = normalizeText(state.plan.skills.join('-')).replace(/[^a-z0-9-]+/g, '-').slice(0, 40) || 'habilidades';
  const filename = onlySaved ? `virarenda-meu-plano-${slug}.txt` : `virarenda-60-ideias-${slug}.txt`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast(`Arquivo ${filename} baixado`);
}

/* ---------- Detail Overlay (Drawer / Modal) ---------- */

function renderDetailContent(idea) {
  if (!idea) return;
  const isSaved = state.savedIds.has(idea.id);
  const isOffline = idea.mode === 'offline';

  els.detailBadges.innerHTML = `
    <span class="badge ${isOffline ? 'badge--offline' : 'badge--online'}">${isOffline ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
    <span class="badge badge--neutral">${escapeHtml(idea.category)}</span>
    ${idea.isSynergy ? '<span class="badge badge--synergy">Combo de habilidades</span>' : ''}
  `;

  els.detailTitle.textContent = idea.title;

  els.detailBody.innerHTML = `
    <div class="detail-kpi-grid">
      <div class="detail-kpi">
        <div class="detail-kpi-label">Potencial estimado</div>
        <div class="detail-kpi-val">${escapeHtml(idea.income)}</div>
      </div>
      <div class="detail-kpi">
        <div class="detail-kpi-label">Investimento inicial</div>
        <div class="detail-kpi-val">${escapeHtml(idea.investment)}</div>
      </div>
      <div class="detail-kpi">
        <div class="detail-kpi-label">Velocidade / Modelo</div>
        <div class="detail-kpi-val">${escapeHtml(idea.speed)}${idea.recurring ? ' · Recorrente' : ''}</div>
      </div>
    </div>

    <div class="detail-block">
      <h4>Como funciona na prática</h4>
      <p>${escapeHtml(idea.summary)}</p>
    </div>

    <div class="detail-block first-step-box ${isOffline ? 'first-step-box--offline' : ''}">
      <h4>Primeiro passo em 48 horas</h4>
      <p>${escapeHtml(idea.firstStep)}</p>
    </div>

    <div class="detail-block">
      <h4>Canais e plataformas recomendados</h4>
      <div class="channel-pills">
        ${idea.channels.map((ch) => `<span class="channel-pill">${escapeHtml(ch)}</span>`).join('')}
      </div>
    </div>

    <div class="detail-block">
      <h4>Habilidade aplicada</h4>
      <p>${escapeHtml(idea.skillFocus)}</p>
    </div>
  `;

  els.detailFooter.innerHTML = `
    <button type="button" class="btn btn-secondary btn-sm" id="btn-detail-copy">
      Copiar esta ideia
    </button>
    <button type="button" class="btn ${isSaved ? 'btn-secondary' : 'btn-primary'} btn-sm" id="btn-detail-save">
      ${isSaved ? '★ Salva no Meu Plano' : '☆ Salvar no Meu Plano'}
    </button>
  `;

  document.getElementById('btn-detail-copy').addEventListener('click', () => {
    const singleText = `[${isOffline ? 'OFF-LINE' : 'ONLINE'} #${idea.numberLabel}] ${idea.title}\nPotencial: ${idea.income} | Investimento: ${idea.investment}\nComo funciona: ${idea.summary}\nPrimeiro passo (48h): ${idea.firstStep}\nCanais: ${idea.channels.join(', ')}`;
    copyText(singleText, 'Ideia copiada para a área de transferência');
  });

  document.getElementById('btn-detail-save').addEventListener('click', () => {
    toggleSaveIdea(idea.id);
  });
}

function openDetailOverlay(id) {
  const idea = findIdeaById(id);
  if (!idea) return;
  state.activeDetailId = id;
  renderDetailContent(idea);
  els.detailOverlay.hidden = false;
  requestAnimationFrame(() => {
    els.detailOverlay.classList.add('is-open');
  });
  document.body.style.overflow = 'hidden';
}

function closeDetailOverlay() {
  if (!state.activeDetailId) return;
  state.activeDetailId = null;
  els.detailOverlay.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => {
    if (!state.activeDetailId) {
      els.detailOverlay.hidden = true;
    }
  }, 240);
}

/* ---------- Shared Controls Renderer ---------- */

function renderControlsHtml(onlineFilteredCount, offlineFilteredCount, savedCount) {
  const hasSynergy = state.plan && state.plan.stats.synergyCount > 0;
  const totalShown =
    state.activeTab === 'online'
      ? onlineFilteredCount
      : state.activeTab === 'offline'
        ? offlineFilteredCount
        : state.activeTab === 'saved'
          ? savedCount
          : onlineFilteredCount + offlineFilteredCount;

  const allTabLabel = state.design === 'noturno' ? 'Lado a lado' : 'Todas';

  return `
    <div class="controls-bar">
      <div class="controls-top-row">
        <div class="mode-tabs" role="tablist" aria-label="Filtrar categoria">
          <button type="button" role="tab" class="mode-tab" data-tab="all" aria-selected="${state.activeTab === 'all'}">
            ${allTabLabel} <span class="mode-tab-count">60</span>
          </button>
          <button type="button" role="tab" class="mode-tab" data-tab="online" aria-selected="${state.activeTab === 'online'}">
            Online <span class="mode-tab-count">30</span>
          </button>
          <button type="button" role="tab" class="mode-tab" data-tab="offline" aria-selected="${state.activeTab === 'offline'}">
            Off-line <span class="mode-tab-count">30</span>
          </button>
          <button type="button" role="tab" class="mode-tab" data-tab="saved" aria-selected="${state.activeTab === 'saved'}">
            Meu Plano <span class="mode-tab-count">${savedCount}</span>
          </button>
        </div>

        <div class="controls-search-sort">
          <div class="search-box">
            ${searchSvg()}
            <label for="ideas-search-input" class="sr-only">Buscar entre as 60 ideias</label>
            <input
              type="search"
              id="ideas-search-input"
              placeholder="Filtrar ideias ou canais..."
              value="${escapeHtml(state.searchQuery)}"
            />
          </div>
          <label for="ideas-sort-select" class="sr-only">Ordenar ideias</label>
          <select id="ideas-sort-select" class="sort-select">
            <option value="relevance" ${state.sortBy === 'relevance' ? 'selected' : ''}>Ordem recomendada</option>
            <option value="income_desc" ${state.sortBy === 'income_desc' ? 'selected' : ''}>Maior potencial (R$)</option>
            <option value="fast_first" ${state.sortBy === 'fast_first' ? 'selected' : ''}>Retorno mais rápido</option>
            <option value="zero_first" ${state.sortBy === 'zero_first' ? 'selected' : ''}>Menor investimento</option>
          </select>
        </div>
      </div>

      <div class="filter-chips-row">
        <button type="button" class="filter-chip" data-filter="zeroInvest" aria-pressed="${state.filters.zeroInvest}">
          Investimento Zero
        </button>
        <button type="button" class="filter-chip" data-filter="fastReturn" aria-pressed="${state.filters.fastReturn}">
          Retorno Rápido
        </button>
        <button type="button" class="filter-chip" data-filter="recurring" aria-pressed="${state.filters.recurring}">
          Renda Recorrente
        </button>
        ${
          hasSynergy
            ? `<button type="button" class="filter-chip" data-filter="synergyOnly" aria-pressed="${state.filters.synergyOnly}">Combos de Habilidades</button>`
            : ''
        }
        ${
          state.filters.zeroInvest || state.filters.fastReturn || state.filters.recurring || state.filters.synergyOnly || state.searchQuery
            ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-reset-filters">Limpar filtros</button>`
            : ''
        }
        <span class="results-counter">Exibindo ${totalShown} de 60</span>
      </div>
    </div>
  `;
}

/* ---------- Design 1 Renderer: EDITORIAL FINANCEIRO ---------- */

function renderEditorialRow(idea) {
  const isSaved = state.savedIds.has(idea.id);
  const isOffline = idea.mode === 'offline';

  return `
    <article class="editorial-row ${isOffline ? 'editorial-row--offline' : 'editorial-row--online'}" data-open-detail="${idea.id}">
      <div class="editorial-row-num" aria-hidden="true">${idea.numberLabel}</div>
      <div>
        <div class="editorial-row-meta">
          <span class="badge ${isOffline ? 'badge--offline' : 'badge--online'}">${isOffline ? 'Off-line' : 'Online'}</span>
          <span class="badge badge--neutral">${escapeHtml(idea.category)}</span>
          ${idea.isSynergy ? '<span class="badge badge--synergy">Combo</span>' : ''}
          ${idea.investment === 'Zero' ? '<span class="badge badge--neutral">Invest. R$ 0</span>' : ''}
        </div>
        <h3 class="editorial-row-title">${escapeHtml(idea.title)}</h3>
        <p class="editorial-row-summary">${escapeHtml(idea.summary)}</p>
      </div>
      <div class="editorial-row-right">
        <span class="idea-income">${escapeHtml(idea.income)}</span>
        <div class="editorial-row-actions">
          <span class="editorial-open-link">Roteiro 48h →</span>
          <button
            type="button"
            class="fav-btn"
            data-toggle-save="${idea.id}"
            aria-pressed="${isSaved}"
            aria-label="${isSaved ? 'Remover do Meu Plano' : 'Salvar no Meu Plano'}"
            title="${isSaved ? 'Salva no Meu Plano' : 'Salvar no Meu Plano'}"
          >
            ${starIconSvg(isSaved)}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderEditorialView(onlineList, offlineList, savedList) {
  const { stats, skills, detectedDomains } = state.plan;
  const domainLine =
    detectedDomains.length > 0
      ? `Áreas identificadas: ${detectedDomains.map((d) => d.label).join(' · ')}`
      : 'Estratégia personalizada para nicho autoral e habilidades específicas';

  let contentHtml = '';
  if (state.activeTab === 'saved') {
    contentHtml =
      savedList.length === 0
        ? `<div class="empty-state"><h3>Seu plano ainda está vazio</h3><p>Clique na estrela em qualquer uma das 60 ideias para montar sua lista enxuta de execução e exportar.</p><button type="button" class="btn btn-primary btn-sm" data-jump-tab="all">Explorar as 60 ideias</button></div>`
        : `<section class="ideas-section-group">
            <div class="section-header-bar">
              <div class="section-title-wrap"><h2 class="section-heading">Meu Plano Selecionado</h2></div>
              <span class="section-subcount">${savedList.length} selecionadas</span>
            </div>
            <div class="ideas-list--editorial">${savedList.map(renderEditorialRow).join('')}</div>
          </section>`;
  } else {
    const showOnline = state.activeTab === 'all' || state.activeTab === 'online';
    const showOffline = state.activeTab === 'all' || state.activeTab === 'offline';

    if (showOnline) {
      contentHtml += `
        <section class="ideas-section-group" id="section-online">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--online" aria-hidden="true"></span>
              <h2 class="section-heading">Caderno I — 30 Formas de Ganhar Dinheiro Online</h2>
            </div>
            <span class="section-subcount">${onlineList.length} / 30</span>
          </div>
          ${
            onlineList.length
              ? `<div class="ideas-list--editorial">${onlineList.map(renderEditorialRow).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia online corresponde aos filtros atuais.</p></div>`
          }
        </section>`;
    }

    if (showOffline) {
      contentHtml += `
        <section class="ideas-section-group" id="section-offline">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--offline" aria-hidden="true"></span>
              <h2 class="section-heading">Caderno II — 30 Formas de Ganhar Dinheiro Off-line</h2>
            </div>
            <span class="section-subcount">${offlineList.length} / 30</span>
          </div>
          ${
            offlineList.length
              ? `<div class="ideas-list--editorial">${offlineList.map(renderEditorialRow).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia off-line corresponde aos filtros atuais.</p></div>`
          }
        </section>`;
    }
  }

  return `
    <section class="summary-strip" aria-label="Resumo do plano gerado">
      <div class="metric-box">
        <div class="metric-value metric-value--online">${stats.onlineCount}</div>
        <div class="metric-label">Formas Online</div>
      </div>
      <div class="metric-box">
        <div class="metric-value metric-value--offline">${stats.offlineCount}</div>
        <div class="metric-label">Formas Off-line</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${stats.zeroInvestmentCount}</div>
        <div class="metric-label">Com Investimento R$ 0</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${stats.fastReturnCount}</div>
        <div class="metric-label">Retorno Rápido</div>
      </div>
    </section>

    <div class="context-banner">
      <div class="context-banner-left">
        <span class="context-kicker">Relatório personalizado</span>
        <span class="context-heading">Habilidades analisadas: ${escapeHtml(skills.join(' + '))}</span>
        <span class="context-domains">${escapeHtml(domainLine)}</span>
      </div>
      <div class="context-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar 60 ideias</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-print-plan">Imprimir / PDF</button>
      </div>
    </div>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}
    ${contentHtml}
  `;
}

/* ---------- Design 2 Renderer: ESTÚDIO TÁTIL ---------- */

function renderEstudioCard(idea) {
  const isSaved = state.savedIds.has(idea.id);
  const isOffline = idea.mode === 'offline';

  return `
    <article class="estudio-card ${isOffline ? 'estudio-card--offline' : 'estudio-card--online'}" data-open-detail="${idea.id}">
      <div class="estudio-card-top">
        <div class="estudio-card-badges">
          <span class="badge ${isOffline ? 'badge--offline' : 'badge--online'}">${isOffline ? 'Off-line' : 'Online'} #${idea.numberLabel}</span>
          ${idea.isSynergy ? '<span class="badge badge--synergy">Combo</span>' : `<span class="badge badge--neutral">${escapeHtml(idea.category)}</span>`}
        </div>
        <button
          type="button"
          class="fav-btn"
          data-toggle-save="${idea.id}"
          aria-pressed="${isSaved}"
          aria-label="${isSaved ? 'Remover do Meu Plano' : 'Salvar no Meu Plano'}"
        >
          ${starIconSvg(isSaved)}
        </button>
      </div>

      <h3 class="estudio-card-title">${escapeHtml(idea.title)}</h3>
      <p class="estudio-card-summary">${escapeHtml(idea.summary)}</p>

      <div class="estudio-card-footer">
        <div class="estudio-card-metrics">
          <span class="idea-income">${escapeHtml(idea.income)}</span>
          <span class="estudio-card-cta">Ver passo a passo →</span>
        </div>
        <div class="estudio-card-tags">
          <span>Invest. ${escapeHtml(idea.investment)}</span>
          <span>·</span>
          <span>Retorno ${escapeHtml(idea.speed)}</span>
          ${idea.recurring ? '<span>· Recorrente</span>' : ''}
        </div>
      </div>
    </article>
  `;
}

function renderEstudioView(onlineList, offlineList, savedList) {
  const { stats, skills, detectedDomains } = state.plan;
  const domainLine =
    detectedDomains.length > 0
      ? detectedDomains.map((d) => d.label).join(' · ')
      : 'Estratégia multidisciplinar';

  let contentHtml = '';
  if (state.activeTab === 'saved') {
    contentHtml =
      savedList.length === 0
        ? `<div class="empty-state"><h3>Nenhuma ideia salva ainda</h3><p>Marque suas ideias favoritas com a estrela para montar seu roteiro de ação e copiar ou baixar.</p><button type="button" class="btn btn-primary btn-sm" data-jump-tab="all">Ver todas as 60 ideias</button></div>`
        : `<section class="ideas-section-group">
            <div class="section-header-bar">
              <div class="section-title-wrap"><h2 class="section-heading">Meu Plano (${savedList.length})</h2></div>
              <div class="context-actions">
                <button type="button" class="btn btn-primary btn-sm" id="btn-copy-saved-inline">Copiar selecionadas</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-download-saved-inline">Baixar .TXT</button>
              </div>
            </div>
            <div class="ideas-grid--estudio">${savedList.map(renderEstudioCard).join('')}</div>
          </section>`;
  } else {
    const showOnline = state.activeTab === 'all' || state.activeTab === 'online';
    const showOffline = state.activeTab === 'all' || state.activeTab === 'offline';

    if (showOnline) {
      contentHtml += `
        <section class="ideas-section-group" id="section-online">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--online" aria-hidden="true"></span>
              <h2 class="section-heading">30 Formas Online</h2>
            </div>
            <span class="section-subcount">${onlineList.length} exibidas</span>
          </div>
          ${
            onlineList.length
              ? `<div class="ideas-grid--estudio">${onlineList.map(renderEstudioCard).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia online encontrada com esses filtros.</p></div>`
          }
        </section>`;
    }

    if (showOffline) {
      contentHtml += `
        <section class="ideas-section-group" id="section-offline">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--offline" aria-hidden="true"></span>
              <h2 class="section-heading">30 Formas Off-line</h2>
            </div>
            <span class="section-subcount">${offlineList.length} exibidas</span>
          </div>
          ${
            offlineList.length
              ? `<div class="ideas-grid--estudio">${offlineList.map(renderEstudioCard).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia off-line encontrada com esses filtros.</p></div>`
          }
        </section>`;
    }
  }

  return `
    <div class="context-banner">
      <div class="context-banner-left">
        <span class="context-kicker">${escapeHtml(domainLine)}</span>
        <span class="context-heading">60 ideias prontas para: ${escapeHtml(skills.join(', '))}</span>
      </div>
      <div class="context-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar 60 ideias</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar .TXT</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-print-plan">Imprimir / PDF</button>
      </div>
    </div>

    <section class="summary-strip" aria-label="Indicadores rápidos">
      <div class="metric-box">
        <div class="metric-value metric-value--online">${stats.onlineCount}</div>
        <div class="metric-label">Oportunidades Online</div>
      </div>
      <div class="metric-box">
        <div class="metric-value metric-value--offline">${stats.offlineCount}</div>
        <div class="metric-label">Oportunidades Off-line</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${stats.zeroInvestmentCount}</div>
        <div class="metric-label">Comece com R$ 0</div>
      </div>
      <div class="metric-box">
        <div class="metric-value">${stats.recurringCount}</div>
        <div class="metric-label">Com Renda Recorrente</div>
      </div>
    </section>

    ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}
    ${contentHtml}
  `;
}

/* ---------- Design 3 Renderer: ATELIÊ NOTURNO (Split-View + Side-by-Side + Inline Accordion) ---------- */

function renderNoturnoAccordionItem(idea) {
  const isSaved = state.savedIds.has(idea.id);
  const isExpanded = state.expandedIds.has(idea.id);
  const isOffline = idea.mode === 'offline';

  return `
    <article class="noturno-item ${isOffline ? 'noturno-item--offline' : 'noturno-item--online'} ${isExpanded ? 'is-expanded' : ''}">
      <div class="noturno-item-trigger" role="button" tabindex="0" data-toggle-expand="${idea.id}" aria-expanded="${isExpanded}">
        <span class="idea-num">${idea.numberLabel}</span>
        <div>
          <h3 class="noturno-item-title">${escapeHtml(idea.title)}</h3>
          <div class="noturno-item-sub">
            <span class="idea-income">${escapeHtml(idea.income)}</span>
            <span class="noturno-meta-tag">${escapeHtml(idea.category)}</span>
            ${idea.investment === 'Zero' ? '<span class="noturno-meta-tag">Invest. R$ 0</span>' : ''}
            ${idea.isSynergy ? '<span class="badge badge--synergy">Combo</span>' : ''}
          </div>
        </div>
        <div class="noturno-item-controls">
          <button
            type="button"
            class="fav-btn"
            data-toggle-save="${idea.id}"
            aria-pressed="${isSaved}"
            aria-label="${isSaved ? 'Remover do Meu Plano' : 'Salvar no Meu Plano'}"
          >
            ${starIconSvg(isSaved)}
          </button>
          <span class="noturno-chevron" aria-hidden="true">${chevronSvg()}</span>
        </div>
      </div>

      <div class="noturno-item-body">
        <p class="noturno-inline-desc">${escapeHtml(idea.summary)}</p>
        <div class="noturno-inline-step">
          <strong>Primeiro passo em 48h</strong>
          ${escapeHtml(idea.firstStep)}
        </div>
        <div class="noturno-inline-footer">
          <div class="channel-pills">
            ${idea.channels.map((ch) => `<span class="channel-pill">${escapeHtml(ch)}</span>`).join('')}
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-copy-single="${idea.id}">
            Copiar ideia
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderNoturnoView(onlineList, offlineList, savedList) {
  const { stats, skills, detectedDomains } = state.plan;
  const savedIdeas = getSavedIdeas();
  const isSingleColumn = state.activeTab !== 'all';
  const activeSkillsNorm = new Set(skills.map((s) => normalizeText(s)));
  const extraSkillSuggestions = POPULAR_SKILLS.filter((sk) => !activeSkillsNorm.has(normalizeText(sk))).slice(0, 10);

  let mainColumnsHtml = '';
  if (state.activeTab === 'saved') {
    mainColumnsHtml =
      savedList.length === 0
        ? `<div class="empty-state"><h3>Nenhuma ideia no Meu Plano</h3><p>Clique na estrela nas ideias online ou off-line para montar sua estratégia no painel à esquerda.</p><button type="button" class="btn btn-primary btn-sm" data-jump-tab="all">Voltar à visão lado a lado</button></div>`
        : `<section class="ideas-section-group">
            <div class="section-header-bar">
              <div class="section-title-wrap"><h2 class="section-heading">Meu Plano Selecionado</h2></div>
              <span class="section-subcount">${savedList.length} itens</span>
            </div>
            <div class="noturno-stack">${savedList.map(renderNoturnoAccordionItem).join('')}</div>
          </section>`;
  } else {
    const showOnline = state.activeTab === 'all' || state.activeTab === 'online';
    const showOffline = state.activeTab === 'all' || state.activeTab === 'offline';

    mainColumnsHtml = `<div class="noturno-columns ${isSingleColumn ? 'noturno-columns--single' : ''}">`;
    if (showOnline) {
      mainColumnsHtml += `
        <section class="ideas-section-group" id="section-online">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--online" aria-hidden="true"></span>
              <h2 class="section-heading">Online (30)</h2>
            </div>
            <span class="section-subcount">${onlineList.length} / 30</span>
          </div>
          ${
            onlineList.length
              ? `<div class="noturno-stack">${onlineList.map(renderNoturnoAccordionItem).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia online com os filtros atuais.</p></div>`
          }
        </section>`;
    }

    if (showOffline) {
      mainColumnsHtml += `
        <section class="ideas-section-group" id="section-offline">
          <div class="section-header-bar">
            <div class="section-title-wrap">
              <span class="mode-dot mode-dot--offline" aria-hidden="true"></span>
              <h2 class="section-heading">Off-line (30)</h2>
            </div>
            <span class="section-subcount">${offlineList.length} / 30</span>
          </div>
          ${
            offlineList.length
              ? `<div class="noturno-stack">${offlineList.map(renderNoturnoAccordionItem).join('')}</div>`
              : `<div class="empty-state"><p>Nenhuma ideia off-line com os filtros atuais.</p></div>`
          }
        </section>`;
    }
    mainColumnsHtml += `</div>`;
  }

  return `
    <div class="noturno-layout">
      <aside class="noturno-sidebar" aria-label="Painel estratégico e Meu Plano">
        <div class="sidebar-panel">
          <h2 class="sidebar-panel-title">Radar das Habilidades</h2>
          <div style="font-size:14px;font-weight:600;margin-bottom:6px;">${escapeHtml(skills.join(' + '))}</div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-bottom:14px;">
            ${escapeHtml(detectedDomains.map((d) => d.label).join(' · ') || 'Estratégia personalizada')}
          </div>
          <div class="sidebar-stat-grid">
            <div class="sidebar-stat">
              <strong style="color:var(--online)">${stats.onlineCount}</strong>
              <span>Online</span>
            </div>
            <div class="sidebar-stat">
              <strong style="color:var(--offline)">${stats.offlineCount}</strong>
              <span>Off-line</span>
            </div>
            <div class="sidebar-stat">
              <strong>${stats.zeroInvestmentCount}</strong>
              <span>Invest. R$ 0</span>
            </div>
            <div class="sidebar-stat">
              <strong>${stats.fastReturnCount}</strong>
              <span>Retorno rápido</span>
            </div>
          </div>
        </div>

        <div class="sidebar-panel">
          <h2 class="sidebar-panel-title">Meu Plano (${savedIdeas.length})</h2>
          ${
            savedIdeas.length === 0
              ? `<p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);">Clique na estrela em qualquer ideia para montar seu plano de ação aqui.</p>`
              : `<div class="sidebar-saved-list">
                  ${savedIdeas
                    .map(
                      (item) => `
                    <div class="sidebar-saved-item">
                      <span>
                        <strong style="color:${item.mode === 'online' ? 'var(--online)' : 'var(--offline)'};font-family:var(--font-mono);font-size:11px;">${item.mode === 'online' ? 'ON' : 'OFF'} #${item.numberLabel}</strong>
                        ${escapeHtml(item.title)}
                      </span>
                      <button type="button" class="sidebar-saved-remove" data-toggle-save="${item.id}" aria-label="Remover">×</button>
                    </div>
                  `,
                    )
                    .join('')}
                </div>`
          }
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${
              savedIdeas.length > 0
                ? `<button type="button" class="btn btn-primary btn-sm" id="btn-copy-saved-inline">Copiar Meu Plano (${savedIdeas.length})</button>`
                : ''
            }
            <button type="button" class="btn btn-secondary btn-sm" id="btn-copy-all">Copiar todas as 60 ideias</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-download-all">Baixar tudo (.TXT)</button>
          </div>
        </div>

        <div class="sidebar-panel">
          <h2 class="sidebar-panel-title">Combinar mais habilidades</h2>
          <div class="quick-examples">
            ${extraSkillSuggestions
              .map(
                (sk) =>
                  `<button type="button" class="quick-chip" data-add-skill="${escapeHtml(sk)}">+ ${escapeHtml(sk)}</button>`,
              )
              .join('')}
          </div>
        </div>
      </aside>

      <div>
        ${renderControlsHtml(onlineList.length, offlineList.length, savedList.length)}
        ${mainColumnsHtml}
      </div>
    </div>
  `;
}

/* ---------- Main Results Render ---------- */

function renderResults() {
  if (!state.plan) {
    els.resultsRoot.innerHTML = `
      <div class="empty-state">
        <h3>Digite suas habilidades acima para gerar 60 formas de renda</h3>
        <p>Você pode enviar uma habilidade única (ex.: <strong>Cozinhar</strong>) ou combinar várias (ex.: <strong>Excel, Inglês e Comunicação</strong>) para receber 30 ideias online e 30 off-line.</p>
        <div class="quick-examples" style="justify-content:center;margin-top:14px;">
          ${POPULAR_SKILLS.slice(0, 12)
            .map(
              (sk) =>
                `<button type="button" class="quick-chip" data-add-skill="${escapeHtml(sk)}">${escapeHtml(sk)}</button>`,
            )
            .join('')}
        </div>
      </div>
    `;
    bindDynamicEvents();
    return;
  }

  const onlineList = filterAndSort(state.plan.online);
  const offlineList = filterAndSort(state.plan.offline);
  const savedList = filterAndSort(getSavedIdeas());

  if (state.design === 'editorial') {
    els.resultsRoot.innerHTML = renderEditorialView(onlineList, offlineList, savedList);
  } else if (state.design === 'estudio') {
    els.resultsRoot.innerHTML = renderEstudioView(onlineList, offlineList, savedList);
  } else if (state.design === 'noturno') {
    els.resultsRoot.innerHTML = renderNoturnoView(onlineList, offlineList, savedList);
  } else {
    const extraHtml = renderExtraDesignView(state.design, {
      onlineList,
      offlineList,
      savedList,
      state,
      escapeHtml,
      starIconSvg,
      renderControlsHtml,
    });
    els.resultsRoot.innerHTML = extraHtml || renderEditorialView(onlineList, offlineList, savedList);
  }

  updateSavedIndicators();
  bindDynamicEvents();
}

function bindDynamicEvents() {
  // Tabs
  els.resultsRoot.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      renderResults();
    });
  });

  els.resultsRoot.querySelectorAll('[data-jump-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.jumpTab;
      renderResults();
    });
  });

  // Search
  const searchInput = document.getElementById('ideas-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      state.searchQuery = e.target.value;
      renderResults();
      const next = document.getElementById('ideas-search-input');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  // Sort
  const sortSelect = document.getElementById('ideas-sort-select');
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderResults();
    });
  }

  // Filter chips
  els.resultsRoot.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.filter;
      state.filters[key] = !state.filters[key];
      renderResults();
    });
  });

  const resetBtn = document.getElementById('btn-reset-filters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.filters = { zeroInvest: false, fastReturn: false, recurring: false, synergyOnly: false };
      state.searchQuery = '';
      state.sortBy = 'relevance';
      renderResults();
    });
  }

  // Save/Star buttons
  els.resultsRoot.querySelectorAll('[data-toggle-save]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSaveIdea(btn.dataset.toggleSave);
    });
  });

  // Open detail drawer/modal (Editorial & Estudio)
  els.resultsRoot.querySelectorAll('[data-open-detail]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-toggle-save]')) return;
      openDetailOverlay(el.dataset.openDetail);
    });
  });

  // Inline Accordion expand (Noturno)
  els.resultsRoot.querySelectorAll('[data-toggle-expand]').forEach((trigger) => {
    const toggle = (e) => {
      if (e.target.closest('[data-toggle-save]')) return;
      const id = trigger.dataset.toggleExpand;
      if (state.expandedIds.has(id)) {
        state.expandedIds.delete(id);
      } else {
        state.expandedIds.add(id);
      }
      renderResults();
    };
    trigger.addEventListener('click', toggle);
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggle(e);
      }
    });
  });

  // Copy single idea (Noturno inline)
  els.resultsRoot.querySelectorAll('[data-copy-single]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const idea = findIdeaById(btn.dataset.copySingle);
      if (!idea) return;
      const text = `[${idea.mode === 'offline' ? 'OFF-LINE' : 'ONLINE'} #${idea.numberLabel}] ${idea.title}\nPotencial: ${idea.income} | Investimento: ${idea.investment}\nComo funciona: ${idea.summary}\nPrimeiro passo (48h): ${idea.firstStep}\nCanais: ${idea.channels.join(', ')}`;
      copyText(text, 'Ideia copiada');
    });
  });

  // Quick add skill chips
  els.resultsRoot.querySelectorAll('[data-add-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sk = btn.dataset.addSkill;
      if (state.isDemo) {
        state.skills = [];
        state.isDemo = false;
      }
      state.skills = parseSkillsInput([...state.skills, sk]);
      runGeneration({ isDemo: false });
      showToast(`Habilidade "${sk}" adicionada`);
    });
  });

  // Export buttons
  const copyAllBtn = document.getElementById('btn-copy-all');
  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', () => {
      copyText(buildPlainTextExport(false), 'Todas as 60 ideias foram copiadas');
    });
  }

  const dlAllBtn = document.getElementById('btn-download-all');
  if (dlAllBtn) {
    dlAllBtn.addEventListener('click', () => downloadTxt(false));
  }

  const printBtn = document.getElementById('btn-print-plan');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  const copySavedInline = document.getElementById('btn-copy-saved-inline');
  if (copySavedInline) {
    copySavedInline.addEventListener('click', () => {
      copyText(buildPlainTextExport(true), 'Meu Plano copiado');
    });
  }

  const dlSavedInline = document.getElementById('btn-download-saved-inline');
  if (dlSavedInline) {
    dlSavedInline.addEventListener('click', () => downloadTxt(true));
  }

  bindExtraDesignEvents(els.resultsRoot, {
    renderResults,
    toggleSaveIdea,
    showToast,
  });
}

/* ---------- Static Event Wiring & Initialization ---------- */

function initQuickExamples() {
  const html = QUICK_EXAMPLES.map(
    (ex, i) => `<button type="button" class="quick-chip" data-example-idx="${i}">${escapeHtml(ex.label)}</button>`,
  ).join('');
  els.quickExamples.insertAdjacentHTML('beforeend', html);

  els.quickExamples.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-example-idx]');
    if (!btn) return;
    const ex = QUICK_EXAMPLES[Number(btn.dataset.exampleIdx)];
    if (!ex) return;
    state.skills = [...ex.skills];
    state.activeTab = 'all';
    els.skillTextInput.value = '';
    runGeneration({ isDemo: false });
    showToast(`60 ideias geradas para ${ex.label}`);
  });
}

function initStaticListeners() {
  // Design Switcher Dropdown (13 opções)
  if (els.designSelect) {
    els.designSelect.addEventListener('change', (e) => {
      setDesign(e.target.value, true);
    });
  }

  // Navegação inferior da Opção 13 (App Nativo de Bolso)
  els.bolsoNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.bolsoTab;
      renderResults();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Form submit
  els.skillForm.addEventListener('submit', (e) => {
    e.preventDefault();
    commitInputTextToTags();
    if (state.skills.length === 0) {
      showToast('Digite pelo menos uma habilidade para começar');
      els.skillTextInput.focus();
      return;
    }
    state.activeTab = 'all';
    runGeneration({ isDemo: false });
    showToast('30 formas online + 30 off-line geradas!');
  });

  // Comma / semicolon tag creation & Backspace removal
  els.skillTextInput.addEventListener('keydown', (e) => {
    if (e.key === ',' || e.key === ';') {
      e.preventDefault();
      if (commitInputTextToTags()) {
        runGeneration({ isDemo: false });
      }
    } else if (e.key === 'Backspace' && els.skillTextInput.value === '' && state.skills.length > 0) {
      state.skills.pop();
      state.isDemo = false;
      renderSkillTags();
      runGeneration({ isDemo: false });
    }
  });

  // Click on tag container focuses input or removes tag
  els.skillInputWrap.addEventListener('click', (e) => {
    const removeBtn = e.target.closest('[data-remove-skill-idx]');
    if (removeBtn) {
      const idx = Number(removeBtn.dataset.removeSkillIdx);
      state.skills.splice(idx, 1);
      state.isDemo = false;
      renderSkillTags();
      runGeneration({ isDemo: false });
      return;
    }
    els.skillTextInput.focus();
  });

  // Clear demo skills
  els.btnClearSkills.addEventListener('click', () => {
    state.skills = [];
    state.isDemo = false;
    state.plan = null;
    els.skillTextInput.value = '';
    renderSkillTags();
    renderResults();
    syncUrl();
    els.skillTextInput.focus();
  });

  // Share link
  els.btnShareLink.addEventListener('click', () => {
    syncUrl();
    copyText(window.location.href, 'Link compartilhável copiado!');
  });

  // Header Meu Plano button
  els.btnOpenSavedTab.addEventListener('click', () => {
    if (!state.plan) {
      showToast('Gere suas 60 ideias primeiro');
      return;
    }
    state.activeTab = 'saved';
    renderResults();
    els.resultsRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Overlay close
  els.btnCloseDetail.addEventListener('click', closeDetailOverlay);
  els.detailOverlay.addEventListener('click', (e) => {
    if (e.target === els.detailOverlay) closeDetailOverlay();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.activeDetailId) closeDetailOverlay();
  });

  // Plan Dock actions
  els.btnDockView.addEventListener('click', () => {
    state.activeTab = 'saved';
    renderResults();
    els.resultsRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  els.btnDockCopy.addEventListener('click', () => {
    copyText(buildPlainTextExport(true), 'Meu Plano copiado!');
  });
  els.btnDockDownload.addEventListener('click', () => downloadTxt(true));

  window.addEventListener('resize', updateSavedIndicators);
}

function bootstrap() {
  initQuickExamples();
  initStaticListeners();

  const params = new URLSearchParams(window.location.search);

  // Restore saved favorites
  try {
    const rawSaved = localStorage.getItem(STORAGE_KEYS.saved);
    if (rawSaved) {
      JSON.parse(rawSaved).forEach((id) => state.savedIds.add(id));
    }
  } catch {
    // Ignore
  }

  // Determine design (URL param > localStorage > editorial)
  const urlDesign = params.get('design');
  const storedDesign = (() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.design);
    } catch {
      return null;
    }
  })();

  const initialDesign =
    DESIGN_META[urlDesign] ? urlDesign : DESIGN_META[storedDesign] ? storedDesign : 'editorial';

  // Determine initial skills (URL param > localStorage > live demo)
  const urlSkills = params.get('habilidades');
  const storedSkills = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.skills);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  if (urlSkills && parseSkillsInput(urlSkills).length > 0) {
    state.skills = parseSkillsInput(urlSkills);
    state.isDemo = false;
  } else if (Array.isArray(storedSkills) && storedSkills.length > 0) {
    state.skills = parseSkillsInput(storedSkills);
    state.isDemo = false;
  } else {
    state.skills = ['Excel', 'Inglês'];
    state.isDemo = true;
  }

  state.design = initialDesign;
  els.body.setAttribute('data-design', initialDesign);
  els.switcherHint.textContent = DESIGN_META[initialDesign].hint;
  if (els.designSelect) {
    els.designSelect.value = initialDesign;
  }

  runGeneration({ isDemo: state.isDemo, keepSaved: true });
}

bootstrap();
