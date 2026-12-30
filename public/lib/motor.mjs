// Regras fixas e visíveis: cada hora começa com 100 e perde pontos.
export const ATIVIDADES = {
  volei:   { pt: 'Vôlei de praia', en: 'Beach volleyball', horas: 2, de: 6, ate: 22, calor: 31, frio: 18, vento: 18, uv: 6 },
  corrida: { pt: 'Corrida',        en: 'Running',          horas: 1, de: 5, ate: 22, calor: 28, frio: 10, vento: 25, uv: 5 },
  praia:   { pt: 'Praia',          en: 'Beach day',        horas: 3, de: 6, ate: 18, calor: 34, frio: 24, vento: 25, uv: 8 },
  roupa:   { pt: 'Estender roupa', en: 'Hang laundry',     horas: 4, de: 7, ate: 18, calor: 99, frio: -99, vento: 40, uv: 99 },
};

function penalidades(h, a, id) {
  const p = {
    chuva: h.chuva * 0.7 + Math.min(h.mm * 20, 40),
    calor: Math.max(0, h.sensacao - a.calor) * 8,
    frio: Math.max(0, a.frio - h.sensacao) * 6,
    vento: Math.max(0, h.vento - a.vento) * 3 + Math.max(0, h.rajada - a.vento * 2) * 1,
    sol: Math.max(0, h.uv - a.uv) * 8,
  };
  if (id === 'roupa') {
    p.umidade = Math.max(0, h.umidade - 65) * 0.8;
    p.escuro = h.dia ? 0 : 60;
  }
  return p;
}

const nota = (p) => Math.max(0, 100 - Object.values(p).reduce((s, v) => s + v, 0));
const media = (xs) => xs.reduce((s, v) => s + v, 0) / xs.length;

/** horas: [{time:'AAAA-MM-DDTHH:00', chuva, mm, sensacao, vento, rajada, uv, umidade, dia}] no fuso da cidade */
export function recomendar(horas, { atividade, dia, agora }) {
  const a = ATIVIDADES[atividade];
  if (!a) throw new Error('atividade desconhecida');
  const doDia = horas
    .filter((h) => h.time.startsWith(dia) && (!agora || h.time > agora))
    .map((h) => ({ ...h, h: Number(h.time.slice(11, 13)) }))
    .filter((h) => h.h >= a.de && h.h < a.ate)
    .map((h) => { const p = penalidades(h, a, atividade); return { ...h, p, nota: nota(p) }; });

  let melhor = null;
  for (let i = 0; i + a.horas <= doDia.length; i++) {
    const janela = doDia.slice(i, i + a.horas);
    if (janela.at(-1).h - janela[0].h !== a.horas - 1) continue;
    const n = notaJanela(janela);
    if (!melhor || n > melhor.n) melhor = { n, janela };
  }
  if (!melhor) return null;

  return resumo(melhor, doDia, a, { atividade, dia });
}

/** Avalia uma hora específica, mesmo fora da faixa usual da atividade. */
export function avaliar(horas, { atividade, dia, hora, agora }) {
  const a = ATIVIDADES[atividade];
  const janela = horas
    .filter((h) => h.time.startsWith(dia) && (!agora || h.time.slice(0, 13) >= agora.slice(0, 13)))
    .map((h) => ({ ...h, h: Number(h.time.slice(11, 13)) }))
    .filter((h) => h.h >= hora && h.h < hora + a.horas)
    .map((h) => { const p = penalidades(h, a, atividade); return { ...h, p, nota: nota(p) }; });
  if (janela[0]?.h !== hora) return null;
  return resumo({ n: notaJanela(janela), janela }, janela, a, { atividade, dia });
}

// a pior hora pesa: uma pancada de chuva estraga a janela toda
function notaJanela(janela) {
  return (media(janela.map((h) => h.nota)) + Math.min(...janela.map((h) => h.nota))) / 2;
}

function resumo({ janela, n }, doDia, a, { atividade, dia }) {
  const inicio = janela[0].h;
  const fim = inicio + janela.length;
  // o que estraga o resto do dia, ou a própria janela quando ela é ruim
  const alvo = n < 50 || doDia === janela ? janela : doDia.filter((h) => h.h < inicio || h.h >= fim);
  const soma = {};
  for (const h of alvo) for (const [k, v] of Object.entries(h.p)) soma[k] = (soma[k] || 0) + v / alvo.length;
  const motivos = Object.entries(soma).filter(([, v]) => v >= 5).sort((x, y) => y[1] - x[1]).slice(0, 2).map(([k]) => k);

  return {
    atividade, dia, inicio, fim,
    nota: Math.round(n),
    veredito: n >= 75 ? 'vai' : n >= 50 ? 'da' : 'nao',
    motivos,
    chuva: Math.max(...janela.map((h) => h.chuva)),
    sensacao: Math.round(media(janela.map((h) => h.sensacao))),
    vento: Math.round(media(janela.map((h) => h.vento))),
    uv: Math.round(Math.max(...janela.map((h) => h.uv))),
    horas: doDia.map((h) => ({ h: h.h, nota: Math.round(h.nota) })),
  };
}
