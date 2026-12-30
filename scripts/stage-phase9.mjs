import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dest = resolve(process.argv[2] ?? join(root, '.deployment-stage'));
if (dest === root || !dest.startsWith(root + (process.platform === 'win32' ? '\\' : '/'))) {
  throw new Error('Stage must be a new directory within the repository.');
}
if (existsSync(dest)) throw new Error('Stage directory already exists; choose a new directory.');
const web = join(dest, 'web');
const ai = join(dest, 'ai');
const browser = join(root, 'frontend/dist/dsn-frontend/browser');
const dist = join(root, 'backend/dist');
for (const f of [join(browser, 'index.html'), join(dist, 'app.js'), join(root, 'frontend/public/assets')]) {
  if (!existsSync(f)) throw new Error('Missing required fresh build or original media assets.');
}
// The Linux-specific runtime lock is generated from the existing Windows lock
// in CI/validation, not from a fresh unbounded dependency resolution.
const linuxLock = process.argv[3];
if (!linuxLock || !existsSync(linuxLock)) throw new Error('Provide a validated Linux runtime lock.');
const lockText = readFileSync(linuxLock, 'utf8');
const requirementLines = lockText.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
if (requirementLines.length < 10 || requirementLines.some(s => !/^[A-Za-z0-9_.-]+==[A-Za-z0-9_.+!-]+(?:\s*;[^\r\n]+)?$/.test(s))) {
  throw new Error('Linux runtime lock must contain only exact registry package pins.');
}

const forbidden = /(^|\/)(\.env(?:\.|$)|\.git(?:\/|$)|\.vercel(?:\/|$)|node_modules(?:\/|$)|__pycache__(?:\/|$))|\.(?:map|pem|key|pfx|p12|sqlite3?|db)$/i;
function copyTree(src, target) {
  const st = lstatSync(src);
  if (st.isSymbolicLink()) throw new Error('Symlinks are not permitted in a release bundle.');
  if (st.isDirectory()) {
    mkdirSync(target, { recursive: true });
    for (const name of readdirSync(src)) {
      const from = join(src, name);
      if (forbidden.test(relative(root, from).replaceAll('\\', '/'))) {
        // Build source maps are not needed at runtime; do not upload them.
        if (/\.map$/.test(name) || name === '__pycache__') continue;
        throw new Error('Unexpected sensitive path in release input.');
      }
      copyTree(from, join(target, name));
    }
  } else if (st.isFile()) {
    if (st.size > 50 * 1024 * 1024) throw new Error('Review oversized release asset before uploading.');
    mkdirSync(dirname(target), { recursive: true });
    cpSync(src, target, { force: false, errorOnExist: true });
  } else throw new Error('Unsupported release artifact type.');
}

mkdirSync(web, { recursive: true });
mkdirSync(ai, { recursive: true });
copyTree(browser, join(web, 'public'));
copyTree(dist, join(web, 'dist'));
copyTree(join(root, 'deployment/web/index.js'), join(web, 'index.js'));
copyTree(join(root, 'deployment/web/vercel.json'), join(web, 'vercel.json'));

const pkg = JSON.parse(readFileSync(join(root, 'backend/package.json'), 'utf8'));
delete pkg.scripts; // Vercel builds the native Express entrypoint, never runs server.ts.
writeFileSync(join(web, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
copyTree(join(root, 'backend/package-lock.json'), join(web, 'package-lock.json'));
copyTree(join(root, 'ai-service/app'), join(ai, 'app'));
for (const f of ['main.py', 'vercel.json', '.python-version']) {
  copyTree(join(root, 'deployment/ai', f), join(ai, f));
}
writeFileSync(join(ai, 'requirements.txt'), lockText);
console.log('Created separate, unlinked Vercel release roots: ' + relative(root, dest));
console.log('No credentials, tests, migrations, .env files, or source maps were copied.');
