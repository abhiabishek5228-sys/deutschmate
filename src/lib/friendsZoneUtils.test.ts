import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOfflineAfrinReply,
  filterRealFriendsMessages,
  generateAnonymousHandle,
  moderateFriendsMessage,
  parseAfrinCommand,
} from './friendsZoneUtils.ts';

test('parseAfrinCommand detects /afrin prefix case-insensitively and extracts prompt', () => {
  assert.deepEqual(parseAfrinCommand('/afrin Explain Akkusativ vs Dativ'), {
    isAfrinCommand: true,
    prompt: 'Explain Akkusativ vs Dativ',
  });
  assert.deepEqual(parseAfrinCommand('  /AFRIN   der vs die vs das  '), {
    isAfrinCommand: true,
    prompt: 'der vs die vs das',
  });
  assert.deepEqual(parseAfrinCommand('/afrin'), {
    isAfrinCommand: true,
    prompt: '',
  });
  assert.deepEqual(parseAfrinCommand('/afrinbot hello'), {
    isAfrinCommand: false,
    prompt: '',
  });
  assert.deepEqual(parseAfrinCommand('Hallo zusammen!'), {
    isAfrinCommand: false,
    prompt: '',
  });
});

test('filterRealFriendsMessages strips all legacy demo seed messages', () => {
  const cleaned = filterRealFriendsMessages([
    { id: 'seed_fz_1', isSeedDemo: true },
    { id: 'seed_fz_2' },
    { id: 'fz_12345_abc' },
    { id: 'fz_afrin_12345' },
  ]);
  assert.deepEqual(
    cleaned.map((m) => m.id),
    ['fz_12345_abc', 'fz_afrin_12345'],
  );
});

test('moderateFriendsMessage redacts PII and generates consistent anonymous handles', () => {
  const mod = moderateFriendsMessage('Reach me at user@example.com or +49 170 1234567');
  assert.equal(mod.allowed, true);
  assert.equal(mod.hadPiiRedacted, true);
  assert.ok(!mod.sanitizedText.includes('user@example.com'));
  assert.match(generateAnonymousHandle('uid_test_1'), /^GermanLearner_\d{3,4}$/);
  assert.ok(buildOfflineAfrinReply('Akkusativ vs Dativ').includes('Miau!'));
});
