import { buildRules, readPolicy } from './policy.mjs';

const dnr = chrome.declarativeNetRequest;
const form = document.querySelector('#policy');
const controls = form.querySelector('fieldset');
const domain = document.querySelector('#domain');
const exceptions = document.querySelector('#exceptions');
const state = document.querySelector('#state');
const message = document.querySelector('#message');
const disable = document.querySelector('#disable');

function showPolicy(policy) {
  domain.value = policy?.domain ?? '';
  exceptions.value = policy?.exceptions.join('\n') ?? '';
  state.textContent = policy ? 'Protection enabled for ' + policy.domain : 'Protection disabled';
  disable.disabled = !policy;
}

async function updatePolicy(addRules) {
  controls.disabled = true;
  message.textContent = '';
  try {
    await dnr.updateDynamicRules({ removeRuleIds: [1, 2, 3], addRules });
    showPolicy(readPolicy(await dnr.getDynamicRules()));
  } catch {
    message.textContent = 'Could not confirm the change. Reopen the panel to check protection status.';
  } finally {
    controls.disabled = false;
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  let rules;
  try {
    rules = buildRules(domain.value, exceptions.value);
  } catch (error) {
    message.textContent = error.message;
    return;
  }
  void updatePolicy(rules);
});

disable.addEventListener('click', () => void updatePolicy([]));

try {
  showPolicy(readPolicy(await dnr.getDynamicRules()));
  controls.disabled = false;
} catch {
  state.textContent = 'Could not read protection status.';
}
