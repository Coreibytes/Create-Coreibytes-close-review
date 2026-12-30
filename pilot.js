// A local exercise separate from the adjustable pooled forecast.
// Run "node pilot.js baseline" for the same decision without a browser.
(function(root) {
  'use strict';
  const cases = Object.freeze(['baseline','improved','quality','incident']);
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
    const decision = harbor.incident ? 'Pause the workflow across both firms.' :
      harbor.flags.includes('quality') ? 'Review the three disagreements at Harbor.' :
      harbor.flags.includes('adoption') ? 'Hold expansion at Harbor.' :
      'Bring both firms to partner review.';
    const action = {
      baseline:'Watch five skipped cases with Harbor staff. Find out what slows them down before investing in training.',
      improved:'Both firms meet the proposed targets. Have each partner check a fresh sample before expanding.',
      quality:'Staff use it more, but only 77 of 80 decisions match the reviewer. Check the source records and retest.',
      incident:'A document crossed firm boundaries. Preserve the evidence, alert the owners and return to manual review.'
    }[choice];
    return {choice,cedar,harbor,pooled,decision,action};
  }
  if(typeof module!=='undefined' && module.exports) {
    module.exports={compare,assess,cases};
    if(require.main===module) console.log(JSON.stringify(compare(process.argv[2]),null,2));
    return;
  }
  const pct = x => (x*100).toFixed(1).replace(/\.0$/,'')+'%';
  const price = x => '$'+x.toLocaleString('en-US');
  function report(r) {
    return ['Close Review  /  Two-firm example  /  Fictional data', 'Scenario: '+r.choice,
      ...[r.cedar,r.harbor].map(f=>f.name+' | '+f.decision+' | Adoption '+f.used+'/'+f.eligible+
         ' | Agreement '+f.agreed+'/'+f.used+' | Capacity after cost '+price(f.net)),
      'Pooled adoption '+pct(r.pooled.adoption)+'. Net capacity value '+price(r.pooled.net)+'.',
      r.decision, r.action, 'Assumptions per firm: 100 eligible reviews, 6 minutes saved per assisted review, $60/hour, $150 monthly cost.',
      'Thresholds: 75% adoption, 98% reviewer agreement, positive capacity value and no critical incident.',
      'This example is separate from the adjustable projection. No client records or realized savings.'].join('\n');
  }
  root.renderPilotComparison = function(host) {
    if (!host) return;
    host.innerHTML = `<details class="firms" id="firms">
      <summary>Compare firms <span>Can one average hide a problem?</span></summary>
      <div class="firmBody">
       <p>Try four fictional months. These numbers stay separate from the calculator.</p>
       <div class="scenarios" role="group" aria-label="Example month">
        ${cases.map((id,i)=>`<button type="button" data-month="${id}" aria-pressed="false">${['Uneven adoption','After coaching','Review errors','Privacy incident'][i]}</button>`).join('')}
       </div>
       <div class="firmFindings" aria-live="polite" aria-atomic="true"></div>
       <p>Targets for each firm are 75% adoption, 98% agreement and positive capacity value. A critical incident stops both pilots.</p>
       <p>Each firm has 100 eligible reviews. Assume 6 minutes saved per assisted review at $60 an hour, less $150 monthly cost per firm.</p>
       <button type="button" class="brief">Download decision (.txt)</button>
      </div></details>`;
    let active;
    function load(id) {
      active=compare(id);
      host.querySelectorAll('[data-month]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.month===id)));
      const {cedar,harbor,pooled,decision,action}=active;
      host.querySelector('.firmFindings').innerHTML=`
       <p class="pooled">Combined adoption <b>${pct(pooled.adoption)}</b> · Agreement <b>${pct(pooled.quality)}</b> · Net capacity value <b>${price(pooled.net)}</b></p>
       <div class="twin">${[cedar,harbor].map(f=>`<article>
        <h3>${f.name} <span class="${f.decision==='Stop'?'stop':f.flags.length?'warn':'pass'}">${f.decision}</span></h3>
        <div><span>Adoption</span><strong>${f.used} / ${f.eligible} · ${pct(f.adoption)}</strong></div>
        <div><span>Agreement</span><strong>${f.agreed} / ${f.used} · ${pct(f.quality)}</strong></div>
        <div><span>Net capacity value</span><strong>${price(f.net)}</strong></div>
       </article>`).join('')}</div>
       <div class="verdict"><strong>${decision}</strong> ${action}</div>`;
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
    const detail=host.querySelector('details');
    detail.ontoggle=()=>{ if(detail.open&&detail.getBoundingClientRect().bottom>window.innerHeight) detail.scrollIntoView({block:'start'}); };
  };
})(typeof window==='undefined'?globalThis:window);
