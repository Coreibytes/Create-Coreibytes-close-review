(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    split:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6 9h3m6 0h3M6 13h3m6 0h3"/>',
    chart:'<path d="M4 19v-5m7 5V9m7 10V4M2 20h20"/>',
    history:'<path d="M3 5v5h5M3 10a9 9 0 1 1 2 8m7-11v5l3 2"/>',
    replay:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
    shield:'<path d="M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-4"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check:'<path d="m5 12 4.5 4.5L19 7"/>',
    done:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    up:'<path d="M6 18 18 6M7 6h11v11"/>',
    mail:'<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    upload:'<path d="M3 15v5h18v-5M12 3v12M6 9l6-6 6 6"/>',
    close:'<path d="m5 5 14 14M5 19 19 5"/>',
    user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 5 0 0 1 16 0v2"/>',
    run:'<path d="M5 5v14m5-14 10 7-10 7z"/>',
    file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5"/>'
  };
  const icon = name => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
  document.querySelectorAll('[data-icon]').forEach(el => el.outerHTML=icon(el.dataset.icon));
  const engine = window.CloseEngine.create();
  let state = engine.scan();
  let pilot = false;
  const revisions = new Map();
  const drawer = $('#drawer');
  const logo = (cedar) => `<svg class="firm-logo" aria-hidden="true" viewBox="0 0 46 46" fill="none">
    <rect width="46" height="46" rx="12" fill="${cedar?'#e0f3ea':'#e5eef5'}"/>
    ${cedar ? '<path d="M23 6 12 22h5l-7 9h26l-7-9h5L23 6Z" fill="#196a57"/><path d="M23 15 13 28h5l-6 7h22l-6-7h5z" fill="#489f7c"/><path d="M23 16v21m-5-14 5 4 5-4m-10 7 5 4 5-4" stroke="#11574b" stroke-width="1.7"/>' :
      '<path d="M10 29q4-4 9 0t9 0 9 0M10 34q4-4 9 0t9 0 9 0" stroke="#376a8b" stroke-width="2.3"/><path d="M21 8v17H9zm3 3v14h12z" fill="#214763"/><path d="M24 13v12h8z" fill="#4c95af"/>'}
    </svg>`;
  function thumb(doc) {
    const clr = doc.kind === 'statement' ? '#c26742' : doc.kind === 'export' ? '#32804f' : '#42768b';
    let detail = '<path d="M7 14h17M7 18h12M7 22h17M7 26h17M7 30h11" stroke="#98afa9" stroke-width="1.2"/>';
    if (doc.kind === 'export') detail = '<path d="M7 13h18v17H7zM7 19h18M7 25h18M13 13v17M19 13v17" stroke="#74ab91" stroke-width=".9"/>';
    if (doc.kind === 'checklist') detail = '<path d="M7 13h4v4H7zM7 21h4v4H7zM14 15h10M14 23h8M7 30h16" stroke="#7692a1" stroke-width="1.1"/>';
    return `<svg class="thumb" viewBox="0 0 32 40" aria-hidden="true" fill="none"><path d="M3 2h18l8 8v28H3z" stroke="#bfd0ca" fill="white"/><path d="M21 2v8h8" fill="#e1e8e7" stroke="#bfd0ca"/><path d="M7 8h10" stroke="${clr}" stroke-width="3"/>${detail}</svg>`;
  }
  const byId = id => state.documents.find(d => d.id===id);
  function source(doc) {
    const desc = doc.period ? doc.period.split(',')[0] : 'Open item';
    const name = doc.kind === 'checklist' ? 'Checklist' : doc.kind === 'export' ? 'Ledger CSV' : doc.name;
    return `<button class="source" data-doc="${doc.id}" aria-label="View ${doc.id}, ${esc(name)}, ${esc(desc)}">${thumb(doc)}
      <span><strong>${esc(name)}</strong><small>${doc.id} <b>·</b> ${esc(desc)}</small></span>${icon('up')}</button>`;
  }
  function card(row) {
    const cedar = row.firm==='Cedar';
    const good = row.status==='satisfied';
    const {stage} = state;
    const docs = state.documents.filter(d=>d.firm===row.firm).slice().reverse();
    let label = good ? 'No reminder' : 'Needs review';
    let reason = cedar ? 'The checklist says missing. The scan contains all four pages of the November statement.' :
      'November.pdf covers October. The CSV can’t replace a November statement.';
    if (!cedar) {
      if (stage==='approved') label='Approved · On hold';
      if (stage==='arrived') {
        label=state.arrival==='none'?'Ready to recheck':'Recheck needed';
        reason = state.arrival==='none'?'No new file has arrived. Check the portal once more before the simulated release.':'A new portal file arrived after approval. Check its contents before releasing the reminder.';
      }
      if (stage==='resolved') reason='The new portal file contains the full November statement. Oak Market has already provided it.';
      if (stage==='sent') {label='Simulated release'; reason='The recheck found no November statement. The manager’s approved request passed the release check.';}
      if (state.history.length && ['blocked','approved'].includes(stage)) reason='The new file covers September. The November statement is still missing.';
      if (stage==='blocked') {label='Review again'; reason='The new file covers September. The old draft and approval expired. November is still missing.';}
      if (row.status==='hold') label='On hold';
    }
    return `<article class="firm">
      <div class="firm-head">${logo(cedar)}<div><div class="firm-name">${row.firm}</div><h2>${row.client}</h2></div>
      <span class="status ${good?'ok':''}">${icon(good?'done':'clock')}${label}</span></div>
      <p class="reason">${reason}</p>
      <div class="sources ${docs.length>2?'three':''}">${docs.map(source).join('')}</div>
      </article>`;
  }
  function action() {
    const {stage, draft, arrival} = state;
    const complete = stage==='resolved' || stage==='sent';
    const fresh = stage==='blocked';
    const step = ['review','blocked'].includes(stage)?1:stage==='approved'?2:3;
    let heading = 'Portal draft for Oak Market', text=draft?.body, next='Manager review', act='approve', cta='Approve draft', note='Simulation only. Nothing gets sent.', side='', sym='arrow';
    if (fresh) {heading='New draft for Oak Market'; next='Fresh approval required'; note='Only Harbor’s manager can approve this draft.';}
    if (stage==='approved') {
      heading='Manager approved the draft';
      text='Simulate a client upload before release. The queue will pause for a final check of the portal.';
      next='Simulate a portal update'; act='valid'; cta='Upload November statement'; sym='upload';
      side='<div class="branches"><button data-action="wrong">Wrong month</button><span>·</span><button data-action="none">No upload</button></div>';
      note='';
    }
    if (stage==='arrived') {
      heading=arrival==='none'?'No new upload':'New statement in Harbor’s portal';
      text=arrival==='none'?'The approved draft is waiting. Recheck the evidence to simulate release if the request is still valid.':'The manager approved a draft before this file arrived. Recheck the account, dates and page count to see whether the request still applies.';
      next='Final check';act='recheck';cta=arrival==='none'?'Recheck & simulate release':'Recheck before release';note='No real message can leave this demo.';
    }
    if (complete) {
      heading=stage==='resolved'?'Reminder stopped':'Release simulated';
      text=stage==='resolved'?'Harbor’s old draft and approval were retired. A bookkeeper still needs to reconcile the account.':'The evidence stayed the same and approval was valid. The release was simulated. A bookkeeper still needs the statement to reconcile.';
      next='Review complete';act='history';cta='See review history';note='Nothing was sent.';sym='history';
    }
    return `<section class="task ${complete?'finished':''}" aria-label="Harbor review">
      <div class="task-header"><div class="context">${icon(complete?'done':step===1?'mail':step===2?'upload':'shield')} Harbor <span>/</span> ${complete?'Outcome':step===1?'Unsent draft':step===2?'Approved draft':'Pre-send check'}</div>
      <button class="replay" data-action="replay">${icon('replay')}Replay</button></div>
      <div class="task-grid">
        <div class="copy"><h2>${heading}</h2><p>${esc(text)}</p></div>
        <div class="next">
          <div class="step"><strong>${next}</strong><span>${complete?icon('done'):`Step ${step} of 3`}</span></div>
          <button class="primary" id="primary" data-action="${act}">${cta} ${icon(sym)}</button>
          ${side || `<small>${note}</small>`}
        </div>
      </div></section>`;
  }
  function render() {
    $('#queue').innerHTML = `<div class="pair">${state.checks.map(card).join('')}</div>${action()}`;
    hero();
  }
  function hero() {
    $('#eyebrow').innerHTML = pilot?'90-day pilot &nbsp; / &nbsp; Two firms':`November 2026 close <i></i> ${icon('clock')} <time>${esc(state.time)}</time>`;
    $('#headline').innerHTML = pilot?'Is the pilot worth <em>expanding?</em>':'Which client needs a <em>reminder?</em>';
  }
  function openDialog(title, label, content) {
    drawer.innerHTML=`<div class="dialog-head"><div><p class="kicker">${esc(label)}</p><h2 id="dialog-heading">${esc(title)}</h2></div>
      <button autofocus data-action="close" aria-label="Close details">${icon('close')}</button></div><div class="dialog-body">${content}</div>`;
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop=0;
    drawer.querySelector('[data-action="close"]').focus();
  }
  function evidence(doc) {
    const seen = doc.seen || (doc.id==='H3'?revisions.get(doc.version)?.seen:null) || '9:00 AM';
    const paper = `<div class="sheet ${doc.kind}"><div>${thumb(doc)}<span>${esc(doc.source)} <b>·</b> ${seen}</span><span>${doc.id} · v${doc.version}</span></div>
      <pre>${esc(doc.body)}</pre></div>`;
    const other = state.documents.filter(d => d.firm===doc.firm && d.id!==doc.id);
    openDialog(doc.name,doc.firm+' / '+doc.client,paper+
      `<h3>${doc.valid?'Statement verified':'Why this record falls short'}</h3><p>${esc(doc.reason)}</p>
      <dl><div><dt>Local classification</dt><dd>${esc(doc.label)}</dd></div>
      <div><dt>Matched terms</dt><dd>${esc(doc.signals.join(', ') || 'None')}</dd></div>
      <div><dt>Required period</dt><dd>Nov 1–30, 2026</dd></div>
      <div><dt>Client account</dt><dd>•••• 4821</dd></div>
      <div><dt>Reviewer</dt><dd>${state.checks.find(c=>c.firm===doc.firm).reviewer}</dd></div></dl>
      <h3>Other ${doc.firm} records</h3><div class="related">${other.map(source).join('')}</div>`);
  }
  function history() {
    let upload=0;
    function historyTag(id, row) {
      if (id==='H3' && row.actor==='Portal') upload++;
      const v=id==='H3'?upload:null;
      return byId(id)?`<button data-doc="${id}" data-version="${v||''}">${id}${v?' v'+v:''}${icon('up')}</button>`:`<span>${esc(id)}</span>`;
    }
    const rows=state.audit.map(row=>`<li><small>${row.time} &nbsp;·&nbsp; ${esc(row.actor)}</small>
      <h3>${esc(row.title)}</h3><p>${esc(row.detail)}</p>
      <div class="tags">${row.ids.map(id=>historyTag(id,row)).join('')}</div></li>`).join('');
    openDialog('Review history','Current simulation',`<ol class="timeline">${rows}</ol>
      ${state.receipt?`<p>Simulated receipt ${esc(state.receipt.id)} · ${state.receipt.time}</p>`:''}
      <p class="fine">Replay clears the history for this run. No client messages are sent.</p>`);
  }
  function policy() {
    openDialog('Statement policy','November 2026 close',`
      <h3>Keep each firm separate</h3><p>Both accounts end in 4821. Only use records belonging to the same firm and client.</p>
      <h3>Read the document</h3><p>Verify the issuer, account, full November 1–30 period and every page. A filename, checklist entry or transaction export cannot establish receipt. Conflicting or unreadable records require a person.</p>
      <h3>Route each missing statement</h3><p>Prepare a short portal request without account numbers. Suppress it if the complete statement is on file.</p>
      <dl><div><dt>Cedar · Aster Studio</dt><dd>Bookkeeper</dd></div><div><dt>Harbor · Oak Market</dt><dd>Manager</dd></div></dl>
      <h3>Recheck before release</h3><p>Retire the draft and its approval if the underlying records changed. A new request needs fresh approval. Every reconciliation stays with a bookkeeper.</p>
      <button class="text-btn" data-action="model">How the model works ${icon('arrow')}</button>`);
  }
  function model() {
    openDialog('How the model works','Runs in this browser',`
      <h3>Classify the contents</h3><p>A small Naive Bayes classifier trains locally on 12 fictional text samples. It scores words in each record to identify a statement, export or checklist. The filename stays out of that calculation.</p>
      <h3>Check the facts</h3><p>Rules check the structured text, isolate each firm’s records and decide whether a draft is allowed. The message uses a fixed template. The reviewer and portal are simulated.</p>
      <div class="test"><label for="sample">Try another sample for November.pdf</label>
        <select id="sample">
          <option value="original">October statement</option><option value="full">November statement</option>
          <option value="short">Missing one page</option><option value="conflict">Different account</option>
          <option value="unreadable">Unreadable scan</option></select><div id="result" role="status"></div>
      </div>
      <p class="fine">This test leaves the queue unchanged. The demo reads fictional text extracts only. It has no file upload, live integration or delivery service.</p>`);
    $('#sample').onchange=sample;
    sample();
  }
  function sample() {
    const original = byId('H1').body;
    const full = original.replace('Oct 1–31','Nov 1–30');
    const d = engine.inspect('H1',{original,full,short:full.replace('3 of 3','2 of 3'),conflict:full.replace('4821','2233'),unreadable:'### ___ ***'}[$('#sample').value]);
    $('#result').innerHTML=`<pre>${esc(d.body)}</pre><strong>${esc(d.label)} · ${d.hold?'Human review':d.valid?'Accepted':'Insufficient'}</strong><p>${esc(d.reason)}</p>`;
  }
  const sliders = [
    ['cases','Eligible reviews per month',200,10,1000,10],
    ['adoption','Share using the workflow',75,0,100,5,'%'],
    ['manual','Manual review',10,1,30,1,' min'],
    ['assisted','Assisted review + rework',4,1,30,1,' min'],
    ['rate','Loaded labor per hour',60,10,200,5,'$'],
    ['cost','Monthly operating cost',300,0,3000,50,'$']
  ];
  const dollars = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number.isInteger(n)?0:2});
  function plan() {
    $('#plan').innerHTML=`<div class="plan">
      <div class="task-header"><div class="context">${icon('chart')} One workflow <span>/</span> Two firms </div><button class="replay" data-action="defaults">${icon('replay')}Reset</button></div>
      <div class="model-grid">
        <div class="assumptions"><h2>Statement review pilot</h2><p>Adjust the assumptions for Cedar and Harbor combined.</p>
          <div class="sliders">${sliders.map(([key,label,value,min,max,step])=>`<div class="slider">
            <label for="${key}">${label}</label><output for="${key}" id="v-${key}"></output>
            <input type="range" id="${key}" min="${min}" max="${max}" step="${step}" value="${value}">
          </div>`).join('')}</div>
        </div>
        <div class="outcomes"><div class="kicker">Illustrative monthly impact</div>
          <div class="amount" id="net" aria-live="polite"></div><div id="caption">Capacity value after operating cost</div>
          <dl><div><dt>Avg. assisted reviews</dt><dd id="count"></dd></div><div><dt>Net hours freed</dt><dd id="hours"></dd></div>
          <div><dt>Labor value</dt><dd id="value"></dd></div></dl>
          <p>Hours equal assisted reviews × minutes saved ÷ 60. This estimate excludes setup costs. Cash savings depend on how the team uses the time.</p>
        </div>
      </div></div>
      <div class="rollout">
        <article><div class="kicker">Days 1–30</div><h3>Visit every firm</h3><p>Watch a close with each team. Record baseline review time and errors. Agree on one shared statement policy and a reviewer at each pilot firm.</p></article>
        <article><div class="kicker">Days 31–60</div><h3>Run two pilots</h3><p>Test alongside manual reviews. Meet weekly with both leads to compare actual adoption, minutes including rework, missed requests and false reminders.</p></article>
        <article><div class="kicker">Days 61–90</div><h3>Decide whether to expand</h3><p>Require 75% adoption, positive net value and 98% agreement with human reviews at each firm. Halt on any cross-firm exposure or unauthorized release.</p></article>
      </div>
      <p class="plan-note">Proposed thresholds for the pilot. These are fictional inputs and targets, with no measured results yet.</p>`;
    $('#plan').querySelectorAll('input').forEach(input=>input.oninput=calculate);
    calculate();
  }
  function calculate() {
    const [cases,adoption,manual,assisted,rate,cost] = sliders.map(([key,,,,,,unit])=>{
      const elem=$('#'+key), val=Number(elem.value), formatted=unit==='$'?dollars(val):val+(unit||'');
      $('#v-'+key).textContent=formatted;
      elem.setAttribute('aria-valuetext',formatted);
      return val;
    });
    const count=cases*adoption/100,hours=count*(manual-assisted)/60;
    $('#net').textContent=dollars(hours*rate-cost);
    $('#count').textContent=count.toLocaleString('en-US');
    $('#hours').textContent=hours.toLocaleString('en-US',{maximumFractionDigits:2});
    $('#value').textContent=dollars(hours*rate);
  }
  function route() {
    if (location.hash==='#main') return;
    pilot = location.hash==='#pilot';
    $('#queue').hidden=pilot;
    $('#plan').hidden=!pilot;
    document.querySelectorAll('nav a').forEach(a=>a.hash===(pilot?'#pilot':'#review')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    hero();
    if (pilot&&!$('#plan').children.length) plan();
    window.scrollTo(0,0);
  }
  function advance(act) {
    if (act==='replay') {revisions.clear();engine.reset();state=engine.scan();}
    else if (act==='approve') state=engine.approve();
    else if (act==='recheck') state=engine.recheck();
    else {
      state=engine.arrive(act);
      if (act!=='none') {
        const upload=byId('H3');
        revisions.set(upload.version,{...upload,seen:state.time});
      }
    }
    render();
    $('#announce').textContent=state.time+' '+state.message+' '+$('.copy h2').textContent;
    if (act==='replay') {window.scrollTo(0,0);$('#main').focus({preventScroll:true});return;}
    $('#primary').focus({preventScroll:true});
    const task=$('.task');
    if (task.getBoundingClientRect().bottom>window.innerHeight-10) task.scrollIntoView({block:'center'});
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');
    if (!b) return;
    if (b.dataset.doc) return evidence(revisions.get(Number(b.dataset.version)) || byId(b.dataset.doc));
    const act=b.dataset.action;
    if (act==='close') drawer.close();
    if (act==='history') history();
    if (act==='policy') policy();
    if (act==='model') model();
    if (act==='defaults') plan();
    if (['approve','valid','wrong','none','recheck','replay'].includes(act)) advance(act);
  });
  drawer.addEventListener('click',e=>{
    if (e.target===drawer && (e.clientX<drawer.getBoundingClientRect().left || e.clientY<drawer.getBoundingClientRect().top || e.clientY>drawer.getBoundingClientRect().bottom)) drawer.close();
  });
  window.addEventListener('hashchange',route);
  render();
  route();
})();
