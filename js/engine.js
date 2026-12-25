/**
 * ViraRenda — Motor de Monetização de Habilidades (30 Online + 30 Off-line)
 * 100% client-side, instantâneo, determinístico e sem dependência de backend.
 */

import { DOMAINS, VERB_TO_NOUN } from './domains.js';
import {
  ONLINE_TEMPLATES,
  OFFLINE_TEMPLATES,
  SYNERGY_ONLINE,
  SYNERGY_OFFLINE,
} from './templates.js';

const PROTECTED_AND_PHRASES = [
  'banho e tosa',
  'corte e costura',
  'pesquisa e desenvolvimento',
  'compra e venda',
  'som e iluminacao',
  'foto e video',
  'fotos e videos',
  'audio e video',
  'ui e ux',
  'ux e ui',
  'marketing e vendas',
  'saude e bem estar',
  'saude e bem-estar',
  'criacao e edicao',
  'montagem e manutencao',
  'eletrica e hidraulica',
  'paes e bolos',
  'doces e salgados',
  'bolos e doces',
];

const FILLER_PREFIXES = [
  /^eu\s+sei\s+/i,
  /^sei\s+fazer\s+/i,
  /^sei\s+/i,
  /^sou\s+bom\s+em\s+/i,
  /^sou\s+boa\s+em\s+/i,
  /^sou\s+otim[oa]\s+em\s+/i,
  /^sou\s+ótim[oa]\s+em\s+/i,
  /^tenho\s+habilidade\s+(?:em|com|para)\s+/i,
  /^tenho\s+experi[eê]ncia\s+(?:em|com)\s+/i,
  /^trabalho\s+com\s+/i,
  /^atuo\s+(?:em|com)\s+/i,
  /^gosto\s+de\s+/i,
  /^adoro\s+/i,
  /^domino\s+/i,
  /^entendo\s+de\s+/i,
  /^mexo\s+(?:com|no|na)\s+/i,
  /^fa[çc]o\s+bem\s+/i,
  /^manjo\s+de\s+/i,
];

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function cleanSkillChunk(chunk) {
  let text = String(chunk || '')
    .replace(/^[-•*\d.)\s]+/, '')
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const regex of FILLER_PREFIXES) {
    text = text.replace(regex, '').trim();
  }

  // Remove leading articles when left alone (e.g., "o excel" -> "excel")
  text = text.replace(/^(?:o|a|os|as|um|uma)\s+/i, '').trim();
  // Remove trailing conversational qualifiers (e.g., "cozinhar muito bem" -> "cozinhar")
  text = text.replace(/\s+(?:muito\s+bem|super\s+bem|bem|rápido|rapido)$/i, '').trim();

  if (text.length < 2) return '';
  return capitalizeFirst(text);
}

/**
 * Faz parsing inteligente de texto livre ou lista de habilidades em português.
 */
export function parseSkillsInput(input) {
  const rawList = Array.isArray(input) ? input : [String(input || '')];
  const extracted = [];

  for (let raw of rawList) {
    if (!raw || !String(raw).trim()) continue;
    let working = String(raw);

    // Protege expressões compostas com "e" antes de separar
    const placeholders = [];
    for (const phrase of PROTECTED_AND_PHRASES) {
      const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const normWorking = normalizeText(working);
      const idx = normWorking.indexOf(phrase);
      if (idx !== -1) {
        const token = `__PHRASE_${placeholders.length}__`;
        // Substituição case/accent-insensitive aproximada por regex flexível
        const flexPattern = phrase
          .replace(/a/g, '[aáàâã]')
          .replace(/e/g, '[eéê]')
          .replace(/i/g, '[ií]')
          .replace(/o/g, '[oóôõ]')
          .replace(/u/g, '[uú]')
          .replace(/c/g, '[cç]');
        const rx = new RegExp(flexPattern, 'gi');
        working = working.replace(rx, (match) => {
          placeholders.push(match);
          return token;
        });
      }
      void escaped;
    }

    // Divide por vírgula, ponto e vírgula, quebra de linha, "+", "|" ou " e "
    const parts = working
      .split(/[,;\n+|]+|\s+e\s+/i)
      .map((part) => {
        let restored = part;
        placeholders.forEach((orig, i) => {
          restored = restored.replace(`__PHRASE_${i}__`, orig);
        });
        return cleanSkillChunk(restored);
      })
      .filter(Boolean);

    extracted.push(...parts);
  }

  // Deduplica preservando ordem
  const seen = new Set();
  const unique = [];
  for (const item of extracted) {
    const key = normalizeText(item);
    if (!seen.has(key) && key.length >= 2) {
      seen.add(key);
      unique.push(item);
    }
  }
  return unique.slice(0, 8);
}

