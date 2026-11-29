import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRules, readPolicy } from './extension/policy.mjs';

test('normalizes and deduplicates domains', () => {
  const rules = buildRules(' Sklep.Example ', 'ID.example, id.example\nżółć.example');
  assert.deepEqual(readPolicy(rules), {
    domain: 'sklep.example',
    exceptions: ['id.example', new URL('https://żółć.example').hostname],
  });
});

test('rejects URLs, IP addresses, wildcards, and invalid domains', () => {
  for (const input of ['https://app.example', '*.example.com', '127.0.0.1',
    '0x7f.1', 'app.example:443', 'app.example/path', 'app.example.',
    'app.example@other.example', 'app..example', 'app.-example', 'app.example\\path',
    'app.example\tother', '', 'com']) {
    assert.throws(() => buildRules(input, ''), input);
    if (input) assert.throws(() => buildRules('app.example', input), input);
  }
});

test('blocks untrusted destinations and cleartext traffic in both directions', () => {
  const [outbound, inboundCleartext, outboundCleartext] = buildRules('app.example', 'sso.example');
  assert.deepEqual(outbound.condition.initiatorDomains, ['app.example']);
  assert.deepEqual(outbound.condition.excludedRequestDomains, ['app.example', 'sso.example']);
  assert.deepEqual(inboundCleartext.condition.requestDomains, ['app.example']);
  assert.deepEqual(outboundCleartext.condition.initiatorDomains, ['app.example']);
  for (const rule of [inboundCleartext, outboundCleartext]) {
    const scheme = new RegExp(rule.condition.regexFilter);
    assert(scheme.test('http://app.example'));
    assert(scheme.test('ws://app.example'));
    assert(!scheme.test('https://app.example'));
    assert(!scheme.test('wss://app.example'));
  }
  for (const rule of [outbound, inboundCleartext, outboundCleartext]) {
    assert.equal(rule.action.type, 'block');
    assert(rule.condition.resourceTypes.includes('main_frame'));
    assert(rule.condition.resourceTypes.includes('ping'));
    assert(rule.condition.resourceTypes.includes('websocket'));
  }
});

test('reads disabled state and handles empty exceptions', () => {
  assert.equal(readPolicy([]), null);
  assert.deepEqual(readPolicy(buildRules('app.example', ' , \n app.example')), {
    domain: 'app.example', exceptions: [],
  });
});
