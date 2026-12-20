/* Wyatt the Wizard — the Fish OS AI assistant, renamed + chat revamp
   (owner, Dec 19, 2026). Same backend, same FishOSAI API and ids;
   this layer owns the name, the floating button, chat bubbles,
   composer keys, suggestion chips, and open/close polish.
   Records still leave the device only when the owner checks
   "Include my fishing data" — unchanged. */
(function (global) {
  'use strict';
  var NAME = 'Wyatt the Wizard';
  var CHIPS = [
    'What should I tie for this weekend?',
    'Plan a trip from my saved spots',
    'Summarize my recent journal',
    'Which flies am I missing?'
  ];
  /* History rows arrive as <p><b>Who:</b> text</p> from the legacy
     append(); map the speaker to a bubble side. Pure + testable. */
  function bubbleKind(who) {
    var w = String(who || '').trim().toLowerCase();
    if (w === 'you') return 'you';
    if (w === 'error') return 'error';
    return 'wyatt'; /* Wyatt / legacy AI */
  }
  function speakerLabel(who) {
    var kind = bubbleKind(who);
    return kind === 'you' ? 'You' : kind === 'error' ? 'Wyatt hit a snag' : 'Wyatt';
  }
  var api = { NAME: NAME, CHIPS: CHIPS, bubbleKind: bubbleKind,
    speakerLabel: speakerLabel };
  global.FishWyatt = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  function wizardIcon() {
    return global.FishIconsA ? global.FishIconsA.svg('wizard') : '';
  }

  function paintBar() {
    var btn = document.querySelector('#fishAIBar button');
    if (!btn || btn.dataset.wyatt === '1') return;
    btn.dataset.wyatt = '1';
    /* Wyatt figure restored (Austin Dec 19): cutout wizard + label. */
    btn.innerHTML = '<img class="wyatt-figure" src="assets/wyatt-cutout-v1-072.png" alt="" aria-hidden="true">' +
      '<span class="wizard-label">Ask Wyatt</span>';
    btn.setAttribute('aria-label', 'Ask ' + NAME + ' — AI help');
    btn.title = 'Ask ' + NAME;
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded',
      document.getElementById('fishAIPanel')?.classList.contains('open')
        ? 'true' : 'false');
  }

  function paintPanel() {
    var panel = document.getElementById('fishAIPanel');
    if (!panel || panel.dataset.wyatt === '1') return;
    panel.dataset.wyatt = '1';
    panel.setAttribute('aria-label', NAME + ' — AI assistant');
    var header = panel.querySelector('header');
    if (header) {
      header.innerHTML =
        '<span class="wyatt-head"><img class="wyatt-figure wyatt-head-figure" ' +
        'src="assets/wyatt-cutout-v1-072.png" alt="" aria-hidden="true">' +
        '<span class="wyatt-head-text"><b>' + NAME + '</b>' +
        '<small>Your Fish OS AI assistant</small></span></span>' +
        '<button type="button" class="wyatt-close" ' +
        'aria-label="Close Wyatt" onclick="FishOSAI.toggle()">✕</button>';
    }
    var history = document.getElementById('fishAIHistory');
    if (history && !history.querySelector('.wyatt-bubble')) {
      history.innerHTML =
        '<div class="wyatt-bubble wyatt"><b>Wyatt</b><span>Ask me about ' +
        'fishing, flies, gear, or your saved records. Your records are ' +
        'sent only when you check “Include my fishing data”.</span></div>';
    }
    var question = document.getElementById('fishAIQuestion');
    if (question) {
      question.placeholder = 'Ask Wyatt… (Enter to send)';
      question.setAttribute('aria-label', 'Ask ' + NAME);
      question.rows = 2;
    }
    var ask = panel.querySelector('.fishAIButton');
    if (ask) ask.textContent = 'ASK WYATT';
    var status = document.getElementById('fishAIStatus');
    if (status && /Requires sign-in/.test(status.textContent)) {
      status.textContent = 'Wyatt needs sign-in and a configured AI Worker.';
    }
    /* Suggestion chips: fill the composer, never auto-send. */
    if (question && history && !panel.querySelector('.wyatt-chips')) {
      var chips = document.createElement('div');
      chips.className = 'wyatt-chips';
      CHIPS.forEach(function (text) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'wyatt-chip';
        chip.textContent = text;
        chip.onclick = function () {
          question.value = text;
          question.focus();
        };
        chips.appendChild(chip);
      });
      history.after(chips);
    }
    wireComposer(panel, question, ask);
    observeHistory(history);
  }

  function bubblefy(history) {
    if (!history) return;
    history.querySelectorAll(':scope > p').forEach(function (p) {
      var b = p.querySelector('b');
      var who = b ? b.textContent.replace(/:$/, '') : 'Wyatt';
      var text = p.textContent.replace(/^[^:]*:\s*/, '');
      var div = document.createElement('div');
      div.className = 'wyatt-bubble ' + bubbleKind(who);
      var head = document.createElement('b');
      head.textContent = speakerLabel(who);
      var body = document.createElement('span');
      body.textContent = text;
      div.append(head, body);
      p.replaceWith(div);
    });
    history.scrollTop = history.scrollHeight;
  }
  var observing = false;
  function observeHistory(history) {
    if (!history || observing || typeof MutationObserver === 'undefined') return;
    observing = true;
    new MutationObserver(function () { bubblefy(history); })
      .observe(history, { childList: true });
    bubblefy(history);
  }

  function wireComposer(panel, question, ask) {
    if (!question || question.dataset.wyattKeys === '1') return;
    question.dataset.wyattKeys = '1';
    question.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (global.FishOSAI) global.FishOSAI.ask();
      }
    });
    panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel.classList.contains('open')) {
        global.FishOSAI.toggle();
      }
    });
    if (ask) ask.setAttribute('aria-label', 'Ask ' + NAME);
  }

  /* Wrap the legacy API: focus on open, busy state + clear on send. */
  function wrapAI() {
    var ai = global.FishOSAI;
    if (!ai || ai.__wyattWrapped) return;
    ai.__wyattWrapped = true;
    var toggle = ai.toggle.bind(ai);
    ai.toggle = function () {
      toggle();
      paintBar(); paintPanel();
      var panel = document.getElementById('fishAIPanel');
      var open = panel && panel.classList.contains('open');
      var btn = document.querySelector('#fishAIBar button');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        var q = document.getElementById('fishAIQuestion');
        /* Desktop only: focusing on iOS pops the keyboard over the chat. */
        if (q && global.matchMedia &&
            global.matchMedia('(pointer:fine)').matches) q.focus();
      }
    };
    var ask = ai.ask.bind(ai);
    ai.ask = async function () {
      var q = document.getElementById('fishAIQuestion');
      var btn = document.querySelector('#fishAIPanel .fishAIButton');
      var text = q ? q.value : '';
      if (!text.trim()) return;
      if (btn) { btn.disabled = true; btn.textContent = 'WYATT IS THINKING…'; }
      try {
        await ask();
        if (q && q.value === text) q.value = '';
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'ASK WYATT'; }
        bubblefy(document.getElementById('fishAIHistory'));
      }
    };
    var clear = ai.clear.bind(ai);
    ai.clear = function () {
      clear();
      var history = document.getElementById('fishAIHistory');
      if (history) {
        history.innerHTML =
          '<div class="wyatt-bubble wyatt"><b>Wyatt</b><span>Chat cleared. ' +
          'What are we fishing for?</span></div>';
      }
    };
  }

  function paintFieldActions() {
    var bar = document.getElementById('fishAIFieldActions');
    if (!bar || bar.dataset.wyatt === '1') return;
    bar.dataset.wyatt = '1';
    var labels = { summarize: 'WYATT SUMMARIZE', rewrite: 'WYATT REWRITE',
      extract: 'WYATT AUTOFILL' };
    bar.querySelectorAll('button').forEach(function (btn) {
      var m = /field\('(\w+)'\)/.exec(btn.getAttribute('onclick') || '');
      if (m && labels[m[1]]) btn.textContent = labels[m[1]];
    });
  }

  function paint() { paintBar(); paintPanel(); paintFieldActions(); wrapAI(); }
  if (global.fishosRender725 && typeof global.fishosRender725.register === 'function') {
    global.fishosRender725.register({ after: paint });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', paint, { once: true });
  } else paint();
  setTimeout(paint, 250);
  api.paint = paint;
})(typeof window !== 'undefined' ? window : globalThis);
