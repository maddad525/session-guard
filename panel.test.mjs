import assert from 'node:assert/strict';
import { test } from 'node:test';

test('the panel saves, rejects invalid input, and disables protection', async () => {
  const controls = { disabled: true };
  const fields = {
    '#policy': {
      querySelector: () => controls,
      addEventListener(type, callback) { this[type] = callback; },
    },
    '#domain': { value: '' },
    '#exceptions': { value: '' },
    '#state': {},
    '#message': {},
    '#disable': {
      addEventListener(type, callback) { this[type] = callback; },
    },
  };
  let rules = [];
  let rejectUpdate = false;
  globalThis.document = { querySelector: selector => fields[selector] };
  globalThis.chrome = {
    declarativeNetRequest: {
      getDynamicRules: async () => structuredClone(rules),
      updateDynamicRules: async ({ removeRuleIds, addRules }) => {
        if (rejectUpdate) throw new Error('Save failed');
        rules = rules.filter(rule => !removeRuleIds.includes(rule.id)).concat(addRules);
      },
    },
  };

  const settle = () => new Promise(resolve => setImmediate(resolve));
  const submit = () => fields['#policy'].submit({ preventDefault() {} });
  try {
    await import('./extension/panel.mjs');
    assert.equal(fields['#state'].textContent, 'Protection disabled');
    assert.equal(controls.disabled, false);

    fields['#domain'].value = 'Panel.Example';
    fields['#exceptions'].value = 'sso.example';
    submit();
    assert.equal(controls.disabled, true);
    await settle();
    assert.equal(rules.length, 3);
    assert.equal(fields['#state'].textContent, 'Protection enabled for panel.example');
    assert.equal(fields['#domain'].value, 'panel.example');

    fields['#domain'].value = 'https://other.example';
    submit();
    assert.match(fields['#message'].textContent, /Enter a domain name/);
    assert.equal(rules[0].condition.initiatorDomains[0], 'panel.example');

    rejectUpdate = true;
    fields['#disable'].click();
    await settle();
    assert.match(fields['#message'].textContent, /Could not confirm the change/);
    assert.equal(rules.length, 3);
    assert.equal(controls.disabled, false);

    rejectUpdate = false;
    fields['#disable'].click();
    await settle();
    assert.equal(rules.length, 0);
    assert.equal(fields['#state'].textContent, 'Protection disabled');
    assert.equal(fields['#disable'].disabled, true);
  } finally {
    delete globalThis.chrome;
    delete globalThis.document;
  }
});
