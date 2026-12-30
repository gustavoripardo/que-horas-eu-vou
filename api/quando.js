import { quandoIr, Erro } from '../lib/tempo.mjs';
import { frase, T } from '../lib/texto.mjs';

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  const lang = q.get('lang') === 'en' ? 'en' : 'pt';
  try {
    const r = await quandoIr({ cidade: q.get('cidade'), atividade: q.get('atividade') || 'volei', dia: q.get('dia') || 0 });
    return Response.json({ ...r, texto: frase(r, lang) }, { headers: { 'Cache-Control': 'public, s-maxage=900' } });
  } catch (e) {
    const codigo = e instanceof Erro ? e.codigo : 'fonte';
    if (!(e instanceof Erro)) console.error(e);
    return Response.json({ erro: T[lang].erros[codigo] }, { status: e.status || 500 });
  }
}
