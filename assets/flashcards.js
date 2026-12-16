/* Cartões do dia: uma sessão de no máximo 20 cartões, com revisão espaçada (study.js). */
{
const D = window.CARDS || [], St = window.Study;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const MAX = St.DAILY_MAX;

let mode = 'flash', queue = [], pos = 0, flipped = false, answered = null;

$('dom').innerHTML = `<option value="">Novos de todos os domínios</option>`
  + St.DOMAINS.map(d => `<option value="${d.id}">Novos de ${esc(d.short.toLowerCase())} (${d.weight}% da prova)</option>`).join('');

function meter() {
  const done = St.dayDone();
  $('dCount').textContent = done.length;
  $('pips').innerHTML = Array.from({ length: MAX }, (_, k) => `<i class="${done[k] ? (done[k].ok ? 'ok' : 'no') : ''}"></i>`).join('');
}

function build() {
  queue = St.dayQueue($('dom').value || null);
  pos = 0; flipped = false; answered = null;
  render();
}

/* Fim do dia, ou nada mais nesta seleção */
function endScreen() {
  const done = St.dayDone(), ok = done.filter(x => x.ok).length, miss = done.filter(x => !x.ok);
  const full = done.length >= MAX, tomorrow = Math.min(MAX, St.dueOn(St.addDays(St.today(), 1)));
  const dom = $('dom').value;
  let title, text, actions;
  if (full) {
    title = 'Pronto por hoje.';
    text = `Você fez os ${MAX} cartões do dia. Parar aqui é de propósito: o que fixa é rever depois de esquecer um pouco.`;
    actions = `<a class="btn red" href="aulas.html">Assistir a uma aula</a><a class="btn" href="plano.html">Voltar ao plano</a>`;
  } else if (dom) {
    title = 'Acabaram os cartões deste domínio por hoje.';
    text = `Ainda dá para fazer ${MAX - done.length} hoje com cartões de outros domínios.`;
    actions = `<button class="btn red" id="anyDom">Continuar com todos os domínios</button><a class="btn" href="plano.html">Voltar ao plano</a>`;
  } else {
    title = done.length ? 'Nada mais vence hoje.' : 'Nenhum cartão para hoje.';
    text = 'Você já viu todos os cartões e nenhum outro vence hoje. Volte amanhã.';
    actions = `<a class="btn red" href="aulas.html">Assistir a uma aula</a><a class="btn" href="plano.html">Voltar ao plano</a>`;
  }
  $('main').innerHTML = `<div class="stage"><div class="num">${full ? '✓' : done.length}<small>${full ? '' : 'de ' + MAX}</small></div>
    <div class="card end"><p class="big">${title}</p><p>${text}</p>
    ${done.length ? `<div class="facts"><div><b>${ok}</b><span>acertos hoje</span></div><div><b>${miss.length}</b><span>para rever amanhã</span></div><div><b>${tomorrow}</b><span>vencem amanhã</span></div></div>` : ''}
    <div class="act">${actions}</div>
    ${miss.length ? `<div class="miss"><h3>Os que você errou hoje</h3><ol>${miss.map(x => { const c = D[x.i]; return `<li><p>${esc(c.pergunta)}</p><p class="a">${esc(c.opcoes[c.correta])}</p><p class="e">${esc(c.explicacao)}</p></li>`; }).join('')}</ol></div>` : ''}
    </div></div>`;
  const any = $('anyDom'); if (any) any.onclick = () => { $('dom').value = ''; history.replaceState(null, '', location.pathname + (mode === 'quiz' ? '#quiz' : '')); build(); };
}

function tagFor(i) {
  const c = D[i], s = St.cardState(i), dom = St.domain(c.dominio);
  const kind = !s ? '<span class="kind new">novo</span>' : s.b === 0 ? '<span class="kind">errou da última vez</span>' : '<span class="kind">revisão</span>';
  const where = dom && dom.short !== c.tema ? `${dom.short} · ${c.tema}` : c.tema;
  return `<span class="tag">${kind}<span>${esc(where)}</span></span>`;
}

function render() {
  meter();
  if ((St.dayLeft() === 0 && answered === null) || pos >= queue.length) return endScreen();
  const i = queue[pos], c = D[i], n = St.dayCount() + (answered === null ? 1 : 0);
  const head = `<div class="num">${String(n).padStart(2, '0')}<small>de ${MAX} hoje</small></div>`;
  const tag = tagFor(i);
  const m = $('main');
  if (mode === 'flash') {
    m.innerHTML = `<div class="stage">${head}<div>
      <div class="flip ${flipped ? 'on' : ''}" id="card" tabindex="0" role="button" aria-label="Virar cartão" aria-pressed="${flipped}">
        <div class="in">
          <div class="face f">${tag}<p class="q">${esc(c.pergunta)}</p><p class="hint">Pense na resposta e toque para virar.</p></div>
          <div class="face b">${tag}<p class="q">${esc(c.pergunta)}</p><div class="ans"><b>${esc(c.opcoes[c.correta])}</b><p>${esc(c.explicacao)}</p></div></div>
        </div>
      </div>
      <div class="act">${flipped
        ? `<button class="btn" id="miss">Errei, volta amanhã</button><button class="btn red" id="hit">Acertei</button>`
        : `<button class="btn red" id="turn">Virar cartão</button>`}</div>
      <div class="keys"><span><span class="kbd">espaço</span> virar</span><span><span class="kbd">←</span> errei</span><span><span class="kbd">→</span> acertei</span></div>
    </div></div>`;
    const turn = () => { if (!flipped) { flipped = true; render(); } };
    $('card').onclick = turn;
    if (!flipped) $('turn').onclick = turn;
    else { $('miss').onclick = () => grade(false); $('hit').onclick = () => grade(true); $('hit').focus({ preventScroll: true }); }
  } else {
    const st = k => answered === null ? '' : k === c.correta ? 'right' : k === answered ? 'wrong' : '';
    m.innerHTML = `<div class="stage">${head}<div><div class="card">${tag}<p class="q">${esc(c.pergunta)}</p>
      <div class="opts">${c.opcoes.map((t, k) => `<button class="opt ${st(k)}" data-k="${k}" ${answered !== null ? 'disabled' : ''}><span>${String.fromCharCode(65 + k)}</span>${esc(t)}</button>`).join('')}</div>
      ${answered !== null ? `<p class="fb"><strong class="${answered === c.correta ? '' : 'no'}">${answered === c.correta ? 'Certo.' : 'Errado, volta amanhã.'}</strong> ${esc(c.explicacao)}</p>` : ''}</div>
      ${answered !== null ? `<div class="act"><button class="btn red" id="nx">${St.dayLeft() ? 'Próximo' : 'Ver o resumo do dia'}</button></div>` : ''}
      <div class="keys"><span><span class="kbd">A</span>–<span class="kbd">D</span> responder</span><span><span class="kbd">enter</span> próximo</span></div>
    </div></div>`;
    m.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.k));
    if (answered !== null) { $('nx').onclick = () => { pos++; answered = null; render(); }; $('nx').focus({ preventScroll: true }); }
  }
}

