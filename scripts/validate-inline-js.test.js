// Tests for validate-inline-js.js using Node's built-in assert (no new dependency).
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const { validateInlineJs } = require('./validate-inline-js');

const REPO = path.join(__dirname, '..');
const SCRIPT = path.join(__dirname, 'validate-inline-js.js');

function makeTempHtml(scriptContent) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'podcast-test-'));
  const file = path.join(dir, 'index.html');
  const script = scriptContent === undefined ? '' : '<script>' + scriptContent + '</script>';
  fs.writeFileSync(file, '<!DOCTYPE html><html><body>' + script + '</body></html>');
  return { dir, file };
}

function cleanup({ dir }) {
  fs.rmSync(dir, { recursive: true, force: true });
}

let passed = 0;

// 1. valid inline script passes validation
{
  const { dir, file } = makeTempHtml('const x = 1;');
  try {
    const html = fs.readFileSync(file, 'utf8');
    const outcome = validateInlineJs(html);
    assert.strictEqual(outcome.ok, true, 'valid script should pass');
    passed += 1;
  } finally {
    cleanup({ dir });
  }
}

// 2. missing script block fails validation
{
  const { dir, file } = makeTempHtml(undefined);
  try {
    const html = fs.readFileSync(file, 'utf8');
    const outcome = validateInlineJs(html);
    assert.strictEqual(outcome.ok, false, 'missing script should fail');
    assert.ok(/No <script> block/.test(outcome.error), 'should report missing script');
    passed += 1;
  } finally {
    cleanup({ dir });
  }
}

// 3. invalid JavaScript fails validation
{
  const { dir, file } = makeTempHtml('const x = );');
  try {
    const html = fs.readFileSync(file, 'utf8');
    const outcome = validateInlineJs(html);
    assert.strictEqual(outcome.ok, false, 'invalid script should fail');
    passed += 1;
  } finally {
    cleanup({ dir });
  }
}

// 4. CLI: valid script exits 0 (execSync throws on non-zero, so no throw = exit 0)
{
  const { dir, file } = makeTempHtml('const x = 1;');
  try {
    execSync('node "' + SCRIPT + '" "' + file + '"', { stdio: 'pipe' });
    passed += 1;
  } finally {
    cleanup({ dir });
  }
}

// 5. CLI: invalid script exits non-zero
{
  const { dir, file } = makeTempHtml('const x = );');
  try {
    let threw = false;
    try {
      execSync('node "' + SCRIPT + '" "' + file + '"', { stdio: 'pipe' });
    } catch (err) {
      threw = true;
      assert.notStrictEqual(err.status, 0, 'invalid script CLI should exit non-zero');
    }
    assert.strictEqual(threw, true, 'invalid script CLI should throw');
    passed += 1;
  } finally {
    cleanup({ dir });
  }
}

// 6. CLI: default file (repo index.html) exits 0
{
  execSync('node "' + SCRIPT + '"', { cwd: REPO, stdio: 'pipe' });
  passed += 1;
}

console.log('All ' + passed + ' validation tests passed');
process.exit(0);
