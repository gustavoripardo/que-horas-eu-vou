import { ATIVIDADES } from './motor.mjs';
import { quandoIr, Erro } from './tempo.mjs';
import { frase, T } from './texto.mjs';

const VERSOES = ['2025-11-25', '2025-06-18', '2025-03-26'];
const FERRAMENTA = {
  name: 'melhor_horario',
  title: 'Que horas eu vou? / When should I go?',
  description: 'Diz o melhor horário do dia para uma atividade ao ar livre numa cidade, ou se uma hora específica é boa, pela previsão do tempo. Best time of day for an outdoor activity in a city, based on the forecast.',
  inputSchema: {
    type: 'object',
    properties: {
      cidade: { type: 'string', description: 'Cidade e estado, sem bairro nem parque, ex.: "Sobral, CE"' },
      atividade: { type: 'string', enum: Object.keys(ATIVIDADES), description: 'volei (vôlei de praia), corrida (running), praia (beach), roupa (estender roupa / laundry)' },
      dia: { type: 'integer', minimum: 0, maximum: 6, default: 0, description: '0 = hoje, 1 = amanhã' },
      hora: { type: 'integer', minimum: 0, maximum: 23, description: 'Opcional: hora que a pessoa já tem em mente (ex.: 20). Avalia essa hora e compara com a melhor do dia.' },
      idioma: { type: 'string', enum: ['pt', 'en'], default: 'pt' },
    },
    required: ['cidade', 'atividade'],
  },
  annotations: { readOnlyHint: true, openWorldHint: true },
};

/** Recebe uma mensagem JSON-RPC e devolve a resposta (ou null para notificação). */
export async function responder(msg, fetcher) {
  const ok = (result) => ({ jsonrpc: '2.0', id: msg.id, result });
  const falha = (code, message) => ({ jsonrpc: '2.0', id: msg?.id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return falha(-32600, 'Invalid Request');
  if (msg.id === undefined) return null;
  switch (msg.method) {
    case 'initialize': {
      const pedida = msg.params?.protocolVersion;
      return ok({ protocolVersion: VERSOES.includes(pedida) ? pedida : VERSOES[0], capabilities: { tools: {} }, serverInfo: { name: 'que-horas-eu-vou', version: '1.0.0' } });
    }
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: [FERRAMENTA] });
    case 'tools/call': {
      if (msg.params?.name !== FERRAMENTA.name) return falha(-32602, 'Unknown tool');
      const args = msg.params.arguments || {};
      const lang = args.idioma === 'en' ? 'en' : 'pt';
      try {
        const r = await quandoIr(args, fetcher);
        return ok({ content: [{ type: 'text', text: `${frase(r, lang)} Dados: Open-Meteo.` }] });
      } catch (e) {
        if (!(e instanceof Erro)) throw e;
        return ok({ content: [{ type: 'text', text: T[lang].erros[e.codigo] }], isError: true });
      }
    }
    default: return falha(-32601, 'Method not found');
  }
}
