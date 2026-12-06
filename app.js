'use strict';
/* =========================================================
   مصروفاتي — تطبيق مصروفات شخصية (PWA)
   يعمل بالكامل داخل المتصفح بدون خادم — البيانات محفوظة على جهازك
   ========================================================= */
const APP_VER = '1.0.0';
const KEY = 'masrofati.data.v1';

/* ---------- أدوات مساعدة ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayStr = () => ymd(new Date());
const curMonth = () => todayStr().slice(0, 7);
const LOC = 'ar-SA-u-ca-gregory-nu-latn';
const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const r2 = n => Math.round((+n || 0) * 100) / 100;

function num(v) {
  if (v == null) return NaN;
  v = String(v).trim()
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/٫/g, '.').replace(/[,٬\s]/g, '');
  return parseFloat(v);
}
const digits = v => String(v ?? '').trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
function shiftMonth(m, k) {
  let [y, mo] = m.split('-').map(Number); mo += k;
  while (mo > 12) { mo -= 12; y++; } while (mo < 1) { mo += 12; y--; }
  return `${y}-${pad(mo)}`;
}
const daysInMonth = m => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate(); };
const monthName = m => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo - 1, 1).toLocaleDateString(LOC, { month: 'long', year: 'numeric' }); };
const monthShort = mo => new Date(2024, mo - 1, 1).toLocaleDateString(LOC, { month: 'short' });
const dayLabel = d => new Date(d + 'T00:00:00').toLocaleDateString(LOC, { weekday: 'long', day: 'numeric', month: 'long' });
const dateShort = d => new Date(d + 'T00:00:00').toLocaleDateString(LOC, { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- البيانات الافتراضية ---------- */
const DEFAULT_CATS = [
  ['e_food', 'مطاعم وقهوة', '🍔', '#f97316', 'expense'],
  ['e_grocery', 'بقالة وتموينات', '🛒', '#22c55e', 'expense'],
  ['e_transport', 'وقود ومواصلات', '⛽', '#3b82f6', 'expense'],
  ['e_home', 'سكن وإيجار', '🏠', '#8b5cf6', 'expense'],
  ['e_bills', 'فواتير وخدمات', '💡', '#eab308', 'expense'],
  ['e_phone', 'اتصالات وإنترنت', '📱', '#06b6d4', 'expense'],
  ['e_health', 'صحة وعلاج', '💊', '#ef4444', 'expense'],
  ['e_edu', 'تعليم', '📚', '#6366f1', 'expense'],
  ['e_clothes', 'ملابس وتسوق', '👕', '#ec4899', 'expense'],
  ['e_fun', 'ترفيه', '🎬', '#a855f7', 'expense'],
  ['e_travel', 'سفر', '✈️', '#0ea5e9', 'expense'],
  ['e_family', 'عائلة وأطفال', '👪', '#f43f5e', 'expense'],
  ['e_gifts', 'هدايا وصدقات', '🎁', '#14b8a6', 'expense'],
  ['e_subs', 'اشتراكات', '🔁', '#64748b', 'expense'],
  ['e_other', 'مصروفات أخرى', '📦', '#94a3b8', 'expense'],
  ['i_salary', 'راتب', '💼', '#059669', 'income'],
  ['i_freelance', 'عمل حر', '💻', '#0d9488', 'income'],
  ['i_invest', 'استثمار وأرباح', '📈', '#16a34a', 'income'],
  ['i_gift', 'هدية', '🎁', '#65a30d', 'income'],
  ['i_other', 'دخل آخر', '💰', '#84cc16', 'income'],
].map(([id, name, icon, color, type]) => ({ id, name, icon, color, type }));
const PROTECTED_CATS = ['e_other', 'i_other'];
const PAY = ['مدى', 'نقدي', 'بطاقة ائتمانية', 'Apple Pay', 'تحويل بنكي', 'أخرى'];
const COLORS = ['#ef4444', '#f97316', '#eab308', '#84cc16', '#22c55e', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#ec4899', '#f43f5e', '#64748b', '#94a3b8'];
const EMOJIS = ['🍔', '☕', '🛒', '⛽', '🚗', '🏠', '💡', '📱', '💊', '📚', '👕', '🎬', '✈️', '👪', '🎁', '🔁', '📦', '💼', '💻', '📈', '💰', '🏋️', '🐾', '🧾', '🛠️', '💇', '🕌', '🎓', '🏥', '🧴', '🎮', '🏦'];
const CURRENCIES = ['ر.س', 'د.إ', 'د.ك', 'ر.ق', 'د.ب', 'ر.ع', 'ج.م', 'د.أ', '$', '€'];

const defaultState = () => ({
  v: 1, tx: [], cats: DEFAULT_CATS.map(c => ({ ...c })), budgets: {}, totalBudget: 0,
  recurring: [], goals: [],
  settings: { currency: 'ر.س', theme: 'auto', pinHash: '', name: '', lastPay: 'مدى' },
  meta: { recDone: {}, lastBackup: 0 }
});
function normalize(d) {
  const def = defaultState();
  const out = Object.assign(def, d || {});
  out.settings = Object.assign(defaultState().settings, (d && d.settings) || {});
  out.meta = Object.assign({ recDone: {}, lastBackup: 0 }, (d && d.meta) || {});
  ['tx', 'cats', 'recurring', 'goals'].forEach(k => { if (!Array.isArray(out[k])) out[k] = def[k]; });
  if (!out.cats.length) out.cats = DEFAULT_CATS.map(c => ({ ...c }));
  PROTECTED_CATS.forEach(id => { if (!out.cats.find(c => c.id === id)) out.cats.push({ ...DEFAULT_CATS.find(c => c.id === id) }); });
  if (typeof out.budgets !== 'object' || !out.budgets) out.budgets = {};
  return out;
}
function load() {
  try { const raw = localStorage.getItem(KEY); return raw ? normalize(JSON.parse(raw)) : defaultState(); }
  catch (e) { return defaultState(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast('تعذّر الحفظ — قد تكون مساحة التخزين ممتلئة'); }
}

let S = load();
const ui = { view: 'home', month: curMonth(), year: new Date().getFullYear(), q: '', fType: '', fCat: '', fPay: '', sort: 'date', all: false, lastType: 'expense' };

/* ---------- استعلامات ---------- */
const cat = id => S.cats.find(c => c.id === id) || { id, name: 'غير مصنّف', icon: '❔', color: '#94a3b8', type: 'expense' };
const txOf = m => S.tx.filter(t => t.date.startsWith(m));
function sums(list) {
  let inc = 0, exp = 0;
  for (const t of list) { if (t.type === 'income') inc += +t.amount; else exp += +t.amount; }
  return { inc: r2(inc), exp: r2(exp), bal: r2(inc - exp) };
}
function byCat(list, type = 'expense') {
  const map = {};
  for (const t of list) if (t.type === type) map[t.catId] = (map[t.catId] || 0) + +t.amount;
  return Object.entries(map).map(([id, v]) => ({ id, c: cat(id), v: r2(v) })).sort((a, b) => b.v - a.v);
}
const catSpent = (catId, m) => r2(txOf(m).filter(t => t.type === 'expense' && t.catId === catId).reduce((s, t) => s + +t.amount, 0));

/* ---------- تنسيق المبالغ ---------- */
const cur = () => esc(S.settings.currency || '');
const money = (n, sign = '') => `<span class="amt"><bdi dir="ltr">${sign}${nf.format(r2(Math.abs(n)))}</bdi> <small>${cur()}</small></span>`;
const moneyTxt = n => `${nf.format(r2(n))} ${S.settings.currency || ''}`;
const signed = n => money(n, n < 0 ? '−' : '');

/* ---------- أيقونات ---------- */
const ICON = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  tx: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  budget: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  reports: '<path d="M3 3v18h18"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  goals: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V8M7 13l5-5 5 5M5 4h14"/>',
};
const ico = (k, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24">${ICON[k]}</svg>`;

const VIEWS = {
  home: { t: 'الرئيسية', month: true },
  tx: { t: 'العمليات', month: true },
  budget: { t: 'الميزانية', month: true },
  reports: { t: 'التقارير' },
  goals: { t: 'الأهداف' },
  settings: { t: 'الإعدادات' },
};

/* ---------- رسوم بيانية (SVG بدون مكتبات) ---------- */
function donut(items, centerTop, centerVal) {
  const total = items.reduce((s, i) => s + i.v, 0);
  if (!total) return empty('لا توجد مصروفات في هذه الفترة', '🧾');
  let off = 0;
  const segs = items.map(i => {
    const p = i.v / total * 100;
    const s = `<circle r="15.915" cx="21" cy="21" fill="none" stroke="${i.c.color}" stroke-width="5.2" stroke-dasharray="${p.toFixed(3)} ${(100 - p).toFixed(3)}" stroke-dashoffset="${(25 - off).toFixed(3)}"><title>${esc(i.c.name)}: ${nf.format(i.v)}</title></circle>`;
    off += p; return s;
  }).join('');
  const top = items.slice(0, 6), rest = items.slice(6).reduce((s, i) => s + i.v, 0);
  const legend = top.map(i => `<li><i style="background:${i.c.color}"></i><span>${i.c.icon} ${esc(i.c.name)}</span><b>${(i.v / total * 100).toFixed(0)}%</b></li>`).join('')
    + (rest ? `<li><i style="background:var(--line)"></i><span>أخرى</span><b>${(rest / total * 100).toFixed(0)}%</b></li>` : '');
  return `<div class="donut-wrap"><div class="donut-box"><svg viewBox="0 0 42 42" class="donut"><circle r="15.915" cx="21" cy="21" fill="none" stroke="var(--line)" stroke-width="5.2"/>${segs}</svg><div class="donut-c"><small>${centerTop}</small><b>${centerVal}</b></div></div><ul class="legend">${legend}</ul></div>`;
}
function niceMax(m) { const p = Math.pow(10, Math.floor(Math.log10(m))); const f = m / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
function short(n) { if (n >= 1e6) return nf.format(r2(n / 1e6)) + 'M'; if (n >= 1e3) return nf.format(r2(n / 1e3)) + 'K'; return nf0.format(n); }
function barChart(groups, series, h = 220) {
  const W = 640, H = h, pl = 6, pr = 46, pt = 12, pb = 26;
  const max = Math.max(1, ...groups.flatMap(g => g.vals));
  const top = niceMax(max), cw = W - pl - pr, ch = H - pt - pb, gw = cw / groups.length;
  const bw = Math.max(2, Math.min(24, gw * 0.74 / series.length));
  let s = '';
  for (let k = 0; k <= 4; k++) {
    const y = pt + ch - ch * k / 4;
    s += `<line x1="${pl}" x2="${W - pr}" y1="${y}" y2="${y}" class="gl"/><text x="${W - pr + 8}" y="${y + 4}" class="ax">${short(top * k / 4)}</text>`;
  }
  groups.forEach((g, i) => {
    const gx = W - pr - (i + 1) * gw; // اتجاه عربي: أول عنصر على اليمين
    const start = gx + (gw - bw * series.length) / 2;
    g.vals.forEach((v, j) => {
      const hh = ch * v / top, x = start + (series.length - 1 - j) * bw;
      s += `<rect x="${x.toFixed(1)}" y="${(pt + ch - hh).toFixed(1)}" width="${Math.max(1, bw - 2).toFixed(1)}" height="${Math.max(0, hh).toFixed(1)}" rx="2.5" fill="${series[j].color}"><title>${esc(g.full || g.label)} — ${esc(series[j].name)}: ${nf.format(v)}</title></rect>`;
    });
    if (g.label) s += `<text x="${(gx + gw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle" class="ax">${esc(g.label)}</text>`;
  });
  const legend = series.length > 1 ? `<div class="legend-inline">${series.map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('')}</div>` : '';
  return `${legend}<svg viewBox="0 0 ${W} ${H}" class="bars" role="img">${s}</svg>`;
}
function pbar(spent, budget) {
  const p = budget ? spent / budget * 100 : 0;
  const cls = p >= 100 ? 'over' : p >= 80 ? 'warn' : '';
  return `<div class="pbar ${cls}"><i style="width:${Math.min(100, p).toFixed(1)}%"></i></div>`;
}
const empty = (msg, icon = '✨', extra = '') => `<div class="empty"><div class="empty-i">${icon}</div><p>${msg}</p>${extra}</div>`;

function txRow(t, showDate = false) {
  const c = cat(t.catId), inc = t.type === 'income';
  const sub = [t.note && esc(t.note), showDate && dateShort(t.date), t.pay && esc(t.pay), t.recId && '🔁 متكرر'].filter(Boolean).join(' · ');
  return `<div class="tx" data-act="editTx" data-id="${t.id}" role="button" tabindex="0">
    <span class="tx-ic" style="--c:${c.color}">${c.icon}</span>
    <div class="tx-m"><b>${esc(c.name)}</b><small>${sub || '&nbsp;'}</small></div>
    <span class="tx-a ${inc ? 'pos' : 'neg'}">${money(t.amount, inc ? '+' : '−')}</span></div>`;
}

/* =========================================================
   الشاشات
   ========================================================= */
const R = {};

R.home = () => {
  const m = ui.month, list = txOf(m), s = sums(list), dim = daysInMonth(m);
  const prev = sums(txOf(shiftMonth(m, -1)));
  const cm = curMonth(), isCur = m === cm;
  const passed = isCur ? +todayStr().slice(8) : (m < cm ? dim : 0);
  const avg = passed ? s.exp / passed : 0;
  const diff = prev.exp ? (s.exp - prev.exp) / prev.exp * 100 : null;
  const cats = byCat(list);
  const tb = +S.totalBudget || 0;

  const hello = S.settings.name ? `<p class="hello">أهلاً ${esc(S.settings.name)} 👋</p>` : '';
  if (!S.tx.length) {
    return hello + `<div class="card welcome">
      <div class="welcome-i">💸</div>
      <h2>ابدأ بتنظيم مصروفاتك</h2>
      <p>سجّل مصروفاتك ودخلك، وحدّد ميزانية لكل فئة، وتابع أهدافك الادخارية. بياناتك محفوظة على جهازك فقط.</p>
      <div class="row-btns"><button class="btn" data-act="newTx">${ico('plus')} أضف أول عملية</button><button class="btn ghost" data-act="demo">جرّب ببيانات تجريبية</button></div>
    </div>`;
  }

  const diffHtml = diff === null ? '<small class="muted">لا توجد بيانات للشهر السابق</small>'
    : `<small class="${diff > 0 ? 'neg' : 'pos'}">${diff > 0 ? '▲' : '▼'} ${Math.abs(diff).toFixed(0)}% عن الشهر السابق</small>`;

  let fourth;
  if (tb > 0) {
    const left = tb - s.exp;
    fourth = `<div class="stat"><span>المتبقي من الميزانية</span><b class="${left < 0 ? 'neg' : ''}">${signed(left)}</b>${pbar(s.exp, tb)}</div>`;
  } else {
    fourth = `<div class="stat"><span>متوسط الصرف اليومي</span><b>${money(avg)}</b><small class="muted">${isCur ? 'المتوقع لنهاية الشهر: ' + moneyTxt(avg * dim) : '&nbsp;'}</small></div>`;
  }

  let budgetCard = '';
  if (tb > 0) {
    const left = tb - s.exp, daysLeft = isCur ? dim - passed + 1 : 0;
    const perDay = daysLeft && left > 0 ? left / daysLeft : 0;
    budgetCard = `<div class="card">
      <div class="card-h"><h3>ميزانية الشهر</h3><span class="muted">${(s.exp / tb * 100).toFixed(0)}%</span></div>
      ${pbar(s.exp, tb)}
      <p class="mt8">صرفت ${money(s.exp)} من ${money(tb)}. ${left >= 0 ? `يتبقى ${money(left)}${perDay ? ` — أي حوالي ${money(perDay)} يومياً لبقية الشهر` : ''}.` : `<b class="neg">تجاوزت الميزانية بـ ${money(-left)}</b>`}</p>
    </div>`;
  }

  const alerts = S.cats.filter(c => c.type === 'expense' && +S.budgets[c.id] > 0).map(c => {
    const sp = catSpent(c.id, m), b = +S.budgets[c.id];
    return { c, sp, b, p: sp / b * 100 };
  }).filter(a => a.p >= 80).sort((a, b) => b.p - a.p);
  const alertHtml = alerts.length ? `<div class="card alerts"><div class="card-h"><h3>⚠️ تنبيهات الميزانية</h3></div>${alerts.map(a => `
    <div class="alert-row"><span>${a.c.icon} ${esc(a.c.name)}</span><span class="${a.p >= 100 ? 'neg' : 'warn-t'}">${a.p >= 100 ? 'تجاوزت' : 'اقتربت من'} الحد (${a.p.toFixed(0)}%)</span></div>${pbar(a.sp, a.b)}`).join('')}</div>` : '';

  const daily = Array(dim).fill(0);
  list.forEach(t => { if (t.type === 'expense') daily[+t.date.slice(8) - 1] += +t.amount; });
  const groups = daily.map((v, i) => ({ label: (i === 0 || (i + 1) % 5 === 0) ? String(i + 1) : '', full: `يوم ${i + 1}`, vals: [r2(v)] }));
  const recent = list.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0)).slice(0, 6);

  const backupHint = (S.tx.filter(t => !t.demo).length >= 20 && Date.now() - (S.meta.lastBackup || 0) > 30 * 864e5)
    ? `<div class="hint">💾 لم تأخذ نسخة احتياطية منذ مدة. بياناتك محفوظة في هذا المتصفح فقط. <button class="link-btn" data-act="exportJson">احفظ نسخة الآن</button></div>` : '';

  return `${hello}${backupHint}
  <div class="grid g4">
    <div class="stat"><span>الدخل</span><b class="pos">${money(s.inc)}</b><small class="muted">${list.filter(t => t.type === 'income').length} عملية</small></div>
    <div class="stat"><span>المصروفات</span><b class="neg">${money(s.exp)}</b>${diffHtml}</div>
    <div class="stat"><span>الصافي</span><b class="${s.bal < 0 ? 'neg' : 'pos'}">${signed(s.bal)}</b><small class="muted">${s.inc ? 'نسبة الادخار ' + (s.bal / s.inc * 100).toFixed(0) + '%' : '&nbsp;'}</small></div>
    ${fourth}
  </div>
  ${budgetCard}${alertHtml}
  <div class="grid g2">
    <div class="card"><div class="card-h"><h3>المصروفات حسب الفئة</h3></div>${donut(cats, 'الإجمالي', nf0.format(s.exp))}</div>
    <div class="card"><div class="card-h"><h3>الصرف اليومي</h3><span class="muted">${isCur && passed ? 'متوسط ' + moneyTxt(avg) : ''}</span></div>${s.exp ? barChart(groups, [{ name: 'مصروف', color: 'var(--neg)' }]) : empty('لا توجد مصروفات بعد', '📉')}</div>
  </div>
  <div class="card">
    <div class="card-h"><h3>آخر العمليات</h3><button class="link-btn" data-nav="tx">عرض الكل ←</button></div>
    ${recent.length ? `<div class="tx-list">${recent.map(t => txRow(t, true)).join('')}</div>` : empty('لا توجد عمليات في هذا الشهر', '🗓️', `<button class="btn sm" data-act="newTx">${ico('plus')} إضافة عملية</button>`)}
  </div>`;
};

R.tx = () => {
  const catOpts = S.cats.map(c => `<option value="${c.id}" ${ui.fCat === c.id ? 'selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('');
  return `<div class="card filters">
    <input type="search" class="inp grow" placeholder="🔍 ابحث في الملاحظات أو الفئات أو المبالغ…" data-filter="q" value="${esc(ui.q)}">
    <select class="inp" data-filter="fType"><option value="">كل الأنواع</option><option value="expense" ${ui.fType === 'expense' ? 'selected' : ''}>مصروفات</option><option value="income" ${ui.fType === 'income' ? 'selected' : ''}>دخل</option></select>
    <select class="inp" data-filter="fCat"><option value="">كل الفئات</option>${catOpts}</select>
    <select class="inp" data-filter="fPay"><option value="">كل طرق الدفع</option>${PAY.map(p => `<option ${ui.fPay === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
    <select class="inp" data-filter="sort"><option value="date" ${ui.sort === 'date' ? 'selected' : ''}>الأحدث أولاً</option><option value="old" ${ui.sort === 'old' ? 'selected' : ''}>الأقدم أولاً</option><option value="high" ${ui.sort === 'high' ? 'selected' : ''}>الأعلى مبلغاً</option><option value="low" ${ui.sort === 'low' ? 'selected' : ''}>الأقل مبلغاً</option></select>
    <label class="check"><input type="checkbox" data-filter="all" ${ui.all ? 'checked' : ''}> كل الفترات</label>
  </div>
  <div id="txList"></div>`;
};
function filteredTx() {
  let list = ui.all ? S.tx.slice() : txOf(ui.month);
  if (ui.fType) list = list.filter(t => t.type === ui.fType);
  if (ui.fCat) list = list.filter(t => t.catId === ui.fCat);
  if (ui.fPay) list = list.filter(t => t.pay === ui.fPay);
  if (ui.q.trim()) {
    const q = ui.q.trim().toLowerCase(), qn = num(q);
    list = list.filter(t => (t.note || '').toLowerCase().includes(q) || cat(t.catId).name.includes(q) || (t.pay || '').includes(q) || (!isNaN(qn) && String(t.amount).includes(String(qn))));
  }
  const srt = { date: (a, b) => b.date.localeCompare(a.date) || (b.created || 0) - (a.created || 0), old: (a, b) => a.date.localeCompare(b.date) || (a.created || 0) - (b.created || 0), high: (a, b) => b.amount - a.amount, low: (a, b) => a.amount - b.amount };
  return list.sort(srt[ui.sort] || srt.date);
}
function renderTxList() {
  const box = $('#txList'); if (!box) return;
  const list = filteredTx(), s = sums(list);
  const head = `<div class="sum-bar"><span>${list.length} عملية</span><span>الدخل <b class="pos">${money(s.inc)}</b></span><span>المصروف <b class="neg">${money(s.exp)}</b></span><span>الصافي <b class="${s.bal < 0 ? 'neg' : 'pos'}">${signed(s.bal)}</b></span>
    ${list.length ? `<button class="btn ghost sm" data-act="exportFiltered">${ico('download')} تصدير CSV</button>` : ''}</div>`;
  if (!list.length) { box.innerHTML = head + `<div class="card">${empty('لا توجد عمليات مطابقة', '🔎')}</div>`; return; }
  let body = '';
  if (ui.sort === 'date' || ui.sort === 'old') {
    const groups = {};
    list.forEach(t => (groups[t.date] = groups[t.date] || []).push(t));
    body = Object.entries(groups).map(([d, ts]) => {
      const gs = sums(ts);
      return `<div class="day"><div class="day-h"><span>${dayLabel(d)}</span><span class="muted">${gs.exp ? '−' + nf.format(gs.exp) : ''}${gs.inc ? '  +' + nf.format(gs.inc) : ''}</span></div><div class="tx-list">${ts.map(t => txRow(t)).join('')}</div></div>`;
    }).join('');
  } else body = `<div class="tx-list">${list.map(t => txRow(t, true)).join('')}</div>`;
  box.innerHTML = head + `<div class="card">${body}</div>`;
}

R.budget = () => {
  const m = ui.month, s = sums(txOf(m)), tb = +S.totalBudget || 0;
  const exCats = S.cats.filter(c => c.type === 'expense');
  const sumCatBudgets = exCats.reduce((a, c) => a + (+S.budgets[c.id] || 0), 0);
  const rows = exCats.map(c => {
    const sp = catSpent(c.id, m), b = +S.budgets[c.id] || 0;
    const p = b ? sp / b * 100 : 0;
    return `<div class="bud-row">
      <span class="tx-ic" style="--c:${c.color}">${c.icon}</span>
      <div class="bud-m"><div class="bud-t"><b>${esc(c.name)}</b><span>${money(sp)} ${b ? `<span class="muted">/ ${nf.format(b)}</span>` : ''}</span></div>
        ${b ? pbar(sp, b) + `<small class="${p >= 100 ? 'neg' : p >= 80 ? 'warn-t' : 'muted'}">${p >= 100 ? 'تجاوزت بـ ' + moneyTxt(sp - b) : 'متبقٍ ' + moneyTxt(b - sp)} · ${p.toFixed(0)}%</small>` : '<small class="muted">بدون حد</small>'}
      </div>
      <input class="inp bud-in" inputmode="decimal" placeholder="الحد" value="${b || ''}" data-budget="${c.id}" aria-label="حد ${esc(c.name)}">
    </div>`;
  }).join('');

  const recs = S.recurring.slice().sort((a, b) => a.day - b.day).map(r => {
    const c = cat(r.catId);
    return `<div class="rec-row ${r.active ? '' : 'off'}">
      <span class="tx-ic" style="--c:${c.color}">${c.icon}</span>
      <div class="tx-m"><b>${esc(r.name)}</b><small>يوم ${r.day} من كل شهر · ${esc(c.name)}${r.pay ? ' · ' + esc(r.pay) : ''}</small></div>
      <span class="${r.type === 'income' ? 'pos' : 'neg'}">${money(r.amount, r.type === 'income' ? '+' : '−')}</span>
      <label class="switch" title="تفعيل/إيقاف"><input type="checkbox" data-rec-toggle="${r.id}" ${r.active ? 'checked' : ''}><i></i></label>
      <button class="icon-btn" data-act="editRec" data-id="${r.id}" aria-label="تعديل">${ico('edit')}</button>
    </div>`;
  }).join('');
  const recMonthly = S.recurring.filter(r => r.active && r.type === 'expense').reduce((a, r) => a + +r.amount, 0);

  return `<div class="card">
    <div class="card-h"><h3>الميزانية الشهرية الإجمالية</h3></div>
    <div class="row-in"><input class="inp big" inputmode="decimal" placeholder="مثال: 6000" value="${tb || ''}" data-budget="__total"><span class="muted">${cur()} شهرياً</span></div>
    ${tb ? pbar(s.exp, tb) + `<p class="mt8">صرفت ${money(s.exp)} من ${money(tb)} في ${monthName(m)}.</p>` : '<p class="muted mt8">حدّد مبلغاً لتتابع صرفك الشهري وتصلك تنبيهات عند الاقتراب من الحد.</p>'}
    ${sumCatBudgets ? `<p class="muted">مجموع حدود الفئات: ${moneyTxt(sumCatBudgets)}${tb && sumCatBudgets > tb ? ' — <span class="warn-t">أعلى من الميزانية الإجمالية</span>' : ''}</p>` : ''}
  </div>
  <div class="card">
    <div class="card-h"><h3>حدود الفئات — ${monthName(m)}</h3><span class="muted">تُحفظ تلقائياً</span></div>
    <div class="bud-list">${rows}</div>
  </div>
  <div class="card">
    <div class="card-h"><h3>المدفوعات والدخل المتكرر</h3><button class="btn sm" data-act="newRec">${ico('plus')} إضافة</button></div>
    <p class="muted">مثل الإيجار والاشتراكات والراتب — تُسجَّل تلقائياً في موعدها كل شهر عند فتح التطبيق.</p>
    ${recs ? `<div class="rec-list">${recs}</div><p class="muted mt8">إجمالي الالتزامات الشهرية الثابتة: <b>${moneyTxt(recMonthly)}</b></p>` : empty('لا توجد عمليات متكررة بعد', '🔁')}
  </div>`;
};

R.reports = () => {
  const y = ui.year, list = S.tx.filter(t => t.date.startsWith(y + '-')), s = sums(list);
  const rate = s.inc ? s.bal / s.inc * 100 : 0;
  const months = Array.from({ length: 12 }, (_, i) => { const ss = sums(txOf(`${y}-${pad(i + 1)}`)); return { label: monthShort(i + 1), full: monthName(`${y}-${pad(i + 1)}`), vals: [ss.inc, ss.exp], ss }; });
  const activeMonths = months.filter(x => x.ss.inc || x.ss.exp).length || 1;
  const cats = byCat(list), incCats = byCat(list, 'income');
  const top = list.filter(t => t.type === 'expense').sort((a, b) => b.amount - a.amount).slice(0, 10);
  const payMap = {}; list.filter(t => t.type === 'expense').forEach(t => { const k = t.pay || 'غير محدد'; payMap[k] = (payMap[k] || 0) + +t.amount; });
  const pays = Object.entries(payMap).sort((a, b) => b[1] - a[1]);
  const catTable = (arr, total) => arr.length ? `<div class="rank">${arr.map(i => `<div class="rank-row"><span>${i.c.icon} ${esc(i.c.name)}</span><span class="rank-bar"><i style="width:${(i.v / arr[0].v * 100).toFixed(1)}%;background:${i.c.color}"></i></span><b>${money(i.v)}</b><small class="muted">${(i.v / total * 100).toFixed(1)}%</small></div>`).join('')}</div>` : empty('لا توجد بيانات', '📊');
  const best = months.filter(x => x.ss.inc || x.ss.exp).sort((a, b) => b.ss.bal - a.ss.bal)[0];

  return `<div class="year-sw">
      <button class="icon-btn" data-act="prevYear"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
      <b>${y}</b>
      <button class="icon-btn" data-act="nextYear"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
      <span class="sp"></span>
      <button class="btn ghost sm" data-act="exportYear">${ico('download')} تصدير السنة CSV</button>
      <button class="btn ghost sm" data-act="print">🖨️ طباعة</button>
    </div>
    <div class="grid g4">
      <div class="stat"><span>إجمالي الدخل</span><b class="pos">${money(s.inc)}</b></div>
      <div class="stat"><span>إجمالي المصروفات</span><b class="neg">${money(s.exp)}</b><small class="muted">متوسط شهري ${moneyTxt(s.exp / activeMonths)}</small></div>
      <div class="stat"><span>صافي الادخار</span><b class="${s.bal < 0 ? 'neg' : 'pos'}">${signed(s.bal)}</b></div>
      <div class="stat"><span>نسبة الادخار</span><b>${rate.toFixed(1)}%</b><small class="muted">${best ? 'أفضل شهر: ' + best.full : '&nbsp;'}</small></div>
    </div>
    <div class="card"><div class="card-h"><h3>الدخل مقابل المصروفات شهرياً</h3></div>
      ${list.length ? barChart(months, [{ name: 'الدخل', color: 'var(--pos)' }, { name: 'المصروفات', color: 'var(--neg)' }], 240) : empty('لا توجد بيانات لهذه السنة', '📊')}</div>
    <div class="card"><div class="card-h"><h3>ملخص الأشهر</h3></div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>الشهر</th><th>الدخل</th><th>المصروفات</th><th>الصافي</th></tr></thead><tbody>
      ${months.map((x, i) => `<tr class="${x.ss.inc || x.ss.exp ? '' : 'dim'}"><td><button class="link-btn" data-act="gotoMonth" data-m="${y}-${pad(i + 1)}">${x.full}</button></td><td class="pos">${nf.format(x.ss.inc)}</td><td class="neg">${nf.format(x.ss.exp)}</td><td class="${x.ss.bal < 0 ? 'neg' : ''}"><bdi dir="ltr">${nf.format(x.ss.bal)}</bdi></td></tr>`).join('')}
      </tbody><tfoot><tr><td>الإجمالي</td><td class="pos">${nf.format(s.inc)}</td><td class="neg">${nf.format(s.exp)}</td><td><bdi dir="ltr">${nf.format(s.bal)}</bdi></td></tr></tfoot></table></div></div>
    <div class="grid g2">
      <div class="card"><div class="card-h"><h3>المصروفات حسب الفئة</h3></div>${catTable(cats, s.exp)}</div>
      <div class="card"><div class="card-h"><h3>مصادر الدخل</h3></div>${catTable(incCats, s.inc)}
        <div class="card-h mt16"><h3>المصروفات حسب طريقة الدفع</h3></div>
        ${pays.length ? `<div class="rank">${pays.map(([k, v]) => `<div class="rank-row"><span>${esc(k)}</span><span class="rank-bar"><i style="width:${(v / pays[0][1] * 100).toFixed(1)}%"></i></span><b>${money(v)}</b><small class="muted">${(v / s.exp * 100).toFixed(1)}%</small></div>`).join('')}</div>` : empty('لا توجد بيانات', '💳')}
      </div>
    </div>
    <div class="card"><div class="card-h"><h3>أكبر 10 مصروفات في ${y}</h3></div>${top.length ? `<div class="tx-list">${top.map(t => txRow(t, true)).join('')}</div>` : empty('لا توجد مصروفات', '🧾')}</div>`;
};

R.goals = () => {
  if (!S.goals.length) return `<div class="card">${empty('حدّد هدفاً ادخارياً — سيارة، سفر، صندوق طوارئ… وتابع تقدّمك نحوه.', '🏦', `<button class="btn" data-act="newGoal">${ico('plus')} هدف جديد</button>`)}</div>`;
  const totalT = S.goals.reduce((a, g) => a + +g.target, 0), totalS = S.goals.reduce((a, g) => a + +g.saved, 0);
  const cards = S.goals.map(g => {
    const p = g.target ? Math.min(100, g.saved / g.target * 100) : 0, left = Math.max(0, g.target - g.saved);
    let plan = '';
    if (g.deadline && left > 0) {
      const now = new Date(), dl = new Date(g.deadline + 'T00:00:00');
      const monthsLeft = (dl.getFullYear() - now.getFullYear()) * 12 + dl.getMonth() - now.getMonth() + (dl.getDate() >= now.getDate() ? 0 : -1);
      plan = dl < now ? '<small class="neg">انتهى الموعد المحدد</small>' : `<small class="muted">تحتاج حوالي <b>${moneyTxt(left / Math.max(1, monthsLeft))}</b> شهرياً حتى ${dateShort(g.deadline)}</small>`;
    }
    return `<div class="card goal" style="--c:${g.color}">
      <div class="goal-h"><span class="goal-i">${g.icon}</span><div><b>${esc(g.name)}</b><small class="muted">${p >= 100 ? '🎉 تم تحقيق الهدف!' : 'متبقٍ ' + moneyTxt(left)}</small></div>
        <button class="icon-btn" data-act="editGoal" data-id="${g.id}" aria-label="تعديل">${ico('edit')}</button></div>
      <div class="goal-ring"><svg viewBox="0 0 42 42"><circle r="15.915" cx="21" cy="21" fill="none" stroke="var(--line)" stroke-width="4"/><circle r="15.915" cx="21" cy="21" fill="none" stroke="${g.color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${p.toFixed(2)} ${(100 - p).toFixed(2)}" stroke-dashoffset="25"/></svg><span>${p.toFixed(0)}%</span></div>
      <p class="goal-amt">${money(g.saved)} <span class="muted">من ${nf.format(g.target)}</span></p>
      ${plan}
      <div class="row-btns"><button class="btn sm" data-act="goalMove" data-id="${g.id}" data-dir="1">+ إيداع</button><button class="btn ghost sm" data-act="goalMove" data-id="${g.id}" data-dir="-1">− سحب</button></div>
    </div>`;
  }).join('');
  return `<div class="card goals-sum"><div><span class="muted">إجمالي المدّخر</span><b>${money(totalS)}</b></div><div><span class="muted">إجمالي الأهداف</span><b>${money(totalT)}</b></div><div class="grow">${pbar(totalS, totalT)}</div></div>
    <div class="grid g3">${cards}</div>`;
};

R.settings = () => {
  const st = S.settings;
  const catList = type => S.cats.filter(c => c.type === type).map(c => {
    const used = S.tx.filter(t => t.catId === c.id).length;
    return `<div class="cat-row"><span class="tx-ic" style="--c:${c.color}">${c.icon}</span><b>${esc(c.name)}</b><small class="muted">${used} عملية</small>
      <button class="icon-btn" data-act="editCat" data-id="${c.id}" aria-label="تعديل">${ico('edit')}</button></div>`;
  }).join('');
  const hasDemo = S.tx.some(t => t.demo);
  return `<div class="grid g2">
    <div class="card"><div class="card-h"><h3>عام</h3></div>
      <label class="fld"><span>اسمك (اختياري)</span><input class="inp" data-set="name" value="${esc(st.name)}" placeholder="مثال: محمد"></label>
      <label class="fld"><span>العملة</span><input class="inp" list="curList" data-set="currency" value="${esc(st.currency)}" maxlength="6"><datalist id="curList">${CURRENCIES.map(c => `<option value="${c}">`).join('')}</datalist></label>
      <div class="fld"><span>المظهر</span><div class="seg">${[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']].map(([v, l]) => `<label><input type="radio" name="theme" data-set="theme" value="${v}" ${st.theme === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>
    </div>
    <div class="card"><div class="card-h"><h3>الخصوصية والقفل</h3></div>
      <p class="muted">قفل التطبيق برمز سري يمنع من يستخدم جهازك من رؤية بياناتك بسهولة.</p>
      ${st.pinHash ? `<div class="row-btns"><span class="badge pos-bg">🔒 القفل مفعّل</span><button class="btn ghost sm" data-act="setPin">تغيير الرمز</button><button class="btn ghost danger sm" data-act="removePin">إلغاء القفل</button></div>`
      : `<button class="btn sm" data-act="setPin">🔒 تفعيل القفل برمز سري</button>`}
      <div id="installBox" class="mt16 ${deferredInstall ? '' : 'hidden'}"><div class="card-h"><h3>تثبيت التطبيق</h3></div><p class="muted">ثبّته على جهازك ليعمل كتطبيق مستقل حتى بدون إنترنت.</p><button class="btn sm" data-act="install">📲 تثبيت على الجهاز</button></div>
    </div>
  </div>
  <div class="card"><div class="card-h"><h3>الفئات</h3><button class="btn sm" data-act="newCat">${ico('plus')} فئة جديدة</button></div>
    <h4 class="sub-h">فئات المصروفات</h4><div class="cat-grid">${catList('expense')}</div>
    <h4 class="sub-h">فئات الدخل</h4><div class="cat-grid">${catList('income')}</div>
  </div>
  <div class="card"><div class="card-h"><h3>البيانات والنسخ الاحتياطي</h3></div>
    <p class="muted">جميع بياناتك محفوظة داخل هذا المتصفح على جهازك فقط ولا تُرسل لأي خادم. خذ نسخة احتياطية بانتظام، واستعدها لنقل بياناتك إلى جهاز آخر.
    ${S.meta.lastBackup ? `<br>آخر نسخة احتياطية: <b>${new Date(S.meta.lastBackup).toLocaleString(LOC)}</b>` : ''}</p>
    <div class="row-btns">
      <button class="btn sm" data-act="exportJson">${ico('download')} نسخة احتياطية (JSON)</button>
      <button class="btn ghost sm" data-act="importJson">${ico('upload')} استعادة نسخة</button>
      <button class="btn ghost sm" data-act="exportAll">${ico('download')} تصدير كل العمليات (Excel/CSV)</button>
    </div>
    <div class="row-btns mt16">
      ${hasDemo ? `<button class="btn ghost sm" data-act="removeDemo">حذف البيانات التجريبية</button>` : `<button class="btn ghost sm" data-act="demo">إضافة بيانات تجريبية</button>`}
      <button class="btn ghost danger sm" data-act="wipe">${ico('trash')} مسح جميع البيانات</button>
    </div>
    <p class="muted mt16">إجمالي العمليات: ${S.tx.length} · الفئات: ${S.cats.length} · الأهداف: ${S.goals.length} · الإصدار ${APP_VER}</p>
  </div>`;
};

/* =========================================================
   النوافذ والنماذج
   ========================================================= */
let pendingConfirm = null;
function openModal(html) {
  $('#modalCard').innerHTML = html;
  $('#modal').classList.remove('hidden');
  document.body.classList.add('noscroll');
  const f = $('#modalCard [autofocus]'); if (f && matchMedia('(pointer:fine)').matches) setTimeout(() => f.focus(), 60);
}
function closeModal() { $('#modal').classList.add('hidden'); document.body.classList.remove('noscroll'); pendingConfirm = null; }
const mHead = t => `<div class="m-h"><h3>${t}</h3><button type="button" class="icon-btn" data-act="close" aria-label="إغلاق">✕</button></div>`;
function confirmBox(msg, onYes, yesLabel = 'تأكيد', danger = true) {
  openModal(`${mHead('تأكيد')}<p class="confirm-msg">${msg}</p><div class="m-f"><button type="button" class="btn ghost" data-act="close">إلغاء</button><button type="button" class="btn ${danger ? 'danger' : ''}" data-act="confirmYes">${yesLabel}</button></div>`);
  pendingConfirm = onYes;
}
const catChips = (type, sel) => {
  const list = S.cats.filter(c => c.type === type);
  if (!sel || !list.find(c => c.id === sel)) sel = list[0] && list[0].id;
  return list.map(c => `<label class="chip" style="--c:${c.color}"><input type="radio" name="catId" value="${c.id}" ${c.id === sel ? 'checked' : ''}><span><em>${c.icon}</em>${esc(c.name)}</span></label>`).join('');
};
const catOptions = (type, sel) => S.cats.filter(c => c.type === type).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${c.icon} ${esc(c.name)}</option>`).join('');
const typeSeg = (t, name = 'type') => `<div class="seg"><label><input type="radio" name="${name}" value="expense" ${t === 'expense' ? 'checked' : ''}><span>مصروف</span></label><label><input type="radio" name="${name}" value="income" ${t === 'income' ? 'checked' : ''}><span>دخل</span></label></div>`;
const colorPick = sel => `<div class="colors">${COLORS.map(c => `<label><input type="radio" name="color" value="${c}" ${c === sel ? 'checked' : ''}><i style="background:${c}"></i></label>`).join('')}</div>`;
const emojiPick = () => `<div class="emojis">${EMOJIS.map(e => `<button type="button" data-act="pickEmoji" data-e="${e}">${e}</button>`).join('')}</div>`;

function txForm(t) {
  const isNew = !t;
  t = t || { type: ui.lastType, amount: '', catId: '', date: ui.month === curMonth() ? todayStr() : ui.month + '-01', note: '', pay: S.settings.lastPay || PAY[0] };
  openModal(`<form data-form="tx" data-id="${isNew ? '' : t.id}">
    ${mHead(isNew ? 'عملية جديدة' : 'تعديل العملية')}
    ${typeSeg(t.type)}
    <label class="fld"><span>المبلغ (${cur()})</span><input name="amount" class="inp big" inputmode="decimal" required autofocus value="${t.amount}" placeholder="0.00" autocomplete="off"></label>
    <div class="fld"><span>الفئة</span><div class="chips" id="catGrid">${catChips(t.type, t.catId)}</div></div>
    <div class="row2">
      <label class="fld"><span>التاريخ</span><input type="date" name="date" class="inp" value="${t.date}" required></label>
      <label class="fld"><span>طريقة الدفع</span><select name="pay" class="inp">${PAY.map(p => `<option ${p === t.pay ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    </div>
    <label class="fld"><span>ملاحظة</span><input name="note" class="inp" maxlength="140" value="${esc(t.note)}" placeholder="مثال: غداء مع الزملاء"></label>
    <div class="m-f">${isNew ? `<label class="check"><input type="checkbox" name="again"> إضافة أخرى بعد الحفظ</label>` : `<button type="button" class="btn ghost danger" data-act="delTx" data-id="${t.id}">${ico('trash')} حذف</button>`}<span class="sp"></span><button class="btn">حفظ</button></div>
  </form>`);
}
function catForm(c) {
  const isNew = !c;
  c = c || { name: '', icon: '📦', color: COLORS[(S.cats.length) % COLORS.length], type: 'expense' };
  const used = isNew ? 0 : S.tx.filter(t => t.catId === c.id).length;
  openModal(`<form data-form="cat" data-id="${isNew ? '' : c.id}">
    ${mHead(isNew ? 'فئة جديدة' : 'تعديل الفئة')}
    ${isNew ? typeSeg(c.type) : ''}
    <div class="row2 icon-name"><label class="fld"><span>الرمز</span><input name="icon" class="inp big center" maxlength="4" value="${c.icon}" required></label>
    <label class="fld grow"><span>الاسم</span><input name="name" class="inp" maxlength="30" value="${esc(c.name)}" required autofocus></label></div>
    ${emojiPick()}
    <div class="fld"><span>اللون</span>${colorPick(c.color)}</div>
    <div class="m-f">${!isNew && !PROTECTED_CATS.includes(c.id) ? `<button type="button" class="btn ghost danger" data-act="delCat" data-id="${c.id}">${ico('trash')} حذف${used ? ` (${used} عملية)` : ''}</button>` : ''}<span class="sp"></span><button class="btn">حفظ</button></div>
  </form>`);
}
function recForm(r) {
  const isNew = !r;
  r = r || { name: '', type: 'expense', amount: '', catId: 'e_subs', day: new Date().getDate(), pay: S.settings.lastPay || PAY[0], active: true };
  openModal(`<form data-form="rec" data-id="${isNew ? '' : r.id}">
    ${mHead(isNew ? 'عملية متكررة جديدة' : 'تعديل العملية المتكررة')}
    ${typeSeg(r.type)}
    <label class="fld"><span>الاسم</span><input name="name" class="inp" maxlength="40" required value="${esc(r.name)}" placeholder="مثال: إيجار الشقة، اشتراك نتفليكس، الراتب" autofocus></label>
    <div class="row2">
      <label class="fld"><span>المبلغ (${cur()})</span><input name="amount" class="inp" inputmode="decimal" required value="${r.amount}"></label>
      <label class="fld"><span>اليوم من الشهر</span><input name="day" type="number" min="1" max="31" class="inp" required value="${r.day}"></label>
    </div>
    <div class="row2">
      <label class="fld"><span>الفئة</span><select name="catId" class="inp" id="recCat">${catOptions(r.type, r.catId)}</select></label>
      <label class="fld"><span>طريقة الدفع</span><select name="pay" class="inp">${PAY.map(p => `<option ${p === r.pay ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    </div>
    ${isNew ? `<label class="check"><input type="checkbox" name="thisMonth" checked> سجّلها هذا الشهر أيضاً إذا كان موعدها قد حلّ</label>` : ''}
    <div class="m-f">${!isNew ? `<button type="button" class="btn ghost danger" data-act="delRec" data-id="${r.id}">${ico('trash')} حذف</button>` : ''}<span class="sp"></span><button class="btn">حفظ</button></div>
  </form>`);
}
function goalForm(g) {
  const isNew = !g;
  g = g || { name: '', icon: '🎯', color: '#0d9488', target: '', saved: 0, deadline: '' };
  openModal(`<form data-form="goal" data-id="${isNew ? '' : g.id}">
    ${mHead(isNew ? 'هدف ادخاري جديد' : 'تعديل الهدف')}
    <div class="row2 icon-name"><label class="fld"><span>الرمز</span><input name="icon" class="inp big center" maxlength="4" value="${g.icon}" required></label>
    <label class="fld grow"><span>اسم الهدف</span><input name="name" class="inp" maxlength="40" required value="${esc(g.name)}" placeholder="مثال: صندوق الطوارئ" autofocus></label></div>
    <div class="emojis">${['🎯', '🚗', '✈️', '🏠', '💍', '🎓', '🕋', '📱', '💻', '🛟', '🏖️', '👶'].map(e => `<button type="button" data-act="pickEmoji" data-e="${e}">${e}</button>`).join('')}</div>
    <div class="row2">
      <label class="fld"><span>المبلغ المستهدف</span><input name="target" class="inp" inputmode="decimal" required value="${g.target}"></label>
      <label class="fld"><span>${isNew ? 'المدّخر حالياً' : 'المدّخر'}</span><input name="saved" class="inp" inputmode="decimal" value="${g.saved || ''}" placeholder="0"></label>
    </div>
    <label class="fld"><span>الموعد المستهدف (اختياري)</span><input type="date" name="deadline" class="inp" value="${g.deadline || ''}"></label>
    <div class="fld"><span>اللون</span>${colorPick(g.color)}</div>
    <div class="m-f">${!isNew ? `<button type="button" class="btn ghost danger" data-act="delGoal" data-id="${g.id}">${ico('trash')} حذف</button>` : ''}<span class="sp"></span><button class="btn">حفظ</button></div>
  </form>`);
}

/* ---------- معالجات النماذج ---------- */
const F = {};
F.tx = (fd, form) => {
  const amount = num(fd.get('amount'));
  if (!(amount > 0)) return toast('أدخل مبلغاً صحيحاً أكبر من صفر');
  const catId = fd.get('catId'); if (!catId) return toast('اختر فئة');
  const data = { type: fd.get('type'), amount: r2(amount), catId, date: fd.get('date') || todayStr(), pay: fd.get('pay') || '', note: (fd.get('note') || '').trim() };
  const id = form.dataset.id;
  if (id) { Object.assign(S.tx.find(t => t.id === id) || {}, data); toast('تم تحديث العملية'); }
  else { S.tx.push({ id: uid(), created: Date.now(), ...data }); toast(`تمت إضافة ${data.type === 'income' ? 'الدخل' : 'المصروف'}: ${moneyTxt(data.amount)}`); }
  ui.lastType = data.type; S.settings.lastPay = data.pay;
  save(); budgetWarn(data);
  if (!id && fd.get('again')) { render(); txForm(); const a = $('#modalCard [name=again]'); if (a) a.checked = true; return; }
  closeModal(); render();
};
function budgetWarn(t) {
  if (t.type !== 'expense') return;
  const m = t.date.slice(0, 7), b = +S.budgets[t.catId];
  if (b > 0) {
    const sp = catSpent(t.catId, m);
    if (sp > b) return setTimeout(() => toast(`⚠️ تجاوزت حد «${cat(t.catId).name}» بـ ${moneyTxt(sp - b)}`, 4000), 1200);
    if (sp >= b * 0.8) return setTimeout(() => toast(`⚠️ صرفت ${(sp / b * 100).toFixed(0)}% من حد «${cat(t.catId).name}»`, 4000), 1200);
  }
  if (+S.totalBudget > 0) {
    const tot = sums(txOf(m)).exp;
    if (tot > S.totalBudget) setTimeout(() => toast('⚠️ تجاوزت ميزانية الشهر الإجمالية', 4000), 1200);
  }
}
F.cat = (fd, form) => {
  const name = (fd.get('name') || '').trim(); if (!name) return toast('أدخل اسم الفئة');
  const data = { name, icon: (fd.get('icon') || '📦').trim(), color: fd.get('color') || COLORS[0] };
  const id = form.dataset.id;
  if (id) Object.assign(S.cats.find(c => c.id === id), data);
  else S.cats.push({ id: 'c_' + uid(), type: fd.get('type') || 'expense', ...data });
  save(); closeModal(); render(); toast('تم حفظ الفئة');
};
F.rec = (fd, form) => {
  const amount = num(fd.get('amount')), day = Math.min(31, Math.max(1, parseInt(num(fd.get('day'))) || 1));
  if (!(amount > 0)) return toast('أدخل مبلغاً صحيحاً');
  const data = { name: (fd.get('name') || '').trim(), type: fd.get('type'), amount: r2(amount), day, catId: fd.get('catId'), pay: fd.get('pay') || '' };
  const id = form.dataset.id;
  if (id) Object.assign(S.recurring.find(r => r.id === id), data);
  else {
    const cm = curMonth(), r = { id: uid(), active: true, ...data };
    r.startMonth = fd.get('thisMonth') ? cm : shiftMonth(cm, 1);
    S.recurring.push(r);
  }
  save(); closeModal(); runRecurring(); render(); toast('تم حفظ العملية المتكررة');
};
F.goal = (fd, form) => {
  const target = num(fd.get('target')), saved = num(fd.get('saved')) || 0;
  if (!(target > 0)) return toast('أدخل مبلغاً مستهدفاً صحيحاً');
  const data = { name: (fd.get('name') || '').trim(), icon: (fd.get('icon') || '🎯').trim(), color: fd.get('color') || '#0d9488', target: r2(target), saved: r2(Math.max(0, saved)), deadline: fd.get('deadline') || '' };
  const id = form.dataset.id;
  if (id) Object.assign(S.goals.find(g => g.id === id), data);
  else S.goals.push({ id: uid(), created: Date.now(), ...data });
  save(); closeModal(); render(); toast('تم حفظ الهدف');
};
F.goalMove = (fd, form) => {
  const g = S.goals.find(x => x.id === form.dataset.id), a = num(fd.get('amount')), dir = +form.dataset.dir;
  if (!g || !(a > 0)) return toast('أدخل مبلغاً صحيحاً');
  if (dir < 0 && a > g.saved) return toast('المبلغ أكبر من المدّخر في هذا الهدف');
  g.saved = r2(g.saved + dir * a);
  if (fd.get('asTx')) {
    S.tx.push({ id: uid(), created: Date.now(), type: dir > 0 ? 'expense' : 'income', amount: r2(a), catId: dir > 0 ? 'e_other' : 'i_other', date: todayStr(), pay: 'تحويل بنكي', note: `${dir > 0 ? 'ادخار لـ' : 'سحب من'} هدف: ${g.name}` });
  }
  save(); closeModal(); render();
  toast(g.saved >= g.target && dir > 0 ? `🎉 مبروك! حققت هدف «${g.name}»` : dir > 0 ? 'تم الإيداع' : 'تم السحب', 3000);
};
F.pin = async (fd) => {
  const p = digits(fd.get('pin')), p2 = digits(fd.get('pin2'));
  if (!/^[0-9]{4,8}$/.test(p)) return toast('الرمز يجب أن يكون من 4 إلى 8 أرقام');
  if (p !== p2) return toast('الرمزان غير متطابقين');
  S.settings.pinHash = await hash(p); save(); closeModal(); render(); toast('🔒 تم تفعيل القفل');
};

/* ---------- الإجراءات ---------- */
const A = {
  close: closeModal,
  confirmYes: () => { const f = pendingConfirm; closeModal(); f && f(); },
  fab: () => ui.view === 'goals' ? goalForm() : txForm(),
  newTx: () => txForm(),
  editTx: el => { const t = S.tx.find(x => x.id === el.dataset.id); t && txForm(t); },
  delTx: el => confirmBox('هل تريد حذف هذه العملية نهائياً؟', () => { S.tx = S.tx.filter(t => t.id !== el.dataset.id); save(); render(); toast('تم الحذف'); }, 'حذف'),
  prevMonth: () => { ui.month = shiftMonth(ui.month, -1); render(); },
  nextMonth: () => { ui.month = shiftMonth(ui.month, 1); render(); },
  thisMonth: () => { ui.month = curMonth(); render(); },
  gotoMonth: el => { ui.month = el.dataset.m; ui.view = 'home'; render(); scrollTo({ top: 0 }); },
  prevYear: () => { ui.year--; render(); },
  nextYear: () => { ui.year++; render(); },
  newCat: () => catForm(),
  editCat: el => catForm(S.cats.find(c => c.id === el.dataset.id)),
  delCat: el => {
    const c = S.cats.find(x => x.id === el.dataset.id); if (!c) return;
    const used = S.tx.filter(t => t.catId === c.id).length, fallback = c.type === 'income' ? 'i_other' : 'e_other';
    confirmBox(`حذف فئة «${esc(c.name)}»؟${used ? `<br>سيتم نقل ${used} عملية إلى «${esc(cat(fallback).name)}».` : ''}`, () => {
      S.tx.forEach(t => { if (t.catId === c.id) t.catId = fallback; });
      S.recurring.forEach(r => { if (r.catId === c.id) r.catId = fallback; });
      delete S.budgets[c.id];
      S.cats = S.cats.filter(x => x.id !== c.id); save(); render(); toast('تم حذف الفئة');
    }, 'حذف');
  },
  pickEmoji: el => { const i = $('#modalCard [name=icon]'); if (i) i.value = el.dataset.e; },
  newRec: () => recForm(),
  editRec: el => recForm(S.recurring.find(r => r.id === el.dataset.id)),
  delRec: el => confirmBox('حذف هذه العملية المتكررة؟ (العمليات المسجّلة سابقاً لن تُحذف)', () => { S.recurring = S.recurring.filter(r => r.id !== el.dataset.id); save(); render(); toast('تم الحذف'); }, 'حذف'),
  newGoal: () => goalForm(),
  editGoal: el => goalForm(S.goals.find(g => g.id === el.dataset.id)),
  delGoal: el => confirmBox('حذف هذا الهدف؟', () => { S.goals = S.goals.filter(g => g.id !== el.dataset.id); save(); render(); toast('تم حذف الهدف'); }, 'حذف'),
  goalMove: el => {
    const g = S.goals.find(x => x.id === el.dataset.id), dir = +el.dataset.dir;
    openModal(`<form data-form="goalMove" data-id="${g.id}" data-dir="${dir}">${mHead(`${dir > 0 ? 'إيداع في' : 'سحب من'} «${esc(g.name)}»`)}
      <p class="muted">المدّخر حالياً: ${money(g.saved)} من ${money(g.target)}</p>
      <label class="fld"><span>المبلغ (${cur()})</span><input name="amount" class="inp big" inputmode="decimal" required autofocus placeholder="0.00"></label>
      <label class="check"><input type="checkbox" name="asTx"> سجّلها أيضاً كعملية ${dir > 0 ? 'مصروف' : 'دخل'} في السجل</label>
      <div class="m-f"><span class="sp"></span><button class="btn">${dir > 0 ? 'إيداع' : 'سحب'}</button></div></form>`);
  },
  exportJson: () => {
    S.meta.lastBackup = Date.now(); save();
    download(`masrofati-backup-${todayStr()}.json`, JSON.stringify(S, null, 1), 'application/json');
    toast('تم تنزيل النسخة الاحتياطية'); if (ui.view === 'settings' || ui.view === 'home') render();
  },
  importJson: () => $('#importFile').click(),
  exportAll: () => download(`masrofati-all-${todayStr()}.csv`, toCSV(S.tx), 'text/csv;charset=utf-8'),
  exportYear: () => download(`masrofati-${ui.year}.csv`, toCSV(S.tx.filter(t => t.date.startsWith(ui.year + '-'))), 'text/csv;charset=utf-8'),
  exportFiltered: () => download(`masrofati-${ui.all ? 'filtered' : ui.month}.csv`, toCSV(filteredTx()), 'text/csv;charset=utf-8'),
  print: () => window.print(),
  wipe: () => confirmBox('سيتم <b>حذف جميع بياناتك نهائياً</b> (العمليات والفئات والميزانيات والأهداف). يُنصح بأخذ نسخة احتياطية أولاً. هل أنت متأكد؟', () => { S = defaultState(); save(); applyTheme(); ui.view = 'home'; render(); toast('تم مسح جميع البيانات'); }, 'مسح كل شيء'),
  demo: () => {
    S.tx.push(...demoData());
    if (!S.totalBudget) S.totalBudget = 7000;
    if (!Object.keys(S.budgets).length) S.budgets = { e_food: 800, e_grocery: 1200, e_transport: 500, e_fun: 300 };
    save(); render(); toast('تمت إضافة بيانات تجريبية — يمكنك حذفها من الإعدادات');
  },
  removeDemo: () => confirmBox('حذف جميع العمليات التجريبية؟', () => { S.tx = S.tx.filter(t => !t.demo); save(); render(); toast('تم حذف البيانات التجريبية'); }, 'حذف'),
  setPin: () => openModal(`<form data-form="pin">${mHead('الرمز السري')}
    <p class="muted">اختر رمزاً من 4 إلى 8 أرقام. لا يمكن استرجاعه إذا نسيته — احتفظ بنسخة احتياطية من بياناتك.</p>
    <label class="fld"><span>الرمز</span><input name="pin" type="password" inputmode="numeric" maxlength="8" class="inp big center" required autofocus></label>
    <label class="fld"><span>تأكيد الرمز</span><input name="pin2" type="password" inputmode="numeric" maxlength="8" class="inp big center" required></label>
    <div class="m-f"><span class="sp"></span><button class="btn">حفظ</button></div></form>`),
  removePin: () => confirmBox('إلغاء قفل التطبيق؟', () => { S.settings.pinHash = ''; save(); render(); toast('تم إلغاء القفل'); }, 'إلغاء القفل', false),
  install: async () => { if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; render(); },
};

/* ---------- العمليات المتكررة ---------- */
function runRecurring() {
  const now = curMonth(), today = todayStr(); let added = 0;
  for (const r of S.recurring) {
    if (!r.active) continue;
    let m = r.startMonth || now, guard = 0;
    while (m <= now && guard++ < 120) {
      const k = r.id + '|' + m;
      if (!S.meta.recDone[k]) {
        const date = `${m}-${pad(Math.min(r.day, daysInMonth(m)))}`;
        if (date <= today) {
          S.tx.push({ id: uid(), created: Date.now(), type: r.type, amount: r.amount, catId: r.catId, date, note: r.name, pay: r.pay || '', recId: r.id });
          S.meta.recDone[k] = 1; added++;
        }
      }
      m = shiftMonth(m, 1);
    }
  }
  if (added) { save(); setTimeout(() => toast(`🔁 تم تسجيل ${added} عملية متكررة تلقائياً`, 3500), 700); }
  return added;
}

/* ---------- تصدير / استيراد ---------- */
function toCSV(list) {
  const head = ['التاريخ', 'النوع', 'الفئة', 'المبلغ', 'طريقة الدفع', 'ملاحظة'];
  const rows = list.slice().sort((a, b) => a.date.localeCompare(b.date)).map(t => [t.date, t.type === 'income' ? 'دخل' : 'مصروف', cat(t.catId).name, t.amount, t.pay || '', t.note || '']);
  return '﻿' + [head, ...rows].map(r => r.map(c => { c = String(c); return /[",\n\r]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(',')).join('\r\n');
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function importFile(file) {
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const d = JSON.parse(rd.result);
      if (!d || !Array.isArray(d.tx) || !Array.isArray(d.cats)) throw new Error('bad');
      confirmBox(`سيتم <b>استبدال</b> بياناتك الحالية ببيانات النسخة الاحتياطية (${d.tx.length} عملية). متابعة؟`, () => {
        S = normalize(d); save(); applyTheme(); render(); toast('✅ تمت استعادة النسخة الاحتياطية');
      }, 'استعادة', false);
    } catch (e) { toast('الملف غير صالح — اختر ملف نسخة احتياطية من مصروفاتي'); }
  };
  rd.readAsText(file);
}

/* ---------- بيانات تجريبية ---------- */
function demoData() {
  const out = [], now = new Date();
  for (let k = 2; k >= 0; k--) {
    const m = ymd(new Date(now.getFullYear(), now.getMonth() - k, 1)).slice(0, 7), dim = daysInMonth(m), last = k === 0 ? now.getDate() : dim;
    const add = (day, type, catId, amount, note, pay = 'مدى') => { if (day <= last) out.push({ id: uid(), created: Date.now() + out.length, type, catId, amount: r2(amount), date: `${m}-${pad(day)}`, note, pay, demo: true }); };
    add(1, 'income', 'i_salary', 12000, 'راتب الشهر', 'تحويل بنكي');
    add(2, 'expense', 'e_home', 2500, 'إيجار الشقة', 'تحويل بنكي');
    add(5, 'expense', 'e_bills', 180 + Math.random() * 120, 'فاتورة الكهرباء');
    add(7, 'expense', 'e_phone', 230, 'باقة الجوال والإنترنت');
    add(10, 'expense', 'e_subs', 45, 'اشتراك منصة بث', 'بطاقة ائتمانية');
    for (let i = 0; i < 16; i++) {
      const day = 1 + Math.floor(Math.random() * dim), r = Math.random();
      if (r < .35) add(day, 'expense', 'e_food', 18 + Math.random() * 90, ['قهوة', 'غداء', 'عشاء مع العائلة', 'وجبة سريعة'][i % 4], i % 3 ? 'مدى' : 'Apple Pay');
      else if (r < .6) add(day, 'expense', 'e_grocery', 80 + Math.random() * 300, 'مشتريات البقالة');
      else if (r < .8) add(day, 'expense', 'e_transport', 60 + Math.random() * 80, 'تعبئة وقود');
      else add(day, 'expense', ['e_clothes', 'e_fun', 'e_health', 'e_gifts'][i % 4], 50 + Math.random() * 350, '', 'بطاقة ائتمانية');
    }
    if (k === 1) add(15, 'income', 'i_freelance', 1800, 'مشروع تصميم', 'تحويل بنكي');
  }
  return out;
}

/* ---------- القفل ---------- */
async function hash(s) {
  try {
    if (window.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('masrofati:' + s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) { }
  let h = 5381; for (const c of 'masrofati:' + s) h = ((h << 5) + h + c.charCodeAt(0)) | 0; return 'x' + h;
}
function showLock() { $('#lock').classList.remove('hidden'); setTimeout(() => $('#pinIn').focus(), 100); }
$('#lockForm').addEventListener('submit', async e => {
  e.preventDefault();
  const v = digits($('#pinIn').value);
  if (await hash(v) === S.settings.pinHash) { $('#lock').classList.add('hidden'); $('#pinIn').value = ''; $('#lockErr').textContent = ''; }
  else { $('#lockErr').textContent = 'الرمز غير صحيح'; $('#pinIn').value = ''; $('.lock-card').classList.add('shake'); setTimeout(() => $('.lock-card').classList.remove('shake'), 400); }
});
$('#forgotPin').addEventListener('click', () => {
  if (confirm('لا يمكن استرجاع الرمز. الحل الوحيد هو مسح جميع البيانات من هذا المتصفح (ثم استعادة نسخة احتياطية إن وُجدت). هل تريد مسح كل البيانات؟')) {
    S = defaultState(); save(); $('#lock').classList.add('hidden'); render();
  }
});

/* ---------- المظهر والتنبيهات ---------- */
function applyTheme() {
  const t = S.settings.theme;
  if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = t;
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name=theme-color]').content = dark ? '#0b1220' : '#0f766e';
}
let toastTimer;
function toast(msg, ms = 2400) {
  const el = $('#toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------- العرض ---------- */
function buildNav() {
  const html = Object.entries(VIEWS).map(([k, v]) => `<button data-nav="${k}">${ico(k)}<span>${v.t}</span></button>`).join('');
  $('#sideNav').innerHTML = html; $('#bottomNav').innerHTML = html;
}
function render() {
  const v = VIEWS[ui.view];
  $('#title').textContent = v.t;
  $('#monthSw').classList.toggle('hidden', !v.month);
  $('#monthLabel').textContent = monthName(ui.month);
  $('#monthLabel').classList.toggle('not-cur', ui.month !== curMonth());
  $$('[data-nav]').forEach(b => b.classList.toggle('active', b.dataset.nav === ui.view));
  $('#view').innerHTML = R[ui.view]();
  if (ui.view === 'tx') renderTxList();
  $('#fab').classList.toggle('hidden', ui.view === 'settings' || ui.view === 'reports');
  const s = sums(txOf(curMonth()));
  $('#sideFoot').innerHTML = `<small class="muted">${monthName(curMonth())}</small><div>الرصيد <b class="${s.bal < 0 ? 'neg' : 'pos'}">${signed(s.bal)}</b></div>`;
  document.title = `${v.t} — مصروفاتي`;
}

/* ---------- الأحداث ---------- */
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { ui.view = nav.dataset.nav; render(); scrollTo({ top: 0 }); return; }
  const el = e.target.closest('[data-act]');
  if (el && A[el.dataset.act]) { e.preventDefault(); A[el.dataset.act](el, e); return; }
  if (e.target.id === 'modal') closeModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal();
  if (e.key === 'Enter' && e.target.matches('.tx[data-act]')) e.target.click();
  if ((e.key === 'n' || e.key === 'ن') && !e.target.closest('input,textarea,select') && $('#modal').classList.contains('hidden') && $('#lock').classList.contains('hidden')) { e.preventDefault(); txForm(); }
});
document.addEventListener('submit', e => {
  const name = e.target.dataset.form; if (!name || !F[name]) return;
  e.preventDefault(); F[name](new FormData(e.target), e.target);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.filter) { ui[t.dataset.filter] = t.type === 'checkbox' ? t.checked : t.value; renderTxList(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.budget) {
    const v = num(t.value), k = t.dataset.budget, val = v > 0 ? r2(v) : 0;
    if (k === '__total') S.totalBudget = val; else if (val) S.budgets[k] = val; else delete S.budgets[k];
    save(); render(); toast('تم حفظ الميزانية'); return;
  }
  if (t.dataset.set) {
    S.settings[t.dataset.set] = t.value.trim(); save();
    if (t.dataset.set === 'theme') applyTheme();
    render(); toast('تم الحفظ'); return;
  }
  if (t.dataset.recToggle) {
    const r = S.recurring.find(x => x.id === t.dataset.recToggle);
    if (r) { r.active = t.checked; if (r.active) { r.startMonth = r.startMonth && r.startMonth > curMonth() ? r.startMonth : curMonth(); } save(); if (r.active) runRecurring(); render(); }
    return;
  }
  if (t.name === 'type') {
    const f = t.closest('form');
    if (f && f.dataset.form === 'tx') $('#catGrid').innerHTML = catChips(t.value);
    if (f && f.dataset.form === 'rec') $('#recCat').innerHTML = catOptions(t.value);
  }
  if (t.id === 'importFile') { importFile(t.files[0]); t.value = ''; }
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);
document.addEventListener('visibilitychange', () => { if (!document.hidden && runRecurring()) render(); });
window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); render(); } });

/* ---------- PWA ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (ui.view === 'settings') render(); });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
}

/* ---------- تشغيل ---------- */
applyTheme();
buildNav();
runRecurring();
render();
if (S.settings.pinHash) showLock();
