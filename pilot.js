// A local exercise separate from the adjustable pooled forecast.
// Run "node pilot.js baseline" for the same decision without a browser.
(function(root) {
  'use strict';
  const cases = Object.freeze(['baseline','improved','quality','incident']);
  const skips = Object.freeze([
    'A second form asked for the same client ID.',
    'Staff had to retype the period from the checklist.',
    'Two screens required the same account suffix.',
    'Staff had to copy a review note into a second queue.',
    'The manager was out. No one knew who covered.'
  ]);
  const finding = 'Harbor fell 15 reviews short of the target. Staff traced five of 40 skipped reviews. Four required double entry. One had no clear backup reviewer.';
  const change = 'Have Harbor’s lead map checklist fields into the existing queue and name a backup. Keep manager approval in place.';
  const assumptions = 'Assume 10 minutes manually or 4 with assistance and rework. Value time at $60/hour, less $150 per firm per month. Setup excluded.';
  const thresholds = 'Each firm needs at least 75% adoption, 98% reviewer agreement and positive capacity value after cost. A critical incident stops both pilots.';

  function assess(row) {
    const {name,eligible,used,agreed,incident,minutesSaved,rate,cost} = row;
    if (typeof name !== 'string' || !name.trim() || typeof incident !== 'boolean' ||
        ![eligible,used,agreed,minutesSaved,rate,cost].every(Number.isSafeInteger) ||
        eligible < 1 || eligible > 1e6 || used < 0 || used > eligible || agreed < 0 || agreed > used ||
        Math.abs(minutesSaved)>1440 || rate<0 || rate>10000 || cost<0 || cost>1e9) {
      throw new Error('Check the review counts, incident flag and cost inputs.');
    }
    const adoption = used / eligible, quality = used ? agreed / used : null;
    const minutes = used * minutesSaved;
    const net = (minutes * rate - cost * 60) / 60;
    const flags = [];
    if (4 * used < 3 * eligible) flags.push('adoption');
    if (!used || 100 * agreed < 98 * used) flags.push('quality');
    if (net <= 0) flags.push('capacity');
    return {...row,adoption,quality,minutes,net,flags,
      decision:incident ? 'Stop' : flags.length ? 'Hold' : 'Ready for review'};
  }

  function compare(choice='baseline') {
    if (!cases.includes(choice)) throw new Error('Select baseline, improved, quality or incident.');
    const base = {eligible:100, minutesSaved:6, rate:60, cost:150, incident:false};
    const cedar = assess({...base, name:'Cedar', used:90, agreed:89});
    const harbor = assess({...base, name:'Harbor', used:choice==='baseline'?60:80,
      agreed:choice==='baseline'?59:choice==='quality'?77:79, incident:choice==='incident'});
    if(harbor.incident || cedar.incident) {
      cedar.decision = harbor.decision = 'Stop';
    }
    const used = cedar.used + harbor.used;
    const eligible = cedar.eligible + harbor.eligible;
    const pooled = {adoption:used/eligible, quality:(cedar.agreed+harbor.agreed)/used,
      minutes:cedar.minutes+harbor.minutes, net:cedar.net+harbor.net};
    const decision = harbor.incident || cedar.incident ? 'Pause the workflow across both firms.' :
      harbor.flags.includes('quality') ? 'Review the three disagreements at Harbor.' :
      harbor.flags.length ? 'Hold expansion at Harbor.' :
      cedar.flags.length ? 'Hold expansion at Cedar.' :
      'Bring both firms to partner review.';
    const action = {
      baseline:change,
      improved:'Have each partner check a fresh sample and sign off before expanding.',
      quality:'Hold expansion. Compare each disputed decision with the original statement. Correct the rule or handoff and retest on fresh cases.',
      incident:'Stop assisted reviews. Preserve the evidence, alert both owners and return to the manual checklist. Test isolation before restarting.'
    }[choice];
    return {choice,cedar,harbor,pooled,decision,action};
  }

  const pct = x => (x*100).toFixed(1).replace(/\.0$/,'')+'%';
  const price = x => '$'+x.toLocaleString('en-US');
  const hours = f => f.minutes/60+' h';
  const scenarios = {
    baseline:'Uneven adoption', improved:'After queue change',
    quality:'Review errors', incident:'Privacy incident'
  };
  const reasons = {
    baseline:finding,
    improved:'One queue removes double entry. Assume 20 more assisted reviews next month. Five cases can’t predict that gain.',
    quality:'Harbor reaches 80% adoption, but only 77 of 80 decisions match the reviewer. The target requires at least 79 matches.',
    incident:'A document crossed firm boundaries. One critical incident overrides adoption, quality and financial results.'
  };
  function delta(harbor) {
    const before=compare().harbor;
    return [
      ['Adoption',pct(before.adoption),pct(harbor.adoption)],
      ['Agreement',before.agreed+'/'+before.used,harbor.agreed+'/'+harbor.used],
      ['Time freed',hours(before),hours(harbor)],
      ['Value after cost',price(before.net),price(harbor.net)]
    ];
  }
  function report(r) {
    const lines=['Close Review  /  Two-firm example  /  Fictional data', 'Scenario: '+r.choice+' — '+scenarios[r.choice],
      ...[r.cedar,r.harbor].map(f=>f.name+' | '+f.decision+' | Adoption '+f.used+'/'+f.eligible+
         ' | Agreement '+f.agreed+'/'+f.used+' | Time freed '+hours(f)+' | Capacity after cost '+price(f.net)+
         ' | Critical incidents '+Number(f.incident)),
      'Pooled adoption '+pct(r.pooled.adoption)+'. Net capacity value '+price(r.pooled.net)+'.',
      '', r.decision, reasons[r.choice]];
    if (r.choice==='baseline') lines.push(...skips.map((note,i)=>(i+1)+'. '+note));
    if (r.choice==='improved') lines.push(finding,change,'Harbor | Before | Simulated',...delta(r.harbor).map(row=>row.join(' | ')));
    return [...lines,r.action,'',thresholds,assumptions,
      'This example is separate from the adjustable projection. No client records or realized savings.'].join('\n');
  }
  if(typeof module!=='undefined' && module.exports) {
    module.exports={compare,assess,cases,report};
    if(require.main===module) console.log(JSON.stringify(compare(process.argv[2]),null,2));
    return;
  }

  function firm(f) {
    const status = f.decision==='Stop' ? 'stop' : f.flags.length ? 'warn' : 'pass';
    return `<article data-hold="${f.flags.join(' ')}">
      <h3>${f.name} <span class="${status}">${f.decision}</span></h3>
      <div class="usage"><span class="sr">Adoption</span><strong>${pct(f.adoption)}</strong> <span>${f.used} / ${f.eligible} assisted</span></div>
      <div class="meter" aria-hidden="true"><i style="width:${pct(f.adoption)}"></i></div>
      <div class="agreement"><span>Agreement</span><strong>${f.agreed} / ${f.used} · ${pct(f.quality)}</strong></div>
      <div><span>Time freed</span><strong>${hours(f)}</strong></div>
      <div><span>Value after cost</span><strong>${price(f.net)}</strong></div>
      <div><span>Critical incidents</span><strong>${Number(f.incident)}</strong></div>
    </article>`;
  }
  function verdict({choice,decision,action,harbor}) {
    const baseline=choice==='baseline';
    const followup = {
      baseline:['improved','Test one queue'], improved:['quality','Test review errors'],
      quality:['incident','Test a privacy incident'], incident:['baseline','Back to baseline']
    }[choice];
    return `<div class="verdict" data-case="${choice}">
      <div class="kicker">${choice==='improved'?'Simulated next month':'Expansion decision'}</div>
      <h2 tabindex="-1">${decision}</h2>
      <p>${reasons[choice]}</p>
      ${choice==='improved'?`<table>
        <thead><tr><th scope="col">Harbor</th><th scope="col">Before</th><th scope="col">Simulated</th></tr></thead>
        <tbody>${delta(harbor).map(([label,a,b])=>`<tr><th scope="row">${label}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody>
      </table>`:''}
      <p>${action}</p>
      <div class="pilotActions">
        ${baseline?'<button type="button" aria-expanded="false" aria-controls="skipNotes">See all five skips</button>':''}
        <button type="button" data-next="${followup[0]}">${followup[1]} <span aria-hidden="true">→</span></button>
      </div>
      ${baseline?`<ol hidden id="skipNotes">${skips.map(note=>`<li>${note}</li>`).join('')}</ol>`:''}
    </div>`;
  }
  root.renderPilotComparison = function(host) {
    if (!host) return;
    host.innerHTML = `<details class="firms" id="firms">
      <summary>Compare firms <span>Should the pilot expand?</span></summary>
      <div class="firmBody">
       <div class="pilotTools">
        <div class="scenarios" role="group" aria-label="Example month">
         ${cases.map(id=>`<button type="button" data-month="${id}" aria-pressed="false">${scenarios[id]}</button>`).join('')}
        </div>
        <button type="button" class="brief">Download decision (.txt)</button>
       </div>
       <div class="firmFindings"></div>
       <div class="sr" role="status"></div>
       <p class="pilotNote"><b>Fictional month, separate from the calculator.</b> ${assumptions}</p>
      </div></details>`;
    let active;
    function load(id,focus=false) {
      active=compare(id);
      host.querySelectorAll('[data-month]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.month===id)));
      const {cedar,harbor,pooled,decision}=active;
      host.querySelector('.firmFindings').innerHTML=`
       <div class="firmMetrics">
        <p class="pooled"><span>Combined adoption <b>${pct(pooled.adoption)}</b></span><span>Agreement <b>${pct(pooled.quality)}</b></span><span>After cost <b>${price(pooled.net)}</b></span></p>
        <div class="twin">${firm(cedar)}${firm(harbor)}</div>
        <p class="targets">${thresholds}</p>
       </div>
       ${verdict(active)}`;
      host.querySelector('[data-next]').onclick=e=>load(e.currentTarget.dataset.next,true);
      const toggle=host.querySelector('[aria-controls="skipNotes"]');
      if (toggle) toggle.onclick=()=>{
        const notes=host.querySelector('#skipNotes');
        notes.hidden=!notes.hidden;
        toggle.setAttribute('aria-expanded',String(!notes.hidden));
        toggle.textContent=notes.hidden?'See all five skips':'Hide skips';
        if (!notes.hidden && notes.getBoundingClientRect().bottom>window.innerHeight)
          notes.scrollIntoView({block:'nearest'});
      };
      host.querySelector('[role="status"]').textContent=focus?'':decision+' '+reasons[id];
      if (focus) {
        const heading=host.querySelector('.verdict h2');
        heading.focus({preventScroll:true});
        const panel=heading.parentElement;
        if(panel.getBoundingClientRect().top<0 || panel.getBoundingClientRect().bottom>window.innerHeight)
          panel.scrollIntoView({block:'start'});
      }
    }
    host.querySelectorAll('[data-month]').forEach(b=>b.onclick=()=>load(b.dataset.month));
    host.querySelector('.brief').onclick=()=>{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([report(active)],{type:'text/plain;charset=utf-8'}));
      a.download='Close-Review-'+active.choice+'.txt';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    };
    load('baseline');
  };
})(typeof window==='undefined'?globalThis:window);
