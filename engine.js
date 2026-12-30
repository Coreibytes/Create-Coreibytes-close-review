// Synthetic November 2026 close. All records, reviewers and receipts live in memory.
// One interactive queue (Harbor), plus an independent Cedar policy evaluation.
// This models decisions in a browser. A real deployment must bind identities,
// access, source versions and releases to authenticated, durable server records.
// A printed bank label or account suffix cannot establish provenance by itself.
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

  function statement(period, pages, pageNumbers) {
    const body = 'Bank-issued statement\nAccount ending 4821\nStatement period: ' + period + '\nPages present: ' + pages;
    if (pageNumbers === undefined) return body;
    const readable = Array.isArray(pageNumbers) && pageNumbers.length <= 9999 &&
      Array.from(pageNumbers).every(n => Number.isInteger(n) && n >= 1 && n <= 9999);
    return body + '\nPage numbers: ' + (readable ? pageNumbers.join(', ') : 'unreadable');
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
  const monthIndex = month => months.findIndex(name =>
    typeof month === 'string' && [name, name.slice(0, 3)].some(form => form.toLowerCase() === month.toLowerCase()));
  function readPeriod(value) {
    const match = /^([a-z]+) (\d{1,2})[-–](\d{1,2}), (\d{4})$/i.exec(value);
    if (!match) return null;
    const [, month, start, end, year] = match;
    const index = monthIndex(month);
    if (index < 0 || +start < 1 || +start > +end || +end > new Date(Date.UTC(+year, index + 1, 0)).getUTCDate()) return null;
    return months[index].slice(0, 3) + ' ' + Number(start) + '–' + Number(end) + ', ' + year;
  }

  // A count and the printed numbers are separate observations. A correctly
  // labeled partial copy can still follow the existing incomplete-file path.
  function readPageNumbers(line, page) {
    const parts = line.slice('Page numbers:'.length).split(',').map(part => part.trim());
    if (parts.length > 9999 || parts.some(part => !/^[1-9]\d{0,3}$/.test(part))) {
      return { pageNumbers: null, pageIssue: 'The page numbers are unreadable.' };
    }
    const pageNumbers = parts.map(Number);
    if (!page) return { pageNumbers, pageIssue: 'The page count is unreadable.' };
    const present = +page[1], total = +page[2];
    const seen = new Set();
    let pageIssue = null;
    for (const number of pageNumbers) {
      if (number > total) pageIssue ||= 'Page ' + number + ' exceeds the stated total of ' + total + '.';
      else if (seen.has(number)) pageIssue ||= 'Page ' + number + ' is repeated.';
      else seen.add(number);
    }
    if (!pageIssue && pageNumbers.length !== present) {
      pageIssue = 'Found ' + pageNumbers.length + ' numbered pages. The file claims ' + present + '.';
    }
    if (pageIssue && seen.size < total) {
      let missing = 1;
      while (seen.has(missing)) missing++;
      pageIssue += ' Page ' + missing + ' is missing.';
    }
    if (!pageIssue && pageNumbers.some((number, i) => i > 0 && number < pageNumbers[i - 1])) {
      pageIssue = 'The pages are out of order.';
    }
    return { pageNumbers, pageIssue };
  }

  // Extraction accepts the sample's structured text format only. Unknown lines,
  // contradictory fields, unreadable text or ambiguous origin stop a release.
  function analyze(doc, owner) {
    // A mismatched suffix is a reason to stop, never a reason to search
    // for a different client. Withhold the text before inference or ranking.
    const lines = doc.body.trim().split(/\r?\n/).map(line => line.trim());
    const account = /^Account ending (\d{4})$/.exec(lines[1])?.[1] || null;
    const markers = lines.filter(line => /\b(?:account|acct)\b/i.test(line));
    const ambiguous = markers.length && (markers.length !== 1 || account !== owner.account);
    const missingAccount = doc.source !== 'Checklist' && !account && /\d/.test(doc.body);
    if (doc.firm !== owner.firm || doc.client !== owner.client || ambiguous || missingAccount) {
      return {
        id: doc.id, version: doc.version, firm: owner.firm, client: owner.client, source: doc.source,
        name: doc.name, kind: 'unknown', signals: [], label: 'Restricted file', redacted: true,
        account: null, period: null, issuer: null, pages: null, pageNumbers: null, pageIssue: null, valid: false, hold: true,
        body: 'File withheld pending a manager’s review.',
        reason: 'The account does not match. Hold the request and verify the file with a manager.'
      };
    }
    const { kind, signals } = classify(doc.body);
    const period = readPeriod(/^(?:Statement|Activity) period: (.+)$/.exec(lines[2])?.[1]);
    const page = /^Pages present: ([1-9]\d{0,3}) of ([1-9]\d{0,3})$/.exec(lines[3]);
    const pages = page ? page[1] + ' of ' + page[2] : null;
    const numbered = lines[4]?.startsWith('Page numbers:');
    const { pageNumbers, pageIssue } = numbered ? readPageNumbers(lines[4], page) : { pageNumbers: null, pageIssue: null };
    const issuer = lines[0] === 'Bank-issued statement' ? 'Bank' : null;
    const result = (reason, status) => ({
      ...doc, kind, signals, redacted: false, label: labels[kind], account, period, pages, pageNumbers, pageIssue, issuer, reason,
      valid: status === 'valid', hold: status === 'hold'
    });

    if (doc.source === 'Checklist') return result('A checklist entry cannot verify receipt.');

    if (doc.source === 'Ledger' && kind === 'export' && account && period &&
        lines.length === 4 && lines[0] === 'Transaction export (CSV)' &&
        lines[2].startsWith('Activity period: ') && lines[3] === 'Date,Description,Amount') {
      return result('A transaction export cannot replace a bank statement.');
    }
    if (doc.source === 'Portal' && lines[0] === 'Client-prepared statement') {
      return result('The client prepared this file. A reviewer must verify the source before proceeding.', 'hold');
    }
    if (page && +page[1] > +page[2]) return result('Page count conflicts with the stated total. Ask a person to check.', 'hold');
    if (doc.source !== 'Portal' || kind !== 'statement' || !issuer || !account || !period ||
        !lines[2].startsWith('Statement period: ') || !page || lines.length !== (numbered ? 5 : 4)) {
      return result('Unclear or conflicting source. A person must verify the file.', 'hold');
    }
    if (pageIssue) return result(pageIssue + ' A manager must verify the statement.', 'hold');
    if (period !== target) return result('Covers ' + period + '. November 1–30, 2026 is required.');
    if (page[1] !== page[2]) return result('Incomplete statement. Only ' + pages + ' pages are present.');
    const pagesSeen = page[2] === '1' ? 'The single page is present.' : 'All ' + page[2] + ' pages are present.';
    return result('Bank-issued statement covers all of November. ' + pagesSeen, 'valid');
  }

  // The sandbox builds one fictional extract, then runs the same code as
  // the queue. Any malformed control value fails closed. No files or free-form
  // client content are needed. The sandbox has no access to the queue.
  function test(options = {}) {
    const validOptions = options && typeof options === 'object' && !Array.isArray(options);
    const { month = 'Nov', pages = 3, total = 3, bankIssued = true, match = true, pageNumbers } = validOptions ? options : {};
    const index = monthIndex(month);
    const count = n => /^[1-9][0-9]?$/.test(typeof n === 'string' || typeof n === 'number' ? String(n) : '');
    const proper = validOptions && index >= 0 && count(pages) && count(total) &&
      typeof bankIssued === 'boolean' && typeof match === 'boolean';
    let body = 'Missing or invalid sample field.';
    if (proper) {
      const end = new Date(Date.UTC(2026, index + 1, 0)).getUTCDate();
      body = statement(months[index].slice(0, 3) + ' 1–' + end + ', 2026', pages + ' of ' + total, pageNumbers);
      if (!bankIssued) body = body.replace('Bank-issued', 'Client-prepared');
      if (!match) body = body.replace(harbor.account, '9614');
    }
    const doc = analyze(record('TEST', harbor, 'Portal', 'November.pdf', body), harbor);
    const checked = (known, pass) => known ? (pass ? 'pass' : 'fail') : 'unknown';
    const fields = {
      account: checked(proper, match),
      period: checked(doc.period, doc.period === target),
      pages: checked(doc.pages, proper && !doc.pageIssue && String(pages) === String(total)),
      issuer: checked(proper && !doc.redacted, doc.issuer === 'Bank')
    };
    return { ...doc, fields, decision: doc.hold ? 'hold' : doc.valid ? 'skip' : 'draft' };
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
    const partial = documents.find(doc => doc.kind === 'statement' && doc.period === target && doc.pages);
    const reason = documents.filter(doc => doc.source !== 'Checklist').map(doc => {
      if (doc.kind === 'export') return doc.id + ' is a transaction export.';
      if (doc.period !== target) return doc.id + ' covers ' + doc.period + '.';
      return doc.id + ' is incomplete (' + doc.pages + ' pages).';
    }).join(' ');
    return { ...owner, ids, status: 'missing', partialPages: partial?.pages || null, reason: reason || 'No bank statement is on file.' };
  }

  const holdReasons = Object.freeze({
    contact: 'Confirm whether another team member already asked the client.',
    source: 'Check whether the statement came through another approved channel.',
    partner: 'Ask the engagement partner to confirm the request.'
  });

  function create() {
    let rows, stage, minutes, message, audit, checks, draft, approval, receipt, arrival, history, releases;
    let correction, versions, holdReason;
    function remember(row) {
      const owner = firms.find(company => company.firm === row.firm);
      versions.set(row.id + ':' + row.version, { ...analyze(row, owner), seen: time() });
    }
    function inspectVersion(id, version) {
      if (typeof id !== 'string' || !Number.isInteger(version)) return null;
      return copy(versions.get(id + ':' + version) || null);
    }
    function time() {
      const hour = Math.floor(minutes / 60) % 24;
      return (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
    }
    const documents = () => firms.flatMap(owner => scoped(rows, owner).map(doc => analyze(doc, owner)));
    const revision = () => JSON.stringify(scoped(rows, harbor).map(row => [row.id, row.version]));
    function log(actor, title, detail, ids = []) {
      message = detail;
      const revisions = Object.fromEntries(rows.filter(row => ids.includes(row.id)).map(row => [row.id, row.version]));
      audit.push(Object.freeze({
        id: 'A' + (audit.length + 1), time: time(), actor, title, detail,
        firm: rows.find(row=>ids.includes(row.id))?.firm || harbor.firm,
        ids: Object.freeze([...ids]), versions: Object.freeze(revisions)
      }));
    }
    function search(firm, query = '') {
      const owner = firms.find(candidate => candidate.firm === firm);
      if (!owner || typeof query !== 'string') return [];
      const local = scoped(rows, owner).map(doc => analyze(doc, owner));
      return copy(rank(local.filter(doc => !doc.redacted), query));
    }
    function view() {
      return copy({
        stage, time: time(), message, documents: documents(), checks, draft, approval, receipt,
        holdReason, evidence: search('Harbor', 'November 2026 bank statement 4821'), audit, arrival, history, correction,
        stale: approval?.status === 'active' && approval.revision !== revision()
      });
    }
    function reset() {
      holdReason = null;
      rows = copy(seed);
      minutes = 9 * 60;
      stage = 'ready';
      audit = [];
      history = [];
      releases = new Map();
      correction = false;
      versions = new Map();
      rows.forEach(remember);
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
      const opening = check.partialPages ? 'We received ' + check.partialPages + ' pages, so could' : 'Could';
      return {
        id: 'D' + (history.length + 1), firm: check.firm, client: check.client, ids: check.ids,
        body: opening + ' you please upload the full November 2026 operating account statement to the portal?',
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
    // A discretionary pause is separate from a file-integrity hold. The
    // manager can never clear an account conflict by resuming a draft.
    function pause(reason, role = 'Manager') {
      const finalWindow = stage === 'arrived' && arrival === 'none' && !correction &&
        approval?.status === 'active' && approval.revision === revision();
      if (role !== harbor.reviewer || typeof reason !== 'string' || !Object.hasOwn(holdReasons, reason) ||
          (!finalWindow && !['review','approved','blocked'].includes(stage)) || checks[1].status !== 'missing' ||
          !['pending','approved'].includes(draft?.status)) return refuse('This draft cannot be put on hold.');
      minutes++;
      holdReason = holdReasons[reason];
      if (approval?.status === 'active') {
        approval.status = 'retired';
        log(role,'Approval withdrawn', 'A manual hold revoked approval for ' + draft.id + '.', [approval.id]);
      }
      draft.status = 'held';
      stage = 'held';
      log(role, 'Request on hold', holdReason, draft.ids);
      return view();
    }
    function resume(role = 'Manager') {
      if (role !== harbor.reviewer || stage !== 'held' || draft?.status !== 'held') {
        return refuse('Only the manager can resume a paused request.');
      }
      minutes++;
      const docs = documents();
      checks = firms.map(owner => evaluate(owner, docs));
      const check = checks[1];
      draft.status = 'retired';
      history.push(copy(draft));
      holdReason = arrival = null;
      if (check.status === 'missing') {
        draft = newDraft(check);
        stage = 'review';
        log(role,'Request reopened', 'The manager confirmed follow-up is still needed. Review ' + draft.id + ' for fresh approval.',check.ids);
      } else {
        stage = check.status === 'satisfied' ? 'resolved' : 'blocked';
        log('Policy', stage === 'resolved' ? 'Reminder suppressed' : 'Human review required', check.reason, check.ids);
      }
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
    function newUpload(body) {
      let row = rows.find(doc => doc.id === 'H3');
      if (row) { row.body = body; row.version++; }
      else {
        row = record('H3', harbor, 'Portal', 'Statement.pdf', body);
        rows.push(row);
      }
      remember(row);
      return inspect('H3');
    }
    function arrive(choice) {
      if (stage !== 'approved' || !['valid', 'wrong', 'none', 'partial', 'duplicate', 'mismatch'].includes(choice)) return refuse('Select a valid event after approval.');
      minutes += 1;
      arrival = choice;
      stage = 'arrived';
      if (choice === 'none') {
        log('Portal', 'No new files', 'No upload arrived before the final check.');
      } else {
        const body = statement(choice === 'wrong' ? 'Sep 1–30, 2026' : target,
          choice === 'partial' ? '2 of 3' : '3 of 3', choice === 'duplicate' ? [1, 2, 2] : undefined);
        const upload = newUpload(choice === 'mismatch' ? body.replace(harbor.account, '9614') : body);
        const detail = upload.redacted ? ' was withheld because the account does not match.' :
          upload.pageIssue ? ' lists ' + upload.pages + ' pages. ' + upload.pageIssue :
          ' covers ' + upload.period + ' with ' + upload.pages + ' pages.';
        log('Portal', 'New upload', 'Statement.pdf (H3 v' + upload.version + ')' + detail +
          ' Recheck before release.', ['H3']);
      }
      return view();
    }
    // Simulate receipt of a new bank copy. The original version is immutable
    // and the manager's action never grants release authority.
    function correct(role = 'Manager') {
      const held = inspect('H3');
      if (role !== harbor.reviewer || stage !== 'blocked' || checks[1].status !== 'hold' ||
          !(held?.redacted || held?.pageIssue) || draft?.status !== 'retired') {
        return refuse('A manager can supply a new bank copy only after review.');
      }
      minutes += 1;
      const upload = newUpload(statement(target, '3 of 3', [1, 2, 3]));
      arrival = 'valid';
      correction = true;
      stage = 'arrived';
      log('Manager', 'Corrected file', 'The manager obtained a fresh bank statement (H3 v' +
        upload.version + '). Verify the new copy before closing this request.', ['H3']);
      return view();
    }
    function recheck() {
      const key = [harbor.firm, harbor.client, harbor.account, target].join('|');
      if (releases.has(key)) {
        log('Policy', 'Duplicate suppressed', 'This request already has a simulated receipt. No second release.', [releases.get(key).id]);
        return view();
      }
      if (stage !== 'arrived' || (!correction && (approval?.status !== 'active' || approval.draftId !== draft?.id ||
          approval.role !== harbor.reviewer || draft.status !== 'approved'))) return refuse('No approved request is queued for a final check.');
      minutes += 1;
      const docs = documents();
      checks = firms.map(owner => evaluate(owner, docs));
      const check = checks[1];
      const ids = ['H4', approval.id, ...check.ids];
      if (correction || approval.revision !== revision() || draft.revision !== revision() || check.status !== 'missing') {
        if (correction) {
          correction = false;
          log('Policy', 'Replacement checked', 'The previous request remains retired.', ids);
        } else {
          approval.status = 'retired';
          draft.status = 'retired';
          history.push(copy(draft));
          log('Policy', 'Draft and approval retired', 'Harbor’s evidence changed. ' + draft.id + ' and ' + approval.id + ' can no longer be used.', ids);
        }
        if (check.status === 'satisfied') {
          stage = 'resolved';
          log('Policy', 'Reminder suppressed', 'The November statement is on file. A bookkeeper still needs to reconcile the account.', ids);
        } else if (check.status === 'hold') {
          stage = 'blocked';
          log('Policy', 'Human review required', check.reason, ids);
        } else {
          stage = 'blocked';
          draft = newDraft(check);
          const reason = check.partialPages ? 'The November statement is incomplete.' : 'November is still missing.';
          log('Assistant', 'Fresh approval required', reason + ' A manager must review the new draft ' + draft.id + '.', ids);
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
        remember(row);
        log(row.source, 'Sample revised', 'Source ' + id + ' now has revision ' + row.version + '.', [id]);
      }
      return view();
    }
    reset();
    return Object.freeze({ view, reset, scan, approve, pause, resume, arrive, recheck, search, inspect, replace, test, correct, inspectVersion });
  }

  const api = Object.freeze({ create, classify, holdReasons });
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CloseEngine = api;
})(globalThis);
