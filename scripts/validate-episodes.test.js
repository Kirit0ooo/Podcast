// Tests for validate-episodes.js. Run: node scripts/validate-episodes.test.js
const { validateEpisodes } = require('./validate-episodes');

const wrap = (arr) => `const EPISODES_DATA = ${JSON.stringify(arr)};\nwindow.EPISODES_DATA = EPISODES_DATA;\n`;
const validEp = {
  title: 'Test Episode',
  audio_url: 'https://traffic.omny.fm/d/clips/a/b/c/audio.mp3',
  pub_date: '2026-01-01T00:00:00+00:00',
  duration: '1234',
};

const cases = [
  ['valid data passes', wrap([validEp]), true],
  ['non-array data fails', 'const EPISODES_DATA = 42;', false],
  ['empty array fails', wrap([]), false],
  ['missing title fails', wrap([{ ...validEp, title: '' }]), false],
  ['non-https url fails', wrap([{ ...validEp, audio_url: 'http://traffic.omny.fm/x.mp3' }]), false],
  ['unknown host fails', wrap([{ ...validEp, audio_url: 'https://evil.example.com/x.mp3' }]), false],
  ['unparseable pub_date fails', wrap([{ ...validEp, pub_date: 'not-a-date' }]), false],
  ['non-numeric duration fails', wrap([{ ...validEp, duration: 'soon' }]), false],
  ['duplicate audio_url fails', wrap([validEp, validEp]), false],
  ['unknown key rejected', wrap([{ ...validEp, foo: 'bar' }]), false],
  ['artwork_url optional ok', wrap([{ ...validEp, artwork_url: 'https://traffic.omny.fm/art.jpg' }]), true],
  ['artwork_url bad host rejected', wrap([{ ...validEp, artwork_url: 'https://evil.example.com/art.jpg' }]), false],
  ['title too long rejected', wrap([{ ...validEp, title: 'x'.repeat(501) }]), false],
  ['too many entries rejected', wrap(Array(10001).fill(validEp)), false],
];

let failures = 0;
for (const [name, source, expectedOk] of cases) {
  const { ok } = validateEpisodes(source);
  const pass = ok === expectedOk;
  if (!pass) failures++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`);
}
process.exit(failures === 0 ? 0 : 1);
