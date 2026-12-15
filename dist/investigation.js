// The investigation is a reading path through the existing, local labs.
// A link to a specific probe presets only the controls needed to repeat it.
(() => {
  const section = document.getElementById('investigation');
  if (!section) return;
  const links = [...section.querySelectorAll('nav a')];
  const findings = [...section.querySelectorAll('[data-finding]')];

  function choose(id) {
    links.forEach(link => {
      if (link.hash === '#diagnose-' + id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
    findings.forEach(panel => { panel.hidden = panel.dataset.finding !== id; });
  }

  function set(selector, value, type = 'change') {
    const control = document.querySelector(selector);
    if (control.type === 'checkbox') control.checked = value;
    else control.value = value;
    control.dispatchEvent(new Event(type, { bubbles: true }));
  }
  const probes = {
    'probe-owner'() {
      document.querySelector('[data-control="auth"]').click();
      for (const [key, value] of Object.entries({ origin: 'same', credential: 'valid', browser: 'present', resource: 'foreign' })) {
        set('[data-ctrl="' + key + '"]', value, 'input');
      }
    },
    'probe-deployment'() {
      set('#ws-software-target', 'kubernetes');
      set('#ws-model-target', 'endpoint');
    },
    'probe-evidence'() {
      set('#journey-scenario', 'weak');
    },
    'probe-storage'() {
      document.querySelector('[data-ws-route="export"]').click();
      set('#ws-event', 'restart');
    },
    'probe-message'() {
      set('#proto-actual-failure', true);
    },
    'probe-effects'() {
      set('#backend-scenario', 'effects');
      document.querySelector('[data-backend-route="rust"]').click();
    },
    'probe-approval'() {
      document.querySelector('[data-pattern="human"]').click();
    },
    'probe-integration'() {
      document.querySelector('[data-land-project="langgraph"]').click();
    },
  };

  function follow() {
    const id = location.hash.slice(1);
    if (links.some(link => link.hash === '#' + id)) choose(id.slice('diagnose-'.length));
    if (Object.hasOwn(probes, id)) probes[id]();
  }
  // On narrow screens keep the diagnosis visible below the two-column picker.
  choose('export');
  follow();
  window.addEventListener('hashchange', follow);
})();
