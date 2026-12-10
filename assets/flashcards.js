{
const D = window.CARDS || [];
const KEY = 'saa-c03-dominados';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

let known = new Set();
try { known = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...known])); } catch (e) {} };

let mode = 'flash', deck = [], pos = 0, flipped = false, answered = null, score = 0, done = 0;

const St = window.Study;
const temas = [...new Set(D.map(c => c.tema))];
$('topic').innerHTML = `<option value="">Todos os temas</option>`
  + (St ? `<optgroup label="Domínio da prova">${St.DOMAINS.map(d => `<option value="d:${d.id}">${esc(d.name)} (${d.weight}%)</option>`).join('')}</optgroup>` : '')
  + `<optgroup label="Tema">${temas.map(t => `<option value="t:${esc(t)}">${esc(t)}</option>`).join('')}</optgroup>`;
const inTopic = (i, t) => !t || (t.startsWith('d:') ? D[i].dominio === t.slice(2) : D[i].tema === t.slice(2));
function filterTodo(i, todo) {
  if (todo === 'todo') return !known.has(i);
  if (!St) return true;
  if (todo === 'due') return St.isDue(i);
  if (todo === 'new') { const s = St.cardState(i); return !s || s.b === 0; }
  return true;
}

function build(shuffle) {
  const set = $('set').value, t = $('topic').value, todo = $('todo').value;
  deck = D.map((c, i) => i).filter(i =>
    (set === 'all' || todo === 'due' || D[i].essencial) && inTopic(i, t) && filterTodo(i, todo));
  if (shuffle) for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  pos = 0; flipped = false; answered = null; score = 0; done = 0;
  render();
}

function progress() {
  const set = $('set').value;
  const pool = D.map((c, i) => i).filter(i => set === 'all' || D[i].essencial);
  const k = pool.filter(i => known.has(i)).length;
  $('known').textContent = k; $('total').textContent = pool.length;
  $('fill').style.width = (pool.length ? k / pool.length * 100 : 0) + '%';
  if (St) {
    const n = St.dueList().length;
    $('due').textContent = n ? `${n} para revisar hoje` : 'Nada para revisar hoje';
    $('dueOpt').textContent = `Revisão de hoje (${n})`;
  }
}

function endScreen() {
  const quiz = mode === 'quiz';
  const left = deck.filter(i => !known.has(i)).length;
  $('main').innerHTML = `<div class="stage"><div class="num">${quiz && done ? Math.round(score / done * 100) + '%' : '✓'}</div>
    <div class="card end"><p class="big">${quiz ? `${score} de ${done}` : 'Fim da rodada'}</p>
    <p>${quiz ? 'A nota mínima da prova equivale a cerca de 72%.' : ''} ${left ? `Ainda faltam ${left} cartões nesta seleção.` : 'Você dominou todos os cartões desta seleção.'}</p>
    <div class="act"><button class="btn red" id="again">${quiz ? 'Refazer só os que errei' : 'Revisar só os que errei'}</button><button class="btn" id="all">Recomeçar tudo</button></div></div></div>`;
  $('again').onclick = () => { $('todo').value = 'todo'; build(true); };
  $('all').onclick = () => { $('todo').value = 'all'; build(true); };
}

function render() {
  progress();
  const m = $('main');
  if (!deck.length) {
    const why = { todo: 'Você já dominou todos daqui. Troque “Só os que ainda erro” por “Todos” para revisar.', due: 'Nenhum cartão venceu hoje. Os que você acertou voltam em alguns dias, e os que errou voltam amanhã.', new: 'Você já viu todos os cartões desta seleção e não está errando nenhum. Use o quiz com “Todos” para se testar.' }[$('todo').value] || 'Troque o tema ou o conjunto.';
    m.innerHTML = `<div class="stage"><div class="num">0</div><div class="card"><p class="q">${$('todo').value === 'due' ? 'Revisão de hoje concluída.' : 'Nenhum cartão nesta seleção.'}</p><p>${why}</p>${$('todo').value === 'due' ? '<div class="act"><a class="btn red" href="plano.html" style="display:inline-flex;align-items:center;text-decoration:none">Voltar ao plano</a></div>' : ''}</div></div>`;
    return;
  }
  if (pos >= deck.length) return endScreen();
  const i = deck[pos], c = D[i];
  const head = `<div class="num">${String(pos + 1).padStart(2, '0')}<small>de ${deck.length}</small></div>`;
  const box = St && St.cardState(i), dom = St && St.domain(c.dominio);
  const tag = `<span class="tag">${esc(dom && dom.short !== c.tema ? dom.short + ' · ' : '')}${esc(c.tema)}${c.essencial ? ' · <span class="ess">essencial</span>' : ''}${box ? ` · <span title="Caixa da revisão espaçada">caixa ${box.b}</span>` : ''}</span>`;

  if (mode === 'flash') {
    m.innerHTML = `<div class="stage">${head}<div>
      <div class="flip ${flipped ? 'on' : ''}" id="card" tabindex="0" role="button" aria-label="Virar cartão" aria-pressed="${flipped}">
        <div class="in">
          <div class="face f">${tag}<p class="q">${esc(c.pergunta)}</p><p class="hint">Pense na resposta e toque para virar.</p></div>
          <div class="face b">${tag}<p class="q">${esc(c.pergunta)}</p><div class="ans"><b>${esc(c.opcoes[c.correta])}</b><p>${esc(c.explicacao)}</p></div></div>
        </div>
      </div>
      <div class="act">${flipped
        ? `<button class="btn" id="miss">Errei, rever depois</button><button class="btn red" id="hit">Acertei</button>`
        : `<button class="btn red" id="turn">Virar cartão</button>`}</div>
      <div class="keys"><span><span class="kbd">espaço</span> virar</span><span><span class="kbd">←</span> errei</span><span><span class="kbd">→</span> acertei</span></div>
    </div></div>`;
    const turn = () => { if (!flipped) { flipped = true; render(); } };
    $('card').onclick = turn;
    if (!flipped) $('turn').onclick = turn;
    else { $('miss').onclick = () => next(i, false); $('hit').onclick = () => next(i, true); $('hit').focus({ preventScroll: true }); }
  } else {
    const st = k => answered === null ? '' : k === c.correta ? 'right' : k === answered ? 'wrong' : '';
    m.innerHTML = `<div class="stage">${head}<div><div class="card">${tag}<p class="q">${esc(c.pergunta)}</p>
      <div class="opts">${c.opcoes.map((t, k) => `<button class="opt ${st(k)}" data-k="${k}" ${answered !== null ? 'disabled' : ''}><span>${String.fromCharCode(65 + k)}</span>${esc(t)}</button>`).join('')}</div>
      ${answered !== null ? `<p class="fb"><strong class="${answered === c.correta ? '' : 'no'}">${answered === c.correta ? 'Certo.' : 'Errado.'}</strong> ${esc(c.explicacao)}</p>` : ''}</div>
      ${answered !== null ? `<div class="act"><button class="btn red" id="nx">Próxima</button></div>` : ''}
      <div class="keys"><span><span class="kbd">A</span>–<span class="kbd">D</span> responder</span><span><span class="kbd">enter</span> próxima</span><span>Acertos: ${score} de ${done}</span></div>
    </div></div>`;
    m.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.k));
    if (answered !== null) { $('nx').onclick = () => { pos++; answered = null; render(); }; $('nx').focus({ preventScroll: true }); }
  }
}

