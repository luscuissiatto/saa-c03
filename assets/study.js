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
   interativas = aulas passo a passo em aulas/. */
const UNITS = [
  { id: 'iam', d: 'seguro', t: 'IAM e avaliação de políticas', aulas: [1], interativas: [{ href: 'aulas/politicas-iam.html', t: 'Por que meu Allow não funcionou?' }] },
  { id: 'rede-segura', d: 'seguro', t: 'Rede segura: security group, NACL e endpoints', aulas: [2, 6] },
  { id: 'cripto', d: 'seguro', t: 'Criptografia, certificados e segredos', aulas: [3] },
  { id: 'deteccao', d: 'seguro', t: 'Registrar, detectar e proteger a borda', aulas: [4] },
  { id: 'desacoplar', d: 'resiliente', t: 'Desacoplar com filas, tópicos e eventos', aulas: [13] },
  { id: 'bancos', d: 'resiliente', t: 'Bancos altamente disponíveis', aulas: [11] },
  { id: 'dr', d: 'resiliente', t: 'Backup e recuperação de desastre', aulas: [12] },
  { id: 'escala', d: 'resiliente', t: 'Escalar e distribuir carga', aulas: [15, 7, 9] },
  { id: 'armazenamento', d: 'desempenho', t: 'Escolher o armazenamento certo', aulas: [16] },
  { id: 'borda', d: 'desempenho', t: 'Rede global e borda', aulas: [8, 5] },
  { id: 'dados', d: 'desempenho', t: 'Dados, streaming e análise', aulas: [14] },
  { id: 'hibrido', d: 'desempenho', t: 'Híbrido e migração', aulas: [10, 19] },
  { id: 'compra-ec2', d: 'custo', t: 'Comprar computação mais barato', aulas: [18] },
  { id: 'custo-s3', d: 'custo', t: 'Custo de armazenamento e ciclo de vida', aulas: [17] },
  { id: 'custo-rede', d: 'custo', t: 'Custo de rede e ferramentas de custo', aulas: [20] }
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
/* Com o limite de 20 por dia, o primeiro acerto já espera 2 dias: assim sobra espaço para cartões novos. */
const INTERVAL = [1, 2, 4, 8, 15, 30]; // dias até a próxima revisão, por caixa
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
/* ---------- cartões do dia: no máximo 20 por dia ----------
   Primeiro os que venceram (os mais atrasados antes), depois os novos (essenciais antes).
   Cada resposta conta, no modo virar ou no de múltipla escolha. */
const DAILY_MAX = 20;
const DAY_KEY = 'saa-c03-dia';
function dayState() {
  const d = load(DAY_KEY, null);
  return d && d.date === today() ? d : { date: today(), done: [] };
}
function markDay(index, ok) {
  const d = dayState();
  if (d.done.length >= DAILY_MAX || d.done.some(x => x.id === IDS[index])) return;
  d.done.push({ id: IDS[index], ok: !!ok });
  store(DAY_KEY, d);
}
const dayCount = () => dayState().done.length;
const dayLeft = () => Math.max(0, DAILY_MAX - dayCount());
function dayDone() { const ix = new Map(IDS.map((id, i) => [id, i])); return dayState().done.map(x => ({ i: ix.get(x.id), ok: x.ok })).filter(x => x.i !== undefined); }
function dayQueue(dom) {
  const answered = new Set(dayState().done.map(x => x.id)), t = today();
  const pool = CARDS.map((c, i) => i).filter(i => !answered.has(IDS[i]));
  /* os vencidos vêm de todos os domínios; o domínio escolhido vale para os novos */
  const due = pool.filter(i => srs[IDS[i]] && srs[IDS[i]].due <= t)
    .sort((a, b) => srs[IDS[a]].due.localeCompare(srs[IDS[b]].due) || srs[IDS[a]].b - srs[IDS[b]].b);
  const fresh = pool.filter(i => !srs[IDS[i]] && (!dom || CARDS[i].dominio === dom))
    .sort((a, b) => (CARDS[b].essencial - CARDS[a].essencial) || hash(t + IDS[a]).localeCompare(hash(t + IDS[b])));
  return due.concat(fresh).slice(0, dayLeft());
}
/* quantos cartões a sessão de hoje ainda tem (vencidos + novos, até o limite) */
const dayPending = dom => dayQueue(dom).length;
const dueOn = date => CARDS.map((c, i) => i).filter(i => srs[IDS[i]] && srs[IDS[i]].due <= date).length;

const cardState = i => srs[IDS[i]] || null;
const isDue = i => { const s = srs[IDS[i]]; return !!s && s.due <= today(); };
const dueList = () => CARDS.map((c, i) => i).filter(isDue);
const resetReview = () => { srs = {}; store(SRS_KEY, srs); store(DAY_KEY, null); };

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

/* Divide as unidades pelas sessões disponíveis. Os últimos ~20% (até 4) ficam para simulados por domínio.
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
/* Tarefas de uma sessão: as aulas do tema e os cartões do dia (até 20). */
function tasksFor(s) {
  const t = [];
  const lessonsOf = us => [...new Set(us.flatMap(u => u.aulas))];
  if (s.type === 'unit') {
    s.units.forEach(u => {
      u.aulas.forEach(n => t.push({ id: `aula-${n}`, t: `Aula ${n}: ${lessonTitle(n)} (até a pergunta final)`, min: 5, href: `aulas.html#aula-${n}` }));
      (u.interativas || []).forEach((a, k) => t.push({ id: `int-${u.id}-${k}`, t: `Aula interativa: ${a.t}`, min: 15, href: a.href }));
    });
    t.push({ id: 'revisao', t: `Cartões do dia, até ${DAILY_MAX}: os que vencem hoje e novos de ${domain(s.d).short.toLowerCase()}`, min: 15, href: `flashcards.html?dominio=${s.d}` });
  } else if (s.type === 'reforco') {
    const ns = lessonsOf(s.units);
    t.push({ id: 'cola', t: `Refazer a cola “para a prova” e a pergunta das aulas ${ns.join(', ')}`, min: 4 * ns.length, href: `aulas.html#aula-${ns[0]}` });
    t.push({ id: 'revisao', t: `Cartões do dia em múltipla escolha, foco em ${domain(s.d).short.toLowerCase()}`, min: 15, href: `flashcards.html?dominio=${s.d}&modo=quiz` });
  } else if (s.type === 'simulado') {
    const ds = s.d.split('+'), ns = lessonsOf(UNITS.filter(u => ds.includes(u.d)));
    t.push({ id: 'revisao', t: `Cartões do dia em múltipla escolha: ${ds.map(d => domain(d).short.toLowerCase()).join(' e ')}`, min: 15, href: `flashcards.html?dominio=${ds[0]}&modo=quiz` });
    t.push({ id: 'cola', t: `Para cada erro, refazer a cola da aula do tema (aulas ${ns.join(', ')})`, min: 20, href: `aulas.html#aula-${ns[0]}` });
  } else {
    t.push({ id: 'cola', t: 'Passar pela cola “para a prova” de todas as aulas', min: 30, href: 'aulas.html#aula-1' });
    t.push({ id: 'revisao', t: 'Cartões do dia e dormir cedo', min: 15, href: 'flashcards.html' });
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
  DAILY_MAX, dayQueue, dayPending, dayCount, dayLeft, dayDone, markDay, dueOn,
  getSettings, saveSettings, buildPlan, sessionTitle, taskKey, isDone, setDone, sessionDone, current
});
})(window);
