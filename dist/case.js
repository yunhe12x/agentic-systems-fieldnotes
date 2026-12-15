// Inspect independent outcomes of the same lost acknowledgement. All sends are simulated.
(() => {
  'use strict';
  const root = document.getElementById('case');
  const languages = document.querySelectorAll('#case [data-lang], #investigation [data-lang]');
  const choices = root.querySelectorAll('[data-answer]');
  const state = root.querySelector('#rc-state');
  const count = root.querySelector('#rc-count');
  const reason = root.querySelector('#rc-reason');
  const retry = root.querySelector('#rc-retry');
  const reset = root.querySelector('#rc-reset');
  const guard = root.querySelector('#rc-guard');
  const condition = root.querySelector('#rc-condition');
  const guardText = {
    'zh-CN': ['内容与权限未变', '原编号，但改了内容', '收回了操作权限'],
    en: ['Same intent and permission', 'Same ID, changed payload', 'Permission revoked'],
  };

  const outcomes = {
    timeout: {
      status: 'Unknown',
      zh: reason.querySelector('[lang="zh-CN"]').textContent,
      en: reason.querySelector('[lang="en"]').textContent,
    },
    Indeterminate: {
      status: 'Unknown',
      zh: '暂时查不到记录，可能是索引尚未更新。继续核对，暂停发送。',
      en: 'An empty lookup may reflect a stale index. Keep reconciling and pause sends.',
    },
    blocked: {
      status: 'Unknown',
      zh: '已拦截重发。账本返回 PendingReconciliation，发送次数仍为 1。请先核实原操作的结果。',
      en: 'Resend blocked. The ledger returned PendingReconciliation. Verify the original operation before trying again.',
    },
    Confirmed: {
      status: 'Confirmed',
      zh: '服务方返回原工单回执。把回执关联到 op:1，继续后续流程，无需再发。',
      en: 'The provider found the original receipt. Attach it to op:1 and continue without sending again.',
    },
    DefinitelyAbsent: {
      status: 'Prepared',
      zh: '服务方确认没有创建工单，账本回到待发送状态。现在可以复核权限，用相同编号和内容重发。',
      en: 'The provider proved the first attempt had no effect. Recheck permission, then send the same payload under the same ID.',
    },
    changed: {
      status: 'Prepared',
      zh: '同一编号绑定了原始内容。prepare 返回 IntentConflict，原意图仍待发送。新内容需要另行登记与审核。',
      en: 'The ID already binds the original payload. prepare returns IntentConflict. Review the new intent separately.',
    },
    revoked: {
      status: 'Prepared',
      zh: 'mark_sent 复核当前权限，返回 Unauthorized。服务方确认未执行，不会恢复已被收回的权限。',
      en: 'mark_sent checks the current capability and returns Unauthorized. Proof of non-execution cannot restore permission.',
    },
    resent: {
      status: 'Sent',
      zh: '模拟权限检查通过，op:1 已第二次发送。仍需等到回执才能确认工单已创建。',
      en: 'The simulated permission check passed. Attempt two is in flight. A receipt is still needed to confirm creation.',
    },
  };

  function showLanguage(lang) {
    root.lang = lang;
    const investigation = document.getElementById('investigation');
    if (investigation) investigation.lang = lang;
    Array.from(condition.options).forEach((option, i) => { option.textContent = guardText[lang][i]; });
    languages.forEach(button => button.setAttribute('aria-pressed', button.dataset.lang === lang));
  }
  languages.forEach(button => button.addEventListener('click', () => showLanguage(button.dataset.lang)));
  // Portfolio deep links open in Chinese. Direct English readers retain the English guide.
  const portfolioLink = ['#case', '#case-proof', '#investigation'].includes(location.hash) || location.hash.startsWith('#diagnose-');
  showLanguage(portfolioLink || navigator.language.startsWith('zh') ? 'zh-CN' : 'en');

  function render(key) {
    const result = outcomes[key];
    guard.hidden = result.status !== 'Prepared';
    state.textContent = result.status;
    count.textContent = key === 'resent' ? '2' : '1';
    reason.querySelector('[lang="zh-CN"]').textContent = result.zh;
    reason.querySelector('[lang="en"]').textContent = result.en;
    retry.disabled = result.status === 'Confirmed' || result.status === 'Sent';
    root.querySelector('.rc-lab').dataset.status = result.status;
  }
  function branch(selected) {
    choices.forEach(button => button.setAttribute('aria-pressed', button === selected));
    condition.value = 'same';
    render(selected ? selected.dataset.answer : 'timeout');
  }
  choices.forEach(button => button.addEventListener('click', () => branch(button)));
  reset.addEventListener('click', () => branch(null));
  condition.addEventListener('change', () => render('DefinitelyAbsent'));
  retry.addEventListener('click', () => {
    if (state.textContent === 'Prepared') render(condition.value === 'same' ? 'resent' : condition.value);
    else render('blocked');
  });
  branch(null);
  document.querySelectorAll('#case [hidden]:not(#rc-guard), #investigation .rc-lang[hidden]').forEach(item => item.hidden = false);
})();
