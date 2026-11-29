const resourceTypes = [
  'main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font',
  'object', 'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket',
  'webtransport', 'webbundle', 'other',
];

function normalizeDomain(value) {
  const input = value.trim().normalize('NFC');
  const error = new Error('Enter a domain name, such as panel.example.');
  if (!/^[\p{L}\p{M}\p{N}.-]+$/u.test(input)) throw error;

  let hostname;
  try {
    hostname = new URL('https://' + input).hostname;
  } catch {
    throw error;
  }

  const labels = hostname.split('.');
  const validLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  if (labels.length < 2 || hostname.length > 253 ||
      !labels.every(label => validLabel.test(label)) || /^\d+$/.test(labels.at(-1))) {
    throw error;
  }
  return hostname;
}

export function buildRules(domainInput, exceptionsInput) {
  const domain = normalizeDomain(domainInput);
  const entries = exceptionsInput.split(/[\n,]/).map(entry => entry.trim()).filter(Boolean);
  if (entries.length > 25) throw new Error('Enter no more than 25 exceptions.');

  const allowed = new Set([domain, ...entries.map(normalizeDomain)]);
  const insecure = { regexFilter: '^(http|ws)://' };
  const conditions = [
    { initiatorDomains: [domain], excludedRequestDomains: [...allowed] },
    { ...insecure, requestDomains: [domain] },
    { ...insecure, initiatorDomains: [domain] },
  ];

  return conditions.map((condition, index) => ({
    id: index + 1,
    action: { type: 'block' },
    condition: { ...condition, resourceTypes },
  }));
}

export function readPolicy(rules) {
  const outbound = rules.find(rule => rule.id === 1);
  if (!outbound) return null;

  const domain = outbound.condition.initiatorDomains[0];
  return {
    domain,
    exceptions: outbound.condition.excludedRequestDomains.filter(entry => entry !== domain),
  };
}
