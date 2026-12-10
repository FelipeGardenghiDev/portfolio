# `/bio` — Link na Bio (`felipegardenghi.com.br/bio`)

Página mobile-first independente para usar na bio do Instagram, Twitch, TikTok e QR Code presencial.

## Como adicionar um show / link de ingresso (em 15 segundos)

Edite `public/data/bio-config.json` (pode ser direto pelo app do GitHub no celular) dentro da lista `"events"`:

```json
{
  "id": "revanche-goa-fev-2027",
  "active": true,
  "featured": true,
  "date": "2027-02-20",
  "time": "21:00",
  "project": "Banda Revanche",
  "projectType": "revanche",
  "title": "Noite Emo — Tributo Fresno & Clássicos 2000",
  "venue": "GOA Pub",
  "city": "Ribeirão Preto / SP",
  "badge": "1º Lote",
  "ticketUrl": "https://link-do-ingresso.com.br",
  "ticketLabel": "Garantir Ingresso"
}
```

- **`projectType`**: `"revanche"` (vermelho), `"freela"` (dourado), `"acustico"` (verde) ou `"banda"` (roxo).
- **Auto-expiração**: assim que a data (`YYYY-MM-DD`) passa, o show some automaticamente da página.
- **Preview de teste**: abra `/bio?preview-event=1` para visualizar eventos com `"active": false`.

## Sincronização automática de métricas

O workflow `.github/workflows/sync-bio-stats.yml` roda **de hora em hora** (`0 * * * *`) e pode ser acionado manualmente em **Actions → Sync Bio Social Stats** (só faz commit se algum dado mudar).

- **GitHub & Discord**: já funcionam automaticamente (sem precisar de secret), além de atualizarem em tempo real no navegador.
- **Twitch (seguidores + banner AO VIVO)**: adicione em *Settings → Secrets and variables → Actions*:
  - `TWITCH_CLIENT_ID`
  - `TWITCH_CLIENT_SECRET`
- **TikTok (seguidores via Display API v2 — scope `user.info.stats`)**:
  - `TIKTOK_CLIENT_KEY`
  - `TIKTOK_CLIENT_SECRET`
  - `TIKTOK_REFRESH_TOKEN`
  - `GH_SECRETS_PAT` *(opcional, recomendado — Fine-grained Personal Access Token com permissão `Secrets: Read and write` apenas neste repositório, para atualizar `TIKTOK_REFRESH_TOKEN` automaticamente quando o TikTok rotacionar o token)*
- **Instagram (seguidores via Instagram API with Instagram Login — conta Criador/Profissional, sem precisar de Página do Facebook)**:
  - `IG_ACCESS_TOKEN` *(o token de 60 dias é renovado automaticamente a cada 15 dias usando `GH_SECRETS_PAT`)*
  - `IG_USER_ID` *(opcional — necessário apenas se usar o fluxo legado via Facebook Login)*
- **Fallback manual**: se alguma rede ainda não tiver secret configurado, você pode preencher `"fallbackMetric"` em `public/data/bio-config.json` (ex.: `"2,4k"` ou `2400`).
