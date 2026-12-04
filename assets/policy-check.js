/* Sorplos Sentinel widget */
var ENDPOINT = "https://script.google.com/macros/s/AKfycbzQiWopdHIPlnzF0HFXhFlrvvU9u0gHUGe0QvPrjMnkJZis29TuPscmXtB-BzMfWcQc/exec";
window.__PC_CONFIG = Object.assign({"brand":{"product_name":"Sorplos Sentinel","short_name":"Sorplos","legal_name":"Sorplos Partnering Insurtech Limited","questionnaire_url":"https://insure.sorplos.com/check","contact":{"whatsapp":"+2348100220927","phone":"+2347085495911","email":"info@sorplos.com"},"privacy_url":"https://insure.sorplos.com/privacy","ui":{"ribbon":"New: Sorplos Sentinel, the free AI policy check. Upload any insurance policy or quote and see what's missing.","ribbon_cta":"Open Sentinel","title":"Is your insurance really protecting you?","lead":"Upload a policy, schedule or quote, or up to three quotes to compare. In about a minute you'll see what you're covered for, what's missing, what to add and which insurers offer it.","cta_primary":"Take the 4-minute Protection Check","brief_label":"Download my questions","brief_file":"Sorplos-policy-questions.txt","brief_title":"Your policy questions","whatsapp_text":"Hello Sorplos, I just used Sentinel and would like help with my cover."}},"display":{"scores":false,"rankings":false},"context_questions":[{"key":"who","label":"Who is the cover for?","type":"single","options":[{"value":"me","label":"Me"},{"value":"family","label":"My family"},{"value":"staff","label":"My staff"}]},{"key":"vehicle","label":"Do you own or drive a vehicle?","type":"single","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]},{"key":"staff","label":"How many people do you employ in a business?","type":"number","placeholder":"0"},{"key":"building","label":"Are you building a property of more than one floor?","type":"single","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]},{"key":"travel","label":"Travelling abroad in the next six months?","type":"single","options":[{"value":"none","label":"No"},{"value":"schengen","label":"Schengen Europe"},{"value":"uk_us","label":"UK or USA"},{"value":"other","label":"Elsewhere"}]},{"key":"takaful","label":"Would you prefer Shariah-compliant (takaful) cover?","type":"single","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]},{"key":"switching","label":"Are you thinking of replacing or switching an existing policy?","type":"single","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]},{"key":"active_issue","label":"Is there an open claim, ongoing treatment or a pending referral on any of these policies?","type":"single","options":[{"value":"yes","label":"Yes"},{"value":"no","label":"No"}]}],"class_labels":{"motor":"Motor insurance","health":"Health insurance","life":"Life insurance","group_life":"Group life assurance for staff","travel":"Travel insurance","home":"Home and property insurance","personal_accident":"Personal accident insurance","takaful":"Takaful (Islamic insurance)"},"backend":"gas"}, { endpoint: ENDPOINT });
/* Policy check widget. Brand settings are injected above this line as window.__PC_CONFIG by the build. */
(function () {
  'use strict';
  var C = window.__PC_CONFIG;
  if (!C) return;
  var B = C.brand;
  var LIVE = !!C.endpoint;
  var MAX_FILES = 3, MAX_TOTAL = 4200000, MAX_PAGES = 40, ACCEPT = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  var BASE = ((document.currentScript && document.currentScript.src) || '').replace(/[^\/]*$/, '');
  var GAS = C.backend === 'gas';

  // ---------- transport ----------
  function post(action, payload) {
    var url = GAS ? C.endpoint : C.endpoint.replace(/\/$/, '') + '/' + action;
    var body = GAS ? Object.assign({ action: action }, payload) : payload;
    // Apps Script can't answer browser pre-flight checks, so it gets a plain-text request.
    return fetch(url, { method: 'POST', headers: { 'content-type': GAS ? 'text/plain;charset=utf-8' : 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }
  function visitorId() {
    try { var v = localStorage.getItem('pc-visitor'); if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('pc-visitor', v); } return v; } catch (e) { return undefined; }
  }

  // ---------- PDF preparation on the customer's device ----------
  function loadPdfLib() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = BASE + 'pdf-lib.min.js'; s.async = true;
      s.onload = function () { window.PDFLib ? res(window.PDFLib) : rej(new Error('pdf-lib')); }; s.onerror = function () { rej(new Error('pdf-lib')); };
      document.head.appendChild(s);
    });
  }
  function parsePages(spec, max) {
    if (!spec) return null;
    var out = [];
    String(spec).split(',').forEach(function (part) {
      var m = part.trim().match(/^(\d{1,3})(?:\s*-\s*(\d{1,3}))?$/);
      if (!m) throw 'Please enter pages like 1-3 or 1,4,6.';
      var a = +m[1], b = +(m[2] || m[1]);
      if (a < 1 || b < a) throw 'Please enter pages like 1-3 or 1,4,6.';
      for (var i = a; i <= Math.min(b, max); i++) if (out.indexOf(i) < 0) out.push(i);
    });
    if (!out.length) throw 'Those pages are not in the document.';
    return out.sort(function (x, y) { return x - y; });
  }
  // Returns { file, pageNumbers }. Only the chosen pages leave the device.
  function preparePdf(file, spec) {
    return loadPdfLib().then(function (L) {
      return file.arrayBuffer().then(function (buf) {
        return L.PDFDocument.load(buf).catch(function (e) {
          throw /encrypt/i.test(String(e && (e.message || e.name))) ? file.name + ' is password-protected. Please upload an unprotected copy or a photo of the schedule.'
            : file.name + ' appears to be damaged and could not be opened. Please try another copy.';
        });
      }).then(function (doc) {
        var total = doc.getPageCount(), wanted;
        try { wanted = parsePages(spec, total); } catch (msg) { throw file.name + ': ' + msg; }
        if (!wanted) {
          if (total > MAX_PAGES) throw file.name + ' has ' + total + ' pages. Please enter up to ' + MAX_PAGES + ' pages to review, for example the schedule and benefits table.';
          return { file: file, pageNumbers: Array.from({ length: total }, function (_, i) { return i + 1; }) };
        }
        if (wanted.length > MAX_PAGES) throw file.name + ': please choose up to ' + MAX_PAGES + ' pages.';
        return L.PDFDocument.create().then(function (out) {
          return out.copyPages(doc, wanted.map(function (n) { return n - 1; })).then(function (pages) {
            pages.forEach(function (pg) { out.addPage(pg); });
            return out.save();
          });
        }).then(function (bytes) { return { file: new File([bytes], file.name, { type: 'application/pdf' }), pageNumbers: wanted }; });
      });
    });
  }

  // ---------- helpers ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    }
    (kids || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function money(v, cur) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency: cur || 'NGN', maximumFractionDigits: v % 1 ? 2 : 0 }).format(v); }
    catch (e) { return (cur ? cur + ' ' : '') + Number(v).toLocaleString('en-GB'); }
  }
  var RATING = { strong: 'Strong cover', fair: 'Fair cover', weak: 'Weak cover', unclear: 'Needs a closer look' };
  function badge(r) { return el('span', { class: 'pc-badge pc-' + (r || 'unclear'), text: RATING[r] || RATING.unclear }); }
  function waLink(extra) { return 'https://wa.me/' + B.contact.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(B.ui.whatsapp_text + (extra ? ' (' + extra + ')' : '')); }
  function telLink() { return 'tel:' + B.contact.phone; }
  function localNum(n) { var d = n.replace(/^\+234/, '0').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7) : d; }
  function sizeText(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.round(n / 1024) + ' KB'; }

  function toBase64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1]); };
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }
  // Phone photos are often 4-8 MB: shrink images in the browser before upload.
  function shrinkImage(file) {
    if (file.type === 'application/pdf' || file.size < 900000) return Promise.resolve(file);
    return new Promise(function (res) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 2000, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas');
        c.width = Math.round(w * s); c.height = Math.round(h * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { res(b ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file); }, 'image/jpeg', 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }

  // ---------- app ----------
  function App(host) {
    this.host = host;
    this.files = [];
    this.ctx = {};
    this.renderForm();
  }

  App.prototype.clear = function () { while (this.host.firstChild) this.host.removeChild(this.host.firstChild); };

  App.prototype.renderForm = function () {
    var self = this;
    this.clear();
    var wrap = el('div', { class: 'pc-app' });
    wrap.appendChild(el('p', { class: 'pc-kicker', text: B.product_name + ' · free' }));
    wrap.appendChild(el('h2', { class: 'pc-title', text: B.ui.title }));
    wrap.appendChild(el('p', { class: 'pc-lead', text: B.ui.lead }));

    if (!LIVE) {
      wrap.appendChild(el('div', { class: 'pc-note' }, [
        'Our free policy review is being switched on. In the meantime, ',
        el('a', { href: B.questionnaire_url, text: B.ui.cta_primary.toLowerCase() }), '.',
      ]));
      this.host.appendChild(wrap);
      return;
    }

    var input = el('input', { type: 'file', accept: '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*', multiple: true, class: 'pc-hidden', id: 'pc-file-' + Math.random().toString(36).slice(2) });
    var list = el('ul', { class: 'pc-files' });
    var err = el('p', { class: 'pc-error', role: 'alert' });
    function refresh() {
      while (list.firstChild) list.removeChild(list.firstChild);
      self.files.forEach(function (f, i) {
        var pages = f.type === 'application/pdf' ? el('input', { type: 'text', class: 'pc-pages', placeholder: 'Pages, e.g. 1-3 (optional)', value: f._pages || '', 'aria-label': 'Pages to review in ' + f.name,
          oninput: function (e) { f._pages = e.target.value.trim(); } }) : null;
        list.appendChild(el('li', null, [
          el('span', { class: 'pc-file-name', text: f.name }), el('span', { class: 'pc-file-size', text: sizeText(f.size) }), pages,
          el('button', { type: 'button', class: 'pc-link', 'aria-label': 'Remove ' + f.name, text: 'Remove', onclick: function () { self.files.splice(i, 1); refresh(); } }),
        ]));
      });
      drop.classList.toggle('pc-has', self.files.length > 0);
      same.hidden = self.files.length < 2;
    }
    function add(fileList) {
      err.textContent = '';
      Array.prototype.forEach.call(fileList, function (f) {
        if (self.files.length >= MAX_FILES) { err.textContent = 'You can upload up to ' + MAX_FILES + ' documents at a time.'; return; }
        if (ACCEPT.indexOf(f.type) < 0) { err.textContent = 'Please upload PDF, JPG, PNG or WEBP files.'; return; }
        self.files.push(f);
      });
      refresh();
    }
    input.addEventListener('change', function () { add(input.files); input.value = ''; });
    var drop = el('label', { class: 'pc-drop', for: input.id }, [
      el('span', { class: 'pc-drop-icon', 'aria-hidden': 'true', text: '⤒' }),
      el('strong', { text: 'Upload your policy, schedule or quote' }),
      el('span', { text: 'PDF or photo · up to 3 files to compare · 4 MB in total' }),
    ]);
    ['dragenter', 'dragover'].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add('pc-over'); }); });
    ['dragleave', 'drop'].forEach(function (e) { drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove('pc-over'); }); });
    drop.addEventListener('drop', function (ev) { add(ev.dataTransfer.files); });

    // Optional questions
    var qs = el('details', { class: 'pc-more' }, [el('summary', { text: 'Tell us a little more (optional, makes the review sharper)' })]);
    C.context_questions.forEach(function (q) {
      var row = el('fieldset', { class: 'pc-q' }, [el('legend', { text: q.label })]);
      if (q.type === 'number') {
        row.appendChild(el('input', { type: 'number', min: '0', inputmode: 'numeric', placeholder: q.placeholder || '', class: 'pc-num',
          oninput: function (e) { if (e.target.value === '') delete self.ctx[q.key]; else self.ctx[q.key] = Number(e.target.value); } }));
      } else {
        var chips = el('div', { class: 'pc-chips' });
        q.options.forEach(function (o) {
          var b = el('button', { type: 'button', class: 'pc-chip', 'aria-pressed': 'false', text: o.label, onclick: function () {
            if (q.type === 'single') {
              var on = self.ctx[q.key] === o.value;
              chips.querySelectorAll('.pc-chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
              if (on) delete self.ctx[q.key]; else { self.ctx[q.key] = o.value; b.setAttribute('aria-pressed', 'true'); }
            } else {
              var arr = self.ctx[q.key] || [];
              var i = arr.indexOf(o.value);
              if (i >= 0) arr.splice(i, 1); else arr.push(o.value);
              b.setAttribute('aria-pressed', i >= 0 ? 'false' : 'true');
              if (arr.length) self.ctx[q.key] = arr; else delete self.ctx[q.key];
            }
          } });
          chips.appendChild(b);
        });
        row.appendChild(chips);
      }
      qs.appendChild(row);
    });

    var sameBox = el('input', { type: 'checkbox', id: input.id + '-s' });
    var same = el('label', { class: 'pc-consent pc-same', for: sameBox.id, hidden: true }, [sameBox, el('span', { text: 'These are quotes or policies for the same people or property, on the same kind of cover. (We only compare prices side by side when you tick this.)' })]);
    self.sameBox = sameBox;
    var consent = el('input', { type: 'checkbox', id: input.id + '-c' });
    var consentRow = el('label', { class: 'pc-consent', for: consent.id }, [consent, el('span', null, [
      'I agree that ' + B.legal_name + ' may process the pages I upload with an AI service (Anthropic, USA) to produce this review. My document is not stored after the review. I have covered or removed anything I don\'t want to share. ',
      el('a', { href: B.privacy_url, target: '_blank', rel: 'noopener', text: 'Privacy' }),
    ])]);

    var go = el('button', { type: 'button', class: 'pc-btn pc-primary', text: 'Review my policy' });
    go.addEventListener('click', function () {
      err.textContent = '';
      if (!self.files.length) { err.textContent = 'Please upload at least one document.'; return; }
      if (!consent.checked) { err.textContent = 'Please tick the box to agree to your document being processed.'; return; }
      self.submit(err);
    });

    wrap.appendChild(input);
    wrap.appendChild(drop);
    wrap.appendChild(list);
    wrap.appendChild(el('p', { class: 'pc-small', text: 'Long PDF? Enter just the pages with the schedule and benefits. Fewer pages means less of your data is shared.' }));
    wrap.appendChild(same);
    wrap.appendChild(qs);
    wrap.appendChild(consentRow);
    wrap.appendChild(err);
    wrap.appendChild(el('div', { class: 'pc-actions' }, [go, el('a', { class: 'pc-link', href: B.questionnaire_url, text: 'No policy yet? ' + B.ui.cta_primary })]));
    wrap.appendChild(el('p', { class: 'pc-small', text: 'Tip: upload two or three quotes for the same cover and we\'ll compare them side by side.' }));
    this.host.appendChild(wrap);
  };

  App.prototype.submit = function (err) {
    var self = this;
    var prepared = this.files.map(function (f) {
      if (f.type === 'application/pdf') return preparePdf(f, f._pages);
      return shrinkImage(f).then(function (img) { return { file: img, pageNumbers: null }; });
    });
    Promise.all(prepared).then(function (items) {
      var total = items.reduce(function (s, it) { return s + it.file.size; }, 0);
      if (total > MAX_TOTAL) { err.textContent = 'Those files are too large together (' + sizeText(total) + '). Please choose fewer pages, or fewer files.'; return; }
      self.renderLoading();
      return Promise.all(items.map(function (it) { return toBase64(it.file).then(function (d) { return { name: it.file.name, type: it.file.type, data: d, pageNumbers: it.pageNumbers || undefined }; }); }))
        .then(function (payload) {
          return post('review', { files: payload, context: self.ctx, consent: true, visitor: visitorId(), same_risk: self.sameBox && self.sameBox.checked && payload.length > 1 ? 'yes' : undefined });
        })
        .catch(function () { return { ok: false, message: 'The review service is unavailable at the moment. Nothing was saved. Please try again shortly.' }; })
        .then(function (data) {
          self.stopLoading();
          if (!data || !data.ok) return self.renderError(data && data.message);
          self.result = data;
          self.renderResult(data);
        });
    }).catch(function (msg) {
      err.textContent = typeof msg === 'string' ? msg : 'We couldn\'t prepare that file. Please try another copy or a photo of the schedule.';
    });
  };

  App.prototype.renderLoading = function () {
    this.clear();
    var steps = ['Reading your documents', 'Checking each cover against our benchmarks', 'Checking Nigerian compulsory insurance rules', 'Writing your review'];
    var ol = el('ol', { class: 'pc-steps' });
    steps.forEach(function (s) { ol.appendChild(el('li', { text: s })); });
    this.host.appendChild(el('div', { class: 'pc-app pc-loading', 'aria-live': 'polite' }, [
      el('h2', { class: 'pc-title', text: 'Reviewing your cover…' }), ol,
      el('p', { class: 'pc-small', text: 'This usually takes 30 to 90 seconds. Please keep this page open.' }),
    ]));
    var i = 0, items = ol.children;
    items[0].className = 'pc-now';
    this.timer = setInterval(function () {
      if (i < items.length - 1) { items[i].className = 'pc-done'; i++; items[i].className = 'pc-now'; }
    }, 9000);
  };
  App.prototype.stopLoading = function () { clearInterval(this.timer); };

  App.prototype.renderError = function (msg) {
    var self = this;
    this.clear();
    this.host.appendChild(el('div', { class: 'pc-app' }, [
      el('h2', { class: 'pc-title', text: 'We couldn\'t finish the review' }),
      el('p', { class: 'pc-lead', text: msg || 'Something went wrong. Please try again.' }),
      el('div', { class: 'pc-actions' }, [
        el('button', { type: 'button', class: 'pc-btn pc-primary', text: 'Try again', onclick: function () { self.renderForm(); } }),
        el('a', { class: 'pc-btn', href: waLink(), target: '_blank', rel: 'noopener', text: 'WhatsApp ' + localNum(B.contact.whatsapp) }),
        el('a', { class: 'pc-btn', href: telLink(), text: 'Call or text ' + localNum(B.contact.phone) }),
      ]),
    ]));
  };

  App.prototype.renderResult = function (d) {
    var self = this, R = d.report || {}, F = d.facts || {}, SHOW = d.display || { scores: true, rankings: true };
    this.clear();
    var docs = {};
    (F.documents || []).forEach(function (x) { docs[x.index] = x; });
    var out = el('div', { class: 'pc-app pc-result' });

    out.appendChild(el('div', { class: 'pc-head' }, [
      el('h2', { class: 'pc-title', text: R.headline || 'Your policy review' }),
      el('p', { class: 'pc-lead', text: R.summary || '' }),
    ]));

    if (F.needs_person) {
      out.appendChild(el('div', { class: 'pc-person' }, [
        el('strong', { text: 'Speak to a person before you change anything' }),
        el('p', { text: 'Some points below could affect a claim or leave you without cover. Our team can check them with you.' }),
        el('div', { class: 'pc-actions' }, [
          el('a', { class: 'pc-btn pc-primary', href: waLink('review ' + (d.id || '').slice(0, 8)), target: '_blank', rel: 'noopener', text: 'WhatsApp us' }),
          el('a', { class: 'pc-btn', href: telLink(), text: 'Call or text ' + localNum(B.contact.phone) }),
        ]),
      ]));
    }

    if ((F.flags || []).length) {
      var fl = el('ul', { class: 'pc-flags' });
      F.flags.forEach(function (f) { fl.appendChild(el('li', { class: 'pc-flag-' + f.level }, [el('span', { class: 'pc-pill pc-pill-' + (f.level === 'action' ? 'bad' : f.level === 'review' ? 'info' : 'ok'), text: f.level === 'action' ? 'Act now' : f.level === 'review' ? 'Check' : 'Note' }), ' ', f.text])); });
      out.appendChild(section(c_title('Points to check first'), fl));
    }

    var CSTAT = {
      active: ['ok', 'In force'], found_dates_unconfirmed: ['info', 'Found: confirm dates'], quote_only: ['info', 'Quote only: confirm cover is in force'],
      expired: ['bad', 'Expired'], not_seen: ['bad', 'Not in your documents'], reminder: ['info', 'Check'],
    };
    if ((F.compulsory || []).length) {
      var cl = el('ul', { class: 'pc-legal' });
      F.compulsory.forEach(function (c) {
        var st = CSTAT[c.status] || CSTAT.reminder;
        cl.appendChild(el('li', { class: 'pc-legal-' + st[0] }, [el('strong', { text: c.label }), el('span', { class: 'pc-pill pc-pill-' + st[0], text: st[1] }), el('p', { text: c.text })]));
      });
      out.appendChild(section(c_title('Compulsory and required cover'), cl));
    }

    (F.comparisons || []).forEach(function (cmp) {
      var t = el('table', { class: 'pc-table' });
      var heads = ['Option', 'Insurer', 'Price shown', 'Per year', 'Difference', 'Excess'];
      if (SHOW.scores) heads.push('Cover score');
      t.appendChild(el('thead', null, [el('tr', null, heads.map(function (h) { return el('th', { scope: 'col', text: h }); }))]));
      var tb = el('tbody');
      cmp.rows.forEach(function (r) {
        var tags = [];
        if (SHOW.rankings && cmp.comparable && r.key === cmp.lowest_key) tags.push('Lowest price');
        var cells = [
          el('td', null, ['#' + r.key + (r.label ? ' · ' + r.label : '')].concat(tags.map(function (x) { return el('span', { class: 'pc-tag', text: x }); }))),
          el('td', { text: [r.insurer, r.product].filter(Boolean).join(' · ') || '—' }),
          el('td', { text: r.amount != null ? money(r.amount, r.currency) + ' ' + (r.frequency === 'monthly' ? 'a month' : r.frequency === 'annual' ? 'a year' : r.frequency || '') : '—' }),
          el('td', { text: r.annual_premium != null ? money(r.annual_premium, r.currency) : 'n/a' }),
          el('td', { text: !cmp.comparable ? 'not compared' : r.premium_vs_lowest ? '+' + money(r.premium_vs_lowest, cmp.currency) : '—' }),
          el('td', { text: r.excess != null ? money(r.excess, r.currency) : '—' }),
        ];
        if (SHOW.scores) cells.push(el('td', { text: r.score == null ? 'n/a' : r.score + '/100' }));
        tb.appendChild(el('tr', null, cells));
      });
      t.appendChild(tb);
      var box = [el('div', { class: 'pc-scroll' }, [t])];
      if (!cmp.comparable) box.push(el('div', { class: 'pc-note' }, [el('strong', { text: 'Prices not compared directly. ' }), cmp.reasons.join(' ')]));
      else if (R.comparison_note) box.push(el('p', { class: 'pc-verdict', text: R.comparison_note }));
      out.appendChild(section(c_title('Prices: ' + cmp.class_label), box));
    });

    var GSTAT = { excluded: 'Excluded', conditional: 'Only if selected or approved', limited: 'Capped or restricted', to_confirm: 'Not shown: ask' };
    (R.policies || []).forEach(function (p) {
      var f = docs[p.index] || {};
      var meta = [f.class_label, f.insurer, f.product].filter(Boolean).join(' · ');
      var card = el('article', { class: 'pc-card' });
      var score = SHOW.scores && f.score != null ? f.score : null;
      card.appendChild(el('div', { class: 'pc-card-top' }, [
        el('div', null, [el('p', { class: 'pc-kicker', text: 'Document ' + p.index + (meta ? ' · ' + meta : '') }), el('h3', { text: p.title })]),
        score === null ? (SHOW.scores ? el('span', { class: 'pc-badge pc-unclear', text: 'Not enough detail to score' }) : null)
          : el('div', { class: 'pc-score', style: '--v:' + score, title: 'Cover score' }, [el('b', { text: String(score) }), el('small', { text: '/100' })]),
      ]));
      var facts = [];
      if (f.annual_premium) facts.push('Per year ' + money(f.annual_premium, f.currency));
      else if ((f.options || []).length > 1) facts.push(f.options.length + ' price options shown');
      if (f.excess) facts.push('Excess ' + money(f.excess, f.currency));
      if (f.is_takaful) facts.push('Takaful');
      if (f.evidence_kind === 'image') facts.push('Read from a photo');
      if (facts.length) card.appendChild(el('p', { class: 'pc-facts', text: facts.join(' · ') }));
      if (p.verdict) card.appendChild(el('p', { class: 'pc-verdict', text: p.verdict }));
      if ((p.strengths || []).length) {
        var su = el('ul', { class: 'pc-ticks' });
        p.strengths.forEach(function (s) { su.appendChild(el('li', null, [s.text, evidenceLine(s.evidence)])); });
        card.appendChild(el('div', { class: 'pc-good' }, [el('h4', { text: 'What the documents show is covered' }), su]));
      }
      if ((p.gaps || []).length) {
        var gl = el('ul', { class: 'pc-gaps' });
        p.gaps.forEach(function (g) {
          gl.appendChild(el('li', { class: 'pc-gap-' + g.status }, [
            el('span', { class: 'pc-prio pc-st-' + g.status, text: GSTAT[g.status] || g.status }),
            g.priority === 'high' ? el('span', { class: 'pc-prio pc-prio-high', text: 'Fix first' }) : null,
            el('strong', { text: g.title }), el('p', { text: g.why_it_matters }), el('p', { class: 'pc-add' }, [el('b', { text: g.status === 'to_confirm' ? 'Ask: ' : 'What to add: ' }), g.what_to_add]),
            evidenceLine(g.evidence),
          ]));
        });
        card.appendChild(el('div', null, [el('h4', { text: 'Gaps and what to add' }), gl]));
      }
      if ((f.benchmark || []).length) {
        var BST = { included: ['ok', 'Covered'], limited: ['info', 'Capped or restricted'], conditional: ['info', 'Only if selected'], excluded: ['bad', 'Excluded'], to_confirm: ['none', 'Not shown'] };
        var bt = el('table', { class: 'pc-table pc-bench' });
        bt.appendChild(el('thead', null, [el('tr', null, ['Market best practice', 'Your document', 'What good looks like'].map(function (h) { return el('th', { scope: 'col', text: h }); }))]));
        var bb = el('tbody');
        f.benchmark.forEach(function (b) {
          var st = BST[b.status] || BST.to_confirm;
          bb.appendChild(el('tr', null, [
            el('td', null, [b.label, b.critical ? el('span', { class: 'pc-tag pc-tag-key', text: 'Key' }) : null]),
            el('td', null, [el('span', { class: 'pc-pill pc-pill-' + st[0], text: st[1] }), b.quote && b.evidence === 'verified' ? el('span', { class: 'pc-evidence', text: (b.page ? 'p.' + b.page + ': ' : '') + '“' + b.quote + '”' }) : null]),
            el('td', { text: b.status === 'included' ? '—' : b.best_practice }),
          ]));
        });
        bt.appendChild(bb);
        var covered = f.benchmark.filter(function (b) { return b.status === 'included'; }).length;
        card.appendChild(el('details', { class: 'pc-tc pc-bench-wrap' }, [el('summary', { text: 'Sentinel benchmark: ' + covered + ' of ' + f.benchmark.length + ' market best-practice items shown as covered' }), el('div', { class: 'pc-scroll' }, [bt])]));
      }
      var tc = (f.to_confirm || []).filter(function (t) { return !(p.gaps || []).some(function (g) { return g.item_id === t.item_id; }); });
      if (tc.length) {
        var tl = el('ul', { class: 'pc-bullets' });
        tc.forEach(function (t) { tl.appendChild(el('li', { text: t.label + (t.unverified ? ' (couldn\'t be matched to the wording)' : '') })); });
        card.appendChild(el('details', { class: 'pc-tc' }, [el('summary', { text: 'Not shown in this document (' + tc.length + '): ask the insurer' }), tl]));
      }
      out.appendChild(card);
    });

    var recs = {};
    (R.recommended_covers || []).forEach(function (r) { recs[r.class_id] = r.reason; });
    (F.recommended || []).forEach(function (r) { if (!recs[r.class_id]) recs[r.class_id] = r.reason; });
    var opts = {};
    (F.insurer_options || []).forEach(function (o) { opts[o.class_id] = o; });
    var labelOf = function (id) { return (opts[id] && opts[id].label) || (C.class_labels[id] || id); };
    var recIds = Object.keys(recs);
    if (recIds.length) {
      var rl = el('ul', { class: 'pc-recs' });
      recIds.forEach(function (id) { rl.appendChild(el('li', null, [el('strong', { text: labelOf(id) }), el('p', { text: recs[id] })])); });
      out.appendChild(section(c_title('Cover to consider adding'), rl));
    }

    var optIds = Object.keys(opts);
    if (optIds.length) {
      var grid = el('div', { class: 'pc-ins' });
      optIds.forEach(function (id) {
        var o = opts[id], kids = [el('h4', { text: o.label })];
        if (o.verified.length) {
          var vu = el('ul');
          o.verified.forEach(function (i) { vu.appendChild(el('li', null, [i.name + (i.product ? ': ' + i.product : ''), i.partner ? el('span', { class: 'pc-tag', text: 'Partner' }) : null])); });
          kids.push(vu, el('p', { class: 'pc-small', text: o.verified_note }));
        }
        if (o.register.length) {
          var ru = el('ul');
          o.register.forEach(function (i, k) { ru.appendChild(el('li', { class: k >= 5 ? 'pc-more-ins' : null, hidden: k >= 5 }, [i.name, i.partner ? el('span', { class: 'pc-tag', text: 'Partner' }) : null])); });
          kids.push(ru);
          if (o.register.length > 5) {
            var more = el('button', { type: 'button', class: 'pc-link', text: 'Show all ' + o.register.length + ' licensed insurers' });
            more.addEventListener('click', function () { ru.querySelectorAll('[hidden]').forEach(function (li) { li.hidden = false; }); more.remove(); });
            kids.push(more);
          }
          kids.push(el('p', { class: 'pc-small', text: o.register_note }));
        }
        grid.appendChild(el('div', { class: 'pc-ins-card' }, kids));
      });
      out.appendChild(section(c_title('Insurers in the market for this cover'), grid));
    }

    if ((R.questions_to_ask || []).length) {
      var q = list(R.questions_to_ask, 'pc-numbered', 'ol');
      var copy = el('button', { type: 'button', class: 'pc-link', text: 'Copy questions', onclick: function () {
        if (navigator.clipboard) navigator.clipboard.writeText(R.questions_to_ask.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n')).then(function () { copy.textContent = 'Copied'; });
      } });
      out.appendChild(section(c_title('Questions to ask your insurer'), [q, copy]));
    }

    out.appendChild(el('div', { class: 'pc-next' }, [
      el('p', { text: R.next_step || '' }),
      el('div', { class: 'pc-actions' }, [
        el('a', { class: 'pc-btn pc-primary', href: (d.cta && d.cta.url) || B.questionnaire_url, target: '_blank', rel: 'noopener', text: B.ui.cta_primary }),
        el('a', { class: 'pc-btn', href: waLink(R.headline), target: '_blank', rel: 'noopener', text: 'WhatsApp ' + localNum(B.contact.whatsapp) }),
        el('a', { class: 'pc-btn', href: telLink(), text: 'Call or text ' + localNum(B.contact.phone) }),
      ]),
      el('p', { class: 'pc-small pc-onnavy', text: 'Opening the questionnaire or WhatsApp sends nothing from this review. Your document and answers stay here unless you choose to share them.' }),
    ]));
    out.appendChild(this.leadForm(d, R, recIds));

    out.appendChild(el('div', { class: 'pc-actions pc-noprint' }, [
      el('button', { type: 'button', class: 'pc-btn', text: B.ui.brief_label, onclick: function () { download(brief(d), B.ui.brief_file); } }),
      el('button', { type: 'button', class: 'pc-btn', text: 'Print or save as PDF', onclick: function () { document.body.classList.add('pc-printing'); window.print(); setTimeout(function () { document.body.classList.remove('pc-printing'); }, 500); } }),
      el('button', { type: 'button', class: 'pc-link', text: 'Review another document', onclick: function () { self.files = []; self.renderForm(); } }),
    ]));
    out.appendChild(el('p', { class: 'pc-disclaimer', text: d.disclaimer || '' }));
    this.host.appendChild(out);
    if (this.host.scrollIntoView) this.host.scrollIntoView({ behavior: 'smooth', block: 'start' });

    function evidenceLine(e) {
      if (!e || (!e.quote && !e.detail)) return null;
      var where = e.page ? 'Page ' + e.page + ': ' : '';
      var how = e.kind === 'verified' ? ' ✓ matched to your document' : e.kind === 'photo' || e.kind === 'scan' ? ' · read from a photo or scan, please check the wording' : '';
      return el('span', { class: 'pc-evidence' }, [where, e.quote ? '“' + e.quote + '”' : e.detail, el('em', { text: how })]);
    }
    function c_title(t) { return el('h3', { class: 'pc-section-title', text: t }); }
    function section(title, body) { return el('section', { class: 'pc-section' }, [title].concat(body instanceof Array ? body : [body])); }
    function list(arr, cls, tag) { var u = el(tag || 'ul', { class: cls }); arr.forEach(function (s) { u.appendChild(el('li', { text: s })); }); return u; }
  };

  function brief(d) {
    var R = d.report || {}, F = d.facts || {}, L = [];
    L.push(B.legal_name + ' · ' + B.ui.brief_title);
    L.push('Prepared ' + new Date().toISOString().slice(0, 10) + ' · review ' + (d.id || '').slice(0, 8));
    L.push('Prepared from the uploaded documents only. Confirm all terms with the insurer.', '');
    if (R.headline) L.push(R.headline, R.summary || '', '');
    if ((F.flags || []).length) { L.push('POINTS TO CHECK'); F.flags.forEach(function (f) { L.push('- [' + f.level + '] ' + f.text); }); L.push(''); }
    if ((F.compulsory || []).length) { L.push('COMPULSORY COVER'); F.compulsory.forEach(function (c) { L.push('- ' + c.label + ': ' + c.status.replace(/_/g, ' ')); }); L.push(''); }
    (F.comparisons || []).forEach(function (c) {
      L.push('PRICES: ' + c.class_label + (c.comparable ? '' : ' (not compared: ' + c.reasons.join(' ') + ')'));
      c.rows.forEach(function (r) { L.push('- #' + r.key + ' ' + [r.insurer, r.product, r.label].filter(Boolean).join(' / ') + ': ' + (r.amount != null ? money(r.amount, r.currency) + ' ' + (r.frequency || '') : 'no price') + (r.annual_premium != null ? ' (per year ' + money(r.annual_premium, r.currency) + ')' : '') + (r.excess != null ? ', excess ' + money(r.excess, r.currency) : '')); });
      L.push('');
    });
    (R.policies || []).forEach(function (p) {
      var f = (F.documents || []).filter(function (x) { return x.index === p.index; })[0] || {};
      L.push('DOCUMENT ' + p.index + ': ' + p.title + ' (' + (f.class_label || '') + ', ' + (f.kind || '') + ')');
      if (f.dates) L.push('  Dates: start ' + (f.dates.period_start || f.dates.proposed_start || 'not shown') + ', end ' + (f.dates.period_end || 'not shown') + (f.dates.retroactive_date ? ', retroactive ' + f.dates.retroactive_date : '') + (f.dates.quote_valid_until ? ', quote valid until ' + f.dates.quote_valid_until : ''));
      (p.strengths || []).forEach(function (s) { L.push('  + ' + s.text + ref(s.evidence)); });
      (p.gaps || []).forEach(function (g) { L.push('  - [' + g.status.replace('_', ' ') + '] ' + g.title + ': ' + g.what_to_add + ref(g.evidence)); });
      (f.to_confirm || []).forEach(function (t) { L.push('  ? not shown: ' + t.label); });
      L.push('');
    });
    if ((R.questions_to_ask || []).length) { L.push('QUESTIONS'); R.questions_to_ask.forEach(function (q, i) { L.push((i + 1) + '. ' + q); }); }
    return L.join('\n');
    function ref(e) { return e && e.quote ? ' [p.' + (e.page || '?') + ': "' + e.quote + '"' + (e.kind === 'verified' ? ', matched' : ', check') + ']' : ''; }
  }
  function download(text, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  App.prototype.leadForm = function (d, R, recIds) {
    var name = el('input', { type: 'text', placeholder: 'Name', autocomplete: 'name' });
    var phone = el('input', { type: 'tel', placeholder: 'Phone or WhatsApp', autocomplete: 'tel' });
    var email = el('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' });
    var ok = el('input', { type: 'checkbox', id: 'pc-lead-' + Math.random().toString(36).slice(2) });
    var msg = el('p', { class: 'pc-small', role: 'status' });
    var send = el('button', { type: 'button', class: 'pc-btn', text: 'Call me back' });
    send.addEventListener('click', function () {
      if (!ok.checked) { msg.textContent = 'Please tick the box so we can contact you.'; return; }
      if (!phone.value.trim() && !email.value.trim()) { msg.textContent = 'Please add a phone number or email.'; return; }
      send.disabled = true;
      post('lead', { consent: true, name: name.value, phone: phone.value, email: email.value, review_id: d.id, summary: (R.headline || '') + ' — ' + (R.summary || ''), covers: recIds }).then(function (j) {
        msg.textContent = j.ok ? 'Thank you. We\'ll be in touch within one working day.' : (j.message || 'Please try WhatsApp instead.');
        if (!j.ok) send.disabled = false;
      }).catch(function () { msg.textContent = 'Please try WhatsApp instead.'; send.disabled = false; });
    });
    return el('details', { class: 'pc-lead pc-noprint' }, [
      el('summary', { text: 'Prefer a call? Leave your details' }),
      el('div', { class: 'pc-lead-grid' }, [name, phone, email]),
      el('label', { class: 'pc-consent', for: ok.id }, [ok, el('span', { text: 'I agree that ' + B.short_name + ' may contact me about this review. Only my contact details and the review summary are shared, not my document.' })]),
      send, msg,
    ]);
  };

  // ---------- mounting ----------
  function openModal() {
    var existing = document.querySelector('.pc-modal');
    if (existing) { existing.hidden = false; existing.querySelector('.pc-modal-box').focus(); return; }
    var box = el('div', { class: 'pc-modal-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': B.product_name, tabindex: '-1' });
    var close = el('button', { type: 'button', class: 'pc-close pc-noprint', 'aria-label': 'Close', text: '×' });
    var host = el('div');
    box.appendChild(close); box.appendChild(host);
    var modal = el('div', { class: 'pc-modal' }, [box]);
    function hide() { modal.hidden = true; document.documentElement.classList.remove('pc-lock'); }
    close.addEventListener('click', hide);
    modal.addEventListener('click', function (e) { if (e.target === modal) hide(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) hide(); });
    document.body.appendChild(modal);
    document.documentElement.classList.add('pc-lock');
    new App(host);
    box.focus();
  }

  function ribbon() {
    if (!LIVE || C.ribbon === false) return;
    try { if (sessionStorage.getItem('pc-ribbon-off')) return; } catch (e) {}
    var r = el('div', { class: 'pc-ribbon pc-noprint', role: 'region', 'aria-label': B.product_name }, [
      el('span', { class: 'pc-ribbon-dot', 'aria-hidden': 'true' }),
      el('span', { class: 'pc-ribbon-text', text: B.ui.ribbon }),
      el('button', { type: 'button', class: 'pc-ribbon-cta', text: B.ui.ribbon_cta, onclick: openModal }),
      el('button', { type: 'button', class: 'pc-ribbon-x', 'aria-label': 'Dismiss', text: '×', onclick: function () {
        r.remove(); try { sessionStorage.setItem('pc-ribbon-off', '1'); } catch (e) {}
      } }),
    ]);
    document.body.insertBefore(r, document.body.firstChild);
  }

  // The tool only appears once the service reports it is ready (API key added).
  function checkReady() {
    if (!C.endpoint) return Promise.resolve(false);
    try { if (sessionStorage.getItem('pc-ready') === '1') return Promise.resolve(true); } catch (e) {}
    var url = GAS ? C.endpoint : C.endpoint.replace(/\/$/, '') + '/health';
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      var ok = !!(j && j.ok && j.ready);
      try { if (ok) sessionStorage.setItem('pc-ready', '1'); else sessionStorage.removeItem('pc-ready'); } catch (e) {} // only remember 'ready', so switching on shows at once
      return ok;
    }).catch(function () { return false; });
  }
  function init() {
    var openers = document.querySelectorAll('[data-policy-check-open]');
    openers.forEach(function (n) { n.hidden = true; n.style.display = 'none'; });
    checkReady().then(function (ready) {
      LIVE = ready;
      document.querySelectorAll('[data-policy-check]').forEach(function (n) { new App(n); });
      if (!LIVE) return;
      openers.forEach(function (n) {
        n.hidden = false; n.style.display = '';
        n.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
      });
      if (!document.querySelector('[data-policy-check]')) ribbon();
      if (/[?#&](policy-check|sentinel)\b/.test(location.search + location.hash) && !document.querySelector('[data-policy-check]')) openModal();
    });
  }
  window.PolicyCheck = { open: openModal };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
