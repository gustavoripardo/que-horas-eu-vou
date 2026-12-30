import { test } from 'node:test';
import assert from 'node:assert/strict';
import { responder } from '../public/lib/mcp.mjs';
import { acharCidade, quandoIr } from '../public/lib/tempo.mjs';

const time = Array.from({ length: 7 * 24 }, (_, i) => new Date(Date.UTC(2026, 11, 30) + i * 3600_000).toISOString().slice(0, 16));
const col = (v) => time.map(() => v);
const falso = async (url) => Response.json(url.includes('geocoding')
  ? { results: [{ name: 'Fortaleza', admin1: 'Ceará', country_code: 'BR', latitude: -3.7, longitude: -38.5 }] }
  : { utc_offset_seconds: -10800, hourly: { time, precipitation_probability: col(5), precipitation: col(0), apparent_temperature: col(29), wind_speed_10m: col(12), wind_gusts_10m: col(20), uv_index: col(3), relative_humidity_2m: col(60), is_day: col(1) } });

test('amanhã é calculado no fuso da cidade', async () => {
  // 01:00 UTC do dia 31 ainda é dia 30 em Fortaleza
  const r = await quandoIr({ cidade: 'Fortaleza, CE', atividade: 'volei', dia: 1 }, falso, Date.UTC(2026, 11, 31, 1));
  assert.equal(r.dia, '2026-12-31');
});

test('MCP: initialize, list e call', async () => {
  const rpc = (method, params) => responder({ jsonrpc: '2.0', id: 1, method, params }, falso);
  assert.equal((await rpc('initialize', { protocolVersion: '2025-06-18' })).result.protocolVersion, '2025-06-18');
  assert.equal((await rpc('tools/list')).result.tools[0].name, 'melhor_horario');
  const r = await rpc('tools/call', { name: 'melhor_horario', arguments: { cidade: 'Fortaleza', atividade: 'corrida', dia: 2 } });
  assert.match(r.result.content[0].text, /Pode ir: \d+h–\d+h/);
  const erro = await rpc('tools/call', { name: 'melhor_horario', arguments: { cidade: 'Fortaleza', atividade: 'xadrez' } });
  assert.equal(erro.result.isError, true);
  assert.equal(await responder({ jsonrpc: '2.0', method: 'notifications/initialized' }, falso), null);
});

test('cota estourada vira mensagem clara, não erro genérico', async () => {
  const cheio = async (url) => (url.includes('geocoding') ? falso(url) : Response.json({ error: true }, { status: 429 }));
  // outra cidade, para não cair no cache dos testes acima
  await assert.rejects(quandoIr({ cidade: 'Natal', atividade: 'volei' }, async (url) => url.includes('geocoding') ? Response.json({ results: [{ name: 'Natal', latitude: 1, longitude: 1 }] }) : cheio(url)), { codigo: 'limite' });
});

test('MCP avalia a hora pedida e aponta a melhor do dia', async () => {
  const r = await responder({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'melhor_horario', arguments: { cidade: 'Fortaleza', atividade: 'volei', dia: 1, hora: 20 } } }, falso);
  assert.match(r.result.content[0].text, /Pode ir: 20h–22h .*Melhor horário do dia: 6h–8h/);
});

test('parque + cidade + estado cai na cidade certa, nunca em outro lugar', async () => {
  const lugares = { 'parque da cidade': [{ name: 'Parque da Cidade', admin1: 'Rio de Janeiro', country_code: 'BR', latitude: 0, longitude: 0 }], sobral: [{ name: 'Sobral', admin1: 'Ceará', country_code: 'BR', latitude: 1, longitude: 1 }] };
  const geo = async (url) => Response.json({ results: lugares[new URL(url).searchParams.get('name')] });
  assert.equal((await acharCidade('Parque da Cidade, Sobral, Ceará', geo)).nome, 'Sobral, Ceará, BR');
  await assert.rejects(acharCidade('Parque da Cidade, Xyz, Ceará', geo), { codigo: 'cidade' });
});
