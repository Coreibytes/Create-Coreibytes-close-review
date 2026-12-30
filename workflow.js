/* A read-only overview. Every branch runs the same policy as the desk in
   a separate instance, so exploring a case never resets a manager's work. */
(function(root){
  'use strict';
  const {create} = typeof module==='object' && module.exports ? require('./engine') : root.CloseEngine;
  const paths = Object.freeze({
    valid:['Complete file', 'All three November pages arrive.'],
    partial:['Missing page', 'Two of three pages arrive.'],
    duplicate:['Repeated page', 'The file says “3 of 3” but contains pages 1, 2, 2.'],
    mismatch:['Wrong account', 'The account on the upload does not match.'],
    none:['No upload', 'The client has not added a file.']
  });
  function summary(key) {
    if(!Object.hasOwn(paths,key)) throw new Error('Choose a sample portal event.');
    const desk=create(), initial=desk.scan(), approved=desk.approve();
    const before=desk.arrive(key), after=desk.recheck();
    const held=after.checks[1].status==='hold', stopped=after.stage==='resolved', sent=after.stage==='sent';
    const next = stopped ? ['Reminder canceled','The bookkeeper can reconcile the account.'] :
      sent ? ['One simulated request','The bookkeeper tracks the outstanding request. Retries cannot send it twice.'] :
      held ? ['Manager review required',key==='duplicate'?'Page 3 is missing. Obtain a new bank copy and recheck.':'Withhold the file. Verify its source before replacing it.'] :
      ['New approval required','The manager reviews a new draft asking for the full statement.'];
    return {key, initial, approved, before, after, next, stopped, held, sent};
  }
  function render(host,key,tools){
    const {icon,logo,esc}=tools;
    const {initial,approved,before,after,next,stopped,held,sent}=summary(key);
    const cedar=initial.checks[0], harbor=initial.checks[1];
    const tab = k => (k==='valid'?'#workflow':'#workflow/'+k);
    const clocks = t=>esc(t.replace(' AM',''));
    const link=(c,main,heading,copy,suffix)=>`<a class="flowCard" ${main?'data-action="trycase" data-choice="'+key+'"':''} href="#${main?'review':'cedar'}">
       <div class="flowName">${logo(!main)}<div><small>${esc(c.firm)} · CPA firm</small><strong>${esc(c.client)}</strong></div>${icon('arrow')}</div>
       <div><h2>${heading}</h2><p>${copy}</p></div>
       <div class="flowFlag ${main?'pending':''}">${icon(main?'clock':'done')}${suffix}</div></a>`;
    host.innerHTML=`<div class="overview">
       <div class="flowTitle"><div><p class="eyebrow">November close &nbsp; / &nbsp; Two CPA firms</p>
         <h1>Who still owes a bank statement?</h1></div>
         <button class="flowCopy" data-action="copycase">${icon('copy')} Copy case link</button></div>
       <ol class="sourcePath" aria-label="Shared review process">
         <li>${icon('file')}Checklist, portal &amp; ledger</li>
         <li>${icon('arrow')}AI labels the files</li>
         <li>${icon('arrow')}Rules check account, dates and pages</li>
         <li>${icon('arrow')}People decide what goes out</li>
       </ol>
       <div class="flowPair">
       ${link(cedar,false,'All four pages are on file','The checklist says “missing.” The portal has the complete November statement.','Bookkeeper updates the checklist')}
       ${link(harbor,true,'The file covers October','November.pdf has the wrong month. A transaction list cannot replace the statement.',clocks(approved.time)+' · Manager approves a draft reminder')}
       </div>
       <section class="simFlow" aria-label="Try a different outcome">
          <div class="flowLead"><span>Harbor &nbsp; / &nbsp; Oak Market</span><span>Fictional records · No messages sent</span></div>
          <h2>What changes before the email goes out?</h2>
          <div class="flowPicks" role="group" aria-label="Change the upload">
           ${Object.entries(paths).map(([id,[title]])=>`<a href="${tab(id)}" data-pick="${id}" ${key===id?'aria-current="true"':''}>${title}</a>`).join('')}
          </div>
          <div class="flowTrace" aria-live="polite">
           <div><small>${clocks(before.time)} · Client portal</small><p>${paths[key][1]}</p></div>
           <div><small>${clocks(after.time)} · Final check</small><p>${sent?'The draft and approval still match.':held?'The old approval expires. The email is blocked.':stopped?'The statement matches. The old approval expires.':'The old approval expires. The client still owes a complete copy.'}</p></div>
           <div class="flowResult ${held||(!sent&&!stopped)?'warn':''}"><small>${icon(stopped?'done':sent?'mail':'shield')}${next[0]}</small><p>${next[1]}</p></div>
          </div>
       </section>
       <div class="flowActions">
        <button data-action="trycase" data-choice="${key}" class="primary">Try this case as manager ${icon('arrow')}</button>
        <a href="#pilot" class="flowPilot">${icon('chart')} Explore the two-firm pilot ${icon('arrow')}</a>
       </div>
      </div>`;
  }
  const api=Object.freeze({paths,summary,render});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.CloseWorkflow=api;
})(globalThis);
