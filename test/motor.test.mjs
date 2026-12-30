import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recomendar } from '../public/lib/motor.mjs';

const hora = (dia, h, extra = {}) => ({ time: `${dia}T${String(h).padStart(2, '0')}:00`, chuva: 0, mm: 0, sensacao: 27, vento: 10, rajada: 18, uv: 2, umidade: 70, dia: h >= 6 && h < 18, ...extra });
const diaTodo = (dia, fn = () => ({})) => Array.from({ length: 24 }, (_, h) => hora(dia, h, fn(h)));
const D = '2026-12-31';

test('foge do sol forte e da chuva', () => {
  const horas = diaTodo(D, (h) => (h < 16 ? { sensacao: 37, uv: 10 } : h >= 18 ? { chuva: 90, mm: 3 } : {}));
  const r = recomendar(horas, { atividade: 'volei', dia: D });
  assert.deepEqual([r.inicio, r.fim], [16, 18]);
  assert.ok(r.nota >= 80);
});

test('hoje não sugere hora que já passou', () => {
  const r = recomendar(diaTodo(D), { atividade: 'corrida', dia: D, agora: `${D}T14:30` });
  assert.ok(r.inicio >= 15);
});

test('dia de chuva: avisa que não vale', () => {
  const r = recomendar(diaTodo(D, () => ({ chuva: 95, mm: 5 })), { atividade: 'roupa', dia: D });
  assert.equal(r.veredito, 'nao');
  assert.ok(r.motivos.includes('chuva'));
});

test('sem horas sobrando devolve null', () => {
  assert.equal(recomendar(diaTodo(D), { atividade: 'praia', dia: D, agora: `${D}T20:00` }), null);
});

test('praia só de dia', () => {
  const r = recomendar(diaTodo(D, (h) => (h < 18 ? { chuva: 40 } : {})), { atividade: 'praia', dia: D });
  assert.ok(r.fim <= 18);
});
