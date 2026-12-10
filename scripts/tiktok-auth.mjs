/**
 * One-time local helper to obtain a TikTok OAuth v2 refresh_token
 * for your own account (@felipe.gardenghi) without ever committing secrets.
 *
 * Usage (PowerShell):
 *   $env:TIKTOK_CLIENT_KEY="your_sandbox_client_key"
 *   $env:TIKTOK_CLIENT_SECRET="your_sandbox_client_secret"
 *   node scripts/tiktok-auth.mjs
 */
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import crypto from 'node:crypto';

const REDIRECT_URI = 'https://felipegardenghi.com.br/bio';
const SCOPES = 'user.info.basic,user.info.stats';

async function main() {
  const rl = readline.createInterface({ input, output });
  try {
    const clientKey = (process.env.TIKTOK_CLIENT_KEY || (await rl.question('TIKTOK_CLIENT_KEY (Sandbox): '))).trim();
    const clientSecret = (process.env.TIKTOK_CLIENT_SECRET || (await rl.question('TIKTOK_CLIENT_SECRET (Sandbox): '))).trim();

    if (!clientKey || !clientSecret) {
      console.error('❌ Client Key e Client Secret são obrigatórios.');
      process.exit(1);
    }

    const state = crypto.randomBytes(12).toString('hex');
    const authUrl = new URL('https://www.tiktok.com/v2/auth/authorize/');
    authUrl.searchParams.set('client_key', clientKey);
    authUrl.searchParams.set('scope', SCOPES);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
    authUrl.searchParams.set('state', state);

    console.log('\n1) Abra este link no navegador (logado na sua conta @felipe.gardenghi) e clique em Autorizar:\n');
    console.log(authUrl.toString());
    console.log('\n2) Depois de autorizar, o navegador vai redirecionar para:');
    console.log('   https://felipegardenghi.com.br/bio?code=...&scopes=...&state=...');
    console.log('   Copie a URL inteira da barra de endereço (ou só o valor do "code") e cole abaixo:\n');

    const pasted = (await rl.question('URL redirecionada (ou code): ')).trim();
    let code = pasted;
    if (pasted.startsWith('http')) {
      const parsed = new URL(pasted);
      code = parsed.searchParams.get('code') || '';
    }
    code = decodeURIComponent(code);

    if (!code) {
      console.error('❌ Não encontrei o parâmetro "code" na URL colada.');
      process.exit(1);
    }

    console.log('\n🔄 Trocando authorization code por tokens...');
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: REDIRECT_URI,
      }),
    });

    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || !tokenJson.access_token) {
      console.error('❌ Falha ao trocar code:', tokenJson);
      process.exit(1);
    }

    console.log('✅ Tokens obtidos com sucesso!');
    console.log(`   refresh_expires_in: ${Math.round((tokenJson.refresh_expires_in || 0) / 86400)} dias`);

    // Quick test against user/info
    const infoRes = await fetch(
      'https://open.tiktokapis.com/v2/user/info/?fields=display_name,follower_count,likes_count,video_count',
      { headers: { Authorization: `Bearer ${tokenJson.access_token}` } }
    );
    const infoJson = await infoRes.json();
    console.log('\n📊 Teste de leitura da API TikTok:');
    console.log(JSON.stringify(infoJson.data?.user || infoJson, null, 2));

    console.log('\n🔐 Agora salve este valor nos GitHub Secrets como TIKTOK_REFRESH_TOKEN:\n');
    console.log(tokenJson.refresh_token);
    console.log('\n(Dica: com gh CLI você também pode salvar direto com:');
    console.log(' gh secret set TIKTOK_CLIENT_KEY --repo FelipeGardenghiDev/portfolio');
    console.log(' gh secret set TIKTOK_CLIENT_SECRET --repo FelipeGardenghiDev/portfolio');
    console.log(' gh secret set TIKTOK_REFRESH_TOKEN --repo FelipeGardenghiDev/portfolio )');
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error('❌ Erro:', err);
  process.exit(1);
});
