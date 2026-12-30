import { quandoIr, Erro } from './lib/tempo.mjs';
import { frase, T } from './lib/texto.mjs';

const en = document.documentElement.lang === 'en';
const t = en
  ? { atividades: { volei: 'Beach volleyball', corrida: 'Running', praia: 'Beach', roupa: 'Hang laundry' }, hoje: 'Today', amanha: 'Tomorrow', indo: 'Checking the sky…', falha: 'Something went wrong. Try again.', nota: 'score', copiado: 'Copied', copiar: 'Copy' }
  : { atividades: { volei: 'Vôlei de praia', corrida: 'Corrida', praia: 'Praia', roupa: 'Estender roupa' }, hoje: 'Hoje', amanha: 'Amanhã', indo: 'Olhando o céu…', falha: 'Deu ruim. Tente de novo.', nota: 'nota', copiado: 'Copiado', copiar: 'Copiar' };
const $ = (id) => document.getElementById(id);
const el = (tag, texto, classe) => Object.assign(document.createElement(tag), { textContent: texto, className: classe || '' });
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const ler = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

for (const [v, nome] of Object.entries(t.atividades)) $('atividade').add(new Option(nome, v));
for (let d = 0; d < 7; d++) {
  const data = new Date(Date.now() + d * 864e5);
  $('dia').add(new Option(d === 0 ? t.hoje : d === 1 ? t.amanha : data.toLocaleDateString(en ? 'en' : 'pt-BR', { weekday: 'long', day: 'numeric' }), d));
}
$('dia').value = '1';
$('cidade').value = ler('cidade') || 'Fortaleza, CE';
$('atividade').value = ler('atividade') || 'volei';

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const cidade = $('cidade').value, atividade = $('atividade').value, dia = $('dia').value;
  guardar('cidade', cidade); guardar('atividade', atividade);
  const out = $('resultado');
  out.replaceChildren(el('p', t.indo));
  try {
    // a previsão é buscada pelo navegador: cada visitante usa o próprio limite do Open-Meteo
    const r = await quandoIr({ cidade, atividade, dia });
    const [veredito, ...resto] = frase(r, en ? 'en' : 'pt').split(': ');
    const barras = el('div', '', 'barras');
    for (const h of r.horas) {
      const b = el('div', '', 'barra' + (h.h >= r.inicio && h.h < r.fim ? ' escolhida' : ''));
      b.title = `${h.h}h · ${t.nota} ${h.nota}`;
      const i = el('i', ''); i.style.height = `${Math.max(4, h.nota)}%`;
      b.append(i, el('span', h.h));
      barras.append(b);
    }
    out.replaceChildren(el('p', veredito, 'veredito ' + r.veredito), el('p', `${r.inicio}h–${r.fim}h`, 'janela'), el('p', resto.join(': ').replace(/^\S+ /, '')), barras);
  } catch (e) {
    if (!(e instanceof Erro)) console.error(e);
    out.replaceChildren(el('p', e instanceof Erro ? T[en ? 'en' : 'pt'].erros[e.codigo] : t.falha));
  }
});

$('url').textContent = location.origin + '/mcp';
$('copiar').textContent = t.copiar;
$('copiar').addEventListener('click', async () => { await navigator.clipboard.writeText($('url').textContent); $('copiar').textContent = t.copiado; });
