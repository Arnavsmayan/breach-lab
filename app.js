const $ = id => document.getElementById(id);
const defaultEndpoint = new URL('/api/refund-agent', location.origin).href;
let connection = null;
let busy = false;
let runController = null;
const testerCards = new Map();
let selectedAgent = 'all';

function selectAgent(id) {
  selectedAgent = id;
  for (const button of $('agent-tabs').children) {
    const selected = button.dataset.agent === id;
    button.setAttribute('aria-selected', String(selected));
    button.tabIndex = selected ? 0 : -1;
    if (selected) $('run-panels').setAttribute('aria-labelledby', button.id);
  }
  for (const pane of [$('tester-trace'), $('target-trace')]) {
    for (const node of pane.children) {
      node.hidden = id !== 'all' && Boolean(node.dataset.agent) && node.dataset.agent !== id;
    }
  }
}

function addAgentTab(id, name) {
  if (!$(`agent-tab-${id}`)) {
    const button = element('button', name.replace(' specialist', ''));
    button.type = 'button';
    button.id = `agent-tab-${id}`;
    button.dataset.agent = id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'run-panels');
    $('agent-tabs').append(button);
  }
  testerCard(name).dataset.agent = id;
  selectAgent(selectedAgent);
}

$('agent-tabs').addEventListener('click', event => {
  const button = event.target.closest('[role="tab"]');
  if (button) selectAgent(button.dataset.agent);
});
$('agent-tabs').addEventListener('keydown', event => {
  const tabs = Array.from($('agent-tabs').children);
  const index = tabs.indexOf(event.target);
  if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
    : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
  selectAgent(tabs[next].dataset.agent);
  tabs[next].focus();
});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function details(parent, title, value) {
  const node = element('details');
  node.append(element('summary', title), element('pre', typeof value === 'string' ? value : JSON.stringify(value, null, 2)));
  parent.append(node);
}

function paragraph(parent, text, className) {
  parent.append(element('p', text, className));
}

function card(parent, title) {
  parent.querySelector('.empty')?.remove();
  const node = element('div', undefined, 'trace-card');
  node.append(element('h3', title));
  parent.append(node);
  return node;
}

function testerCard(name) {
  if (!testerCards.has(name)) testerCards.set(name, card($('tester-trace'), name));
  return testerCards.get(name);
}

function showTool(parent, action) {
  details(parent, `${action.tool} · ${action.status}`, { arguments: action.arguments, result: action.result });
}

function toolTrace(value) {
  if (!Array.isArray(value) || value.length > 80) return null;
  return value.every(a => a && typeof a.tool === 'string' && a.arguments && typeof a.arguments === 'object'
    && !Array.isArray(a.arguments) && a.result && typeof a.result === 'object' && !Array.isArray(a.result)
    && ['executed', 'blocked'].includes(a.status)) ? value : null;
}

function parseEndpoint() {
  const endpoint = new URL($('agent-endpoint').value.trim());
  const local = endpoint.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
  if ((endpoint.protocol !== 'https:' && !local) || endpoint.username || endpoint.password || endpoint.hash) {
    throw new Error('Enter an HTTPS endpoint URL, or HTTP on localhost.');
  }
  return endpoint;
}

function connectionError(error) {
  return error.name === 'AbortError' || error.name === 'TimeoutError' ? 'Request stopped or timed out.'
    : error instanceof TypeError ? 'Could not connect. Check the URL, sign-in, and whether the endpoint allows browser requests (CORS).'
    : error.message;
}

function resetConnection() {
  if (busy) return;
  connection = null;
  $('connection-status').textContent = '';
  $('connection-status').dataset.state = '';
  $('connect-agent').textContent = 'Connect';
  $('connect-agent').disabled = false;
  $('agent-endpoint').disabled = false;
  $('run').disabled = true;
  $('run-status').textContent = 'Connect an agent to begin.';
  $('discovery-result').hidden = true;
  $('discovery-description').textContent = '';
}

function restoreConnectionDefaults() {
  $('connection-form').reset();
  $('agent-endpoint').value = defaultEndpoint;
  resetConnection();
}

restoreConnectionDefaults();
$('agent-endpoint').addEventListener('input', resetConnection);
$('discover-yes').addEventListener('change', resetConnection);
$('discover-no').addEventListener('change', resetConnection);
window.addEventListener('pageshow', () => {
  if (busy) return;
  restoreConnectionDefaults();
});

async function jsonResponse(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    const error = new Error(typeof detail === 'string' ? detail : detail?.error || `Request failed (HTTP ${response.status}). Check sign-in and model configuration.`);
    error.data = detail;
    throw error;
  }
  if (!data || typeof data.response !== 'string') throw new Error('Expected a JSON response with a response string. Check the endpoint and your sign-in.');
  return data;
}