/**
 * Classifica uma habilidade linguisticamente para gerar frases naturais em português.
 */
export function describeSkill(rawSkill) {
  const display = capitalizeFirst(String(rawSkill || '').trim());
  const norm = normalizeText(display);
  const mappedNoun = VERB_TO_NOUN[norm];

  if (mappedNoun) {
    return {
      display,
      norm,
      noun: mappedNoun,
      skill: mappedNoun,
      skillOf: `de ${mappedNoun}`,
      skillWith: `com ${mappedNoun}`,
      isVerb: true,
    };
  }

  // Verifica se começa com verbo no infinitivo (ex.: "restaurar móveis", "tocar saxofone", "criar jogos")
  const firstWord = norm.split(' ')[0] || '';
  const nonVerbExceptions = new Set([
    'marketing', 'design', 'excel', 'power', 'motor', 'bar', 'solar', 'celular',
    'lar', 'mar', 'ar', 'lazer', 'prazer', 'mulher', 'lider', 'influencer', 'gamer',
    'trainer', 'hair', 'color', 'decor', 'interior', 'exterior', 'senior', 'junior',
    'computer', 'flutter', 'docker', 'blender', 'illustrator', 'after', 'premier',
    'copywriter', 'freelancer', 'youtuber', 'streamer', 'bartender', 'barber',
    'personal', 'social', 'digital', 'visual', 'musical', 'comercial', 'local',
    'teatro', 'software', 'hardware', 'redes', 'dados', 'ingles', 'espanhol',
    'frances', 'alemao', 'italiano', 'portugues', 'xadrez', 'croche', 'cafe',
  ]);
  const looksLikeInfinitive =
    firstWord.length >= 4 &&
    /(?:ar|er|ir)$/.test(firstWord) &&
    !nonVerbExceptions.has(firstWord);

  if (looksLikeInfinitive) {
    const lowerPhrase = display.charAt(0).toLowerCase() + display.slice(1);
    return {
      display,
      norm,
      noun: lowerPhrase,
      skill: lowerPhrase,
      skillOf: `em ${lowerPhrase}`,
      skillWith: `usando a prática de ${lowerPhrase}`,
      isVerb: true,
    };
  }

  // Substantivo / área de atuação (ex.: "Excel", "Design gráfico", "Inglês", "Marcenaria")
  const keepCase = /^[A-Z0-9]{2,}/.test(display) || /^(Excel|Power BI|Python|JavaScript|React|Node|SQL|Figma|Canva|Photoshop|Notion|WordPress|Shopify|Airbnb|YouTube|TikTok|Instagram|SEO|UI|UX|MEI|IRPF|TCC|ENEM|RPG)/i.test(display);
  const inlineText = keepCase ? display : display.charAt(0).toLowerCase() + display.slice(1);

  return {
    display,
    norm,
    noun: inlineText,
    skill: inlineText,
    skillOf: `de ${inlineText}`,
    skillWith: `com ${inlineText}`,
    isVerb: false,
  };
}

/**
 * Detecta domínios correspondentes às habilidades enviadas e associa cada domínio à habilidade que mais combinou.
 */
