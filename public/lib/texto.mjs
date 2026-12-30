import { ATIVIDADES } from './motor.mjs';

export const T = {
  pt: {
    vai: 'Pode ir', da: 'Dá pra ir', nao: 'Melhor não',
    motivos: { chuva: 'chuva', calor: 'calor forte', frio: 'frio', vento: 'vento', sol: 'sol forte', umidade: 'umidade alta', escuro: 'falta de sol' },
    fora: 'Fora desse horário pesa', dentro: 'O que atrapalha', e: ' e ',
    numeros: (r) => `chuva ${r.chuva}%, sensação ${r.sensacao}°C, vento ${r.vento} km/h, UV ${r.uv}`,
    erros: { cidade: 'Não achei essa cidade.', atividade: 'Atividade desconhecida.', dia: 'O dia vai de 0 (hoje) a 6.', acabou: 'Hoje já não dá tempo. Tente amanhã.', limite: 'A cota grátis da previsão acabou por enquanto. Tente mais tarde.', fonte: 'A fonte da previsão não respondeu. Tente de novo.' },
  },
  en: {
    vai: 'Go for it', da: 'Doable', nao: 'Better not',
    motivos: { chuva: 'rain', calor: 'heat', frio: 'cold', vento: 'wind', sol: 'strong sun', umidade: 'high humidity', escuro: 'no sun' },
    fora: 'Outside this window, watch for', dentro: 'What gets in the way', e: ' and ',
    numeros: (r) => `rain ${r.chuva}%, feels like ${r.sensacao}°C, wind ${r.vento} km/h, UV ${r.uv}`,
    erros: { cidade: "I couldn't find that city.", atividade: 'Unknown activity.', dia: 'Day goes from 0 (today) to 6.', acabou: "It's too late for today. Try tomorrow.", limite: 'The free forecast quota ran out for now. Try later.', fonte: 'The forecast source did not answer. Try again.' },
  },
};

export function frase(r, lang = 'pt') {
  const t = T[lang] || T.pt;
  const porque = r.motivos.length ? ` ${r.nota < 50 ? t.dentro : t.fora}: ${r.motivos.map((m) => t.motivos[m]).join(t.e)}.` : '';
  return `${t[r.veredito]}: ${r.inicio}h–${r.fim}h (${ATIVIDADES[r.atividade][lang] || ATIVIDADES[r.atividade].pt}, ${r.cidade}, ${r.dia}).${porque} ${t.numeros(r)}.`;
}
