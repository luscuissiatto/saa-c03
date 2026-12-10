{
const S = window.Study, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0], DAY_NAME = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
let cfg = S.getSettings();

function tasksHtml(s) {
  return `<ul class="tasks">${s.tasks.map(t => {
    const k = S.taskKey(s, t), ok = S.isDone(k);
    return `<li class="${ok ? 'ok' : ''}"><input type="checkbox" data-k="${esc(k)}" ${ok ? 'checked' : ''} aria-label="Feito: ${esc(t.t)}"><a href="${esc(t.href)}">${esc(t.t)}</a><span class="min">${t.min} min</span></li>`;
  }).join('')}</ul>`;
}

function renderToday(cur) {
  const s = cur.session, due = S.dueList().length;
  if (!s) {
    $('today').innerHTML = `<div class="box"><h3>${cur.plan.sessions.length ? 'Todas as sessões estão feitas.' : 'Ainda não há sessões.'}</h3><p class="note">${cur.plan.sessions.length ? `Mantenha a revisão do dia${due ? `: hoje são ${due} cartões` : ''} até a prova.` : 'Ajuste as datas e os dias de estudo acima.'}</p></div>`;
    return;
  }
  const t = S.today(), when = s.date === t ? 'Hoje' : s.date < t ? `Era para ${S.fmt(s.date)}` : `Próxima: ${S.fmt(s.date)}`;
  const mins = s.tasks.reduce((a, x) => a + x.min, 0);
  const late = cur.behind ? `<p class="note"><b>${cur.behind} ${cur.behind > 1 ? 'sessões' : 'sessão'} depois desta também ${cur.behind > 1 ? 'estão' : 'está'} para trás.</b> Faça uma por dia, na ordem; o plano se ajusta sozinho.</p>` : '';
  $('today').innerHTML = `<div class="today"><div class="num">${String(s.n).padStart(2, '0')}<small>de ${cur.plan.sessions.length}</small></div>
    <div class="box"><span class="when">${when} · cerca de ${mins} min · ${due ? `${due} cartões na revisão do dia` : 'nenhum cartão vencido hoje'}</span>
    <h3>${esc(S.sessionTitle(s))}</h3>${late}${tasksHtml(s)}${S.sessionDone(s) ? '<p class="allset">Sessão concluída.</p>' : ''}</div></div>`;
}

function renderDomains() {
  $('doms').innerHTML = S.domainProgress().map(d => {
    const f = d.total ? d.firm / d.total * 100 : 0, sv = d.total ? (d.seen - d.firm) / d.total * 100 : 0;
    return `<a class="dom" href="flashcards.html?dominio=${d.id}&todo=new"><span class="w">${d.weight}<small>%</small></span><div>
      <h3>${esc(d.name)}</h3><div class="bar" role="img" aria-label="${d.firm} firmes e ${d.seen} vistos de ${d.total}"><i class="f" style="width:${f}%"></i><i class="s" style="width:${sv}%"></i></div>
      <p>${d.firm} firmes · ${d.seen} vistos de ${d.total} cartões${d.due ? ` · ${d.due} para revisar hoje` : ''}</p></div></a>`;
  }).join('');
}

function renderCron(cur) {
  const t = S.today(); let html = '', wk = '';
  cur.plan.sessions.forEach(s => {
    const monday = S.addDays(s.date, -((S.parse(s.date).getDay() + 6) % 7));
    if (monday !== wk) { if (wk) html += '</div>'; wk = monday; html += `<p class="wk">Semana de ${S.fmt(monday).replace(/^\w+, /, '')}</p><div>`; }
    const done = S.sessionDone(s), now = cur.session && cur.session.key === s.key;
    const cls = done ? 'done' : now ? 'now' : s.date < t ? 'late' : '';
    const st = done ? 'feita' : now ? (s.date <= t ? 'hoje' : 'próxima') : s.date < t ? 'para trás' : s.type === 'final' ? 'véspera' : s.type === 'simulado' ? 'simulado' : S.domain(s.d).short.toLowerCase();
    html += `<details class="ses ${cls}" ${now ? 'open' : ''}><summary><span class="n">${s.n}</span><span class="d">${S.fmt(s.date)}</span><span class="t">${esc(S.sessionTitle(s))}</span><span class="st">${st}</span></summary>${tasksHtml(s)}</details>`;
  });
  $('cron').innerHTML = html + (wk ? '</div>' : '');
}

function render() {
  const cur = S.current(S.buildPlan(cfg)), p = cur.plan, t = S.today();
  const left = S.diffDays(t, cfg.exam);
  $('summary').innerHTML = p.sessions.length
    ? `<b>${p.sessions.length} sessões</b> de cerca de 1 hora até ${S.fmt(cfg.exam)}${left > 0 ? ` · faltam <b>${left} dias</b>` : ''} · ${p.sessions.filter(S.sessionDone).length} feitas`
    : '';
  $('warn').hidden = !p.warning; $('warn').textContent = p.warning;
  renderToday(cur); renderDomains(); renderCron(cur);
}

function initCfg() {
  $('exam').value = cfg.exam; $('start').value = cfg.start;
  $('days').innerHTML = DAY_ORDER.map(d => `<button type="button" data-d="${d}" aria-pressed="${cfg.days.includes(d)}">${DAY_NAME[d]}</button>`).join('');
  const change = () => { S.saveSettings(cfg); render(); };
  $('exam').onchange = () => { if ($('exam').value) { cfg.exam = $('exam').value; change(); } };
  $('start').onchange = () => { if ($('start').value) { cfg.start = $('start').value; change(); } };
  $('days').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = +b.dataset.d;
    cfg.days = cfg.days.includes(d) ? cfg.days.filter(x => x !== d) : [...cfg.days, d];
    b.setAttribute('aria-pressed', cfg.days.includes(d)); change();
  };
  // Primeira visita: fixa o início em hoje, para o plano não andar sozinho nos dias seguintes.
  try { if (!localStorage.getItem('saa-c03-plano')) S.saveSettings(cfg); } catch (e) {}
}

document.addEventListener('change', e => {
  if (e.target.matches('.tasks input[data-k]')) { S.setDone(e.target.dataset.k, e.target.checked); render(); }
});
initCfg(); render();
window.addEventListener('pageshow', e => { if (e.persisted) render(); });
}
