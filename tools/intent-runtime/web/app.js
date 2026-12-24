const $ = (id) => document.getElementById(id);
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const comboPrompt = 'Esplora la combo Scrap Chimera con Scrap Beast nel Cimitero';
$('combo').onclick = () => {
  $('intent').value = comboPrompt;
};
$('optimize').onclick = () => {
  $('intent').value = 'Ottimizza la consistenza del mazzo Geargia HAT e confronta le modifiche';
};
let latest;
function render(result) {
  latest = result;
  const root = $('result');
  root.replaceChildren(
    el(
      'p',
      `${result.mode === 'ai' ? 'PIANO AI REALE' : 'PIANO DEMO · NON GENERATIVO'} / ${result.elapsedMs} ms`,
      'eyebrow',
    ),
    el('h2', 'Il tuo spazio di esplorazione'),
  );
  for (const view of result.plan.views) {
    const panel = el('section', undefined, 'panel');
    root.append(panel);
    if (view === 'timeline') {
      const c = result.results.combo;
      panel.append(el('h3', 'Combo explorer · Scrap'), el('p', c.scope, 'notice'));
      c.steps.forEach((s, i) => {
        const step = el('div', undefined, 'step');
        step.append(el('strong', `${i}. ${s.action}`));
        for (const [key, label] of [
          ['hand', 'Mano'],
          ['field', 'Campo'],
          ['grave', 'Cimitero'],
          ['extra', 'Extra'],
        ])
          step.append(el('p', `${label}: ${s.state[key].join(', ') || '—'}`));
        panel.append(step);
      });
      panel.append(el('p', c.reason, 'notice'));
      const link = el('a', 'Fonte: testo ufficiale Scrap Chimera');
      link.href = 'https://www.db.yugioh-card.com/yugiohdb/card_search.action?cid=8950&ope=2';
      link.target = '_blank';
      link.rel = 'noopener';
      panel.append(link);
    }
    if (view === 'metrics') {
      const d = result.results.optimize;
      panel.append(el('h3', 'Deck optimization · Geargia'), el('p', d.warning, 'notice'));
      const cards = el('div', undefined, 'metrics');
      for (const [label, value, count] of [
        ['Originale', d.probabilityBefore, d.before],
        ['Proposta', d.probabilityAfter, d.after],
      ]) {
        const card = el('div', undefined, 'metric');
        card.append(
          el('span', label),
          el('strong', `${(value * 100).toFixed(2)}%`, 'number'),
          el('small', `${count} starter / ${d.size} carte · mano ${d.hand}`),
        );
        cards.append(card);
      }
      panel.append(
        cards,
        el(
          'p',
          'Probabilità esatta di almeno uno starter: 1 − C(N−K,h) / C(N,h). Nessuna simulazione di win rate.',
        ),
      );
    }
    if (view === 'changes') {
      const d = result.results.optimize;
      panel.append(el('h3', 'Proposta verificabile'));
      for (const c of d.changes) panel.append(el('p', `−1 ${c.remove} → +1 ${c.add}`));
      if (!d.changes.length)
        panel.append(el('p', 'Nessuna sostituzione applicabile con questa euristica.'));
      panel.append(
        el(
          'p',
          `Controllo snapshot HAT: ${d.validation.valid ? 'superato' : d.validation.errors.join('; ')}`,
        ),
      );
      const b = el('button', 'Esporta proposta .txt');
      b.onclick = () => {
        const lines = ['main', 'extra', 'side'].flatMap((s) => [
          '#' + s,
          ...d.proposed.filter((r) => r.section === s).map((r) => `${r.quantity} ${r.name}`),
        ]);
        const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/plain' }));
        const a = el('a');
        a.href = url;
        a.download = 'geargia-proposta.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      };
      panel.append(b);
    }
    if (view === 'audit') {
      const details = el('details');
      details.append(
        el('summary', 'Ispeziona piano, strumenti e risultati'),
        el('pre', JSON.stringify(result, null, 2)),
      );
      panel.append(
        details,
        el('small', `Dati dal repository · snapshot ${result.source.generatedAt}.`),
      );
    }
  }
}
$('form').onsubmit = async (event) => {
  event.preventDefault();
  $('error').textContent = '';
  $('run').disabled = true;
  $('run').textContent = 'Esecuzione strumenti…';
  try {
    const response = await fetch('/api/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        intent: $('intent').value,
        mode: $('mode').value,
        deck: $('deck').value,
        hand: Number($('hand').value),
        beastInGrave: $('grave').checked,
        negate: $('negate').checked,
      }),
      signal: AbortSignal.timeout(35000),
    });
    const body = await response.json();
    if (!response.ok) throw Error(body.error);
    render(body);
  } catch (e) {
    $('error').textContent = e.message;
    $('result').replaceChildren(
      el('h2', 'Richiesta non completata'),
      el(
        'p',
        'Correggi gli input e riprova. Nessun risultato precedente viene presentato come aggiornato.',
      ),
    );
  } finally {
    $('run').disabled = false;
    $('run').textContent = 'Componi lo spazio ↗';
  }
};
try {
  const response = await fetch('/api/status');
  if (!response.ok) throw Error('Server non disponibile');
  const state = await response.json();
  $('deck').value = state.sample;
  $('status').textContent = state.aiAvailable
    ? 'AI DISPONIBILE · DEMO PREDEFINITA'
    : 'DEMO LOCALE · SENZA AI';
  if (state.aiAvailable) {
    $('ai-option').disabled = false;
    $('ai-option').textContent = 'AI reale · gateway configurato';
  }
} catch (e) {
  $('status').textContent = 'OFFLINE';
  $('error').textContent = e.message;
  $('run').disabled = true;
}
