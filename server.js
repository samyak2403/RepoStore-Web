import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

const BLOCKED_TOP_LEVEL = new Set([
  'node_modules',
  'scripts',
  'server.js',
  'package.json',
  'package-lock.json',
  'metadata.json',
  'cname',
  'license',
  'readme.md',
]);

app.disable('x-powered-by');

// Block dotfiles and non-public server/repository files from static access.
app.use((req, res, next) => {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return res.status(400).send('Bad Request');
  }

  const segments = decodedPath.split('/').filter(Boolean);
  if (segments.some((segment) => segment.startsWith('.'))) {
    return res.status(404).send('Not Found');
  }

  if (segments.length > 0 && BLOCKED_TOP_LEVEL.has(segments[0].toLowerCase())) {
    return res.status(404).send('Not Found');
  }

  return next();
});

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    index: 'index.html',
  })
);

app.use((req, res) => {
  res.status(404).send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`RepoStore static server listening on http://${HOST}:${PORT}`);
});