function record(i, ok) { St.review(i, ok); St.markDay(i, ok); }
function grade(ok) { record(queue[pos], ok); pos++; flipped = false; render(); }
function answer(k) {
  if (answered !== null) return;
  const i = queue[pos]; answered = k;
  record(i, k === D[i].correta);
  render();
}

function setMode(md, quiet) {
  mode = md;
  $('mFlash').setAttribute('aria-pressed', md === 'flash');
  $('mQuiz').setAttribute('aria-pressed', md === 'quiz');
  if (!quiet) history.replaceState(null, '', location.pathname + location.search + (md === 'quiz' ? '#quiz' : ''));
  flipped = false; answered === null || pos++; answered = null;
  render();
}

$('mFlash').onclick = () => setMode('flash');
$('mQuiz').onclick = () => setMode('quiz');
$('dom').onchange = build;
$('reset').onclick = () => {
  if (!confirm('Zerar a revisão espaçada e os cartões de hoje neste navegador?')) return;
  St.resetReview(); build();
};

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (St.dayLeft() === 0 || pos >= queue.length) return;
  if (mode === 'flash') {
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!flipped) { flipped = true; render(); } }
    else if (flipped && (e.key === 'ArrowLeft' || e.key === '1')) grade(false);
    else if (flipped && (e.key === 'ArrowRight' || e.key === '2')) grade(true);
  } else {
    const k = 'abcd'.indexOf(e.key.toLowerCase());
    if (answered === null && k >= 0 && k < D[queue[pos]].opcoes.length) answer(k);
  }
});
window.addEventListener('hashchange', () => setMode(location.hash === '#quiz' ? 'quiz' : 'flash', true));

/* Links do plano: ?dominio=seguro e ?modo=quiz (ou #quiz) */
const qs = new URLSearchParams(location.search);
if (qs.get('dominio') && St.domain(qs.get('dominio'))) $('dom').value = qs.get('dominio');
mode = location.hash === '#quiz' || qs.get('modo') === 'quiz' ? 'quiz' : 'flash';
$('mFlash').setAttribute('aria-pressed', mode === 'flash');
$('mQuiz').setAttribute('aria-pressed', mode === 'quiz');
build();
/* voltou para a aba no dia seguinte: recomeça a sessão */
let day = St.today();
document.addEventListener('visibilitychange', () => { if (!document.hidden && St.today() !== day) { day = St.today(); build(); } });
}
