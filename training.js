// Three fictional decisions for a backup reviewer. The exercise never touches the queue.
(() => {
  'use strict';
  const cases = [
    {
      firm: 'Harbor',
      question: 'Can the approved reminder go out?',
      evidence: 'Oak Market uploads a November statement after approval. The file says “3 of 3” but the pages are numbered 1, 2, 2.',
      choices: [
        'Accept all three pages and close the request.',
        'Retire the approval and hold for a manager.',
        'Send the approved reminder for the missing page.'
      ],
      answer: 1,
      why: 'Page 2 appears twice and page 3 is missing. The upload voids the old approval. A manager must verify a complete replacement before the request can close.'
    },
    {
      firm: 'Harbor',
      question: 'Which records can you use?',
      evidence: 'Oak Market at Harbor and Aster Studio at Cedar both have accounts ending in 4821. You’re checking Oak Market’s November statement.',
      choices: [
        'Check only Oak Market’s records at Harbor.',
        'Compare both clients’ statements to confirm the match.',
        'Use the newest November statement ending in 4821.'
      ],
      answer: 0,
      why: 'The last four digits cannot establish ownership. Limit access to the authorized firm and client before searching. If a file crosses firms, pause both pilots and notify the owners.'
    },
    {
      firm: 'Cedar',
      question: 'What should the bookkeeper do?',
      evidence: 'Aster Studio’s checklist still says “Outstanding.” Cedar’s portal has the verified bank statement for the right account, covering November 1–30 with all four pages.',
      choices: [
        'Request another copy to clear the checklist.',
        'Mark the account reconciled.',
        'Update the checklist and start reconciliation.'
      ],
      answer: 2,
      why: 'The verified statement settles the document request, so skip the reminder. The bookkeeper still needs to compare the statement with the ledger.'
    }
  ];

  window.renderTraining = function renderTraining(host) {
    if (!host) return;
    host.innerHTML = `<details class="reviewer-training">
      <summary>Train a backup reviewer <span>3 fictional cases</span></summary>
      <div class="training-body"></div>
    </details>`;
    const card = host.querySelector('details');
    const body = card.querySelector('.training-body');
    let pending, firstTry, answered;

    function reveal() {
      if (card.getBoundingClientRect().bottom > window.innerHeight) {
        card.scrollIntoView({block: 'start'});
      }
    }
    function focusChange(node) {
      node.focus({preventScroll: true});
      reveal();
    }
    function start() {
      pending = cases.slice();
      firstTry = 0;
      answered = 0;
      showCase();
    }
    function showCase() {
      if (!pending.length) return finish();
      const item = pending[0];
      const retry = answered >= cases.length;
      const progress = retry ? 'Retry · ' + pending.length + ' left' : 'Case ' + (answered + 1) + ' of ' + cases.length;
      body.innerHTML = `<div tabindex="-1" class="training-prompt">
        <div class="kicker">${progress} · ${item.firm}</div>
        <h3>${item.question}</h3><p>${item.evidence}</p>
      </div>
      <div class="training-answers" role="group" aria-label="Choose a response">
        ${item.choices.map(choice => `<button type="button">${choice}</button>`).join('')}
      </div>`;
      if (card.open) focusChange(body.firstElementChild);
      const answers = body.querySelector('.training-answers');
      answers.querySelectorAll('button').forEach((button, index) => {
        button.onclick = () => {
          const correct = index === item.answer;
          pending.shift();
          if (!correct) pending.push(item);
          if (correct && !retry) firstTry++;
          answered++;
          const next = !pending.length ? 'See your results' : answered < cases.length ? 'Next case' :
            pending.length === 1 ? 'Retry missed case' : 'Retry missed cases';
          answers.outerHTML = `<div class="training-feedback ${correct ? 'right' : 'miss'}">
            <div tabindex="-1">
              <strong>${correct ? 'Correct.' : 'Review this one again.'} ${item.choices[item.answer]}</strong>
              <p>${item.why}</p>
            </div>
            <button type="button" class="primary">${next} <span aria-hidden="true">→</span></button>
          </div>`;
          body.querySelector('button').onclick = showCase;
          focusChange(body.querySelector('.training-feedback > div'));
        };
      });
    }
    function finish() {
      body.innerHTML = `<div tabindex="-1" class="training-prompt">
        <div class="kicker">Reviewer practice complete</div>
        <h3>You got ${firstTry} of ${cases.length} right on your first try.</h3>
        <p>${firstTry === cases.length ? 'You handled all three cases without a retry.' : 'You corrected every missed case on review. Retries do not change your score.'}</p>
      </div>
      <div class="training-feedback right">
        <strong>Before the next close</strong>
        <p>Ask the backup to show how to stop a reminder and explain who to notify if a file crosses firms.</p>
        <button type="button" class="primary">Practice again</button>
      </div>`;
      body.querySelector('button').onclick = start;
      focusChange(body.firstElementChild);
    }
    card.ontoggle = () => { if (card.open) reveal(); };
    start();
  };
})();
