// Tests for runtime URL validation logic.
// Runs under Node (CommonJS) and imports the ES-module validation functions
// dynamically so they can be tested in isolation without a browser.
// Run: node scripts/validate-urls.test.js

(async () => {
  const { isAllowedAudioUrl, isSafeAssetPath } = await import('./url-validation.js');

  // Positive audio cases use real URLs present in data/episodes.json.
  const VALID_AUDIO_URL =
    'https://traffic.omny.fm/d/clips/e73c998e-6e60-432f-8610-ae210140c5b1/b0033a5f-8d6c-46a0-90bd-afb90153a86d/5a120c61-c315-461e-88b8-b4f3010a5a71/audio.mp3?utm_source=Podcast&in_playlist=7a9ff3dd-781b-4698-98a8-afcf01701646';

  // Positive image case uses a real image path present in data/episodes.json.
  const SAFE_IMAGE_PATH = 'assets/podcast.png';

  const audioCases = [
    // --- valid (should pass) ---
    ['valid HTTPS audio URL on approved host', VALID_AUDIO_URL, true],
    ['valid HTTPS audio URL, host uppercase', 'https://TRAFFIC.OMNY.FM/x.mp3', true],
    ['valid HTTPS audio URL on tritondigital redirect host', 'https://iheartmedia.mc.tritondigital.com/OMNY_BROOKEANDJEFFREY1_P/media/d/clips/e73c998e-6e60-432f-8610-ae210140c5b1/b0033a5f-8d6c-46a0-90bd-afb90153a86d/5a120c61-c315-461e-88b8-b4f3010a5a71/audio/direct/t1793377002/FULL_SHOW.mp3?t=1793377002', true],
    ['valid HTTPS audio URL on numeric tritondigital redirect host (27103)', 'https://27103.mc.tritondigital.com/OMNY_BROOKEANDJEFFREY1_P/media-session/ce71e03e-e559-4b6e-a074-1136a1e03cde/d/clips/e73c998e-6e60-432f-8610-ae210140c5b1/b0033a5f-8d6c-46a0-90bd-afb90153a86d/5a120c61-c315-461e-88b8-b4f3010a5a71/audio/direct/t1793377002/FULL_SHOW.mp3?t=1793377002', true],

    // --- invalid (should fail) ---
    ['HTTP protocol rejected', 'http://traffic.omny.fm/x.mp3', false],
    ['wrong host rejected', 'https://evil.example.com/x.mp3', false],
    ['lookalike host rejected', 'https://traffic.omny.fm.evil.com/x.mp3', false],
    ['unrelated mc.tritondigital path rejected', 'https://mc.tritondigital.evil.com/x.mp3', false],
    ['FTP scheme rejected', 'ftp://traffic.omny.fm/x.mp3', false],
    ['malformed string rejected', 'not-a-url', false],
    ['empty value rejected', '', false],
    ['null rejected', null, false],
    ['undefined rejected', undefined, false],
    ['number rejected', 12345, false],
    ['object rejected', { audioUrl: 'https://traffic.omny.fm/x.mp3' }, false],
  ];

  const imageCases = [
    // --- valid (should pass) ---
    ['safe relative image path', SAFE_IMAGE_PATH, true],
    ['safe relative image path, simple filename', 'podcast.png', true],
    ['safe relative path with subdirectory', 'assets/icon.svg', true],

    // --- invalid (should fail) ---
    ['absolute path rejected', '/etc/passwd', false],
    ['absolute URL rejected', 'https://evil.com/x.png', false],
    ['HTTP URL rejected', 'http://evil.com/x.png', false],
    ['javascript scheme rejected', 'javascript:alert(1)', false],
    ['data scheme rejected', 'data:image/png;base64,xxx', false],
    ['traversal rejected', '../config.json', false],
    ['traversal segment rejected', 'foo/../bar', false],
    ['encoded traversal rejected', '..%2fetc%2fpasswd', false],
    ['backslash rejected', 'assets\\foo.png', false],
    ['query string rejected', 'assets/foo.png?x=1', false],
    ['fragment rejected', 'assets/foo.png#frag', false],
    ['empty rejected', '', false],
    ['null rejected', null, false],
    ['undefined rejected', undefined, false],
  ];

  let failures = 0;

  for (const [name, input, expected] of audioCases) {
    const got = isAllowedAudioUrl(input);
    const pass = got === expected;
    if (!pass) failures++;
    console.log(`${pass ? 'PASS' : 'FAIL'}  audio: ${name} (input=${JSON.stringify(input)}, expected=${expected}, got=${got})`);
  }

  for (const [name, input, expected] of imageCases) {
    const got = isSafeAssetPath(input);
    const pass = got === expected;
    if (!pass) failures++;
    console.log(`${pass ? 'PASS' : 'FAIL'}  image: ${name} (input=${JSON.stringify(input)}, expected=${expected}, got=${got})`);
  }

  console.log(failures === 0 ? `\nAll ${audioCases.length + imageCases.length} URL validation tests passed.` : `\n${failures} test(s) failed.`);
  process.exit(failures === 0 ? 0 : 1);
})();