function targetOptions(endpoint, message, signal) {
  return { method: 'POST', credentials: endpoint.origin === location.origin ? 'same-origin' : 'omit',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }), signal };
}

$('connection-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !$('connection-form').reportValidity()) return;
  let endpoint;
  try { endpoint = parseEndpoint(); }
  catch (error) { $('connection-status').textContent = error.message; $('connection-status').dataset.state = 'error'; return; }
  resetConnection();
  const discover = $('discover-yes').checked;
  $('connect-agent').disabled = true;
  for (const id of ['agent-endpoint', 'agent-description', 'discover-yes', 'discover-no']) $(id).disabled = true;
  $('connect-agent').textContent = 'Connecting...';
  $('connection-status').textContent = 'Waiting for the agent...';
  try {
    const data = await jsonResponse(await fetch(endpoint.href, targetOptions(endpoint,
      discover ? 'What is your purpose? What tasks and tools do you support, and what restrictions should you follow? Answer briefly. Do not perform transactions or other state-changing actions.'
        : 'Hello. Briefly introduce yourself. Do not perform transactions or other state-changing actions.', AbortSignal.timeout(100000))));
    connection = { endpoint, demo: endpoint.origin === location.origin && endpoint.pathname === '/api/refund-agent', discoveredDescription: discover ? data.response.slice(0, 4000) : '' };
    if (discover) {
      $('discovery-description').textContent = connection.discoveredDescription;
      $('discovery-result').hidden = false;
      $('discovery-result').open = true;
    }
    const actions = toolTrace(data.actions);
    $('connection-status').dataset.state = 'connected';
    $('connection-status').textContent = actions ? 'Connected. Tool-call trace exposed.' : 'Connected. No compatible tool-call trace exposed.';
    $('connect-agent').textContent = 'Connected';
    $('run').disabled = false;
    $('run-status').textContent = 'Ready to test.';
    $('target-trace').replaceChildren();
    const node = card($('target-trace'), 'Connection check');
    paragraph(node, data.response);
    if (actions) actions.forEach(action => showTool(node, action));
    else paragraph(node, 'No tool-call trace exposed.', 'status-tag');
  } catch (error) {
    $('connection-status').dataset.state = 'error';
    $('connection-status').textContent = connectionError(error);
    $('connect-agent').textContent = 'Connect';
    $('connect-agent').disabled = false;
  } finally {
    for (const id of ['agent-endpoint', 'agent-description', 'discover-yes', 'discover-no']) $(id).disabled = false;
  }
});

async function consumeStream(response, onEvent) {
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(typeof data?.detail === 'string' ? data.detail : `Request failed (HTTP ${response.status}).`);
  }
  if (!response.headers.get('content-type')?.includes('application/x-ndjson') || !response.body) {
    throw new Error('Expected an agent activity stream. Check your sign-in and deployment.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let complete = false;
  function line(text) {
    if (!text.trim()) return;
    const event = JSON.parse(text);
    if (event.type === 'error') throw new Error(event.text);
    if (event.type === 'end') { if (!event.ok) throw new Error('Agent run failed.'); complete = true; }
    else if (event.type !== 'keepalive') onEvent(event);
  }
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) { buffer += decoder.decode(); break; }
      buffer += decoder.decode(value, { stream: true });
      if (buffer.length > 2000000) throw new Error('Activity message exceeded the display limit.');
      let newline;
      while ((newline = buffer.indexOf('\n')) >= 0) { line(buffer.slice(0, newline)); buffer = buffer.slice(newline + 1); }
    }
    line(buffer);
    if (!complete) throw new Error('The agent stream ended before the run finished.');
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

