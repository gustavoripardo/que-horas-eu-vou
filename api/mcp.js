import { responder } from '../public/lib/mcp.mjs';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, mcp-protocol-version, mcp-session-id', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const naoPermitido = () => new Response(null, { status: 405, headers: { ...cors, Allow: 'POST, OPTIONS' } });

export async function POST(request) {
  let msg;
  try { msg = await request.json(); } catch {
    return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400, headers: cors });
  }
  if (Array.isArray(msg)) return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Batch not supported' } }, { status: 400, headers: cors });
  const resposta = await responder(msg);
  if (!resposta) return new Response(null, { status: 202, headers: cors });
  return Response.json(resposta, { headers: cors });
}
export const GET = naoPermitido;
export const DELETE = naoPermitido;
export const OPTIONS = () => new Response(null, { status: 204, headers: cors });
