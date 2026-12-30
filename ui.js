(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const paths = {
    map:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M7 10v8h7m3-15v7m-3-3h7"/>',
    copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"/>',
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
  let page = "review";
  let selected = "H1";
  let fromTimeline = false;
  let suggested = null;
  const flow=window.CloseWorkflow;
  const demoURL='https://coreibytes.github.io/Create-Coreibytes-close-review/';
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
    const desc = doc.redacted?'Withheld':doc.period ? doc.period.split(',')[0] : 'Open item';
    const name = doc.redacted?'File on hold':doc.kind === 'checklist' ? 'Checklist' : doc.kind === 'export' ? 'Ledger CSV' : doc.name;
    return `<button class="source" data-doc="${doc.id}" aria-label="View ${doc.id}, ${esc(name)}, ${esc(desc)}">${thumb(doc)}
      <span><strong>${esc(name)}</strong><small>${doc.id} <b>·</b> ${esc(desc)}</small></span>${icon('up')}</button>`;
  }
  const routes = {
    valid:    ['November statement','All three pages', 'Skip reminder','Complete evidence retires the draft.'],
    wrong:    ['Earlier month','September', 'Review again','November is missing. A new approval is required.'],
    partial:  ['Missing page','2 of 3 pages', 'Request a fix','Ask for a complete copy instead of repeating the original draft.'],
    duplicate:['Repeated page','Pages 1, 2, 2','Hold for staff','Three pages arrived, but page 3 is missing. Obtain a fresh copy.'],
    mismatch: ['Other account','Conflicting details', 'Hold for staff','Hide the file and ask a manager to verify the source.'],
    none:     ['No upload','No new evidence','Simulate release','The same evidence and valid approval allow one receipt.']
  };
  const stages = {
    review: ['Review needed','clock'],
    approved: ['Approved','check'],
    arrived: ['Recheck due','clock'],
    blocked: ['Review again','shield'],
    held: ['On hold','shield'],
    resolved: ['On file','done'],
    sent: ['Simulated','mail']
  };
  const currentFirm = () => state.checks.find(c=>c.firm===(page==='cedar'?'Cedar':'Harbor'));
  const withheld = () => state.stage==='blocked' && state.checks[1].status==='hold';
  function hero(){
    const firms = ['review','cedar'].includes(page);
    const [heading, eyebrow]=firms ? ['Should we ask again?','Bank statements · November close'] :
      page==='lab'?['Test a statement','Sandbox   /   Oak Market'] : ['Would you expand the pilot?','90 days   /   Two firms'];
    $('#hero').innerHTML = '<div class="title"><p class="eyebrow">'+eyebrow+'</p><h1>'+heading+'</h1></div>' + (firms?
      '<div class="clients" role="group" aria-label="Choose a client">'+['review','cedar'].map(key=>{
        const cedar=key==='cedar', row=state.checks[cedar?0:1], current=page===key;
        const [label,symbol]=cedar?stages.resolved:withheld()?['On hold','shield']:stages[state.stage];
        return '<a href="#'+key+'" '+(current?'aria-current="true"':'')+' class="client" aria-label="'+esc(row.firm+', '+row.client+', '+label)+'">'+logo(cedar)+
        '<span><small>'+row.firm+'</small><strong>'+row.client+'</strong></span><span class="badge '+(symbol==='done'?'good':'')+'" aria-label="'+label+'">'+icon(symbol)+'<span>'+label+'</span></span></a>'
      }).join('')+'</div>':'<a class="back" href="#review">'+icon('arrow')+' Back to review</a>');
  }
  const fileName = doc=>doc.redacted?'File on hold':doc.kind==='export'?'Ledger CSV':doc.kind==='checklist'?'Checklist':doc.name;
  function stamp(doc){
    const fail=doc.hold,valid=doc.valid;
    const label=valid && doc.id==='H3' && state.stage==='arrived'?'Check pending':valid?'Verified':fail?'Needs review':doc.kind==='export'?'Transactions only':doc.kind==='checklist'?'Open item':
      doc.period==='Nov 1–30, 2026'?'Incomplete':'Wrong period';
    return '<span class="stamp '+(valid&&label==='Verified'?'good':fail?'alert':'')+'">'+icon(label==='Verified'?'done':fail?'shield':'clock')+label+'</span>';
  }
  const bank = '<svg class="bank" aria-hidden="true" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M3 18 24 5l21 13H3ZM6 22h36M7 38h34M4 42h40M10 22v16m9-16v16m10-16v16m9-16v16"/><circle cx="24" cy="13" r="1.6"/></svg>';
  function paper(doc){
    const csv=doc.kind==='export',task=doc.kind==='checklist',block=doc.hold||doc.redacted;
    const rows=doc.pageNumbers&&!doc.redacted?[['Statement period',doc.period],['Reported pages',doc.pages],['Page numbers',doc.pageNumbers?.join(' · ') || 'Unreadable']]:block?[['Record','Withheld for review'],['Next step','Verify with manager']]:
      task?[['Status','Outstanding'],['Requested period','November 2026']]:
      [['Account','•••• '+doc.account],[csv?'Activity period':'Statement period',doc.period],csv?['Fields','Date, description, amount']:['Pages present',doc.pages]];
    const name=doc.pageIssue?'Numbering conflict':block?'Protected record':csv?'Transaction export':task?'Close checklist':'Bank statement';
    return `<div class="paper-stack"><article class="paper">
        <div class="watermark" aria-hidden="true"></div>
        <div class="stub">${block?icon('lock'):csv?icon('chart'):task?icon('file'):bank}
          <div><small>${doc.pageIssue?'CHECK THE ORIGINAL':block?'QUARANTINE':csv?'LEDGER  /  CSV':task?'INTERNAL  /  TASK':'BANK-ISSUED  /  PDF'}</small><h3>${name}</h3></div>
          <div class="bars" aria-hidden="true"></div>
        </div>
        <dl>${rows.map(([k,v],i)=>{
          const keyValue=i===(doc.pageNumbers?2:block?0:doc.period==='Nov 1–30, 2026' && !doc.valid&&!csv?2:1);
          return '<div><dt>'+esc(k)+'</dt><dd><span class="'+(keyValue?(doc.valid?'mark verified':'mark'):'')+'">'+esc(v)+'</span></dd></div>';
        }).join('')}</dl></article></div>`;
  }
  function inspector(){
    const firm=currentFirm();
    const docs=state.documents.filter(d=>d.firm===firm.firm).sort((a,b)=>(a.id==='H3'||a.id==='C2'?-1:0)-(b.id==='H3'||b.id==='C2'?-1:0));
    const doc=docs.find(d=>d.id===selected)||docs[0];
    const desc=doc.id==='H3' && doc.valid && state.stage==='arrived'?'The file matches. Run the final check.':doc.pageIssue?esc(doc.pageIssue):doc.kind==='checklist'?'A checklist can lag behind the portal.':doc.period==='Nov 1–30, 2026'&&doc.valid?'All pages match the account and period.':
      doc.kind==='export'?'The ledger lists activity, not a bank statement.':doc.redacted?'A manager must verify the account.':doc.period==='Nov 1–30, 2026'?'A complete copy is required.':'This statement does not cover November.';
    const names=docs.map(d=>`<button data-select="${d.id}" aria-pressed="${doc.id===d.id}">${thumb(d)}<span>${esc(fileName(d))}</span></button>`).join('');
    return `<div class="proof-title"><div>${icon('file')} <strong>Evidence</strong><span> / ${firm.client}</span></div>
      <button class="open-file" data-doc="${doc.id}" aria-label="Open ${esc(doc.name)} source details">View source ${icon('up')}</button></div>
      <div class="files" role="group" aria-label="Select evidence">${names}</div>
      <div class="proof" data-source="${doc.id}">${paper(doc)}
        <div class="proof-note">${stamp(doc)}<p>${desc}</p></div></div>`;
  }
  function progress(){
    const step=page==='cedar'?4:({review:1,held:1,approved:2,arrived:3,resolved:4,sent:4,blocked:withheld()?3:1})[state.stage];
    const steps=page==='cedar'?['Checklist','Portal','Decision']:['Review','Update','Recheck'];
    return `<div class="progress"><ol aria-label="Review steps">${steps.map((name,i)=>`<li class="${step>i+1?'complete':step===i+1?'current':''}" ${step===i+1?'aria-current="step"':''}>
      <span>${step>i+1?icon('check'):i+1}</span>${name}</li>`).join('')}</ol>
      <button class="replay" data-action="replay" ${page==='cedar'?'hidden':''}>${icon('replay')} Replay</button></div>`;
  }
  const cta = (action,label,symbol='arrow')=>`<button class="primary" id="primary" data-action="${action}">${label} ${icon(symbol)}</button>`;
  function choices(){
    return '<div class="choices">'+Object.entries(routes).sort(([a],[b])=>Number(b===suggested)-Number(a===suggested)).map(([key,[title,desc]],i)=>
      `<button data-action="${key}" ${!i?'id="primary"':''}>${icon(key==='none'?'clock':key==='mismatch'?'lock':key==='valid'?'upload':'file')}<span><strong>${key==='valid'?'Upload ':''}${title}</strong><small>${suggested===key?'Your case · ':''}${desc}</small></span>${icon('arrow')}</button>`).join('')+'</div>';
  }
  const panel=(title,text,symbol='mail',tone='')=>`<div class="inset ${tone}"><div>${icon(symbol)} ${title}</div><p>${esc(text)}</p></div>`;
  function mobileSource(doc){
    if(!doc || doc.redacted || doc.hold) return '';
    return `<button class="mobile-source" data-doc="${esc(doc.id)}">
      <span>${icon('file')}${esc(doc.name)} ${icon('up')}</span>
      <strong>${esc(doc.period)}</strong>
      <span>Account •••• ${esc(doc.account)} · ${esc(doc.pages)} pages</span>
    </button>`;
  }
  const holdButton = '<button class="pauseDraft" data-action="pauseOptions">'+icon('clock')+'Put on hold</button>';
  const demoNote = '<p class="demoNote">'+icon('lock')+'Practice only · No email will be sent</p>';
  function action(){
    const {stage, arrival, draft, approval, time} = state;
    let title='Review the reminder', subtitle='Oak Market’s November.pdf covers October. The ledger shows transactions, but we still need the statement.', note='You’re Harbor’s manager', content='', next='';
    let tone='', tail='';
    if(page==='cedar'){
      title='No reminder needed'; subtitle='The checklist says Aster Studio still owes a statement. The portal already has all four November pages.';
      note='You’re Cedar’s bookkeeper';tone='success';
      content=panel('Statement verified','Use Scan_08.pdf to update the checklist. The bookkeeper can start reconciliation.','done','clear');
      next='<a id="primary" class="primary" href="#review">Review Oak Market '+icon('arrow')+'</a>';
    }else if(stage==='held'){
      title='Request on hold';note='Harbor · Manager review';tone='hold';
      subtitle=state.holdReason;
      content=panel('No release allowed','Resolve the concern first. Returning to review creates a new draft and requires fresh approval.','lock','warn');
      next=cta('resume','Issue resolved · Review again','replay');
    }else if(stage==='approved'){
      title='What happens next?';subtitle='The draft is approved and waiting. Choose what happens in the portal before release.';
      content=choices();note='Oak Market · Portal event';
      tail='<div class="afterApproval">'+holdButton+'<span>'+esc(draft.id)+' · Approved, unsent</span></div>';
    }else if(stage==='arrived'){
      const fixed=Boolean(state.correction);
      title=fixed?'Verify the replacement':arrival==='none'?'No new upload':'A file just arrived';
      subtitle=fixed?'The manager supplied a replacement. The original approval remains retired.':arrival==='none'?'The portal hasn’t changed. Confirm the draft still matches the evidence before simulating release.':'Oak Market uploaded a statement after approval. Check whether it satisfies the request.';
      note='Harbor · Final check';
      content=arrival==='none'?panel(draft.id+' · Approved at '+approval.time,draft.body):
        mobileSource(byId('H3')||byId('H1'))+panel(fixed?'Fresh bank copy':arrival==='duplicate'?'Page numbers 1, 2, 2':'Draft paused',fixed?'Check the new statement. Nothing can leave on the old approval.':arrival==='duplicate'?'The file claims three pages. Check the page numbers before accepting it.':'The draft cannot go out until the new file is checked.','shield');
      next=cta('recheck',arrival==='none'?'Recheck & simulate release':fixed?'Verify replacement':'Recheck before release','shield')+(arrival==='none'?holdButton:'');
    }else if(stage==='resolved'||stage==='sent'){
      const stopped=stage==='resolved';
      title=stopped?'Reminder stopped':'Release simulated';tone='success';
      subtitle=stopped?'The complete November statement is on file. Oak Market won’t be asked twice.':'The statement is still missing. The portal had no changes and the approval still matched.';
      note='Harbor · Decision';
      content=panel(stopped?'Hand off to bookkeeping':'One receipt · '+state.receipt.id,stopped?'The old draft and approval are retired. A bookkeeper still needs to reconcile the account.':'One request was simulated. No message was sent. A retry cannot create a second receipt.','done','clear');
      next='<a class="primary" id="primary" href="#pilot">Explore the two-firm pilot '+icon('arrow')+'</a>';
      tail='<div class="outcomeLinks"><button data-action="history">See review history</button><button data-action="compare">Try another case</button>'+(stopped?'':'<button data-action="retry">Test a retry</button>')+'</div>';
    }else if(withheld()){
      const issue=byId('H3')?.pageIssue;
      title=issue?'Repeated page':'Account mismatch';note='Harbor · Human review';tone='hold';
      subtitle=issue?issue+' The file claims all three pages. The old approval has expired.':'The account does not match Oak Market. The file is hidden and the original approval is retired.';
      content=panel('Release blocked','A manager must verify the source and obtain a fresh copy from the bank. The review history keeps the earlier decision.','lock','warn');
      next=cta('correct','Simulate a fresh bank copy');
    }else{
      if(stage==='blocked'||stage==='review'&&byId('H3')){
        title='Fresh approval required';tone='hold';
        subtitle=state.checks[1].partialPages?'Only two of three November pages arrived. The manager must review the revised request.':'The new file covers September. November is still missing, so the old approval no longer applies.';
      }
      content=mobileSource(byId('H3')||byId('H1'))+panel('Unsent draft '+draft.id+' · Oak Market',draft.body);
      next=cta('approve',stage==='blocked'||byId('H3')?'Approve new draft':'Approve draft')+holdButton;
      tail=demoNote;
    }
    return `${progress()}<div class="decision-body ${tone}" data-stage="${page==='cedar'?'cedar':stage}">
      <div class="meta"><span>${note}</span><time>${icon('clock')}${page==='cedar'?'9:00 AM':time}</time></div>
      <h2>${title}</h2><p class="summary">${subtitle}</p>${content}
      ${next?'<div class="next">'+next+'</div>':''}${tail}</div>`;
  }
  function render(){
    hero();
    $('#queue').innerHTML=`<div class="workspace"><section class="decision" aria-label="Decision">${action()}</section><section aria-label="Evidence inspector" class="evidence">${inspector()}</section></div>`;
  }
  function openDialog(title, label, content) {
    drawer.innerHTML=`<div class="dialog-head"><div><p class="kicker">${esc(label)}</p><h2 id="dialog-heading">${esc(title)}</h2></div>
      <button autofocus data-action="close" aria-label="Close details">${icon('close')}</button></div><div class="dialog-body">${content}</div>`;
    if (!drawer.open) drawer.showModal();
    drawer.scrollTop=0;
    drawer.querySelector('[data-action="close"]').focus();
  }
  function evidence(doc) {
    const seen = doc.seen || '9:00 AM';
    const paper = `<div class="sheet ${doc.kind}"><div>${thumb(doc)}<span>${esc(doc.source)} <b>·</b> ${seen}</span><span>${doc.id} · v${doc.version}</span></div>
      <pre>${esc(doc.body)}</pre></div>`;
    const other = state.documents.filter(d => d.firm===doc.firm && d.id!==doc.id);
    openDialog(doc.name,doc.firm+' / '+doc.client,(fromTimeline?'<button class="text-btn previous" data-action="history">← Review history</button>':'')+paper+
      `<h3>${doc.valid?'Why this file matches':'Why this record falls short'}</h3><p>${esc(doc.reason)}</p>
      <dl><div><dt>Local classification</dt><dd>${esc(doc.label)}</dd></div>
      <div><dt>Matched terms</dt><dd>${esc(doc.signals.join(', ') || 'None')}</dd></div>
      <div><dt>Required period</dt><dd>Nov 1–30, 2026</dd></div>
      <div><dt>Client account</dt><dd>•••• 4821</dd></div>
      <div><dt>Reviewer</dt><dd>${state.checks.find(c=>c.firm===doc.firm).reviewer}</dd></div></dl>
      ${fromTimeline?'':`<h3>Other ${doc.firm} records</h3><div class="related">${other.map(source).join('')}</div>`}`);
  }
  function history() {

    function historyTag(id, row) {
      const v=row.versions?.[id];
      return byId(id)?`<button data-doc="${id}" data-version="${v||''}">${id}${v&&id==='H3'?' v'+v:''}${icon('up')}</button>`:`<span>${esc(id)}</span>`;
    }
    const firm=currentFirm();
    const rows=state.audit.filter(row=>row.firm===firm.firm).map(row=>`<li><small>${row.time} &nbsp;·&nbsp; ${esc(row.actor)}</small>
      <h3>${esc(row.title)}</h3><p>${esc(row.detail)}</p>
      <div class="tags">${row.ids.map(id=>historyTag(id,row)).join('')}</div></li>`).join('');
    openDialog('Review history',firm.firm+' / '+firm.client,`<ol class="timeline">${rows}</ol>
      ${state.receipt && page==='review'?`<p>Simulated receipt ${esc(state.receipt.id)} · ${state.receipt.time}</p>`:''}
      <p class="fine">Replay clears the sample history for both firms. No client messages are sent.</p>`);
  }
  function policy() {
    openDialog('Statement policy','November 2026 close',`
      <h3>Keep each firm separate</h3><p>Both accounts end in 4821. Only use records belonging to the same firm and client.</p>
      <h3>Read the document</h3><p>Verify issuer, account, the full November 1–30 period and completeness. When page numbers are supplied, check for missing or repeated numbers. Counts alone cannot detect a copied page. A filename, checklist entry or transaction export cannot establish receipt. Conflicting or unreadable records require a person.</p>
      <h3>Route each missing statement</h3><p>Prepare a short portal request without account numbers. Suppress it if the complete statement is on file.</p>
      <dl><div><dt>Cedar · Aster Studio</dt><dd>Bookkeeper</dd></div><div><dt>Harbor · Oak Market</dt><dd>Manager</dd></div></dl>
      <h3>Recheck before release</h3><p>Retire the draft and its approval if the underlying records changed. A new request needs fresh approval. Every reconciliation stays with a bookkeeper.</p>
      <button class="text-btn" data-action="model">How the model works ${icon('arrow')}</button>`);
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
    $('#plan').innerHTML=`<div id="compare-pilot"></div>
      <details class="projection"><summary>Estimate capacity and cost <span>Adjust assumptions for a separate monthly forecast</span></summary>
      <div class="plan">
      <div class="task-header"><div class="context">${icon('chart')} Monthly forecast <span>/</span> Two firms </div><button class="replay" data-action="defaults">${icon('replay')}Reset</button></div>
      <div class="model-grid">
        <div class="assumptions"><h2>What is the time worth?</h2><p>These sliders affect this forecast only. Compare actual results against each firm’s baseline.</p>
          <div class="sliders">${sliders.map(([key,label,value,min,max,step])=>`<div class="slider">
            <label for="${key}">${label}</label><output for="${key}" id="v-${key}"></output>
            <input type="range" id="${key}" min="${min}" max="${max}" step="${step}" value="${value}">
          </div>`).join('')}</div>
        </div>
        <div class="outcomes"><div class="kicker">Illustrative monthly impact</div>
          <div class="amount" id="net" aria-live="polite"></div><div id="caption">Capacity value after operating cost</div>
          <dl><div><dt>Avg. assisted reviews</dt><dd id="count"></dd></div><div><dt>Hours saved after rework</dt><dd id="hours"></dd></div>
          <div><dt>Labor value</dt><dd id="value"></dd></div></dl>
          <p>Hours equal assisted reviews × minutes saved ÷ 60. This estimate excludes setup costs. Cash savings depend on how the team uses the time.</p>
        </div>
      </div></div>
      </details>
      <div id="training"></div>
      <div class="rollout">
        <article><div class="kicker">Days 1–30</div><h3>Visit every firm</h3><p>Watch a close with each team. Record baseline review time and errors. Agree on one shared statement policy and a reviewer at each pilot firm.</p></article>
        <article><div class="kicker">Days 31–60</div><h3>Run two pilots</h3><p>Train a backup at each firm. Have a second reviewer decide before seeing the tool’s answer. Compare decisions, time including fixes and errors weekly.</p></article>
        <article><div class="kicker">Days 61–90</div><h3>Decide whether to expand</h3><p>Require 75% adoption, positive net value and 98% agreement with human reviews at each firm. Pause both pilots for data exposure, duplicate requests, use of an expired approval or unauthorized releases.</p></article>
      </div>
      <p class="plan-note">Proposed thresholds for the pilot. These are fictional inputs and targets, with no measured results yet.</p>`;
    $('#plan').querySelectorAll('input').forEach(input=>input.oninput=calculate);
    calculate();
    window.renderPilotComparison($('#compare-pilot'));
    $('#firms').open=true;
    window.renderTraining($('#training'));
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
  function compare(){
    openDialog('Compare outcomes','Oak Market / Alternate runs',
      '<p>This shortcut starts a new simulation with a sample manager approval. Pick a scenario to run the final check.</p><div class="runs">'+Object.entries(routes).map(([key,[title,,end,desc]])=>
        `<button data-run="${key}"><span><strong>${title} ${icon('arrow')} ${end}</strong><small>${desc}</small></span>${icon('up')}</button>`).join('')+
      '</div><p class="fine">A new run replaces this simulation and its history. No email leaves this browser.</p>');
  }
  function model(){
    openDialog('How the AI works','Local model',`
      <h3>Read the text</h3><p>A Naive Bayes classifier learns from 12 fictional samples. It uses the words inside a file to identify a statement, ledger export or checklist. It ignores the filename.</p>
      <h3>Check the evidence</h3><p>Rules check issuer, account, dates and page count. They compare printed page numbers when the sample includes them. A checklist or transaction export cannot replace a statement. Each firm uses its own records.</p>
      <h3>Keep a person in control</h3><p>The request uses a fixed template. A manager reviews the draft. New evidence invalidates that approval, even when the new document is incomplete.</p>
      <p class="fine">The browser uses synthetic text extracts. Portal events and approvals are simulated. There is no live integration or email service.</p>
      <a class="primary" href="#lab" data-dismiss>Try a file ${icon('arrow')}</a>`);
  }
  let sample;
  let settings = {month:'Nov',pages:3,bankIssued:true,match:true};
  function lab(){
    const fields=[
      ['month','Statement period',[['Nov','November'],['Oct','October'],['Sep','September']]],
      ['pages','Pages in the file',[[3,'3 of 3'],[2,'2 of 3'],[1,'1 of 3'],['duplicate','1, 2, 2']]],
      ['match','Account ending',[[true,'Matches 4821'],[false,'Different account']]],
      ['bankIssued','Source',[[true,'Bank issued'],[false,'Unverified issuer']]]
    ];
    $('#sandbox').innerHTML=`<div class="workspace">
      <section class="controls"><div class="task-header"><strong>Change the evidence</strong>
      <button data-action="labreset" class="replay">${icon('replay')} Reset</button></div>
      <div class="fields">${fields.map(([key,name,opts])=>`<fieldset><legend>${name}</legend><div>
        ${opts.map(([val,txt])=>'<button data-field="'+key+'" data-value="'+val+'">'+txt+'</button>').join('')}</div></fieldset>`).join('')}
      <p class="fine">Try 1, 2, 2. The file claims three pages but repeats one. Your review desk stays unchanged.</p></div></section>
      <section class="labresult evidence" aria-label="Review result" aria-live="polite"></section></div>`;
    testFile();
  }
  function testFile(){
    document.querySelectorAll('[data-field]').forEach(el=>el.setAttribute('aria-pressed',String(settings[el.dataset.field])===el.dataset.value));
    const d=sample=engine.test(settings.pages==='duplicate'?{...settings,pages:3,pageNumbers:[1,2,2]}:settings);
    const labels={skip:'Skip reminder',draft:'Prepare a draft',hold:'Hold for review'};
    const fields={account:'Account',period:'Period',pages:'Pages',issuer:'Issuer'};
    $('.labresult').innerHTML=`<div class="proof-title"><div>${icon('file')} Model label<span> / ${esc(d.label)}</span></div></div>
      <div class="lab-pad"><h2>${labels[d.decision]}</h2><p>${esc(d.reason)}</p>
      <div class="tests">${Object.entries(fields).map(([k,label])=>'<span class="'+d.fields[k]+'">'+icon(d.fields[k]==='pass'?'done':d.fields[k]==='fail'?'close':'lock')+label+'<span class="sr"> '+d.fields[k]+'</span></span>').join('')}</div>
      <pre>${esc(d.body)}</pre>
      <button data-action="packet" class="packetLink">${icon('copy')} Test this case with another AI tool ${icon('arrow')}</button></div>`;
  }
  function openPacket(){
    const d=sample;
    const input={firm:d.firm,client:d.client,reviewer:'Manager',accountEnding:'4821',target:'November 1-30, 2026',
      priorDraft:null,documents:[{id:d.id,source:d.source,name:d.name,body:d.body,version:d.version,
        ...(d.redacted?{withheldReason:'Account mismatch'}:{})}]};
    const packet=window.ReviewGuide+'\nReview this synthetic packet now.\n'+JSON.stringify(input,null,2);
    openDialog('Independent AI review','Reviewer exercise',`
      <p>Use these instructions and this sample in a fresh chat with a firm-approved tool. The packet leaves out the answer. No client files or API keys are needed.</p>
      <textarea id="packet" readonly spellcheck="false" aria-label="Instructions and fictional record">${esc(packet)}</textarea>
      <button class="primary" data-action="copyPacket">${icon('copy')} Copy instructions and case</button>
      <p class="fine">Compare the recommendation, source ID and reason with the test result. A person resolves disagreements. Copying does not transmit the packet to another tool.</p>`);
  }
  function workflowKey(){
    const key=location.hash.split('/')[1];
    return Object.hasOwn(flow.paths,key)?key:'valid';
  }
  async function copyCase(button){
    const key=workflowKey();
    const url=demoURL+'#workflow'+(key==='valid'?'':'/'+key);
    try{
      await navigator.clipboard.writeText(url);
      button.textContent='Link copied';
      $('#announce').textContent='Copied link to '+flow.paths[key][0];
      setTimeout(()=>{button.innerHTML=icon('copy')+' Copy case link';},1800);
    }catch{
      openDialog('Copy the case link','Public demo','<p>This link opens the selected example. No review history is shared.</p><input class="caseURL" readonly aria-label="Case URL" value="'+esc(url)+'">');
      $('.caseURL').select();
    }
  }
  function route(){
    const previous=page;
    page=(!location.hash || location.hash.split('/')[0]==='#workflow')?'workflow':({'#lab':'lab','#pilot':'pilot','#cedar':'cedar'})[location.hash]||'review';
    const overview=page==='workflow';
    $('#overview').hidden=!overview;
    $('#hero').hidden=overview;
    document.body.dataset.page=page;
    document.querySelector('[data-action="history"]').hidden=!['cedar','review'].includes(page);
    if(drawer.open)drawer.close();
    $('#queue').hidden=!['review','cedar'].includes(page);
    $('#plan').hidden=page!=='pilot';
    $('#sandbox').hidden=page!=='lab';
    document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+(page==='cedar'?'review':page)?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    if(overview){
      const key=workflowKey();
      flow.render($('#overview'),key,{esc,icon,logo});
      if(previous==='workflow'){
        const focused=$('[data-pick="'+key+'"]');
        focused.focus({preventScroll:true});
        $('#announce').textContent=flow.summary(key).next.join('. ');
        return;
      }
    }else if(page==='pilot'){hero();if(!$('#plan').children.length)plan();}
    else if(page==='lab'){hero();lab();}
    else render();
    window.scrollTo(0,0);
  }
  function advance(act){
    if(act==='replay'){
      if(page==='cedar'){
        selected='C2';
        render();
        $('.files [data-select="C2"]')?.focus();
        return;
      }
      engine.reset();state=engine.scan();selected='H1';suggested=null;
      if(page!=='review'){location.hash='review';return;}
    }else if(act==='approve')state=engine.approve();
    else if(act==='resume')state=engine.resume();
    else if(act.startsWith('pause-'))state=engine.pause(act.slice(6));
    else if(act==='recheck'||act==='retry')state=engine.recheck();
    else if(act==='correct'){state=engine.correct();selected='H3';}
    else {suggested=null;state=engine.arrive(act);selected=byId('H3')?'H3':'H1';}
    render();
    if(act==='retry')return history();
    $('#announce').textContent=state.time+' '+$('.decision h2').textContent;
    if(act==='replay'){window.scrollTo(0,0);$('#main').focus({preventScroll:true});return;}
    $('#primary')?.focus({preventScroll:true});
    if($('#primary')?.getBoundingClientRect().bottom>innerHeight-10||$('.decision').getBoundingClientRect().top<0)
      $('.decision').scrollIntoView({block:'start'});
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.skip')){e.preventDefault();$('#main').focus();return;}
    if(e.target.closest('[data-dismiss]')){
      drawer.close();
      if(page==='lab'){
        e.preventDefault();
        const first = $('#sandbox [data-field]');
        first?.focus({preventScroll:true});
        first?.scrollIntoView({block:'center'});
      }
      return;
    }
    const b=e.target.closest('button,a[data-action]');
    if(b?.tagName==='A')e.preventDefault();
    if(!b)return;
    const {action:act,doc,version,select,field,value,run}=b.dataset;
    if(doc){
      if(!drawer.open)fromTimeline=false;
      else if(b.closest('.timeline'))fromTimeline=true;
      return evidence((version&&engine.inspectVersion(doc,Number(version)))||engine.inspectVersion(doc,byId(doc).version)||byId(doc));
    }
    if(select){
      selected=select;$('.evidence').innerHTML=inspector();
      $('.evidence [data-select="'+select+'"]').focus({preventScroll:true});return;
    }
    if(act==='packet')return openPacket();
    if(act==='copyPacket'){
      const area=$('#packet');
      Promise.resolve().then(()=>navigator.clipboard.writeText(area.value)).then(()=>{b.textContent='Copied to clipboard';},()=>{
        area.focus();area.select();b.textContent='Text selected · Use your device’s Copy command';
      });
      return;
    }
    if(act==='replay'&&(state.stage!=='review'||state.audit.length>3)){
      return openDialog('Replay this review?','Review desk',
        '<p>Replay clears the current sample history and starts over with the original files.</p><div class="runs"><button data-action="confirmReplay">Clear and replay '+icon('replay')+'</button><button data-action="close">Keep my review</button></div>');
    }
    if(act==='confirmReplay'){drawer.close();advance('replay');return;}
    if(act==='copycase')return copyCase(b);
    if(act==='trycase'||act==='restartcase'){
      const key=b.dataset.choice;
      if(!Object.hasOwn(flow.paths,key))return;
      if(act==='trycase'&&(state.stage!=='review'||state.audit.length>3)){
        openDialog('Start a new case?','Review desk','<p>This replaces your current simulation and its history. You’ll approve the draft yourself.</p><div class="runs"><button data-action="restartcase" data-choice="'+key+'">Start new review '+icon('arrow')+'</button><button data-action="close">Keep my current case</button></div>');
        return;
      }
      if(drawer.open)drawer.close();
      engine.reset();state=engine.scan();selected='H1';suggested=key;location.hash='review';return;
    }
    if(act==='pauseOptions'){
      return openDialog('Put the request on hold','Manager decision','<p>Choose a reason for the review history. This pauses the request and revokes any active approval.</p><div class="runs">'+
        Object.entries(window.CloseEngine.holdReasons).map(([id,why])=>'<button data-pause="'+id+'"><span>'+esc(why)+'</span>'+icon('arrow')+'</button>').join('')+'</div>');
    }
    if(b.dataset.pause){drawer.close();advance('pause-'+b.dataset.pause);return;}
    if(run){
      suggested=null;
      drawer.close();engine.reset();engine.scan();engine.approve();state=engine.arrive(run);selected=run==='none'?'H1':'H3';
      if(page!=='review')location.hash='review';
      else {render();$('#primary')?.focus();}
      return;
    }
    if(field){
      settings[field]=field==='month'?value:field==='pages'?(value==='duplicate'?value:Number(value)):value==='true';
      testFile();return;
    }
    if(act==='labreset'){settings={month:'Nov',pages:3,bankIssued:true,match:true};testFile();}
    if(act==='close')drawer.close();
    if(act==='history')history();
    if(act==='policy')policy();
    if(act==='model')model();
    if(act==='defaults'){
      for(const [key,,initial] of sliders)$('#'+key).value=initial;
      calculate();
      $('[data-action="defaults"]').focus({preventScroll:true});
    }
    if(act==='compare')compare();
    if(['approve','resume','recheck','replay','correct','retry',...Object.keys(routes)].includes(act))advance(act);
  });
  drawer.addEventListener('click',e=>{
    const r=drawer.getBoundingClientRect();
    if(e.target===drawer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))drawer.close();
  });
  window.addEventListener('hashchange',route);
  route();
})();
