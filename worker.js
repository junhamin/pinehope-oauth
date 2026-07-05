const CLIENT_ID = 'Ov23lic9aqFebCElCtVY';       // ← 깃허브 OAuth 앱 Client ID
const CLIENT_SECRET = '2d685b73dff2ac1967f4c61cc22726f1d06ddc69'; // ← 깃허브 OAuth 앱 Client Secret
const ALLOWED_ORIGIN = 'https://pinehope.or.kr';

async function handleAuth(request) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/auth') {
    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      scope: 'repo',
      redirect_uri: `${new URL(request.url).origin}/callback`,
    });
    return Response.redirect(
      `https://github.com/login/oauth/authorize?${params}`, 302
    );
  }

  if (path === '/callback') {
    const code = url.searchParams.get('code');
    if (!code) return new Response('Missing code', { status: 400 });

    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
      }),
    });

    const data = await tokenRes.json();
    const token = data.access_token;

    if (!token) return new Response('Auth failed', { status: 400 });

    const script = `
      <script>
        (function() {
          function receiveMessage(e) {
            window.opener.postMessage(
              'authorization:github:success:${JSON.stringify({ token, provider: 'github' })}',
              e.origin
            );
          }
          window.addEventListener('message', receiveMessage, false);
          window.opener.postMessage('authorizing:github', '*');
        })();
      <\/script>
    `;
    return new Response(`<!DOCTYPE html><html><body>${script}</body></html>`, {
      headers: { 'Content-Type': 'text/html' },
    });
  }

  return new Response('Not found', { status: 404 });
}

export default {
  async fetch(request) {
    return handleAuth(request);
  },
};
