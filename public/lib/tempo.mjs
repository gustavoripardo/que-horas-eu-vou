import { ATIVIDADES, avaliar, recomendar } from './motor.mjs';

export class Erro extends Error {
  constructor(codigo, status = 400) { super(codigo); this.codigo = codigo; this.status = status; }
}

const cache = new Map();
async function json(url, fetcher) {
  const salvo = cache.get(url);
  if (salvo && salvo.ate > Date.now()) return salvo.dado;
  let res;
  try { res = await fetcher(url, { signal: AbortSignal.timeout(8000) }); } catch { throw new Erro('fonte', 502); }
  if (res.status === 429) throw new Erro('limite', 503);
  if (!res.ok) throw new Erro('fonte', 502);
  const dado = await res.json();
  if (cache.size > 500) cache.clear();
  cache.set(url, { dado, ate: Date.now() + 3600_000 });
  return dado;
}

const limpa = (s) => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

const UF = { ac: 'acre', al: 'alagoas', am: 'amazonas', ap: 'amapa', ba: 'bahia', ce: 'ceara', df: 'distrito federal', es: 'espirito santo', go: 'goias', ma: 'maranhao', mg: 'minas gerais', ms: 'mato grosso do sul', mt: 'mato grosso', pa: 'para', pb: 'paraiba', pe: 'pernambuco', pi: 'piaui', pr: 'parana', rj: 'rio de janeiro', rn: 'rio grande do norte', ro: 'rondonia', rr: 'roraima', rs: 'rio grande do sul', sc: 'santa catarina', se: 'sergipe', sp: 'sao paulo', to: 'tocantins' };
const paisEmIngles = new Intl.DisplayNames(['en'], { type: 'region' });

const combina = (r, dica) => [r.admin1, r.admin2, r.admin3, r.country, r.country_code, r.country_code && paisEmIngles.of(r.country_code)]
  .some((v) => v && (limpa(v) === dica || limpa(v) === UF[dica]));

/** Aceita "Sobral, CE" e também "Parque da Cidade, Sobral, Ceará": o que não é cidade é pulado. */
export async function acharCidade(texto, fetcher = fetch) {
  const partes = String(texto || '').slice(0, 80).split(',').map(limpa).filter(Boolean).slice(0, 4);
  if (!partes.length) throw new Erro('cidade');
  const buscar = async (nome) => (await json(`https://geocoding-api.open-meteo.com/v1/search?count=10&language=pt&name=${encodeURIComponent(nome)}`, fetcher)).results || [];
  let c;
  for (let i = 0; !c && i < Math.max(1, partes.length - 1); i++) {
    c = (await buscar(partes[i])).find((r) => partes.slice(i + 1).every((d) => combina(r, d)));
  }
  // com três partes ou mais, melhor dizer que não achou do que responder sobre o lugar errado
  if (!c && partes.length === 2) c = (await buscar(partes[0]))[0];
  if (!c) throw new Erro('cidade', 404);
  return { nome: [c.name, c.admin1, c.country_code].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude };
}

export async function quandoIr({ cidade, atividade = 'volei', dia = 0, hora }, fetcher = fetch, agoraMs = Date.now()) {
  if (!Object.hasOwn(ATIVIDADES, atividade)) throw new Erro('atividade');
  const n = Number(dia);
  if (!Number.isInteger(n) || n < 0 || n > 6) throw new Erro('dia');
  if (hora !== undefined && (!Number.isInteger(hora) || hora < 0 || hora > 23)) throw new Erro('hora');
  const local = await acharCidade(cidade, fetcher);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${local.lat}&longitude=${local.lon}&timezone=auto&forecast_days=7&hourly=precipitation_probability,precipitation,apparent_temperature,wind_speed_10m,wind_gusts_10m,uv_index,relative_humidity_2m,is_day`;
  const f = await json(url, fetcher);
  const x = f.hourly;
  const horas = x.time.map((time, i) => ({
    time,
    chuva: x.precipitation_probability[i] ?? 0,
    mm: x.precipitation[i] ?? 0,
    sensacao: x.apparent_temperature[i],
    vento: x.wind_speed_10m[i],
    rajada: x.wind_gusts_10m[i],
    uv: x.uv_index[i] ?? 0,
    umidade: x.relative_humidity_2m[i],
    dia: x.is_day[i] === 1,
  }));
  const agora = new Date(agoraMs + f.utc_offset_seconds * 1000).toISOString().slice(0, 16);
  const data = new Date(Date.parse(agora.slice(0, 10)) + n * 86400_000).toISOString().slice(0, 10);
  const quando = { atividade, dia: data, agora: n === 0 ? agora : undefined };
  const r = recomendar(horas, quando);
  if (hora !== undefined) {
    const pedido = avaliar(horas, { ...quando, hora });
    if (!pedido) throw new Erro('passou', 404);
    return { cidade: local.nome, ...pedido, melhor: r };
  }
  if (!r) throw new Erro('acabou', 404);
  return { cidade: local.nome, ...r };
}
