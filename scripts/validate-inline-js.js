// Validate that the inline <script> in an HTML file parses as JavaScript.
// Uses node --check (syntax-only, no execution) so no eval/Function is needed.
//
// validateInlineJs(html) is the coherent implementation: given HTML source it
// returns { ok, error }. The CLI block below is orchestration — read the file,
// run the check, report the result. Keeping them separate makes the validation
// logic testable without touching the file system or a real CLI.

const fs = require('fs');
const { execSync } = require('child_process');
const os = require('os');
const path = require('path');

function validateInlineJs(html) {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!match) {
    return { ok: false, error: 'No <script> block found' };
  }

  const tmpFile = path.join(os.tmpdir(), `validate-inline-js-${process.pid}.js`);
  fs.writeFileSync(tmpFile, match[1]);
  try {
    execSync(`node --check ${tmpFile}`, { stdio: 'pipe' });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err.stderr ? err.stderr.toString().trim() : 'JavaScript syntax error'
    };
  } finally {
    fs.unlinkSync(tmpFile);
  }
}

// Orchestration: only runs when invoked directly, not when required as a module.
if (require.main === module) {
  const file = process.argv[2] || 'index.html';
  const html = fs.readFileSync(file, 'utf8');
  const outcome = validateInlineJs(html);
  if (!outcome.ok) {
    console.error(outcome.error);
    process.exit(1);
  }
  console.log('Inline script parses OK');
}

module.exports = { validateInlineJs };
