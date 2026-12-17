# Deploy do MVP (demo) — Dama Evidence

Demo 100% frontend (sem backend), pronta para mostrar como MVP.
Build verificado: `NEXT_PUBLIC_DEMO_MODE=true npm run build` → ✓ compila limpo.

## Passos na Vercel (uma vez)

1. Entrar em https://vercel.com com a conta do GitHub (`DamaTech00`).
2. **Add New → Project** → importar o repositório `DamaTech00/damaevidence`.
3. Em **Root Directory**, escolher: `src/frontend`
   (o app Next.js fica nessa subpasta — sem isso o build falha).
4. Framework: **Next.js** (detecta sozinho). Build/Output: padrão.
5. Em **Environment Variables**, adicionar:
   - `NEXT_PUBLIC_DEMO_MODE` = `true`
   - (opcional) `NEXT_PUBLIC_API_URL` = qualquer valor — em modo demo não é usado.
6. **Deploy**. Ao fim, a Vercel dá uma URL `https://<nome>.vercel.app`.

## Atualizações futuras
Cada `git push` na branch `master` redeploya automaticamente.

## Importante
- O modo demo usa dados FICTÍCIOS (`src/lib/mock.ts`). Nenhum número real de trabalho da Fernanda é exposto.
- Para mostrar o MVP, basta abrir a URL `.vercel.app` (sem login — vai direto ao dashboard demo).
