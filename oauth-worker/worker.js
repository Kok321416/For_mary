/**
 * OAuth-прокси для входа в админку через GitHub.
 * Деплой: Cloudflare Workers (бесплатно). Инструкция — README.md
 *
 * Секреты воркера:
 *   GITHUB_CLIENT_ID
 *   GITHUB_CLIENT_SECRET
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (url.pathname === '/auth') {
      const provider = url.searchParams.get('provider') || 'github';
      if (provider !== 'github') {
        return new Response('Only github provider is supported', { status: 400 });
      }
      const redirectUri = `${url.origin}/callback`;
      const state = crypto.randomUUID();
      const authorize =
        'https://github.com/login/oauth/authorize' +
        `?client_id=${encodeURIComponent(env.GITHUB_CLIENT_ID)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&scope=${encodeURIComponent('repo user')}` +
        `&state=${encodeURIComponent(state)}`;
      return Response.redirect(authorize, 302);
    }

    if (url.pathname === '/callback') {
      const code = url.searchParams.get('code');
      if (!code) {
        return new Response('Missing code', { status: 400 });
      }

      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          client_id: env.GITHUB_CLIENT_ID,
          client_secret: env.GITHUB_CLIENT_SECRET,
          code,
        }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenData.access_token) {
        return new Response('OAuth failed: ' + JSON.stringify(tokenData), { status: 400 });
      }

      const content = `<!DOCTYPE html>
<html lang="ru"><head><meta charset="UTF-8"><title>Вход</title></head>
<body>
<script>
(function () {
  function receiveMessage(e) {
    window.opener.postMessage(
      'authorization:github:success:${JSON.stringify({ token: tokenData.access_token, provider: 'github' })}',
      e.origin
    );
    window.removeEventListener('message', receiveMessage, false);
  }
  window.addEventListener('message', receiveMessage, false);
  window.opener.postMessage('authorizing:github', '*');
})();
</script>
<p>Вход выполнен. Это окно можно закрыть.</p>
</body></html>`;

      return new Response(content, {
        headers: { 'Content-Type': 'text/html; charset=utf-8', ...corsHeaders },
      });
    }

    return new Response('OK — OAuth worker for site admin', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', ...corsHeaders },
    });
  },
};
