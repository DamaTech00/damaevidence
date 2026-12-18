# Voice → chart template

`POST /charts/voice-spec` turns a sentence (spoken then transcribed, or typed) into a validated chart spec; `GET /charts/templates` lists the base templates (forest, funnel, etc.).

Example (pt): "Forest plot estilo RevMan, título Mortalidade em 28 dias, favorece tratamento à esquerda e favorece controle à direita, risco relativo, efeitos aleatórios, mostrar I2, sem pesos, ordenar por ano, fonte 14".

- Rules (Portuguese and English) run first and always win; with `use_ai: true` the user's own model fills only what the rules missed. Model output is parsed as JSON and validated against a whitelist (`ChartSpec`); anything else is dropped.
- The response lists what was understood and what was ignored, so the UI can show it before drawing.
- Transcription: the browser Web Speech API sends audio to the browser vendor (Google in Chrome). Offer a typed box and/or local Whisper as alternatives for sensitive work.
