// Offline dev server: serves web/ + themes/ and runs the real Lambda handler against an in-memory store.
// Polly/Bedrock are not available offline (the UI falls back to the browser voice).
process.env.LOCAL = '1';
const { createServer } = await import('node:http');
const { readFile } = await import('node:fs/promises');
const { extname, join, normalize } = await import('node:path');
const { handler } = await import('../backend/src/handler.ts');

const root = new URL('..', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const port = Number(process.env.PORT ?? 8080);

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === '/config.json') {
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ local: true, region: 'local', userPoolClientId: 'local', apiBase: '/api' }));
    }
    if (url.pathname.startsWith('/api/')) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const sub = (req.headers.authorization || '').replace(/^local-/, '') || undefined;
      const out = await handler({
        rawPath: url.pathname, body: Buffer.concat(chunks).toString() || undefined,
        queryStringParameters: Object.fromEntries(url.searchParams),
        requestContext: { http: { method: req.method }, authorizer: sub ? { jwt: { claims: { sub } } } : undefined },
      });
      res.writeHead(out.statusCode, out.headers); return res.end(out.body);
    }
    const base = url.pathname.startsWith('/themes/') ? root : join(root, 'web');
    const rel = normalize(url.pathname === '/' ? '/index.html' : url.pathname).replace(/^(\.\.[/\\])+/, '');
    const data = await readFile(join(base, rel));
    res.writeHead(200, { 'content-type': types[extname(rel)] ?? 'application/octet-stream' }); res.end(data);
  } catch (e) {
    res.writeHead(e.code === 'ENOENT' ? 404 : 500); res.end('not found');
  }
}).listen(port, () => console.log(`Arcade Cloud (local) http://localhost:${port}`));
