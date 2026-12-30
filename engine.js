// Synthetic November 2026 close. All records, reviewers and receipts live in memory.
// One interactive queue (Harbor), plus an independent Cedar policy evaluation.
(function (root) {
  'use strict';

  const firms = [
    { firm: 'Cedar', client: 'Aster Studio', reviewer: 'Bookkeeper', account: '4821' },
    { firm: 'Harbor', client: 'Oak Market', reviewer: 'Manager', account: '4821' }
  ];
  const harbor = firms[1];
  const target = 'Nov 1–30, 2026';
  const copy = data => JSON.parse(JSON.stringify(data));
  const tokens = text => String(text).toLowerCase().match(/[a-z]+|\d+/g) || [];
  const labels = { statement: 'Bank statement', export: 'Transaction export', checklist: 'Checklist', unknown: 'Unreadable' };

  // Tiny, inspectable multinomial Naive Bayes model. Only body text goes into
  // inference. These are examples for a demo, not a calibrated financial model.
  const training = {
    statement: [
      'Bank issued monthly account statement. Pages present.',
      'Statement period. Bank account ending. Page of total pages.',
      'Business bank statement. Opening balance. Closing balance.',
      'Monthly statement issued by bank. Statement period. Pages of statement.'
    ],
    export: [
      'Transaction export CSV. Date,Description,Amount.',
      'Ledger feed. Transactions by account. CSV download.',
      'Activity period. Date amount description debit credit.',
      'Export of transactions. CSV activity report. Transaction date.'
    ],
    checklist: [
      'Close checklist. Statement outstanding.',
      'Outstanding item. Follow up on missing documents.',
      'Checklist task. Collect missing bank statement.',
      'Missing statement. Outstanding task. Awaiting upload.'
    ]
  };
  function train(corpus) {
    const vocabulary = new Set();
    const classes = Object.entries(corpus).map(([kind, samples]) => {
      const words = samples.flatMap(tokens);
      const counts = new Map();
      for (const word of words) {
        vocabulary.add(word);
        counts.set(word, (counts.get(word) || 0) + 1);
      }
      return { kind, counts, total: words.length };
    });
    return body => {
      const words = tokens(body).filter(word => vocabulary.has(word));
      const ranked = classes.map(({ kind, counts, total }) => ({
        kind, counts,
        score: words.reduce((score, word) =>
          score + Math.log(((counts.get(word) || 0) + 1) / (total + vocabulary.size)), 0)
      })).sort((a, b) => b.score - a.score);
      const best = ranked[0];
      const signals = [...new Set(words.filter(word => best.counts.has(word)))];
      const uncertain = signals.length < 2 || best.score - ranked[1].score < 0.5;
      return { kind: uncertain ? 'unknown' : best.kind, signals };
    };
  }
  const classify = train(training);

  function statement(period, pages) {
    return 'Bank-issued statement\nAccount ending 4821\nStatement period: ' + period + '\nPages present: ' + pages;
  }
  function record(id, owner, source, name, body) {
    return { id, firm: owner.firm, client: owner.client, source, name, body, version: 1 };
  }
  const seed = [
    record('C1', firms[0], 'Checklist', 'Close checklist', 'November statement outstanding.'),
    record('C2', firms[0], 'Portal', 'Scan_08.pdf', statement(target, '4 of 4')),
    record('H1', harbor, 'Portal', 'November.pdf', statement('Oct 1–31, 2026', '3 of 3')),
    record('H2', harbor, 'Ledger', 'Transactions.csv',
      'Transaction export (CSV)\nAccount ending 4821\nActivity period: Nov 1–30, 2026\nDate,Description,Amount')
  ];
  const months = 'January February March April May June July August September October November December'.split(' ');
  function readPeriod(value) {
    const match = /^([a-z]+) (\d{1,2})[-–](\d{1,2}), (\d{4})$/i.exec(value);
    if (!match) return null;
    const [, month, start, end, year] = match;
    const index = months.findIndex(name => [name, name.slice(0, 3)].includes(month));
    if (index < 0 || +start < 1 || +start > +end || +end > new Date(Date.UTC(+year, index + 1, 0)).getUTCDate()) return null;
    return months[index].slice(0, 3) + ' ' + Number(start) + '–' + Number(end) + ', ' + year;
  }

  // Extraction accepts the sample's structured text format only. Unknown lines,
  // contradictory fields, unreadable text or ambiguous origin stop a release.
  function analyze(doc, owner) {
    const { kind, signals } = classify(doc.body);
    const lines = doc.body.trim().split(/\r?\n/).map(line => line.trim());
    const account = /^Account ending (\d{4})$/.exec(lines[1])?.[1] || null;
    const period = readPeriod(/^(?:Statement|Activity) period: (.+)$/.exec(lines[2])?.[1]);
    const page = /^Pages present: ([1-9]\d{0,3}) of ([1-9]\d{0,3})$/.exec(lines[3]);
    const pages = page ? page[1] + ' of ' + page[2] : null;
    const issuer = lines[0] === 'Bank-issued statement' ? 'Bank' : null;
    const result = (reason, status) => ({
      ...doc, kind, signals, label: labels[kind], account, period, pages, issuer, reason,
      valid: status === 'valid', hold: status === 'hold'
    });

    if (doc.source === 'Checklist') return result('A checklist entry cannot verify receipt.');
    if (account && account !== owner.account) return result('Account ending conflicts with the client record.', 'hold');
    if (doc.source === 'Ledger' && kind === 'export' && account && period &&
        lines.length === 4 && lines[0] === 'Transaction export (CSV)' &&
        lines[2].startsWith('Activity period: ') && lines[3] === 'Date,Description,Amount') {
      return result('A transaction export cannot replace a bank statement.');
    }
    if (doc.source !== 'Portal' || kind !== 'statement' || !issuer || !account || !period ||
        !lines[2].startsWith('Statement period: ') || !page || +page[1] > +page[2] || lines.length !== 4) {
      return result('Unclear or conflicting source. A person must verify the file.', 'hold');
    }
    if (period !== target) return result('Covers ' + period + '. November 1–30, 2026 is required.');
    if (page[1] !== page[2]) return result('Incomplete statement. Only ' + pages + ' pages are present.');
    return result('Bank-issued statement covers all of November. All ' + page[2] + ' pages are present.', 'valid');
  }

  // Always scope before scoring. Ranking helps a reviewer find evidence, but
  // policy checks read every in-scope document, including low-ranked conflicts.
  function scoped(rows, owner) {
    return rows.filter(row => row.firm === owner.firm && row.client === owner.client);
  }
  function rank(rows, query) {
    const terms = text => new Set(tokens(text).map(word => word === 'november' ? 'nov' : word));
    const wanted = [...terms(query)];
    const corpus = rows.map(row => terms(row.body));
    const weights = wanted.map(word => 1 + Math.log((1 + rows.length) / (1 + corpus.filter(words => words.has(word)).length)));
    return rows.map((row, i) => ({
      ...row, score: wanted.reduce((sum, word, j) => sum + (corpus[i].has(word) ? weights[j] : 0), 0)
    })).filter(row => !wanted.length || row.score > 0).sort((a, b) => b.score - a.score);
  }

  function evaluate(owner, rows) {
    const documents = scoped(rows, owner);
    const ids = documents.map(doc => doc.id);
    const conflict = documents.find(doc => doc.hold);
    const valid = documents.find(doc => doc.valid);
    const checklist = documents.find(doc => doc.source === 'Checklist');
    if (conflict) return { ...owner, ids, status: 'hold', reason: conflict.id + ' · ' + conflict.reason };
    if (valid) return {
      ...owner, ids, status: 'satisfied',
      reason: valid.id + ' verifies the complete November statement.' +
        (checklist ? ' It takes priority over ' + checklist.id + '.' : ' No request needed.')
    };
    const reason = documents.filter(doc => doc.source !== 'Checklist').map(doc => {
      if (doc.kind === 'export') return doc.id + ' is a transaction export.';
      if (doc.period !== target) return doc.id + ' covers ' + doc.period + '.';
      return doc.id + ' is incomplete (' + doc.pages + ' pages).';
    }).join(' ');
    return { ...owner, ids, status: 'missing', reason: reason || 'No bank statement is on file.' };
  }

  function create() {
    let rows, stage, minutes, message, audit, checks, draft, approval, receipt, arrival, history, releases;
    function time() {
      const hour = Math.floor(minutes / 60) % 24;
      return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
    }
    const documents = () => firms.flatMap(owner => scoped(rows, owner).map(doc => analyze(doc, owner)));
    const revision = () => JSON.stringify(scoped(rows, harbor).map(row => [row.id, row.version]));
    function log(actor, title, detail, ids = []) {
      message = detail;
      audit.push(Object.freeze({ id: 'A' + (audit.length + 1), time: time(), actor, title, detail, ids: Object.freeze([...ids]) }));
    }
    function search(firm, query = '') {
      const owner = firms.find(candidate => candidate.firm === firm);
      if (!owner || typeof query !== 'string') return [];
      const local = scoped(rows, owner).map(doc => analyze(doc, owner));
      return copy(rank(local, query));
    }
    function view() {
      return copy({
        stage, time: time(), message, documents: documents(), checks, draft, approval, receipt,
        evidence: search('Harbor', 'November 2026 bank statement 4821'), audit, arrival, history
      });
    }
    function reset() {
      rows = copy(seed);
      minutes = 9 * 60;
      stage = 'ready';
      audit = [];
      history = [];
      releases = new Map();
      draft = approval = receipt = arrival = null;
      checks = firms.map(owner => ({ ...owner, status: 'pending', reason: 'Ready to check.', ids: [] }));
      message = 'Four source records ready.';
      return view();
    }
    function refuse(detail) {
      log('Policy', 'Action blocked', detail);
      return view();
    }
    function newDraft(check) {
      return {
        id: 'D' + (history.length + 1), firm: check.firm, client: check.client, ids: check.ids,
        body: 'Could you please upload ' + check.client + '’s complete November 2026 operating account statement to the portal? Thank you.',
        status: 'pending', revision: revision()
      };
    }
    function scan() {
      if (stage !== 'ready') return view();
      const docs = documents();
      checks = firms.map(owner => evaluate(owner, docs));
      for (const check of checks) log('Policy', check.firm + ' · ' + check.status, check.reason, check.ids);
      const check = checks[1];
      if (check.status === 'missing') {
        draft = newDraft(check);
        stage = 'review';
        log('Assistant', 'Draft prepared', 'Harbor’s manager must review this request.', check.ids);
      } else stage = check.status === 'hold' ? 'blocked' : 'resolved';
      return view();
    }
    function approve(role = 'Manager', draftId = draft?.id) {
      if (role !== harbor.reviewer) return refuse('Only Harbor’s manager can approve this request.');
      if (!['review', 'blocked'].includes(stage) || draft?.status !== 'pending' ||
          draft.id !== draftId || draft.revision !== revision()) return refuse('No current draft is available for approval.');
      minutes += 5;
      const id = history.length ? 'H0.' + (history.length + 1) : 'H0';
      approval = { id, role, time: time(), draftId: draft.id, revision: revision(), status: 'active' };
      draft.status = 'approved';
      stage = 'approved';
      arrival = null;
      log(role, 'Approval recorded', draft.id + ' approved. A final evidence check is still required.', [id, ...draft.ids]);
      return view();
    }
    function arrive(choice) {
      if (stage !== 'approved' || !['valid', 'wrong', 'none'].includes(choice)) return refuse('Select a valid event after approval.');
      minutes += 1;
      arrival = choice;
      stage = 'arrived';
      if (choice === 'none') {
        log('Portal', 'No new files', 'No upload arrived before the final check.');
      } else {
        const body = statement(choice === 'valid' ? target : 'Sep 1–30, 2026', '3 of 3');
        const old = rows.find(doc => doc.id === 'H3');
        if (old) { old.body = body; old.version++; }
        else rows.push(record('H3', harbor, 'Portal', 'Statement.pdf', body));
        const upload = inspect('H3');
        log('Portal', 'New upload', 'Harbor received Statement.pdf (H3 v' + upload.version +
          ') covering ' + upload.period + '. Recheck before release.', ['H3']);
      }
      return view();
    }
    function recheck() {
      const key = [harbor.firm, harbor.client, harbor.account, target].join('|');
      if (releases.has(key)) {
        log('Policy', 'Duplicate suppressed', 'This request already has a simulated receipt. No second release.', [releases.get(key).id]);
        return view();
      }
      if (stage !== 'arrived' || approval?.status !== 'active' || approval.draftId !== draft?.id ||
          approval.role !== harbor.reviewer || draft.status !== 'approved') return refuse('No approved request is queued for a final check.');
      minutes += 1;
      const docs = documents();
      checks = firms.map(owner => evaluate(owner, docs));
      const check = checks[1];
      const ids = ['H4', approval.id, ...check.ids];
      if (approval.revision !== revision() || draft.revision !== revision() || check.status !== 'missing') {
        approval.status = 'retired';
        draft.status = 'retired';
        history.push(copy(draft));
        log('Policy', 'Draft and approval retired', 'Harbor’s evidence changed. ' + draft.id + ' and ' + approval.id + ' can no longer be used.', ids);
        if (check.status === 'satisfied') {
          stage = 'resolved';
          log('Policy', 'Reminder suppressed', 'The November statement is on file. A bookkeeper still needs to reconcile the account.', ids);
        } else if (check.status === 'hold') {
          stage = 'blocked';
          log('Policy', 'Human review required', check.reason, ids);
        } else {
          stage = 'blocked';
          draft = newDraft(check);
          log('Assistant', 'Fresh approval required', 'November is still missing. A manager must review the new draft ' + draft.id + '.', ids);
        }
        return view();
      }
      receipt = Object.freeze({ id: 'SIM-001', time: time(), firm: harbor.firm, client: harbor.client, simulated: true, draftId: draft.id, approvalId: approval.id });
      releases.set(key, receipt);
      approval.status = 'used';
      draft.status = 'sent';
      stage = 'sent';
      log('Simulator', 'Simulated release', 'The evidence is unchanged. One simulated receipt recorded. Nothing was sent.', ids);
      return view();
    }
    function inspect(id, body) {
      const doc = rows.find(row => row.id === id);
      if (!doc || (body !== undefined && typeof body !== 'string')) return null;
      return analyze({ ...doc, body: body ?? doc.body }, firms.find(owner => owner.firm === doc.firm));
    }
    // Optional test inputs. No mutation of identity, ownership or trusted source.
    function replace(id, body) {
      const row = rows.find(item => item.id === id);
      if (!row || typeof body !== 'string' || !['ready', 'approved', 'arrived'].includes(stage)) {
        return refuse('Edit a known sample before a scan or during the final review window.');
      }
      if (row.body !== body) {
        row.version++;
        row.body = body;
        log(row.source, 'Sample revised', 'Source ' + id + ' now has revision ' + row.version + '.', [id]);
      }
      return view();
    }
    reset();
    return Object.freeze({ view, reset, scan, approve, arrive, recheck, search, inspect, replace });
  }

  const api = Object.freeze({ create, classify });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CloseEngine = api;
})(globalThis);
