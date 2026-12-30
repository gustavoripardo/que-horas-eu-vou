# Que horas eu vou?

Melhor horário do dia para vôlei de praia, corrida, praia ou roupa no varal, pela previsão do Open-Meteo.
Site em PT/EN e servidor MCP em `/mcp` (sem login). Sem dependências.

- `lib/motor.mjs`: regras de pontuação (todas em um lugar)
- `lib/tempo.mjs`: cidade e previsão, cache de 1h
- `lib/mcp.mjs`: ferramenta `melhor_horario`
- `python3 gerar.py`: regenera as páginas
- `npm test`
