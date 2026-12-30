import { ATIVIDADES, recomendar } from './motor.mjs';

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

export async function acharCidade(texto, fetcher = fetch) {
  const [nome, ...resto] = String(texto || '').slice(0, 80).split(',').map((s) => s.trim());
  if (!nome) throw new Erro('cidade');
  const url = `https://geocoding-api.open-meteo.com/v1/search?count=10&language=pt&name=${encodeURIComponent(limpa(nome))}`;
  const lista = (await json(url, fetcher)).results || [];
  const dica = limpa(resto.join(' '));
  const UF = { ce: 'ceara', sp: 'sao paulo', rj: 'rio de janeiro', mg: 'minas gerais', ba: 'bahia', pe: 'pernambuco', rn: 'rio grande do norte', pi: 'piaui', pb: 'paraiba', al: 'alagoas', se: 'sergipe', ma: 'maranhao', pa: 'para', sc: 'santa catarina', pr: 'parana', rs: 'rio grande do sul', es: 'espirito santo' };
  const alvo = UF[dica] || dica;
  const c = (alvo && lista.find((r) => [r.admin1, r.country, r.country_code].some((v) => v && limpa(v) === alvo))) || lista[0];
  if (!c) throw new Erro('cidade', 404);
  return { nome: [c.name, c.admin1, c.country_code].filter(Boolean).join(', '), lat: c.latitude, lon: c.longitude };
}

export async function quandoIr({ cidade, atividade = 'volei', dia = 0 }, fetcher = fetch, agoraMs = Date.now()) {
  if (!Object.hasOwn(ATIVIDADES, atividade)) throw new Erro('atividade');
  const n = Number(dia);
  if (!Number.isInteger(n) || n < 0 || n > 6) throw new Erro('dia');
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
  const r = recomendar(horas, { atividade, dia: data, agora: n === 0 ? agora : undefined });
  if (!r) throw new Erro('acabou', 404);
  return { cidade: local.nome, ...r };
}
