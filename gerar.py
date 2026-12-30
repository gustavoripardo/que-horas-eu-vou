# gera as duas páginas (pt e en) do mesmo molde
URL = 'https://que-horas-eu-vou.vercel.app'
base = '''<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{titulo}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{URL}{path}">
<meta property="og:title" content="{titulo}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{URL}{path}">
<meta property="og:image" content="{URL}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌤️</text></svg>">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main>
<nav><a href="{outro}">{outro_nome}</a></nav>
<h1>{titulo}</h1>
<p>{intro}</p>
<form id="form">
<label>{l_cidade}<input id="cidade" required maxlength="80" autocomplete="address-level2"></label>
<label>{l_atividade}<select id="atividade"></select></label>
<label>{l_dia}<select id="dia"></select></label>
<button>{botao}</button>
</form>
<div id="resultado" aria-live="polite"></div>
<section>
<h2>{h_claude}</h2>
<p>{como}</p>
<p><code id="url">{URL}/mcp</code> <button id="copiar" type="button"></button></p>
<p>{exemplo}</p>
</section>
<footer>{rodape} <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY 4.0).</footer>
</main>
<script type="module" src="/app.js"></script>
</body>
</html>
'''
pt = dict(lang='pt-BR', path='/', outro='/en/', outro_nome='English', titulo='Que horas eu vou?', desc='Diga a cidade e o programa. Sai o melhor horário pela previsão do tempo.', intro='Vôlei, corrida, praia ou roupa no varal: diga onde e quando, e sai o melhor horário.', l_cidade='Cidade', l_atividade='Vou fazer o quê', l_dia='Quando', botao='Que horas?', h_claude='Pergunte direto no Claude', como='No Claude, abra Conectores, escolha adicionar conector personalizado, cole o endereço abaixo e marque "sem login".', exemplo='Depois é só perguntar: "Que horas jogo vôlei na praia amanhã em Fortaleza?"', rodape='Regra simples e fixa, não é alerta oficial. Não guarda nada seu no servidor. Previsão:')
en = dict(lang='en', path='/en/', outro='/', outro_nome='Português', titulo='When should I go?', desc='Pick a city and a plan. Get the best time of day from the forecast.', intro='Volleyball, running, the beach or laundry: say where and when, and get the best time.', l_cidade='City', l_atividade='What are you doing', l_dia='When', botao='What time?', h_claude='Ask it inside Claude', como='In Claude, open Connectors, choose to add a custom connector, paste the address below and pick "no sign-in".', exemplo='Then just ask: "When should I play beach volleyball tomorrow in Fortaleza?"', rodape='A simple fixed rule, not an official warning. Nothing about you is stored on the server. Forecast:')
for d, f in ((pt, 'public/index.html'), (en, 'public/en/index.html')):
    open(f, 'w').write(base.format(URL=URL, **d))