export function detectDomains(skillProfiles) {
  const results = [];

  for (const domain of DOMAINS) {
    let bestScore = 0;
    let bestSkill = skillProfiles[0] || null;

    for (const sp of skillProfiles) {
      let score = 0;
      for (const kw of domain.keywords) {
        if (sp.norm === kw) {
          score += 12;
        } else if (new RegExp(`(^|\\s)${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`).test(sp.norm)) {
          score += kw.includes(' ') ? 9 : 6;
        } else if (kw.length >= 4 && sp.norm.includes(kw)) {
          score += 3;
        } else if (sp.norm.length >= 5 && kw.includes(sp.norm)) {
          score += 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestSkill = sp;
      }
    }

    if (bestScore > 0) {
      results.push({ domain, score: bestScore, matchedSkill: bestSkill });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

/**
 * Sanitiza o texto interpolado para evitar duplicações de preposição ou pontuação estranha.
 */
function cleanPortuguese(text) {
  return String(text || '')
    .replace(/\bde\s+de\s+/gi, 'de ')
    .replace(/\bem\s+em\s+/gi, 'em ')
    .replace(/\bcom\s+com\s+/gi, 'com ')
    .replace(/\bde\s+em\s+/gi, 'em ')
    .replace(/\bpara\s+para\s+/gi, 'para ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function interpolate(templateStr, vars) {
  const replaced = String(templateStr || '')
    .replace(/\{skill\}/g, vars.skill)
    .replace(/\{skillNoun\}/g, vars.noun)
    .replace(/\{skillOf\}/g, vars.skillOf)
    .replace(/\{skillWith\}/g, vars.skillWith)
    .replace(/\{skillA\}/g, vars.skillA || vars.skill)
    .replace(/\{skillB\}/g, vars.skillB || vars.skill);

  const cleaned = cleanPortuguese(replaced);
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Infere quais grupos universais já foram cobertos por uma ideia de domínio para evitar ideias repetitivas.
 */
function inferCoveredGroups(idea) {
  const text = normalizeText(`${idea.title} ${idea.category} ${idea.summary}`);
  const covered = new Set();

  if (text.includes('ebook') || text.includes('e-book') || text.includes('guia digital')) covered.add('ebook-guide');
  if (text.includes('template') || text.includes('pack') || text.includes('planilha') || text.includes('molde')) covered.add('templates-pack');
  if (text.includes('curso online') || text.includes('programa gravado') || text.includes('minicurso')) covered.add('course-recorded');
  if (text.includes('mentoria individual') || text.includes('coaching individual')) covered.add('mentorship-1on1');
  if (text.includes('mentoria em grupo') || text.includes('turmas online')) covered.add('mentorship-group');
  if (text.includes('consultoria online') || text.includes('chamada de video')) covered.add('consulting-1on1');
  if (text.includes('clube') && text.includes('assinatura')) covered.add('community-paid');
  if (text.includes('desafio')) covered.add('challenge-21d');
  if (text.includes('dolar') || text.includes('internacional')) covered.add('freelance-intl');
  if (text.includes('retainer') || text.includes('mensalidade fixa')) covered.add('retainer-monthly');
  if (text.includes('48h') || text.includes('express')) covered.add('express-48h');
  if (text.includes('reels') || text.includes('tiktok') || text.includes('videos curtos')) covered.add('short-videos');
  if (text.includes('youtube')) covered.add('youtube-channel');
  if (text.includes('afiliad')) covered.add('affiliate-curation');
  if (text.includes('ugc')) covered.add('ugc-creator');
  if (text.includes('newsletter')) covered.add('newsletter-paid');
  if (text.includes('coproducao')) covered.add('coproduction');
  if (text.includes('flipping') || text.includes('revenda online')) covered.add('flipping-online');
  if (text.includes('micro-saas') || text.includes('ferramenta web')) covered.add('saas-tool');
  if (text.includes('royalties') || text.includes('licenciamento')) covered.add('licensing-royalties');

  // Offline groups
  if (text.includes('in-company') || text.includes('equipes de escritorios') || text.includes('equipes corporativas')) covered.add('local-incompany');
  if (text.includes('domicilio') || text.includes('home care') || text.includes('condominios da regiao')) covered.add('local-home-service');
  if (text.includes('aulas particulares presenciais') || text.includes('reforco')) covered.add('local-private-lessons');
  if (text.includes('oficina') || text.includes('imersao presencial') || text.includes('workshop presencial')) covered.add('local-weekend-workshop');
  if (text.includes('feiras')) covered.add('local-fairs-popups');
  if (text.includes('casamentos') || text.includes('eventos sociais') || text.includes('noivas')) covered.add('local-events-social');
  if (text.includes('escolas')) covered.add('local-schools-clubs');
  if (text.includes('cafeteria')) covered.add('local-club-meetup');
  if (text.includes('palestras')) covered.add('local-talks');
  if (text.includes('sublocacao')) covered.add('local-sublease');
  if (text.includes('imobiliarias')) covered.add('local-real-estate');
  if (text.includes('consignacao')) covered.add('local-consignment');
  if (text.includes('plantao') || text.includes('emergencia')) covered.add('local-emergency-vip');
  if (text.includes('contrato mensal') || text.includes('b2b local')) covered.add('local-b2b-contract');
  if (text.includes('sazonais')) covered.add('local-seasonal-kits');
  if (text.includes('revenda local')) covered.add('local-flipping');

  return covered;
}

/**
 * Monta exatamente 30 ideias para um modo ('online' | 'offline') sem repetições.
 */
function buildSideIdeas({
  mode,
  skillProfiles,
  matchedDomains,
  synergyTemplates,
  universalTemplates,
}) {
  const TARGET = 30;
  const collected = [];
  const usedArchetypes = new Set();
  const coveredGroups = new Set();

  const makeEntry = (tpl, sp, extraVars = {}, tagOverride = null) => {
    const vars = {
      skill: sp.skill,
      noun: sp.noun,
      skillOf: sp.skillOf,
      skillWith: sp.skillWith,
      ...extraVars,
    };
    const title = interpolate(tpl.title, vars);
    const summary = interpolate(tpl.summary, vars);
    const firstStep = interpolate(tpl.firstStep, vars);

    return {
      id: `${mode}-${tpl.archetypeId}`,
      archetypeId: tpl.archetypeId,
      mode,
      title,
      category: tpl.category,
      summary,
      firstStep,
      income: tpl.income,
      incomeMin: tpl.incomeMin || 1500,
      investment: tpl.investment || 'Zero',
      speed: tpl.speed || 'Rápido',
      recurring: Boolean(tpl.recurring),
      channels: tpl.channels || [],
      isSynergy: Boolean(tpl.isSynergy),
      skillFocus: tagOverride || sp.display,
      priority: tpl.isSynergy ? 3 : tpl.isDomain ? 2 : 1,
    };
  };

  // 1. Sinergias Multi-Habilidades (quando o usuário informa 2+ habilidades)
  if (skillProfiles.length >= 2) {
    const pairCount = Math.min(synergyTemplates.length, skillProfiles.length >= 3 ? 4 : 3);
    for (let i = 0; i < pairCount; i++) {
      const tpl = synergyTemplates[i];
      const spA = skillProfiles[i % skillProfiles.length];
      const spB = skillProfiles[(i + 1) % skillProfiles.length];
      if (usedArchetypes.has(tpl.archetypeId)) continue;
      usedArchetypes.add(tpl.archetypeId);
      collected.push(
        makeEntry(
          tpl,
          spA,
          { skillA: spA.display, skillB: spB.display },
          `${spA.display} + ${spB.display}`,
        ),
      );
    }
  }

  // 2. Ideias curadas dos domínios detectados (até 2 domínios principais, máx. 10 ideias)
  const topDomains = matchedDomains.slice(0, 2);
  const perDomainLimit = topDomains.length === 1 ? 6 : 5;
  for (const { domain, matchedSkill } of topDomains) {
    const pool = mode === 'online' ? domain.onlineIdeas : domain.offlineIdeas;
    let addedFromDomain = 0;
    for (const domIdea of pool) {
      if (addedFromDomain >= perDomainLimit || collected.length >= TARGET) break;
      if (usedArchetypes.has(domIdea.archetypeId)) continue;
      usedArchetypes.add(domIdea.archetypeId);
      const entry = makeEntry({ ...domIdea, isDomain: true }, matchedSkill);
      collected.push(entry);
      for (const g of inferCoveredGroups(entry)) {
        coveredGroups.add(g);
      }
      addedFromDomain++;
    }
  }

  // 3. Completa com modelos universais NÃO redundantes rotacionando pelas habilidades do usuário
  let skillCursor = 0;
  for (const tpl of universalTemplates) {
    if (collected.length >= TARGET) break;
    if (usedArchetypes.has(tpl.archetypeId)) continue;
    if (tpl.modelGroup && coveredGroups.has(tpl.modelGroup)) continue;

    const sp = skillProfiles[skillCursor % skillProfiles.length];
    skillCursor++;
    usedArchetypes.add(tpl.archetypeId);
    if (tpl.modelGroup) coveredGroups.add(tpl.modelGroup);
    collected.push(makeEntry(tpl, sp));
  }

  // 4. Fallback de segurança (caso muitos grupos tenham sido cobertos por 2 domínios):
  // preenche com templates universais ainda não usados para garantir EXATAMENTE 30.
  if (collected.length < TARGET) {
    for (const tpl of universalTemplates) {
      if (collected.length >= TARGET) break;
      if (usedArchetypes.has(tpl.archetypeId)) continue;
      const sp = skillProfiles[skillCursor % skillProfiles.length];
      skillCursor++;
      usedArchetypes.add(tpl.archetypeId);
      collected.push(makeEntry(tpl, sp));
    }
  }

  // Numera de 01 a 30
  return collected.slice(0, TARGET).map((item, idx) => ({
    ...item,
    number: idx + 1,
    numberLabel: String(idx + 1).padStart(2, '0'),
  }));
}

/**
 * Gera o plano completo: 30 formas online + 30 formas off-line para qualquer entrada.
 */
export function generateMonetizationPlan(rawInput) {
  const parsedSkills = parseSkillsInput(rawInput);
  if (parsedSkills.length === 0) {
    return null;
  }

  const skillProfiles = parsedSkills.map(describeSkill);
  const matchedDomains = detectDomains(skillProfiles);

  const online = buildSideIdeas({
    mode: 'online',
    skillProfiles,
    matchedDomains,
    synergyTemplates: SYNERGY_ONLINE,
    universalTemplates: ONLINE_TEMPLATES,
  });

  const offline = buildSideIdeas({
    mode: 'offline',
    skillProfiles,
    matchedDomains,
    synergyTemplates: SYNERGY_OFFLINE,
    universalTemplates: OFFLINE_TEMPLATES,
  });

  const all = [...online, ...offline];
  const zeroInvestmentCount = all.filter((i) => i.investment === 'Zero').length;
  const fastReturnCount = all.filter((i) => i.speed === 'Rápido').length;
  const recurringCount = all.filter((i) => i.recurring).length;
  const synergyCount = all.filter((i) => i.isSynergy).length;

  return {
    skills: parsedSkills,
    skillProfiles,
    detectedDomains: matchedDomains.slice(0, 3).map((m) => ({
      id: m.domain.id,
      label: m.domain.label,
      audience: m.domain.audience,
    })),
    online,
    offline,
    stats: {
      total: all.length,
      onlineCount: online.length,
      offlineCount: offline.length,
      zeroInvestmentCount,
      fastReturnCount,
      recurringCount,
      synergyCount,
    },
  };
}
