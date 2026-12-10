/* Estudo guiado: domínios da prova, revisão espaçada dos cartões e plano até a prova.
   Tudo fica no localStorage deste navegador. Requer cards.js antes (lessons-data.js é opcional). */
(function (global) {
'use strict';

/* Domínios do guia oficial do exame SAA-C03, com o peso de cada um na nota. */
const DOMAINS = [
  { id: 'seguro', name: 'Arquiteturas seguras', short: 'Segurança', weight: 30 },
  { id: 'resiliente', name: 'Arquiteturas resilientes', short: 'Resiliência', weight: 26 },
  { id: 'desempenho', name: 'Arquiteturas de alto desempenho', short: 'Desempenho', weight: 24 },
  { id: 'custo', name: 'Arquiteturas com custo otimizado', short: 'Custo', weight: 20 }
];
const domain = id => DOMAINS.find(d => d.id === id);

/* Unidades de estudo, na ordem do plano. aulas = números das aulas animadas (1 = primeira);
   interativas = aulas em aulas/; resumo = âncora em resumos.html. */
const UNITS = [
  { id: 'iam', d: 'seguro', t: 'IAM e avaliação de políticas', resumo: 'iam', aulas: [1], interativas: [{ href: 'aulas/politicas-iam.html', t: 'Por que meu Allow não funcionou?' }] },
  { id: 'rede-segura', d: 'seguro', t: 'Rede segura: security group, NACL e endpoints', resumo: 'rede-segura', aulas: [2, 6] },
  { id: 'cripto', d: 'seguro', t: 'Criptografia, certificados e segredos', resumo: 'cripto', aulas: [3] },
  { id: 'deteccao', d: 'seguro', t: 'Registrar, detectar e proteger a borda', resumo: 'deteccao', aulas: [4] },
  { id: 'desacoplar', d: 'resiliente', t: 'Desacoplar com filas, tópicos e eventos', resumo: 'desacoplar', aulas: [13] },
  { id: 'bancos', d: 'resiliente', t: 'Bancos altamente disponíveis', resumo: 'bancos', aulas: [11] },
  { id: 'dr', d: 'resiliente', t: 'Backup e recuperação de desastre', resumo: 'dr', aulas: [12] },
  { id: 'escala', d: 'resiliente', t: 'Escalar e distribuir carga', resumo: 'escala', aulas: [15, 7, 9] },
  { id: 'armazenamento', d: 'desempenho', t: 'Escolher o armazenamento certo', resumo: 'armazenamento', aulas: [16] },
  { id: 'borda', d: 'desempenho', t: 'Rede global e borda', resumo: 'borda', aulas: [8, 5] },
  { id: 'dados', d: 'desempenho', t: 'Dados, streaming e análise', resumo: 'dados', aulas: [14] },
  { id: 'hibrido', d: 'desempenho', t: 'Híbrido e migração', resumo: 'hibrido', aulas: [10, 19] },
  { id: 'compra-ec2', d: 'custo', t: 'Comprar computação mais barato', resumo: 'compra-ec2', aulas: [18] },
  { id: 'custo-s3', d: 'custo', t: 'Custo de armazenamento e ciclo de vida', resumo: 'custo-s3', aulas: [17] },
  { id: 'custo-rede', d: 'custo', t: 'Custo de rede, bancos e ferramentas de custo', resumo: 'custo-rede', aulas: [] }
];

/* ---------- datas locais (sem fuso: tudo em AAAA-MM-DD) ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const today = () => iso(new Date());
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const WEEK = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const fmt = s => { const d = parse(s); return `${WEEK[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`; };

/* ---------- armazenamento ---------- */
const load = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- revisão espaçada (caixas de Leitner) ----------
   Errou: volta para a caixa 0 e reaparece amanhã.
   Acertou um cartão que estava para hoje (ou novo): sobe uma caixa e só volta depois do intervalo.
   Acertar de novo um cartão que ainda não venceu não muda nada: o que fixa é lembrar depois de esquecer um pouco. */
const SRS_KEY = 'saa-c03-revisao';
const INTERVAL = [1, 1, 3, 7, 14, 30]; // dias até a próxima revisão, por caixa
const FIRM = 3; // a partir da caixa 3 o cartão conta como firme (acertou 3 vezes, com intervalo)
const CARDS = global.CARDS || [];

function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
const cardId = c => hash(c.pergunta);
const IDS = CARDS.map(cardId);

let srs = load(SRS_KEY, {});
/* Quem já tinha cartões “dominados” na versão anterior começa com eles na caixa 1. */
(function migrate() {
  const old = load('saa-c03-dominados', []);
  if (!old.length || load('saa-c03-revisao-migrada', false)) return;
  old.forEach(i => { if (IDS[i] && !srs[IDS[i]]) srs[IDS[i]] = { b: 1, due: addDays(today(), 1) }; });
  store(SRS_KEY, srs); store('saa-c03-revisao-migrada', true);
})();

function review(index, ok) {
  const id = IDS[index], t = today(), cur = srs[id];
  if (!ok) srs[id] = { b: 0, due: addDays(t, 1), last: t };
  else if (!cur || cur.due <= t) { const b = Math.min((cur ? cur.b : 0) + 1, INTERVAL.length - 1); srs[id] = { b, due: addDays(t, INTERVAL[b]), last: t }; }
  else return; // ainda não venceu: acertar de novo não adianta o cartão
  store(SRS_KEY, srs);
}
const cardState = i => srs[IDS[i]] || null;
const isDue = i => { const s = srs[IDS[i]]; return !!s && s.due <= today(); };
const dueList = () => CARDS.map((c, i) => i).filter(isDue);
const resetReview = () => { srs = {}; store(SRS_KEY, srs); };

function domainProgress() {
  return DOMAINS.map(d => {
    const idx = CARDS.map((c, i) => i).filter(i => CARDS[i].dominio === d.id);
    const seen = idx.filter(i => srs[IDS[i]]).length, firm = idx.filter(i => (srs[IDS[i]] || {}).b >= FIRM).length;
    return { ...d, total: idx.length, seen, firm, due: idx.filter(isDue).length };
  });
}

/* ---------- plano ---------- */
const PLAN_KEY = 'saa-c03-plano';
const DONE_KEY = 'saa-c03-plano-feito';
const DEFAULT_PLAN = { exam: '2027-03-06', start: today(), days: [1, 3, 5] };
const getSettings = () => ({ ...DEFAULT_PLAN, ...load(PLAN_KEY, {}) });
const saveSettings = s => store(PLAN_KEY, s);
let done = load(DONE_KEY, {});
const isDone = key => !!done[key];
const setDone = (key, v) => { if (v) done[key] = today(); else delete done[key]; store(DONE_KEY, done); };

function studyDates({ start, exam, days }) {
  const out = [];
  if (!start || !exam || start >= exam || !days.length) return out;
  for (let d = start; d < exam && out.length < 400; d = addDays(d, 1)) if (days.includes(parse(d).getDay())) out.push(d);
  return out;
}

/* Divide as 15 unidades pelas sessões disponíveis. Os últimos ~20% (até 4) ficam para simulados por domínio.
   Com sessões de sobra, cada domínio ganha reforço proporcional ao peso; com poucas, unidades vizinhas se juntam. */
function buildPlan(settings = getSettings()) {
  const dates = studyDates(settings), n = dates.length;
  if (!n) return { sessions: [], settings, warning: 'Escolha dias de estudo e uma data de prova depois do início.' };
  const nReview = n >= 8 ? Math.min(4, Math.max(2, Math.round(n * 0.2))) : n >= 4 ? 1 : 0;
  const nLearn = n - nReview, U = UNITS.length, sessions = [];
  if (nLearn >= U) {
    // reforços extras distribuídos por domínio pelo peso, colocados no fim do bloco do domínio
    const extra = nLearn - U, w = DOMAINS.map(d => d.weight), tot = w.reduce((a, b) => a + b, 0);
    const per = w.map(x => Math.floor(extra * x / tot));
    let left = extra - per.reduce((a, b) => a + b, 0);
    for (let k = 0; left > 0; k = (k + 1) % per.length, left--) per[k]++;
    DOMAINS.forEach((d, k) => {
      const us = UNITS.filter(u => u.d === d.id);
      // espalha os reforços dentro do bloco: depois de cada 1–2 unidades
      const slots = us.map(() => 0);
      for (let r = 0; r < per[k]; r++) slots[Math.min(us.length - 1, Math.floor((r + 1) * us.length / (per[k] + 1)))]++;
      us.forEach((u, j) => {
        sessions.push({ type: 'unit', units: [u], d: d.id });
        for (let r = 0; r < slots[j]; r++) sessions.push({ type: 'reforco', units: us.slice(0, j + 1), d: d.id });
      });
    });
  } else {
    for (let s = 0; s < nLearn; s++) {
      const us = UNITS.slice(Math.floor(s * U / nLearn), Math.floor((s + 1) * U / nLearn));
      sessions.push({ type: 'unit', units: us, d: us[0].d });
    }
  }
  const finals = [{ type: 'simulado', d: 'seguro' }, { type: 'simulado', d: 'resiliente' }, { type: 'simulado', d: 'desempenho+custo' }, { type: 'final' }];
  const pick = nReview === 1 ? [finals[3]] : nReview === 2 ? [finals[0], finals[3]] : nReview === 3 ? [finals[0], finals[1], finals[3]] : finals;
  sessions.push(...pick.slice(0, nReview));
  sessions.forEach((s, i) => { s.date = dates[i]; s.n = i + 1; s.key = `${s.date}#${s.type}:${(s.units || []).map(u => u.id).join('+') || s.d || ''}`; s.tasks = tasksFor(s); });
  const warning = nLearn < U ? 'Pouco tempo até a prova: algumas sessões juntam dois temas. Se puder, acrescente um dia de estudo por semana.'
    : nLearn > U * 3 ? 'Há bem mais sessões do que temas, e a maioria virou reforço. Três dias por semana já bastam; os outros podem ficar só com a revisão do dia.' : '';
  return { sessions, settings, warning };
}

const lessonTitle = n => ((global.LESSONS || [])[n - 1] || {}).t || `Aula ${n}`;
/* Tarefas de uma sessão de cerca de 1 hora. */
function tasksFor(s) {
  const t = [{ id: 'revisao', t: 'Revisão do dia nos flashcards', min: 10, href: 'flashcards.html?revisao=1' }];
  if (s.type === 'unit') {
    s.units.forEach(u => {
      t.push({ id: 'resumo-' + u.id, t: `Ler o resumo: ${u.t}`, min: s.units.length > 1 ? 8 : 15, href: `resumos.html#${u.resumo}` });
      (u.interativas || []).forEach((a, k) => t.push({ id: `int-${u.id}-${k}`, t: `Aula interativa: ${a.t}`, min: 15, href: a.href }));
      u.aulas.forEach(n => t.push({ id: `aula-${n}`, t: `Aula animada: ${lessonTitle(n)}`, min: 3, href: `aulas.html#aula-${n}` }));
    });
    t.push({ id: 'cartoes', t: `Flashcards de ${domain(s.d).short.toLowerCase()} (novos e errados)`, min: 15, href: `flashcards.html?dominio=${s.d}` });
  } else if (s.type === 'reforco') {
    t.push({ id: 'quiz', t: `Quiz de ${domain(s.d).short.toLowerCase()}, todos os cartões`, min: 25, href: `flashcards.html?dominio=${s.d}&modo=quiz&todos=1` });
    t.push({ id: 'erros', t: 'Reler no resumo o tema de cada questão errada', min: 15, href: `resumos.html#${domain(s.d).id}` });
    t.push({ id: 'cola', t: 'Abrir a cola “para a prova” das aulas do domínio', min: 10, href: 'aulas.html' });
  } else if (s.type === 'simulado') {
    const ds = s.d.split('+');
    ds.forEach(d => t.push({ id: 'quiz-' + d, t: `Simulado de ${domain(d).short.toLowerCase()}: quiz com todos os cartões`, min: ds.length > 1 ? 20 : 30, href: `flashcards.html?dominio=${d}&modo=quiz&todos=1` }));
    t.push({ id: 'erros', t: 'Para cada erro: ler a explicação e o trecho do resumo', min: 15, href: 'resumos.html' });
  } else {
    t.push({ id: 'pegadinhas', t: 'Ler as pegadinhas dos quatro domínios', min: 20, href: 'resumos.html#pegadinhas' });
    t.push({ id: 'leve', t: 'Quiz leve dos essenciais e dormir cedo', min: 20, href: 'flashcards.html?modo=quiz' });
  }
  return t;
}
function sessionTitle(s) {
  if (s.type === 'unit') return s.units.map(u => u.t).join(' + ');
  if (s.type === 'reforco') return `Reforço: ${domain(s.d).short.toLowerCase()}`;
  if (s.type === 'simulado') return 'Simulado: ' + s.d.split('+').map(d => domain(d).short.toLowerCase()).join(' e ');
  return 'Véspera: revisão leve';
}
const taskKey = (s, task) => s.key + '/' + task.id;
const sessionDone = s => s.tasks.every(task => isDone(taskKey(s, task)));

/* A sessão de hoje: a primeira não concluída com data até hoje; senão, a próxima. */
function current(plan = buildPlan()) {
  const t = today();
  const late = plan.sessions.filter(s => s.date <= t && !sessionDone(s));
  return { session: late[0] || plan.sessions.find(s => s.date > t) || null, behind: Math.max(0, late.length - 1), plan };
}

global.Study = Object.freeze({
  DOMAINS, UNITS, domain, today, addDays, diffDays, fmt, parse,
  cardId, review, cardState, isDue, dueList, domainProgress, resetReview, FIRM,
  getSettings, saveSettings, buildPlan, sessionTitle, taskKey, isDone, setDone, sessionDone, current
});
})(window);
