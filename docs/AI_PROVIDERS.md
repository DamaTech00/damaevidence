# Bring your own AI

Users connect their own model through the API (`/ai/connections`; the settings screen in the frontend is not built yet). Supported: Anthropic (Claude), OpenAI, xAI (Grok), Google (Gemini), OpenRouter (hundreds of models, including Codex-class ones), Ollama (local) and any OpenAI-compatible endpoint.

Order used by AI features: the user's default connection → the server's `ANTHROPIC_API_KEY` → offline mock (rule-based, no model).

## Why not "log in with my Claude / ChatGPT / Gemini subscription"?
Consumer subscriptions (Claude.ai, ChatGPT Plus, Gemini app, SuperGrok) are tied to those companies' own apps; their terms do not let third-party apps use the login. What works and is allowed: an **API key** from the provider's console, OpenRouter, or a local model. Dama only offers these.

## Safety
- Keys encrypted at rest, shown only as the last 4 characters.
- Custom URLs are validated (https; localhost/private IPs only when `ALLOW_LOCAL_AI_ENDPOINTS=true` or in development) to prevent SSRF.
- Text sent to a model leaves the server for that provider; say so in the UI before use on sensitive data.
