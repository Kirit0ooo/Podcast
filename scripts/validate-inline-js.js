// Validate that the inline <script> in index.html parses as JavaScript.
// Uses node --check (syntax-only, no execution) so no eval/Function is needed.
// Fails non-zero if no <script> block exists or if it has syntax errors,
// so a broken player script never ships undetected.
const fs = require('fs');
const { execSync } = require('child_process');
const os = require('os');
const path = require('path');

const html = fs.readFileSync('index.html', 'utf8');
const match = html.match(/<script>([\s\S]*?)<\/script>/);
if (!match) {
  console.error('No <script> block found in index.html');
  process.exit(1);
}

const tmpFile = path.join(os.tmpdir(), `validate-inline-js-${process.pid}.js`);
fs.writeFileSync(tmpFile, match[1]);
try {
  execSync(`node --check ${tmpFile}`, { stdio: 'inherit' });
} finally {
  fs.unlinkSync(tmpFile);
}
