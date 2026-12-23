const get = (id) => document.getElementById(id);
const form = get('handoff');
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const endpoint = (local ? '' : 'https://erynlasgalen.com') + '/referee/v1/check';
let current;

function fixture() {
  const { reading, owner, provided } = form.elements;
  const values = { none: [], both: [41, 42], 41: [41], 42: [42] }[reading.value];
  const input = {
    rules: [
      { id: 'live_build', owner: 'writer', check: 'matches_evidence' },
      { id: 'risk_note', owner: owner.value, check: 'required' },
    ],
    evidence: values.map((value, i) => ({ rule: 'live_build', source: 'site' + i, value })),
    writer: { live_build: 42 },
    reviewer: {},
    objections: provided.checked ? [] : [{ rule: 'risk_note', against: 'writer' }],
  };
  if (provided.checked) input[owner.value].risk_note = 'Recheck after rollout.';
  get('critique').textContent = provided.checked
    ? '“The note is in. I withdraw my objection.”'
    : '“Send it back. The writer left out the risk note.”';
  return input;
}

function row(label, description, pass) {
  const item = document.createElement('div');
  const heading = document.createElement('h3');
  const body = document.createElement('p');
  heading.className = pass ? 'ok' : 'attention';
  heading.textContent = label;
  body.textContent = description;
  item.append(heading, body);
  return item;
}
function display(input, data) {
  const [build, note] = data.findings;
  const objection = data.objections[0]?.status;
  if (data.approved !== false || build.rule !== 'live_build' || note.rule !== 'risk_note') throw Error();
  const writer = note.owner === 'writer';
  const needsNote = note.status !== 'PASS';
  const readings = input.evidence.map((e) => e.value);
  const [headline, next] = {
    PASS: ['Ready for review.', 'The claim matches the reading and the required note is present.'],
    REVIEW_ERROR: [
      'Correct the review.',
      'Keep the release claim. The reviewer owes the note and should withdraw the objection.',
    ],
    NEED_EVIDENCE: [
      'Wait for evidence.',
      'Ask the evidence owner for a production reading before relying on the release claim.',
    ],
    CONFLICT: [
      'Resolve the conflict.',
      'The evidence owner needs to reconcile the two readings before the claim can be checked.',
    ],
    REVISE:
      build.status === 'REVISE'
        ? [
            needsNote && !writer ? 'Both agents need a fix.' : 'Correct the report.',
            'The writer must correct the build number.' +
              (needsNote
                ? writer
                  ? ' The writer also owes the note.'
                  : ' The reviewer must add the note.'
                : ''),
          ]
        : ['Add the risk note.', 'The writer can keep the release claim and supply the missing note.'],
  }[data.decision];
  const claim = {
    PASS: ['Claim supported', 'The site reports build 42, as the writer stated.'],
    REVISE: [
      'Claim contradicted',
      'The site reports build ' + readings[0] + '. The writer reported build 42.',
    ],
    CONFLICT: ['Readings disagree', 'One source reports build 41 and another reports build 42.'],
    NEED_EVIDENCE: ['Claim unverified', 'There is no reading from the live site.'],
  }[build.status];
  const review =
    objection === 'WRONG_ROLE'
      ? [
          'Objection misdirected',
          'The reviewer was assigned the note. The writer had no obligation to supply it.',
        ]
      : objection === 'SUPPORTED'
        ? ['Objection supported', 'The writer was assigned the risk note and left it out.']
        : ['Note supplied', 'The ' + note.owner + ' included the note. No objection remains.'];
  get('findings').replaceChildren(
    row(...claim, build.status === 'PASS'),
    row(...review, objection !== 'WRONG_ROLE'),
  );
  get('code').textContent = data.decision;
  get('decision').textContent = headline;
  get('instruction').textContent = next;
  get('arguments').textContent = JSON.stringify(input, null, 2);
  get('result').textContent = JSON.stringify(data, null, 2);
  get('trace').hidden = false;
}

async function update() {
  current?.abort();
  const controller = new AbortController();
  current = controller;
  const input = fixture();
  const timeout = setTimeout(() => controller.abort(), 10000);
  get('retry').hidden = true;
  get('trace').hidden = true;
  get('code').textContent = '…';
  get('decision').textContent = 'Checking the handoff…';
  get('instruction').textContent = '';
  get('findings').replaceChildren();
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    if (!response.ok) throw Error();
    const data = await response.json();
    if (current === controller) display(input, data);
  } catch {
    if (current !== controller) return;
    get('code').textContent = '—';
    get('decision').textContent = 'No verdict available.';
    get('instruction').textContent = 'The service could not complete this check. Try again in a moment.';
    get('retry').hidden = false;
  } finally {
    clearTimeout(timeout);
  }
}
form.addEventListener('change', update);
form.addEventListener('reset', () => {
  current?.abort();
  current = null;
  get('code').textContent = '…';
  get('trace').hidden = true;
  requestAnimationFrame(update);
});
get('retry').addEventListener('click', update);
const copy = get('copy');
copy.hidden = false;
let reset;
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(get('endpoint').textContent);
    copy.textContent = 'Copied';
  } catch {
    window.getSelection().selectAllChildren(get('endpoint'));
    copy.textContent = 'URL selected';
  }
  clearTimeout(reset);
  reset = setTimeout(() => {
    copy.textContent = 'Copy URL';
  }, 2200);
});
update();