function answer(k) {
  if (answered !== null) return;
  const i = deck[pos]; answered = k; done++;
  if (k === D[i].correta) { score++; known.add(i); } else known.delete(i);
  if (St) St.review(i, k === D[i].correta);
  save(); render();
}
function next(i, ok) { ok ? known.add(i) : known.delete(i); if (St) St.review(i, ok); save(); pos++; flipped = false; render(); }

function setMode(md, fromHash) {
  mode = md;
  $('mFlash').setAttribute('aria-pressed', md === 'flash');
  $('mQuiz').setAttribute('aria-pressed', md === 'quiz');
  $('navF').toggleAttribute('aria-current', md === 'flash'); if (md === 'flash') $('navF').setAttribute('aria-current', 'page');
  $('navQ').toggleAttribute('aria-current', md === 'quiz'); if (md === 'quiz') $('navQ').setAttribute('aria-current', 'page');
  $('title').textContent = md === 'quiz' ? 'Quiz' : 'Flashcards';
  $('sub').textContent = md === 'quiz' ? 'Escolha a alternativa certa. Cada acerto marca o cartão como dominado.' : 'Responda de cabeça antes de virar. Marque “Acertei” só se sabia o porquê.';
  document.title = (md === 'quiz' ? 'Quiz' : 'Flashcards') + ' · SAA-C03';
  if (!fromHash) history.replaceState(null, '', location.pathname + location.search + (md === 'quiz' ? '#quiz' : ''));
  build(false);
}

$('mFlash').onclick = () => setMode('flash');
$('mQuiz').onclick = () => setMode('quiz');
['set', 'topic', 'todo'].forEach(id => $(id).onchange = () => build(false));
$('shuffle').onclick = () => build(true);
$('reset').onclick = () => {
  if (!confirm('Zerar os cartões dominados e a revisão espaçada deste navegador?')) return;
  known.clear(); save(); if (St) St.resetReview(); build(false);
};
window.addEventListener('hashchange', () => setMode(location.hash === '#quiz' ? 'quiz' : 'flash', true));

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (pos >= deck.length || !deck.length) return;
  if (mode === 'flash') {
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!flipped) { flipped = true; render(); } }
    else if (flipped && (e.key === 'ArrowLeft' || e.key === '1')) next(deck[pos], false);
    else if (flipped && (e.key === 'ArrowRight' || e.key === '2')) next(deck[pos], true);
  } else {
    const k = 'abcd'.indexOf(e.key.toLowerCase());
    if (answered === null && k >= 0 && k < D[deck[pos]].opcoes.length) answer(k);
  }
});

/* Links do plano: ?revisao=1, ?dominio=seguro, ?todo=new, ?todos=1, ?modo=quiz */
const qs = new URLSearchParams(location.search);
if (qs.get('dominio') && St && St.domain(qs.get('dominio'))) $('topic').value = 'd:' + qs.get('dominio');
if (qs.get('tema')) $('topic').value = 't:' + qs.get('tema');
if (qs.get('todos') || qs.get('dominio')) $('set').value = 'all';
if (qs.get('revisao') && St) $('todo').value = 'due';
else if (['all', 'todo', 'new'].includes(qs.get('todo'))) $('todo').value = qs.get('todo');
if (!St) $('todo').querySelectorAll('[value=due],[value=new]').forEach(o => o.remove());
setMode(location.hash === '#quiz' || qs.get('modo') === 'quiz' ? 'quiz' : 'flash', true);
}
