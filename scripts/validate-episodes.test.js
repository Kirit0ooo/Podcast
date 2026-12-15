// Tests for validate-episodes.js. Run: node scripts/validate-episodes.test.js
const { validateEpisodes } = require('./validate-episodes');

const validEp = {
  id: 'test-episode',
  title: 'Test Episode',
  published: '2026-01-01',
  duration: '00:20:34',
  audioUrl: 'https://traffic.omny.fm/d/clips/a/b/c/audio.mp3',
  audioType: 'audio/mpeg',
  audioBytes: 0,
  image: 'assets/podcast.png',
  summary: '',
  notes: '',
  tags: ['2nd Date Update'],
};

const cases = [
  ['valid data passes', [validEp], true],
  ['non-array data fails', 42, false],
  ['empty array fails', [], false],
  ['missing title fails', [{ ...validEp, title: '' }], false],
  ['missing id fails', [{ ...validEp, id: undefined }], false],
  ['non-kebab id fails', [{ ...validEp, id: 'Bad_ID' }], false],
  ['duplicate id fails', [validEp, validEp], false],
  ['bad published fails', [{ ...validEp, published: 'Jan 1 2026' }], false],
  ['bad duration fails', [{ ...validEp, duration: '20:34' }], false],
  ['duration minutes overflow fails', [{ ...validEp, duration: '00:99:00' }], false],
  ['non-https audioUrl fails', [{ ...validEp, audioUrl: 'http://traffic.omny.fm/x.mp3' }], false],
  ['unknown host fails', [{ ...validEp, audioUrl: 'https://evil.example.com/x.mp3' }], false],
  ['duplicate audioUrl fails', [validEp, { ...validEp, id: 'other' }], false],
  ['bad audioType fails', [{ ...validEp, audioType: 'video/mp4' }], false],
  ['negative audioBytes fails', [{ ...validEp, audioBytes: -1 }], false],
  ['unknown key rejected', [{ ...validEp, foo: 'bar' }], false],
  ['tags optional', [{ ...validEp, tags: undefined }], true],
  ['bad tags rejected', [{ ...validEp, tags: 'nope' }], false],
  ['title too long rejected', [{ ...validEp, title: 'x'.repeat(501) }], false],
  ['too many entries rejected', [Array(10001).fill(validEp)], false],
];

let failures = 0;
for (const [name, data, expectedOk] of cases) {
  const { ok } = validateEpisodes(data);
  const pass = ok === expectedOk;
  if (!pass) failures++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}`);
}
process.exit(failures === 0 ? 0 : 1);
