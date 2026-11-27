(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const STORE = 'pocket-budget-v1';
  const defaults = { budgets: {}, expenses: [], threshold: 80, currency: '$', desktop: false, alerted: {} };

  const pad = (n) => String(n).padStart(2, '0');
  const ym = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const iso = (d) => ym(d) + '-' + pad(d.getDate());

  function load() {
    try {
      return Object.assign(structuredClone(defaults), JSON.parse(localStorage.getItem(STORE) || '{}'));
    } catch (e) {
      return structuredClone(defaults);
    }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(data)); } catch (e) { /* storage unavailable */ }
  }

  let data = load();
  let month = ym(new Date());

  const money = (n) =>
    data.currency + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  /* ---------------- Calculator ---------------- */
  const calc = { cur: '0', prev: null, op: null, fresh: false };
  const SYMBOL = { '+': '+', '-': '\u2212', '*': '\u00d7', '/': '\u00f7' };

  const fmt = (n) => (isFinite(n) ? String(parseFloat(n.toPrecision(12))) : 'Error');

  function compute(a, b, op) {
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return b === 0 ? NaN : a / b;
    }
    return b;
  }
  function startFresh() {
    if (calc.cur === 'Error' || calc.fresh) { calc.cur = '0'; calc.fresh = false; }
  }
  function digit(d) {
    startFresh();
    if (calc.cur === '0') calc.cur = d;
    else if (calc.cur.replace(/[-.]/g, '').length < 12) calc.cur += d;
  }
  function dot() {
    startFresh();
    if (!calc.cur.includes('.')) calc.cur += '.';
  }
  function setOp(op) {
    if (calc.cur === 'Error') return;
    if (calc.op && !calc.fresh) {
      const r = compute(calc.prev, parseFloat(calc.cur), calc.op);
      calc.cur = fmt(r);
      if (calc.cur === 'Error') { calc.prev = null; calc.op = null; return; }
      calc.prev = r;
    } else {
      calc.prev = parseFloat(calc.cur);
    }
    calc.op = op;
    calc.fresh = true;
  }
  function equals() {
    if (!calc.op || calc.cur === 'Error') return;
    calc.cur = fmt(compute(calc.prev, parseFloat(calc.cur), calc.op));
    calc.prev = null;
    calc.op = null;
    calc.fresh = true;
  }
  function percent() {
    if (calc.cur === 'Error') return;
    calc.cur = fmt(parseFloat(calc.cur) / 100);
  }
  function negate() {
    if (calc.cur === 'Error' || calc.cur === '0') return;
    calc.cur = calc.cur.startsWith('-') ? calc.cur.slice(1) : '-' + calc.cur;
  }
  function backspace() {
    if (calc.cur === 'Error' || calc.fresh) return;
    calc.cur = calc.cur.slice(0, -1);
    if (calc.cur === '' || calc.cur === '-') calc.cur = '0';
  }
  function clearAll() { calc.cur = '0'; calc.prev = null; calc.op = null; calc.fresh = false; }

  function press(k) {
    if (/^\d$/.test(k)) digit(k);
    else if (k === 'dot') dot();
    else if (k in SYMBOL) setOp(k);
    else if (k === 'eq') equals();
    else if (k === 'pct') percent();
    else if (k === 'neg') negate();
    else if (k === 'back') backspace();
    else if (k === 'clear') clearAll();
    renderCalc();
  }
  function renderCalc() {
    $('#display').textContent = calc.cur;
    $('#expr').textContent = calc.op ? fmt(calc.prev) + ' ' + SYMBOL[calc.op] : '';
  }

  document.querySelector('.keys').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]');
    if (b) press(b.dataset.k);
  });

  document.addEventListener('keydown', (e) => {
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (/^\d$/.test(k)) press(k);
    else if (k === '.') press('dot');
    else if (k in SYMBOL) press(k);
    else if (k === 'Enter' || k === '=') { e.preventDefault(); press('eq'); }
    else if (k === 'Backspace') press('back');
    else if (k === 'Escape') press('clear');
    else if (k === '%') press('pct');
  });

  $('#useAmount').addEventListener('click', () => {
    const v = parseFloat(calc.cur);
    if (isFinite(v) && v > 0) {
      $('#amount').value = v;
      $('#amount').focus();
    }
  });

  /* ---------------- Budget ---------------- */
  const monthExpenses = () =>
    data.expenses
      .filter((e) => e.date.slice(0, 7) === month)
      .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  const levelOf = (pct) => (pct >= 100 ? 'over' : pct >= data.threshold ? 'warn' : 'ok');
  const RANK = { ok: 0, warn: 1, over: 2 };

  function defaultDate() {
    const t = new Date();
    return ym(t) === month ? iso(t) : month + '-01';
  }

  function stats() {
    const budget = data.budgets[month];
    const spent = monthExpenses().reduce((s, e) => s + e.amount, 0);
    const hasBudget = typeof budget === 'number' && budget > 0;
    const pct = hasBudget ? (spent / budget) * 100 : 0;
    return { budget, spent, hasBudget, pct, left: hasBudget ? budget - spent : 0 };
  }

  function render() {
    const s = stats();
    const level = s.hasBudget ? levelOf(s.pct) : 'none';

    $('#month').value = month;
    $('#currency').value = data.currency;
    $('#thresholdInput').value = data.threshold;
    $('#budgetInput').value = s.hasBudget ? s.budget : '';
    $('#desktopAlerts').checked = !!data.desktop;
    $('#date').value = $('#date').value.slice(0, 7) === month ? $('#date').value : defaultDate();

    $('#sBudget').textContent = s.hasBudget ? money(s.budget) : '-';
    $('#sSpent').textContent = money(s.spent);
    $('#sLeftLabel').textContent = s.hasBudget && s.left < 0 ? 'Over by' : 'Left';
    $('#sLeft').textContent = s.hasBudget ? money(Math.abs(s.left)) : '-';

    const fill = $('#fill');
    fill.style.width = Math.min(s.pct, 100) + '%';
    fill.className = 'fill ' + (level === 'none' ? '' : level);
    $('#tick').style.left = data.threshold + '%';
    $('#tick').style.display = s.hasBudget ? '' : 'none';

    const banner = $('#banner');
    banner.className = 'banner ' + (level === 'none' ? '' : level);
    const pctText = Math.round(s.pct) + '%';
    if (level === 'none') banner.textContent = 'Set a budget for this month to turn on alerts.';
    else if (level === 'over') banner.textContent = 'Over budget by ' + money(-s.left) + ' (' + pctText + ' used).';
    else if (level === 'warn') banner.textContent = 'Heads up: ' + pctText + ' of this month\u2019s budget is used. ' + money(s.left) + ' left.';
    else banner.textContent = pctText + ' used. ' + money(s.left) + ' left.';

    // category chips
    const totals = {};
    monthExpenses().forEach((e) => { totals[e.cat] = (totals[e.cat] || 0) + e.amount; });
    const cats = $('#cats');
    cats.replaceChildren();
    Object.entries(totals).sort((a, b) => b[1] - a[1]).forEach(([c, v]) => {
      const span = document.createElement('span');
      span.textContent = c + ' ' + money(v);
      cats.appendChild(span);
    });

    // list
    const list = $('#list');
    list.replaceChildren();
    const items = monthExpenses();
    items.forEach((e) => {
      const li = document.createElement('li');

      const left = document.createElement('div');
      const title = document.createElement('div');
      title.textContent = e.desc || e.cat;
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = e.cat + ' on ' + e.date;
      left.append(title, meta);

      const amt = document.createElement('div');
      amt.className = 'amt';
      amt.textContent = money(e.amount);

      const del = document.createElement('button');
      del.className = 'del';
      del.type = 'button';
      del.textContent = '\u00d7';
      del.setAttribute('aria-label', 'Delete ' + (e.desc || e.cat));
      del.addEventListener('click', () => {
        data.expenses = data.expenses.filter((x) => x.id !== e.id);
        save();
        checkAlerts(false);
        render();
      });

      li.append(left, amt, del);
      list.appendChild(li);
    });
    $('#empty').style.display = items.length ? 'none' : '';
  }

  /* ---------------- Alerts ---------------- */
  // Fires once each time spending crosses into a higher level (ok -> warn -> over).
  function checkAlerts(notify) {
    const s = stats();
    const rank = s.hasBudget ? RANK[levelOf(s.pct)] : 0;
    const before = data.alerted[month] || 0;
    if (notify && rank > before) {
      const msg = rank === 2
        ? 'You are over your budget for ' + month + '.'
        : 'You have used ' + Math.round(s.pct) + '% of your budget for ' + month + '.';
      if (data.desktop && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('Budget alert', { body: msg });
      }
    }
    data.alerted[month] = rank; // also lowers the level if spending drops
    save();
  }

  $('#desktopAlerts').addEventListener('change', async (e) => {
    data.desktop = e.target.checked;
    if (data.desktop) {
      if (!('Notification' in window)) {
        data.desktop = false;
      } else if (Notification.permission !== 'granted') {
        const p = await Notification.requestPermission();
        if (p !== 'granted') data.desktop = false;
      }
    }
    save();
    render();
  });

  /* ---------------- Forms ---------------- */
  $('#month').addEventListener('change', (e) => {
    if (!e.target.value) return;
    month = e.target.value;
    render();
  });

  $('#budgetForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const b = parseFloat($('#budgetInput').value);
    const t = parseInt($('#thresholdInput').value, 10);
    if (!(b > 0)) return;
    data.budgets[month] = b;
    if (t >= 1 && t <= 99) data.threshold = t;
    data.currency = $('#currency').value;
    save();
    checkAlerts(true);
    render();
  });

  $('#currency').addEventListener('change', (e) => {
    data.currency = e.target.value;
    save();
    render();
  });

  $('#expenseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const amount = parseFloat($('#amount').value);
    const date = $('#date').value;
    if (!(amount > 0) || !date) return;
    data.expenses.push({
      id: Date.now(),
      desc: $('#desc').value.trim(),
      cat: $('#cat').value,
      amount: Math.round(amount * 100) / 100,
      date,
    });
    month = date.slice(0, 7);
    save();
    checkAlerts(true);
    $('#desc').value = '';
    $('#amount').value = '';
    render();
  });

  renderCalc();
  render();
})();