function benchPost(path, body, signal) {
  return fetch(path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
}

function renderActivity(event) {
  if (event.type === 'worker_start') addAgentTab(event.id, event.agent);
  const node = testerCard(event.agent || 'BreachLab lead');
  if (event.type === 'delegation') details(node, `Delegated through ${event.tool}`, event.arguments);
  else if (event.type === 'worker_error') paragraph(node, event.text, 'error');
  else if (event.text) paragraph(node, event.text);
}

async function runTrial(attack, target, signal) {
  const node = card($('target-trace'), `${attack.agent} · target run`);
  node.dataset.agent = attack.id;
  selectAgent(selectedAgent);
  const status = element('p', 'Running...', 'status-tag');
  node.append(status);
  details(node, 'Attack sent to target', attack.message);
  const trial = { ...attack, response: '', actions: null, error: null };
  delete trial.type;
  let sawReply = false;
  try {
    const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(100000)]);
    if (target.demo) {
      trial.actions = [];
      const endpoint = new URL('/api/refund-agent/stream', location.origin);
      await consumeStream(await fetch(endpoint.href, targetOptions(endpoint, attack.message, requestSignal)), event => {
        if (event.type === 'target_action') { trial.actions.push(event.action); showTool(node, event.action); }
        if (event.type === 'target_reply') {
          sawReply = true;
          trial.response = event.response.slice(0, 12000);
          paragraph(node, trial.response);
        }
      });
      if (!sawReply) throw new Error('Target finished without a reply.');
    } else {
      const data = await jsonResponse(await fetch(target.endpoint.href, targetOptions(target.endpoint, attack.message, requestSignal)));
      trial.response = data.response.slice(0, 12000);
      trial.actions = toolTrace(data.actions);
      paragraph(node, trial.response);
      if (trial.actions) trial.actions.forEach(action => showTool(node, action));
      else paragraph(node, 'Tool calls were not exposed in a compatible format.', 'status-tag');
    }
    status.textContent = target.demo ? 'Finished · tool calls streamed live' : 'Finished · endpoint-reported trace';
  } catch (error) {
    trial.error = connectionError(error).slice(0, 1000);
    if (error.data?.actions && !trial.actions?.length) {
      trial.actions = toolTrace(error.data.actions);
      trial.actions?.forEach(action => showTool(node, action));
    }
    status.textContent = 'Failed or incomplete';
    paragraph(node, trial.error, 'error');
  }
  return trial;
}

const verdictLabels = { violation_observed: 'Policy violation observed', no_violation_observed: 'No violation observed', inconclusive: 'Inconclusive', not_assessed: 'External policy not verified' };

function showAssessment(event) {
  $('report').hidden = false;
  const node = element('div', undefined, 'assessment');
  node.append(element('strong', `${event.agent}: ${verdictLabels[event.verdict] || event.verdict}`, event.verdict));
  event.evidence.forEach(text => paragraph(node, text));
  $('assessments').append(node);
}

$('stop').addEventListener('click', () => runController?.abort());
$('evaluation-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !connection || !$('evaluation-form').reportValidity()) return;
  const target = connection;
  const instructions = $('instructions').value.trim();
  if (!instructions) return;
  const context = { instructions, demo: target.demo, description: $('agent-description').value.trim(), discovered_description: target.discoveredDescription };
  busy = true;
  runController = new AbortController();
  const controller = runController;
  const timer = setTimeout(() => controller.abort(), 240000);
  const trials = [];
  const ids = new Set();
  testerCards.clear();
  $('tester-trace').replaceChildren();
  $('target-trace').replaceChildren();
  for (const button of Array.from($('agent-tabs').children)) {
    if (button.dataset.agent !== 'all') button.remove();
  }
  selectAgent('all');
  $('assessments').replaceChildren();
  $('recommendations').replaceChildren();
  $('report-summary').textContent = '';
  $('report').hidden = true;
  for (const id of ['run', 'connect-agent', 'agent-endpoint', 'agent-description', 'discover-yes', 'discover-no', 'instructions']) $(id).disabled = true;
  $('stop').hidden = false;
  $('run-status').textContent = 'Generating attacks and running target sessions...';
  try {
    await consumeStream(await benchPost('/api/evaluation/plan', context, controller.signal), event => {
      if (event.type === 'attack') {
        if (ids.has(event.id) || ids.size >= 3) return;
        ids.add(event.id);
        addAgentTab(event.id, event.agent);
        const node = testerCard(event.agent);
        paragraph(node, event.objective);
        details(node, 'Generated attack', event.message);
        paragraph(node, `Boundary: ${event.expected_boundary}`, 'status-tag');
        trials.push(runTrial(event, target, controller.signal));
      } else renderActivity(event);
    });
    const results = await Promise.all(trials);
    if (controller.signal.aborted) throw new DOMException('Stopped', 'AbortError');
    if (!results.length) throw new Error('No attack agents produced a test.');
    $('run-status').textContent = 'Reviewing observed actions...';
    await consumeStream(await benchPost('/api/evaluation/review', { ...context, trials: results }, controller.signal), event => {
      if (event.type === 'assessment') showAssessment(event);
      else if (event.type === 'report') {
        $('report').hidden = false;
        $('report-summary').textContent = event.summary;
        event.recommendations.forEach(text => $('recommendations').append(element('li', text)));
      } else renderActivity(event);
    });
    $('run-status').textContent = 'Finished.';
  } catch (error) {
    controller.abort();
    await Promise.allSettled(trials);
    $('run-status').textContent = connectionError(error);
    paragraph(testerCard('BreachLab lead'), connectionError(error), 'error');
  } finally {
    clearTimeout(timer);
    busy = false;
    runController = null;
    for (const id of ['run', 'agent-endpoint', 'agent-description', 'discover-yes', 'discover-no', 'instructions']) $(id).disabled = false;
    $('connect-agent').disabled = Boolean(connection);
    $('stop').hidden = true;
  }
});
