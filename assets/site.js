/* Current — shared site behavior (v2)
   One cached file for all pages: nav, reveals, counters, lightbox,
   filters, quote form, conversion tracking. No libraries. */
(function () {
  'use strict';

  /* Paste the real Formspree endpoint here when created, e.g.
     'https://formspree.io/f/abcdwxyz'. Empty = email-app fallback. */
  var QUOTE_ENDPOINT = '';

  var doc = document, root = doc.documentElement;
  root.classList.add('js');

  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var FINE = window.matchMedia ? matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  var AR = root.getAttribute('dir') === 'rtl';

  /* ---------- conversion event tracking (no-op until analytics lands) ---------- */
  function track(name, props) {
    try {
      if (window.plausible) window.plausible(name, { props: props || {} });
      else if (window.gtag) window.gtag('event', name, props || {});
    } catch (e) { /* never break the page for analytics */ }
  }
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a') : null;
    if (!a || !a.href) return;
    if (a.href.indexOf('wa.me') > -1) track('whatsapp_click', { page: location.pathname });
    else if (a.href.indexOf('tel:') === 0) track('call_click', { page: location.pathname });
    else if (/\.pdf($|\?)/.test(a.href)) track('profile_download', { page: location.pathname });
  });

  /* ---------- header ---------- */
  var hdr = doc.getElementById('hdr');
  addEventListener('scroll', function () {
    if (hdr) hdr.classList.toggle('scrolled', scrollY > 10);
  }, { passive: true });

  /* ---------- mobile nav (keyboard + screen-reader aware) ---------- */
  var mnav = doc.getElementById('mnav'),
      burger = doc.getElementById('burger'),
      mclose = doc.getElementById('mclose');
  function navOpen() {
    if (!mnav) return;
    mnav.classList.add('open');
    doc.body.classList.add('nav-open');
    doc.body.style.overflow = 'hidden';
    if (burger) burger.setAttribute('aria-expanded', 'true');
    if (mclose) mclose.focus();
  }
  function navClose() {
    if (!mnav || !mnav.classList.contains('open')) return;
    mnav.classList.remove('open');
    doc.body.classList.remove('nav-open');
    doc.body.style.overflow = '';
    if (burger) { burger.setAttribute('aria-expanded', 'false'); burger.focus(); }
  }
  if (burger && mnav) {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-controls', 'mnav');
    mnav.setAttribute('role', 'dialog');
    mnav.setAttribute('aria-modal', 'true');
    burger.onclick = navOpen;
  }
  if (mclose) {
    /* its only content is a bare multiplication sign, which screen readers
       announce as a symbol or skip. Named the same way the lightbox close is. */
    mclose.setAttribute('aria-label', AR ? 'إغلاق القائمة' : 'Close menu');
    mclose.innerHTML = '<span aria-hidden="true">&#10005;</span>';
    mclose.onclick = navClose;
  }
  if (mnav) mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', navClose); });

  /* ---------- reveal on scroll (batch-scoped stagger) ---------- */
  var revealTargets = [].slice.call(doc.querySelectorAll('.reveal'));
  var choreo = [].slice.call(doc.querySelectorAll('.steps, .jtl'));
  function show(el) { el.classList.add('in'); }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries, obs) {
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      batch.sort(function (a, b) {
        return (a.boundingClientRect.top - b.boundingClientRect.top) ||
               (a.boundingClientRect.left - b.boundingClientRect.left);
      });
      batch.forEach(function (e, i) {
        var el = e.target;
        if (!REDUCED.matches && el.classList.contains('reveal')) {
          var step = matchMedia('(max-width: 560px)').matches ? Math.min(i, 2) : Math.min(i, 6);
          el.style.setProperty('--d', (step * 70) + 'ms');
          el.addEventListener('transitionend', function te() {
            el.style.removeProperty('--d');
            el.removeEventListener('transitionend', te);
          });
        }
        show(el);
        obs.unobserve(el);
      });
    }, { threshold: 0, rootMargin: '0px 0px -6% 0px' });
    revealTargets.concat(choreo).forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.concat(choreo).forEach(show);
  }
  /* safety nets: content must never stay hidden */
  function seen() {
    var vh = innerHeight || root.clientHeight || 800;
    revealTargets.concat(choreo).forEach(function (el) {
      if (el.getBoundingClientRect().top < vh) show(el);
    });
  }
  seen();
  addEventListener('load', seen);
  doc.addEventListener('focusin', function (e) {
    var r = e.target.closest ? e.target.closest('.reveal') : null;
    if (r) show(r);
  });

  /* ---------- animated stat counters ---------- */
  function initCounters() {
    var nums = [].slice.call(doc.querySelectorAll('.stat .num, .hstat b'));
    if (!nums.length) return;
    nums.forEach(function (el) {
      if (el.closest('.home .stats')) return; /* homepage numbers roll like an odometer (motion v6) */
      var node = el.firstChild;
      if (!node || node.nodeType !== 3) return;
      var m = /^\s*(\d+)/.exec(node.nodeValue);
      if (!m) return;
      var target = parseInt(m[1], 10);
      if (!isFinite(target) || target < 2) return;
      if (REDUCED.matches || !('IntersectionObserver' in window)) return; /* keep final value */
      var cio = new IntersectionObserver(function (es, o) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          o.unobserve(el);
          var w = el.getBoundingClientRect().width;
          if (w) el.style.minWidth = Math.ceil(w) + 'px'; /* no layout shift while counting */
          var t0 = null, DUR = 1300;
          function tick(ts) {
            if (!t0) t0 = ts;
            var p = Math.min((ts - t0) / DUR, 1);
            var eased = 1 - Math.pow(2, -10 * p);
            node.nodeValue = String(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
            else { node.nodeValue = String(target); el.style.minWidth = ''; }
          }
          node.nodeValue = '0';
          requestAnimationFrame(tick);
        });
      }, { threshold: 0.5 });
      cio.observe(el);
    });
  }
  initCounters();

  /* ---------- magnetic primary CTAs (desktop pointers only) ---------- */
  if (FINE.matches && !REDUCED.matches) {
    [].slice.call(doc.querySelectorAll('.btn-primary, .btn-wa')).forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) / (r.width / 2);
        var dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        btn.style.transition = 'transform 80ms linear';
        btn.style.transform = 'translate(' + (dx * 4).toFixed(1) + 'px,' + (dy * 4).toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.transition = 'transform .4s cubic-bezier(.34,1.56,.64,1)';
        btn.style.transform = '';
      });
    });
  }

  /* ---------- lightbox (keyboard accessible) ---------- */
  var lb = doc.querySelector('.lightbox');
  if (lb) {
    /* the image is created here, not shipped as an empty <img> in markup */
    var lbi = lb.querySelector('img');
    if (!lbi) { lbi = doc.createElement('img'); lbi.alt = ''; lb.appendChild(lbi); }
    var lastTrigger = null;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', AR ? 'عرض الصورة' : 'Image viewer');
    var lbx = lb.querySelector('.x');
    if (lbx) { lbx.setAttribute('role', 'button'); lbx.setAttribute('tabindex', '0'); lbx.setAttribute('aria-label', AR ? 'إغلاق' : 'Close'); }
    function lbOpen(g) {
      lastTrigger = g;
      lbi.src = g.dataset.full || g.src;
      lbi.alt = g.alt || '';
      lb.classList.add('open');
      if (lbx) lbx.focus();
    }
    function lbClose() {
      lb.classList.remove('open');
      if (lastTrigger) lastTrigger.focus();
    }
    doc.querySelectorAll('.gallery img').forEach(function (g) {
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      g.addEventListener('click', function () { lbOpen(g); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbOpen(g); }
      });
    });
    lb.addEventListener('click', function (e) { if (e.target !== lbi) lbClose(); });
    if (lbx) lbx.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbClose(); }
    });
  }

  /* one Escape handler for nav + lightbox */
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    navClose();
    if (lb && lb.classList.contains('open')) {
      lb.classList.remove('open');
    }
  });

  /* ---------- projects filter (with View Transitions when available) ---------- */
  var fbtns = doc.querySelectorAll('.fbtn');
  /* each chip carries how many projects it holds; the plain label is kept
     for the count line and the sector diagram */
  fbtns.forEach(function (b) {
    var had = b.querySelector('.fn');
    b.dataset.label = (had ? b.firstChild.textContent : b.textContent).trim();
    if (had) return;
    var n = b.dataset.f === 'all' ? doc.querySelectorAll('#pgrid .proj').length
                                  : doc.querySelectorAll('#pgrid .proj[data-cat="' + b.dataset.f + '"]').length;
    if (n) { var sp = doc.createElement('span'); sp.className = 'fn'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = n; b.appendChild(sp); }
  });
  /* after every filter: the first card showing becomes the wide feature,
     and the live count says how many are showing */
  var pgrid = doc.getElementById('pgrid'), pcount = null;
  if (pgrid) {
    pcount = doc.createElement('p');
    pcount.className = 'pcount';
    pcount.setAttribute('aria-live', 'polite');
    pgrid.parentNode.insertBefore(pcount, pgrid);
    [].slice.call(pgrid.querySelectorAll('.proj')).forEach(function (c, i) {
      if (!REDUCED.matches) c.style.viewTransitionName = 'pcard-' + i;
    });
  }
  var pgridSync = function () {
    if (!pgrid) return;
    var all = [].slice.call(pgrid.querySelectorAll('.proj'));
    var shown = all.filter(function (c) { return !c.classList.contains('hide'); });
    if (pcount.nextSibling !== pgrid) pgrid.parentNode.insertBefore(pcount, pgrid);
    all.forEach(function (c) {
      var on = c === shown[0], im = c.querySelector('img');
      c.classList.toggle('feat', on);
      if (im) {
        if (!im.dataset.sizes) im.dataset.sizes = im.getAttribute('sizes') || '';
        im.setAttribute('sizes', on ? '100vw' : im.dataset.sizes);
      }
    });
    var act = doc.querySelector('.fbtn.active');
    var label = act && act.dataset.f !== 'all' ? ' · ' + (act.dataset.label || act.textContent.trim()) : '';
    pcount.textContent = (AR ? 'عرض ' + shown.length + ' من ' + all.length + ' مشروعًا'
                             : 'Showing ' + shown.length + ' of ' + all.length + ' projects') + label;
  };
  pgridSync();
  var fitChips = function (b) {
    var row = b.parentNode;
    if (row.scrollWidth > row.clientWidth + 2) {
      var x = b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2;
      row.scrollTo({ left: x, behavior: REDUCED.matches ? 'auto' : 'smooth' });
    }
    if (getComputedStyle(row).position !== 'sticky' || !pcount) return;
    /* moving up brings the header back, so leave room for it as well */
    var h = doc.querySelector('.hdr'), stuck = (h ? h.offsetHeight : 0) + row.offsetHeight;
    var top = pcount.getBoundingClientRect().top;
    if (top < stuck) scrollTo({ top: scrollY + top - stuck - 4, behavior: 'instant' });
  };
  if (fbtns.length) {
    fbtns.forEach(function (b) {
      b.setAttribute('aria-pressed', b.classList.contains('active'));
      b.onclick = function () {
        var apply = function () {
          fbtns.forEach(function (x) { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
          b.classList.add('active'); b.setAttribute('aria-pressed', 'true');
          var f = b.dataset.f;
          doc.querySelectorAll('#pgrid .proj').forEach(function (p) {
            p.classList.toggle('hide', f !== 'all' && p.dataset.cat !== f);
          });
          pgridSync();
          fitChips(b);
        };
        if (doc.startViewTransition && !REDUCED.matches) doc.startViewTransition(apply).ready.catch(function () {});
        else apply();
      };
    });
  }

  /* ---------- mobile menu v2: search, focus trap, current page ---------- */
  if (mnav) {
    /* keep Tab inside the open menu */
    mnav.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = [].slice.call(mnav.querySelectorAll('a[href],button,input')).filter(function (el) {
        return el.offsetParent !== null && !el.closest('[hidden]');
      });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    /* mark where the visitor is */
    var here = location.pathname.split('/').pop() || 'index.html';
    mnav.querySelectorAll('.mnav-list a').forEach(function (a) {
      if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
    });
    /* search over every project and service; Arabic is normalised so
       hamza, taa marbuta and diacritics don't block a match */
    var q = doc.getElementById('mnav-q'),
        res = mnav.querySelector('.mnav-results'),
        groups = mnav.querySelector('.mnav-groups');
    if (q && res && groups) {
      var norm = function (s) {
        return String(s).toLowerCase()
          .replace(/[ً-ْـ]/g, '')
          .replace(/[أإآ]/g, 'ا')
          .replace(/ة/g, 'ه').replace(/ى/g, 'ي')
          .replace(/[^\w؀-ۿ]+/g, ' ').trim();
      };
      var rows = [].slice.call(res.querySelectorAll('li')).map(function (li) {
        var a = li.querySelector('a');
        return { li: li, k: norm(a.getAttribute('data-k') + ' ' + a.textContent) };
      });
      var count = res.querySelector('.mnav-count'), none = res.querySelector('.mnav-none');
      var tpl = count ? count.getAttribute('data-tpl') : '{n}';
      var run = function () {
        var terms = norm(q.value).split(' ').filter(Boolean);
        var on = terms.length > 0;
        res.hidden = !on; groups.hidden = on;
        if (!on) return;
        var n = 0;
        rows.forEach(function (r) {
          var hit = terms.every(function (t) { return r.k.indexOf(t) > -1; });
          r.li.hidden = !hit; if (hit) n++;
        });
        if (count) count.textContent = n ? tpl.replace('{n}', n) : '';
        if (none) none.hidden = n > 0;
      };
      q.addEventListener('input', run);
      q.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var hit = rows.filter(function (r) { return !r.li.hidden; })[0];
        if (hit && !res.hidden) { e.preventDefault(); hit.li.querySelector('a').click(); }
      });
      /* clear the search once the menu closes, so it reopens on the groups */
      mnav.addEventListener('transitionend', function (e) {
        if (e.target === mnav && !mnav.classList.contains('open') && q.value) { q.value = ''; run(); }
      });
    }
  }

  /* projects index: ?f=energy opens pre-filtered (linked from the menu) */
  try {
    var pf = new URLSearchParams(location.search).get('f');
    if (pf) {
      var fb = doc.querySelector('.fbtn[data-f="' + pf.replace(/[^a-z]/g, '') + '"]');
      /* applied directly, not via click: a View Transition started during
         page load can be skipped, which left the grid unfiltered */
      if (fb) {
        fbtns.forEach(function (x) { x.classList.toggle('active', x === fb); x.setAttribute('aria-pressed', x === fb); });
        doc.querySelectorAll('#pgrid .proj').forEach(function (p) {
          p.classList.toggle('hide', p.dataset.cat !== fb.dataset.f);
        });
        pgridSync();
        requestAnimationFrame(function () {
          var row = fb.parentNode;
          if (row.scrollWidth > row.clientWidth + 2) row.scrollLeft = fb.offsetLeft - (row.clientWidth - fb.offsetWidth) / 2;
        });
      }
    }
  } catch (err) { /* no URLSearchParams: show all */ }

  /* ---------- sticky mobile bar: entrance + stay out of the form's way ---------- */
  var mbar = doc.querySelector('.mbar');
  if (mbar) {
    setTimeout(function () { mbar.classList.add('on'); }, REDUCED.matches ? 0 : 450);
    var quoteCard = doc.getElementById('quote');
    if (quoteCard && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { mbar.classList.toggle('tuck', e.isIntersecting); });
      }, { threshold: 0.15 }).observe(quoteCard);
    }
  }

  /* ---------- quote form: service-aware WhatsApp builder ----------
     The visitor picks a service and gets two questions written for that
     scope. On submit every filled field is read back in DOM order, label
     included, so the WhatsApp text (and the email fallback) always says
     exactly what the form showed, in the page's own language. */
  var WA_NUMBER = '201069668444';
  function L(en, ar) { return AR ? ar : en; }
  var B_IND = [L('Industrial or oil & gas', 'صناعي أو بترول وغاز'), L('Commercial or office', 'تجاري أو إداري'), L('Residential', 'سكني'), L('Public or government', 'حكومي أو عام')];
  var FLOORS = [L('Single storey', 'دور واحد'), L('2 to 4 floors', 'من 2 إلى 4 أدوار'), L('5 to 10 floors', 'من 5 إلى 10 أدوار'), L('More than 10 floors', 'أكثر من 10 أدوار')];
  var AREA = {
    site: L('Approx. site area', 'مساحة الموقع التقريبية'),
    foot: L('Approx. footprint', 'المساحة التقريبية للمسقط'),
    built: L('Approx. built-up area', 'المساحة المبنية التقريبية'),
    space: L('Approx. space area', 'المساحة التقريبية للفراغ')
  };
  /* index = position in the service <select> (1-based, same in EN and AR) */
  var QX = {
    1: { area: 'site', q: [
      { n: 'works', multi: 1, l: L('Type of works', 'نوع الأعمال'), o: [L('Grading & earthworks', 'تسوية وأعمال حفر'), L('Roads & paving', 'طرق ورصف'), L('Foundations & piling', 'أساسات وخوازيق'), L('Water & drainage networks', 'شبكات مياه وصرف'), L('Site prep for a plant', 'تجهيز موقع لمنشأة')] },
      { n: 'site', l: L('Site condition', 'حالة الموقع'), o: [L('Greenfield', 'أرض فضاء جديدة'), L('Existing or operating facility', 'منشأة قائمة أو قيد التشغيل'), L('Remote or desert site', 'موقع ناءٍ أو صحراوي')] }] },
    2: { area: 'foot', q: [
      { n: 'structure', l: L('Structure type', 'نوع المنشأ'), o: [L('Steel warehouse or workshop', 'مستودع أو ورشة بهيكل معدني'), L('Reinforced-concrete building', 'مبنى خرساني مسلح'), L('Industrial structure or pipe rack', 'منشأ صناعي أو حوامل مواسير'), L('Foundations & equipment bases', 'أساسات وقواعد معدات')] },
      { n: 'height', l: L('Height', 'الارتفاع'), o: [L('Single storey', 'دور واحد'), L('High-bay (over 12 m)', 'ارتفاع عالٍ (أكثر من 12 م)'), L('2 to 4 floors', 'من 2 إلى 4 أدوار'), L('5 floors or more', '5 أدوار فأكثر')] }] },
    3: { area: 'built', q: [
      { n: 'building', l: L('Building type', 'نوع المبنى'), o: B_IND.concat([L('Healthcare or education', 'صحي أو تعليمي')]) },
      { n: 'systems', multi: 1, l: L('Systems needed', 'الأنظمة المطلوبة'), o: [L('HVAC', 'تكييف وتهوية'), L('Power & lighting', 'قوى وإنارة'), L('Plumbing & drainage', 'سباكة وصرف'), L('Firefighting & alarm', 'مكافحة وإنذار حريق'), L('Low current (ELV)', 'تيار خفيف')] }] },
    4: { area: 'built', q: [
      { n: 'type', l: L('Project type', 'نوع المشروع'), o: B_IND },
      { n: 'scope', multi: 1, l: L('Scope', 'النطاق'), o: [L('Civil & structure', 'مدني وإنشائي'), L('MEP', 'كهروميكانيك'), L('Finishes', 'تشطيبات'), L('Full turnkey', 'تسليم مفتاح كامل')] }] },
    5: { area: 'site', q: [
      { n: 'facility', l: L('Facility type', 'نوع المنشأة'), o: [L('Oil & gas base or camp', 'قاعدة أو معسكر بترول وغاز'), L('Factory or process plant', 'مصنع أو وحدة إنتاج'), L('Workshop or warehouse', 'ورشة أو مستودع'), L('Utilities (water, power)', 'مرافق (مياه، كهرباء)')] },
      { n: 'live', l: L('Site status', 'حالة الموقع'), o: [L('New site', 'موقع جديد'), L('Live operating facility (permits, HSE)', 'منشأة قيد التشغيل (تصاريح وسلامة)')] }] },
    6: { area: 'built', q: [
      { n: 'building', l: L('Building type', 'نوع المبنى'), o: [L('Office', 'إداري'), L('Retail or mall', 'تجاري أو مول'), L('Hotel or hospitality', 'فندقي أو ضيافة'), L('Mixed-use', 'متعدد الاستخدامات')] },
      { n: 'floors', l: L('Floors', 'عدد الأدوار'), o: FLOORS }] },
    7: { area: 'built', q: [
      { n: 'stage', l: L('Design stage', 'مرحلة التصميم'), o: [L('Brief or idea only', 'فكرة أو متطلبات فقط'), L('Concept design', 'تصميم مبدئي'), L('Design needs completing', 'تصميم يحتاج استكمالًا')] },
      { n: 'facility', l: L('Facility type', 'نوع المنشأة'), o: B_IND }] },
    8: { area: 'space', q: [
      { n: 'space', l: L('Space type', 'نوع الفراغ'), o: [L('Office', 'مكتب'), L('Retail', 'محل تجاري'), L('Hospitality', 'ضيافة'), L('Other', 'أخرى')] },
      { n: 'cond', l: L('Current condition', 'الحالة الحالية'), o: [L('Shell & core', 'هيكل خام'), L('Existing fit-out to strip', 'تشطيبات قائمة تُزال'), L('Partly fitted', 'مشطّب جزئيًا')] }] },
    9: { area: 'built', q: [
      { n: 'housing', l: L('Housing type', 'نوع الإسكان'), o: [L('Staff camp or workforce housing', 'معسكر أو سكن عمال'), L('Residential compound', 'كمبوند سكني'), L('Villas', 'فلل'), L('Apartment buildings', 'عمارات سكنية')] },
      { n: 'units', l: L('Units or beds', 'عدد الوحدات أو الأسرّة'), o: [L('Under 50', 'أقل من 50'), L('50 to 200', 'من 50 إلى 200'), L('200 to 1,000', 'من 200 إلى 1,000'), L('Over 1,000', 'أكثر من 1,000')] }] },
    10: { area: 'built', q: [
      { n: 'facility', l: L('Facility type', 'نوع المنشأة'), o: B_IND },
      { n: 'inuse', l: L('During works', 'أثناء التنفيذ'), o: [L('Must stay operational', 'يجب أن تظل قيد التشغيل'), L('Can be vacated', 'يمكن إخلاؤها')] }] },
    11: { other: 1, q: [] }
  };
  var uid = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function qHtml(q) {
    var id = 'qx-' + q.n + '-' + (++uid);
    if (q.multi) {
      return '<fieldset class="field qx-multi" data-multi><legend>' + esc(q.l) + '</legend><div class="chips">' +
        q.o.map(function (o) { return '<label class="chip"><input type="checkbox" name="' + q.n + '" value="' + esc(o) + '"><span>' + esc(o) + '</span></label>'; }).join('') +
        '</div></fieldset>';
    }
    return '<div class="field"><label for="' + id + '">' + esc(q.l) + '</label><select id="' + id + '" name="' + q.n + '" required><option value="">' +
      esc(L('Choose', 'اختر')) + '</option>' + q.o.map(function (o) { return '<option>' + esc(o) + '</option>'; }).join('') + '</select></div>';
  }
  /* form labels are questions; the message reads better with nouns */
  var MSG_LABEL = { service: L('Service', 'الخدمة'), country: L('Country', 'الدولة'), role: L('Role', 'الدور') };
  function fieldLabel(el) {
    if (MSG_LABEL[el.name]) return MSG_LABEL[el.name];
    var box = el.closest('fieldset') || el.closest('.field');
    if (!box) return el.name;
    var lab = box.querySelector('legend') || box.querySelector('label');
    var c = lab.cloneNode(true);
    [].slice.call(c.querySelectorAll('.opt')).forEach(function (s) { s.remove(); });
    return c.textContent.trim();
  }
  var CONTACT = { name: 1, company: 1, email: 1, phone: 1 };
  /* Read the form back as [label, value] rows, project first, contact after */
  function rows(f) {
    var proj = [], you = [], seen = {};
    [].slice.call(f.elements).forEach(function (el) {
      var n = el.name;
      if (!n || n.charAt(0) === '_' || n === 'page' || el.type === 'submit' || seen[n]) return;
      var v;
      if (el.type === 'checkbox') {
        seen[n] = 1;
        v = [].slice.call(f.querySelectorAll('input[name="' + n + '"]:checked')).map(function (c) { return c.value; }).join(', ');
      } else v = (el.value || '').trim();
      if (!v) return;
      (CONTACT[n] ? you : proj).push([fieldLabel(el), v, n]);
    });
    return { proj: proj, you: you };
  }
  function compose(f, bold) {
    var NL = String.fromCharCode(10), r = rows(f), b = bold ? '*' : '';
    function line(x) { return x[2] === 'message' ? b + x[0] + ':' + b + NL + x[1] : b + x[0] + ':' + b + ' ' + x[1]; }
    return b + L('Project inquiry from currentegypt.com', 'استفسار عن مشروع من currentegypt.com') + b + NL + NL +
      r.proj.map(line).join(NL) + (r.you.length ? NL + NL + r.you.map(line).join(NL) : '');
  }
  function waLink(f) { return 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(compose(f, true)); }
  function buildMailto(f) {
    var subj = encodeURIComponent(L('Project inquiry from ', 'استفسار عن مشروع من ') + ((f.elements.namedItem('company') || {}).value || (f.elements.namedItem('name') || {}).value || 'website'));
    return 'mailto:admin@currentegypt.com?subject=' + subj + '&body=' + encodeURIComponent(compose(f, false));
  }

  doc.querySelectorAll('form[data-quote]').forEach(function (f) {
    var sel = f.querySelector('select[name="service"]');
    var box = f.querySelector('[data-qx]');
    var more = f.querySelector('.qx-more');
    var msg = f.querySelector('textarea[name="message"]');
    var areaLab = f.querySelector('label[for="qf-area"]');
    var areaDefault = areaLab ? areaLab.textContent : '';

    function render() {
      var cfg = QX[sel.selectedIndex];
      if (box) {
        box.innerHTML = cfg && cfg.q.length ? '<div class="frow">' + cfg.q.map(qHtml).join('') + '</div>' : '';
        box.classList.toggle('on', !!(cfg && cfg.q.length));
      }
      if (areaLab) areaLab.textContent = cfg && cfg.area ? AREA[cfg.area] : areaDefault;
      if (msg) {
        var other = !!(cfg && cfg.other);
        msg.required = other;
        if (other && more) more.open = true;
      }
    }
    if (sel) sel.addEventListener('change', render);

    /* contextual prefill from ?service= / ?ref= */
    try {
      var qs = new URLSearchParams(location.search);
      var svc = qs.get('service'), ref = qs.get('ref');
      if (svc && sel) {
        [].slice.call(sel.options).forEach(function (o) {
          if (o.value && (o.value.toLowerCase().indexOf(svc.toLowerCase()) > -1 ||
              o.text.toLowerCase().indexOf(svc.toLowerCase()) > -1)) sel.value = o.value;
        });
      }
      if (ref && msg && !msg.value) {
        msg.value = (AR ? 'مشروع مشابه لـ: ' : 'Similar to: ') + ref;
        if (more) more.open = true;
      }
    } catch (err) { /* URLSearchParams unsupported: skip prefill */ }
    if (sel && sel.value) render();

    var pageField = f.querySelector('input[name="page"]');
    if (pageField) pageField.value = location.pathname;

    /* a checkbox group needs at least one tick; native `required` can't say that */
    function groupsOk() {
      var bad = null;
      [].slice.call(f.querySelectorAll('[data-multi]')).forEach(function (g) {
        var first = g.querySelector('input');
        var any = !!g.querySelector('input:checked');
        first.setCustomValidity(any ? '' : L('Pick at least one.', 'اختر خيارًا واحدًا على الأقل.'));
        if (!any && !bad) bad = first;
      });
      return bad;
    }
    f.addEventListener('change', function (e) {
      if (e.target.closest && e.target.closest('[data-multi]')) groupsOk();
    });

    /* validation runs in the submit handler, after group checks are fresh */
    f.noValidate = true;
    var via = 'wa';
    [].slice.call(f.querySelectorAll('button[type="submit"]')).forEach(function (b) {
      b.addEventListener('click', function () { via = b.value || 'wa'; });
    });

    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var hp = f.querySelector('input[name="_gotcha"]');
      if (hp && hp.value) return; /* bot */
      groupsOk();
      if (f.reportValidity && !f.reportValidity()) return;
      var btn = f.querySelector('button[value="' + via + '"]');
      var err = f.querySelector('.form-err');
      var wa = waLink(f), mail = buildMailto(f);
      function panel(title, body, href, label, cls, altHref, altLabel) {
        var card = f.closest('.cta-card') || f;
        card.innerHTML =
          '<div class="form-ok" tabindex="-1"><div class="tick">&#10003;</div><h3>' + title + '</h3><p>' + body + '</p>' +
          '<a class="btn ' + cls + '" target="_blank" rel="noopener" href="' + href + '">' + label + '</a>' +
          '<p class="fine"><a href="' + altHref + '" target="_blank" rel="noopener">' + altLabel + '</a></p></div>';
        var ok = card.querySelector('.form-ok');
        if (ok) ok.focus({ preventScroll: true });
      }
      if (via === 'wa') {
        /* Opening WhatsApp is not delivery: the visitor still has to press
           send there, so the panel says that instead of "received". */
        track('quote_whatsapp_opened', { page: location.pathname, service: sel ? sel.value : '' });
        var w = window.open(wa, '_blank');
        if (w) { try { w.opener = null; } catch (x) {} } else location.href = wa;
        panel(f.getAttribute('data-wa-title') || 'Almost there. Press send in WhatsApp.',
          f.getAttribute('data-wa-body') || 'We opened WhatsApp with your inquiry written out. Send it and our estimating team replies within one business day.',
          wa, f.getAttribute('data-wa-retry') || 'Open WhatsApp again', 'btn-wa',
          mail, f.getAttribute('data-mail-alt') || 'Send by email instead');
        return;
      }
      if (QUOTE_ENDPOINT) {
        var fd = new FormData(f);
        fd.append('summary', compose(f, false));
        if (btn) { btn.disabled = true; btn.setAttribute('data-label', btn.textContent); btn.innerHTML = '<span class="spin"></span>'; }
        fetch(QUOTE_ENDPOINT, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
          .then(function (r) {
            if (!r.ok) throw new Error('send failed');
            track('quote_submit', { page: location.pathname });
            panel(f.getAttribute('data-ok-title') || 'Inquiry received.', f.getAttribute('data-ok-body') || '',
              wa, f.getAttribute('data-ok-wa') || 'WhatsApp us now', 'btn-wa', wa, f.getAttribute('data-ok-wa') || 'WhatsApp us now');
          })
          .catch(function () {
            if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute('data-label') || 'Send'; }
            if (err) err.classList.add('show');
          });
        return;
      }
      /* No endpoint: this only OPENS the email app, so say exactly that. */
      track('quote_mailto_opened', { page: location.pathname });
      location.href = mail;
      panel(f.getAttribute('data-mail-title') || 'Almost there. Send the email.',
        f.getAttribute('data-mail-body') || 'We opened your email app with your details filled in. Send that message and we will reply within one business day.',
        mail, f.getAttribute('data-mail-retry') || 'Open my email app again', 'btn-primary',
        wa, f.getAttribute('data-ok-wa') || 'WhatsApp us now');
    });
  });
})();

/* Current — motion graphics (v3)
   A decorative layer, kept in its own closure so nothing above it changes.
   It injects the blueprint survey overlay that every hero carries, rebuilds
   the homepage trust strip as a continuous client marquee, marks the sector
   icons so the stylesheet can draw them, and drives the read-progress
   hairline on browsers without scroll-driven animations.

   Everything here is ornament. No content is created, every node is
   aria-hidden, and a page with JavaScript off is simply the page without
   the ornament. */
(function () {
  'use strict';

  var doc = document;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function node(markup) {
    var t = doc.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  }

  /* ---------- 1. survey overlay ----------
     A surveyor's plot that draws itself behind the headline: plot outline,
     interior division lines, then the two dimension lines, and finally the
     survey point pops in. Each path holds several subpaths, and because
     pathLength is normalised to 1 the dash sweeps through them in order, so
     one path is one drawing stage. */
  var SURVEY =
    '<div class="mg-survey" aria-hidden="true">' +
    '<svg viewBox="0 0 320 300" fill="none" focusable="false" preserveAspectRatio="xMidYMid meet">' +
      '<g stroke="currentColor" stroke-width="1.3" stroke-linecap="square">' +
        '<path data-draw="1" pathLength="1" d="M34 258V86h96V38h152v220z" opacity=".9"/>' +
        '<path data-draw="2" pathLength="1" d="M130 86v172M130 158h152M34 158h96" opacity=".42"/>' +
        '<path data-draw="3" pathLength="1" d="M34 282h248M34 274v16M282 274v16" opacity=".6"/>' +
        '<path data-draw="4" pathLength="1" d="M300 38v220M292 38h16M292 258h16" opacity=".6"/>' +
      '</g>' +
      '<g data-pop>' +
        '<circle cx="130" cy="158" r="4.5" fill="currentColor" opacity=".85"/>' +
        '<circle cx="130" cy="158" r="12" stroke="currentColor" stroke-width="1.3" opacity=".5"/>' +
      '</g>' +
    '</svg></div>';

  /* The same plot seen from above, drawn wide and short. This is what phones
     and tablets get, since the portrait version needs a column beside the
     headline that narrow screens do not have. The stylesheet swaps the two at
     1100px, and both carry the .mg-survey class so every rule below about
     drawing, reduced motion and print covers them without being repeated. */
  var BAND =
    '<div class="mg-survey mg-survey-band" aria-hidden="true">' +
    /* 360x76 is about 4.7:1, which is the shape of this strip on a phone, so
       the drawing fills the width instead of sitting small in the middle. */
    '<svg viewBox="0 0 360 76" fill="none" focusable="false" preserveAspectRatio="xMidYMax meet">' +
      '<g stroke="currentColor" stroke-width="1.3" stroke-linecap="square">' +
        '<path data-draw="1" pathLength="1" d="M24 50V22h104V10h208v40z" opacity=".9"/>' +
        '<path data-draw="2" pathLength="1" d="M128 22v28M128 36h208" opacity=".42"/>' +
        '<path data-draw="3" pathLength="1" d="M24 64h312M24 59v10M336 59v10" opacity=".6"/>' +
      '</g>' +
      '<g data-pop>' +
        '<circle cx="128" cy="36" r="3.5" fill="currentColor" opacity=".85"/>' +
        '<circle cx="128" cy="36" r="8" stroke="currentColor" stroke-width="1.3" opacity=".5"/>' +
      '</g>' +
    '</svg></div>';

  var hero = doc.querySelector('.hero') || doc.querySelector('.page-hero');
  if (hero && !hero.querySelector('.mg-survey')) {
    hero.appendChild(node(SURVEY));
    hero.appendChild(node(BAND));
  }

  /* ---------- 2. client marquee ----------
     Only where the full logo wall is also on the page, which is the homepage.
     The track is built from those same images and then filled a second time,
     so translating it by half its width loops seamlessly. The copies are
     decorative: each logo is already named, once, in the wall below. */
  (function marquee() {
    var strip = doc.querySelector('.trust .logo-row');
    if (!strip) return;
    var wall = doc.querySelectorAll('.logo-wall .cell img');
    if (wall.length < 10) return;

    var track = doc.createElement('div');
    track.className = 'mg-track';
    function fill() {
      [].forEach.call(wall, function (im) {
        var src = im.getAttribute('src');
        if (!src) return;
        var cell = doc.createElement('div');
        cell.className = 'cell';
        var copy = doc.createElement('img');
        copy.src = src;
        copy.alt = '';
        copy.loading = 'lazy';
        copy.decoding = 'async';
        cell.appendChild(copy);
        track.appendChild(cell);
      });
    }
    fill();
    fill();
    if (!track.childNodes.length) return;

    var box = doc.createElement('div');
    box.className = 'mg-marquee';
    box.setAttribute('aria-hidden', 'true');
    box.appendChild(track);
    strip.parentNode.replaceChild(box, strip);
  })();

  /* ---------- 3. sector icons draw themselves ----------
     Restricted to the decorative sector tiles. The small inline icons inside
     buttons, phone links and location lines are affordances, not ornament,
     and animating those would be noise. */
  [].forEach.call(doc.querySelectorAll('.sect .ic svg path, .sect .ic svg line, .sect .ic svg polyline'),
    function (p) {
      p.setAttribute('pathLength', '1');
      p.setAttribute('class', ((p.getAttribute('class') || '') + ' mg-ink').trim());
    });

  /* ---------- 4. read progress ----------
     Pure CSS where scroll-driven animations exist. This is the fallback for
     everywhere else, and it is skipped entirely when less motion is asked
     for, since the stylesheet hides the hairline in that case. */
  var native = window.CSS && CSS.supports && CSS.supports('animation-timeline', 'scroll()');
  if (!native && !REDUCED.matches) {
    var hdr = doc.getElementById('hdr');
    if (hdr) {
      var queued = false;
      var measure = function () {
        queued = false;
        var h = doc.documentElement.scrollHeight - innerHeight;
        hdr.style.setProperty('--mg-p', h > 0 ? Math.min(scrollY / h, 1).toFixed(4) : '0');
      };
      addEventListener('scroll', function () {
        if (!queued) { queued = true; requestAnimationFrame(measure); }
      }, { passive: true });
      addEventListener('resize', measure, { passive: true });
      measure();
    }
  }
})();

/* Current — motion graphics, phase 2 (v3)
   Where phase 1 drew ornament, this draws the facts the page already
   states: a project's span against the company's history, the portfolio
   across its sectors, the two percentages at their real proportion, and a
   drafting title block closing the footer.

   Nothing here holds a number. Counts, years, percentages and sector names
   are all read from the DOM, so a figure that changes in the HTML changes
   here and can never drift. Every injected node is aria-hidden, because
   each one restates something already on the page as text. */
(function () {
  'use strict';

  var doc = document;
  var AR = doc.documentElement.getAttribute('dir') === 'rtl';
  var FOUNDED = 1993;

  /* Reveal helper: these are injected after the phase 1 observer has already
     collected its targets, so each one carries its own. */
  function onSeen(el) {
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); return; }
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        el.classList.add('in');
        obs.unobserve(el);
      });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' }).observe(el);
  }

  /* ---------- 1. programme bar ----------
     The fact labels are translated (Timeline / المدة), so this matches on the
     shape of the VALUE instead. Arabic pages write years in Latin digits, so
     one pattern serves both. Anchoring to 19xx/20xx and to the whole value
     keeps it off quantities such as "250,000 m2" or "200 staff". */
  var YEAR_VALUE = /^\s*(19|20)\d{2}(\s*[–—-]\s*(19|20)\d{2})?\s*(\([^)]*\))?\s*$/;

  function programmeBar() {
    var facts = doc.querySelector('.facts');
    if (!facts) return;

    var found = null;
    [].slice.call(facts.querySelectorAll('b')).some(function (b) {
      var t = (b.textContent || '').trim();
      if (YEAR_VALUE.test(t)) { found = t; return true; }
      return false;
    });
    if (!found) return;

    var years = found.match(/(19|20)\d{2}/g).map(Number);
    var from = years[0];
    var to = years.length > 1 ? years[1] : years[0];
    var end = new Date().getFullYear();
    if (to < from || from < FOUNDED || to > end) return;

    var span = end - FOUNDED;
    if (span <= 0) return;

    var el = doc.createElement('div');
    el.className = 'mg-prog';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML =
      '<div class="mg-prog-track"><i style="--l:' + ((from - FOUNDED) / span).toFixed(4) +
      ';--w:' + Math.max((to - from) / span, 0.02).toFixed(4) + '"></i></div>' +
      '<div class="mg-prog-axis"><span>' + FOUNDED + '</span><span>' + end + '</span></div>';
    facts.parentNode.insertBefore(el, facts.nextSibling);
    onSeen(el);
  }

  /* ---------- 2. portfolio diagram ----------
     Labels come from the filter chips, which are already translated on the
     Arabic page, so the diagram inherits correct Arabic and can never
     disagree with the chips directly above it. */
  function portfolio() {
    var grid = doc.getElementById('pgrid');
    /* the chips now carry their own counts, which says the same thing */
    if (!grid || doc.querySelector('.fbtn .fn')) return;
    var cards = [].slice.call(grid.querySelectorAll('.proj[data-cat]'));
    if (cards.length < 4) return;

    var rows = [];
    [].slice.call(doc.querySelectorAll('.fbtn[data-f]')).forEach(function (b) {
      var key = b.getAttribute('data-f');
      if (key === 'all') return;
      var n = cards.filter(function (c) { return c.getAttribute('data-cat') === key; }).length;
      if (n > 0) rows.push({ label: b.dataset.label || (b.textContent || '').trim(), n: n });
    });
    if (rows.length < 2) return;

    var max = rows.reduce(function (m, r) { return r.n > m ? r.n : m; }, 0);
    var el = doc.createElement('div');
    el.className = 'mg-folio';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = rows.map(function (r, idx) {
      return '<div class="mg-folio-row" style="--d:' + (idx * 90) + 'ms">' +
        '<span class="k"></span>' +
        '<span class="b"><i style="--w:' + (r.n / max).toFixed(4) + '"></i></span>' +
        '<span class="n">' + r.n + '</span></div>';
    }).join('');
    /* labels go in as text, never as markup, since they come from the page */
    [].slice.call(el.querySelectorAll('.k')).forEach(function (k, i) {
      k.textContent = rows[i].label;
    });
    grid.parentNode.insertBefore(el, doc.querySelector('.pcount') || grid);
    onSeen(el);
  }

  /* ---------- 3. honest stat meters ----------
     Only a stat that IS a proportion gets a meter. "30+" and "25+" are
     counts, and drawing them to a width would invent a denominator the site
     does not have, so they keep the plain rule they have today. */
  function statMeters() {
    [].slice.call(doc.querySelectorAll('.stats .stat')).forEach(function (st) {
      var num = st.querySelector('.num');
      var suffix = num && num.querySelector('i');
      if (!num || !suffix || (suffix.textContent || '').trim() !== '%') return;
      var m = /(\d+)/.exec(num.textContent || '');
      var bar = st.querySelector('.bar');
      if (!m || !bar) return;
      bar.classList.add('mg-meter');
      bar.style.setProperty('--v', (Math.min(parseInt(m[1], 10), 100) / 100).toFixed(4));
    });
  }

  /* ---------- 4. footer title block ----------
     The ruled box in the corner of a drawing sheet. Every value is a fact
     already stated elsewhere on the page, which is why the block is
     aria-hidden: a second announcement would be noise. No revision or sheet
     number, since either would imply a fact the site does not have. */
  function titleBlock() {
    var foot = doc.querySelector('footer .wrap');
    var grid = foot && foot.querySelector('.foot-grid');
    if (!foot || !grid || foot.closest('.foot-v2')) return; /* the v2 footer says this in its closing line */

    var fields = AR
      ? [['الجهة', 'Current for Construction Supply'],
         ['النطاق', 'مصر · السعودية · ليبيا'],
         ['يعمل منذ', '1993']]
      : [['DRAWN BY', 'Current for Construction Supply'],
         ['TERRITORY', 'Egypt · KSA · Libya'],
         ['IN PRACTICE SINCE', '1993']];

    var el = doc.createElement('div');
    el.className = 'mg-tblock';
    el.setAttribute('aria-hidden', 'true');
    fields.forEach(function (f) {
      var cell = doc.createElement('div');
      cell.className = 'cell';
      var k = doc.createElement('span');
      k.className = 'k';
      k.textContent = f[0];
      var v = doc.createElement('b');
      v.textContent = f[1];
      cell.appendChild(k);
      cell.appendChild(v);
      el.appendChild(cell);
    });
    foot.insertBefore(el, grid);
  }

  programmeBar();
  portfolio();
  statMeters();
  titleBlock();
})();

/* Current — motion graphics, phase 3 (v4)
   The five studies approved from the motion sheet. Same contract as before:
   read from the page, state nothing new, stay out of the accessibility tree.

   The one thing phases 1 and 2 did not need is new wording. Three of these
   carry short labels of their own, so every string sits in one table below,
   in both languages, rather than being scattered through the drawings. */
(function () {
  'use strict';

  var doc = document;
  var AR = doc.documentElement.getAttribute('dir') === 'rtl';
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var T = AR ? {
    typical: 'المعتاد', client: 'العميل', main: 'المقاول الرئيسي',
    sub: 'مقاول', subLetters: ['أ', 'ب', 'ج'], seam: 'فاصل',
    civil: 'مدني', steel: 'خرسانة وحديد', mep: 'كهروميكانيكا',
    pitch: 'ملعب كرة قدم · 7,140 m2', times: '× الملعب',
    commissioned: 'تم التشغيل'
  } : {
    typical: 'TYPICAL', client: 'CLIENT', main: 'MAIN CONTRACTOR',
    sub: 'SUB', subLetters: ['A', 'B', 'C'], seam: 'seam',
    civil: 'CIVIL', steel: 'STEEL', mep: 'MEP',
    pitch: 'FOOTBALL PITCH · 7,140 m²', times: '× THE PITCH',
    commissioned: 'COMMISSIONED'
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function node(markup) {
    var t = doc.createElement('template');
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  }
  function onSeen(el, cb) {
    if (!('IntersectionObserver' in window)) { el.classList.add('in'); if (cb) cb(); return; }
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        el.classList.add('in');
        obs.unobserve(el);
        if (cb) cb();
      });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' }).observe(el);
  }

  /* ---------- 01 one line of accountability ----------
     Only on the services index, whose own headline is the claim this draws:
     one team that answers for the whole job. */
  function accountability() {
    var grid = doc.querySelector('.svc-grid');
    if (!grid || !/services/.test(location.pathname)) return;

    var el = node(
      '<div class="mg-acct" aria-hidden="true">' +
      '<svg viewBox="0 0 520 212" fill="none" focusable="false">' +
        '<text class="mg-t" x="4" y="13">' + esc(T.typical) + '</text>' +
        '<rect data-pop style="--at:.1s" x="4" y="24" width="78" height="28" rx="1" class="mg-ln"/>' +
        '<text class="mg-tf" text-anchor="middle" x="43" y="42">' + esc(T.client) + '</text>' +
        '<path data-draw style="--at:.3s" class="mg-ln" d="M86 38h30"/>' +
        '<rect data-pop style="--at:.45s" x="120" y="24" width="104" height="28" rx="1" class="mg-ln"/>' +
        '<text class="mg-tf mg-tf-sm" text-anchor="middle" x="172" y="42">' + esc(T.main) + '</text>' +
        '<path data-draw style="--at:.7s" class="mg-ln mg-soft seam" d="M228 38h22M250 38V12h30M250 38h30M250 38v26h30"/>' +
        '<rect data-pop style="--at:1s" x="284" y="2" width="78" height="20" rx="1" class="mg-ln mg-soft"/>' +
        '<text class="mg-t" text-anchor="middle" x="323" y="16">' + esc(T.sub + ' ' + T.subLetters[0]) + '</text>' +
        '<rect data-pop style="--at:1.05s" x="284" y="28" width="78" height="20" rx="1" class="mg-ln mg-soft"/>' +
        '<text class="mg-t" text-anchor="middle" x="323" y="42">' + esc(T.sub + ' ' + T.subLetters[1]) + '</text>' +
        '<rect data-pop style="--at:1.1s" x="284" y="54" width="78" height="20" rx="1" class="mg-ln mg-soft"/>' +
        '<text class="mg-t" text-anchor="middle" x="323" y="68">' + esc(T.sub + ' ' + T.subLetters[2]) + '</text>' +
        '<g data-fade style="--at:1.35s">' +
          '<text class="mg-t" x="374" y="16">' + esc(T.seam) + '</text>' +
          '<text class="mg-t" x="374" y="42">' + esc(T.seam) + '</text>' +
          '<text class="mg-t" x="374" y="68">' + esc(T.seam) + '</text>' +
        '</g>' +
        '<path data-draw style="--at:1.6s" class="mg-ln mg-soft" d="M4 104h512"/>' +
        '<text class="mg-tl" x="4" y="128">CURRENT</text>' +
        '<rect data-pop style="--at:1.9s" x="4" y="140" width="78" height="28" rx="1" class="mg-ln"/>' +
        '<text class="mg-tf" text-anchor="middle" x="43" y="158">' + esc(T.client) + '</text>' +
        '<path data-draw style="--at:2.1s" class="mg-live" d="M86 154h30"/>' +
        '<rect data-pop style="--at:2.25s" x="120" y="140" width="104" height="28" rx="1" class="mg-live"/>' +
        '<text class="mg-tl" text-anchor="middle" x="172" y="158">CURRENT</text>' +
        '<path data-draw style="--at:2.45s" class="mg-live" d="M228 154h22"/>' +
        '<g data-fade style="--at:2.65s">' +
          '<rect x="250" y="140" width="266" height="28" rx="1" class="mg-live"/>' +
          '<path class="mg-live" d="M338 140v28M427 140v28" opacity=".4"/>' +
          '<text class="mg-tl" text-anchor="middle" x="294" y="158">' + esc(T.civil) + '</text>' +
          '<text class="mg-tl" text-anchor="middle" x="382" y="158">' + esc(T.steel) + '</text>' +
          '<text class="mg-tl" text-anchor="middle" x="471" y="158">' + esc(T.mep) + '</text>' +
        '</g>' +
        '<g data-fade style="--at:3s">' +
          '<path class="mg-live" d="M250 186h266M250 180v12M516 180v12"/>' +
        '</g>' +
      '</svg></div>');
    grid.parentNode.insertBefore(el, grid);
    onSeen(el);
  }

  /* ---------- 02 scale comparator ----------
     A pitch is 105 x 68 m, so 7,140 m2. The graphic only runs where the
     published area is between a third of a pitch and four pitches: outside
     that the two rectangles cannot share a scale without one of them leaving
     the drawing, and a comparison you cannot draw to scale is not one worth
     drawing. Arabic pages write the unit as "m2", so both spellings match. */
  var PITCH = 7140;
  function scaleComparator() {
    var facts = doc.querySelector('.facts');
    if (!facts) return;

    var hit = null;
    [].slice.call(facts.querySelectorAll('li')).some(function (li) {
      var b = li.querySelector('b');
      var lab = li.querySelector('span');
      if (!b || !lab) return false;
      var txt = (b.textContent || '').trim();
      var m = /([\d][\d,]*)\s*(?:m²|m2)/.exec(txt);
      if (!m) return false;
      var val = parseInt(m[1].replace(/,/g, ''), 10);
      if (!isFinite(val)) return false;
      var ratio = val / PITCH;
      if (ratio < 0.3 || ratio > 4) return false;
      hit = { value: val, ratio: ratio, label: (lab.textContent || '').trim(), raw: txt };
      return true;
    });
    if (!hit) return;

    /* One scale for both rectangles. The pitch is drawn at 105 x 68 m with
       1 m = 1.55px; the project keeps a 1.4:1 plan so the two read as areas
       rather than as two unrelated shapes. */
    var PX = 1.55;
    var pw = 105 * PX, ph = 68 * PX;
    var side = Math.sqrt(hit.value / 1.4);
    var w = side * 1.4 * PX, h = side * PX;
    var W = 520, H = 250;
    var pcx = W / 2, pcy = 116;

    function rect(cx, cy, rw, rh) {
      return 'M' + (cx - rw / 2).toFixed(1) + ' ' + (cy - rh / 2).toFixed(1) +
             'h' + rw.toFixed(1) + 'v' + rh.toFixed(1) + 'h-' + rw.toFixed(1) + 'z';
    }
    var el = node(
      '<div class="mg-scale" aria-hidden="true">' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" fill="none" focusable="false">' +
        '<path data-draw style="--at:.1s" class="mg-ln mg-soft" d="' + rect(pcx, pcy, pw, ph) + '"/>' +
        '<path data-draw style="--at:.5s" class="mg-ln mg-soft" d="M' + pcx + ' ' + (pcy - ph / 2).toFixed(1) + 'v' + ph.toFixed(1) + '"/>' +
        '<circle data-fade style="--at:.7s" cx="' + pcx + '" cy="' + pcy + '" r="13" class="mg-ln mg-soft"/>' +
        '<text data-fade style="--at:.9s" class="mg-t" x="8" y="' + (pcy + ph / 2 + 20).toFixed(1) + '">' + esc(T.pitch) + '</text>' +
        '<path data-draw style="--at:1.2s" class="mg-live" d="' + rect(pcx, pcy, w, h) + '"/>' +
        '<g data-fade style="--at:2.1s">' +
          '<text class="mg-tl" x="8" y="20">' + esc(hit.label + ' · ' + hit.raw) + '</text>' +
          '<text class="mg-fig" x="8" y="' + (H - 8) + '">' + hit.ratio.toFixed(1) + '</text>' +
          '<text class="mg-t" x="44" y="' + (H - 8) + '">' + esc(T.times) + '</text>' +
        '</g>' +
      '</svg></div>');
    facts.parentNode.insertBefore(el, facts.nextSibling);
    onSeen(el);
  }

  /* ---------- 03 the build, scrubbed ----------
     Replaces the static sectional elevation on the homepage with an
     isometric that assembles as the band scrolls past. One projection
     throughout: a 12 x 8 plan on a 30 degree grid, base A(260,70) B(395,148)
     C(305,200) D(170,122), wall tops 45 above each, ridge R1(215,31) to
     R2(350,109) along the long axis, so the roof is a real gable.

     The four-item key beside it is already on the page in both languages, so
     the scrub lights those rather than introducing labels of its own. */
  function isoScrub() {
    var scope = doc.querySelector('.mg-scope:not(.svc3d)');   /* homepage only; service bands run their own scene */
    var fig = scope && scope.querySelector('.mg-scope-fig');
    if (!fig || !scope) return;

    fig.innerHTML =
      '<svg viewBox="100 5 360 215" fill="none" aria-hidden="true" focusable="false">' +
        '<g class="mg-iso-stage on"><path class="mg-ln mg-soft" d="M260 44L440 148L305 226L125 122Z"/></g>' +
        '<g class="mg-iso-stage"><path class="mg-ln" d="M260 70L395 148L305 200L170 122Z"/>' +
          '<path class="mg-ln" d="M170 122v8l135 78 90-52v-8"/></g>' +
        '<g class="mg-iso-stage"><path class="mg-firm" d="M260 70V25M395 148V103M305 200V155M170 122V77"/>' +
          '<path class="mg-ln" d="M260 25L395 103L305 155L170 77Z"/></g>' +
        '<g class="mg-iso-stage"><path class="mg-ln" d="M260 25L215 31L350 109L395 103"/>' +
          '<path class="mg-ln" d="M170 77L215 31M305 155L350 109"/>' +
          '<path class="mg-firm" d="M215 31L350 109"/></g>' +
        '<g class="mg-iso-stage"><path class="mg-live" d="M226 70L339 135"/>' +
          '<path class="mg-live" d="M249 83v25M305 116v22"/>' +
          '<circle cx="249" cy="110" r="4" class="mg-live-f"/>' +
          '<circle cx="305" cy="140" r="4" class="mg-live-f"/></g>' +
        '<g class="mg-iso-stage"><path d="M170 122L305 200L305 155L170 77Z" class="mg-fill-a"/>' +
          '<path d="M305 200L395 148L395 103L305 155Z" class="mg-fill-b"/></g>' +
      '</svg>';

    var stages = [].slice.call(fig.querySelectorAll('.mg-iso-stage'));
    var keys = [].slice.call(scope.querySelectorAll('.mg-scope-key li'));
    /* iso stages: 0 ground, 1 slab, 2 frame, 3 roof, 4 MEP run, 5 envelope.
       The stage each of the seven key rows (inquiry to handover) lights at: */
    var AT = [0, 0, 1, 1, 3, 5, 5];
    function apply(n) {
      stages.forEach(function (g, i) { g.classList.toggle('on', i <= n); });
      keys.forEach(function (li, i) { li.classList.toggle('lit', n >= AT[i]); });
    }
    if (REDUCED.matches) { apply(stages.length - 1); return; }

    /* ---- 3D build (2026-11) ----
       On capable devices the band pins and scrolling drives a three.js
       model (assets/build3d.js). The decision is made here, synchronously,
       so the pinned track exists before the module arrives: nothing reflows
       when it loads. Until its first frame, and again if WebGL is lost, the
       isometric above stays in the pinned stage on the same progress. */
    var pinned = false, model = null, loading = false;
    /* the WebGL probe costs a few ms, so it waits for an idle moment; the
       below-the-viewport check inside makes a late decision safe */
    /* A reload or Back restores the old scroll position after this runs, so
       a page that had the pinned track must get it again at once, or it
       comes back a couple of screens short and lands somewhere else. */
    var KEY = 'mg3d:' + location.pathname, nav = '';
    try { nav = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
    function remembered(v) {
      try { if (v === undefined) return sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, v ? '1' : '0'); }
      catch (e) { return false; }
    }
    function decide(again) {
      if (pinned || !can3d(again)) return;
      pinned = true;
      remembered(true);
      doc.documentElement.classList.add('has-3d');
      new IntersectionObserver(function (es, io) {
        if (es[0].isIntersecting) { io.disconnect(); load(); }
      }, { rootMargin: '120% 0px' }).observe(scope);
      last = -1; measure();
    }

    function can3d(again) {
      if (/[?&]no3d\b/.test(location.search)) return false;
      if (!('IntersectionObserver' in window) || !window.WebGLRenderingContext) return false;
      if (!(window.CSS && CSS.supports && CSS.supports('height', '1svh'))) return false;
      var conn = navigator.connection || {};
      if (conn.saveData || (navigator.deviceMemory && navigator.deviceMemory < 3) ||
          (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return false;
      /* never lengthen the page under someone already at or past it */
      if (!again && scope.getBoundingClientRect().top < (innerHeight || 800)) return false;
      try {
        var c = doc.createElement('canvas');
        var gl = c.getContext('webgl2') || c.getContext('webgl');
        if (!gl) return false;
        var lose = gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (e) { return false; }
      return true;
    }

    var ticking = false, last = -1;
    function measure() {
      ticking = false;
      var p, vh = innerHeight || 800;
      if (pinned) {
        /* progress through the pinned track: 0 as it pins, 1 as it releases */
        var t = scope.getBoundingClientRect();
        p = -t.top / Math.max(1, t.height - vh);
      } else {
        /* Progress is measured on the drawing itself, not the whole band: the
           band also holds the five step cards, so keying on it left the build
           unfinished when the drawing had long since passed. Zero as the figure
           enters from the bottom, one as it reaches the top sixth. */
        var r = fig.getBoundingClientRect();
        p = (vh - r.top) / (vh * 0.85);
      }
      p = Math.max(0, Math.min(1, p));
      if (p === last) return;
      last = p;
      if (pinned) {
        /* same stage maths as build3d.js: a short lead, then equal stages */
        var N = keys.length, now = Math.min(N - 1, Math.max(0, Math.floor((p - 0.04) / ((0.97 - 0.04) / N))));
        keys.forEach(function (li, i) {
          li.classList.toggle('lit', i < now || p >= 0.97);
          li.classList.toggle('now', i === now && p < 0.97);
        });
        stages.forEach(function (g, i) { g.classList.toggle('on', i <= Math.round(p * 5)); });
        if (model) model.set(p);
      } else {
        apply(Math.round(p * (stages.length - 1)));
      }
    }

    function load() {
      if (loading) return;
      loading = true;
      var imp;
      /* import() is new syntax; behind Function so older parsers still read
         this file, and any failure leaves the isometric in place */
      try { imp = new Function('u', 'return import(u)'); } catch (e) { return; }
      imp(new URL('assets/build3d.js?v=9', doc.baseURI).href).then(function (mod) {
        model = mod.mount(fig, {
          onLost: function () { model = null; }
        });
        model.set(Math.max(0, last));
      }).catch(function () { /* stay on the isometric */ });
    }
    if ((nav === 'reload' || nav === 'back_forward') && remembered()) decide(true);
    else if (window.requestIdleCallback) requestIdleCallback(function () { decide(false); }, { timeout: 1500 });
    else setTimeout(function () { decide(false); }, 300);

    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(measure); }
    }, { passive: true });
    addEventListener('resize', measure, { passive: true });
    measure();
  }

  /* ---------- 04 handed over running ----------
     On the electromechanical page, where commissioning is the subject. */
  function commissioning() {
    if (!/service-mep/.test(location.pathname)) return;
    var steps = doc.querySelector('.steps');
    if (!steps) return;

    var dots = '';
    for (var i = 0; i < 5; i++) {
      dots += '<circle data-pop style="--at:' + (2.3 + i * 0.15).toFixed(2) + 's" cx="' +
              (110 + i * 75) + '" cy="118" r="5" class="mg-live-f"/>';
    }
    var el = node(
      '<div class="mg-comm" aria-hidden="true">' +
      '<svg viewBox="0 0 520 176" fill="none" focusable="false">' +
        '<path data-draw style="--at:.1s" class="mg-firm" d="M60 160V70l200-44 200 44v90"/>' +
        '<path data-draw style="--at:.8s" class="mg-ln" d="M60 160h400"/>' +
        '<path data-draw style="--at:1s" class="mg-ln" d="M130 160V96M260 160V78M390 160V96"/>' +
        '<path data-draw style="--at:1.5s" class="mg-live" d="M110 118h300"/>' +
        dots +
        '<g data-fade style="--at:3.2s">' +
          '<path class="mg-live" d="M260 26v-12"/>' +
          '<circle cx="260" cy="9" r="5" class="mg-live-f"/>' +
          '<text class="mg-tl" x="278" y="14">' + esc(T.commissioned) + '</text>' +
        '</g>' +
      '</svg></div>');
    steps.parentNode.insertBefore(el, steps);
    onSeen(el);
  }

  /* ---------- 05 figures as dimensions ----------
     End ticks on the two percentage meters phase 2 drew, so the figure
     arrives measured rather than announced. */
  function dimensionTicks() {
    [].slice.call(doc.querySelectorAll('.stats .stat .bar.mg-meter')).forEach(function (bar) {
      if (bar.querySelector('.mg-tick')) return;
      var a = doc.createElement('span'); a.className = 'mg-tick a';
      var b = doc.createElement('span'); b.className = 'mg-tick b';
      bar.appendChild(a); bar.appendChild(b);
    });
  }

  /* ---------- project section drawings ----------
     Bespoke per project, so the markup lives in the page; this only reveals
     it. It carries information rather than ornament, which is why the figure
     keeps its caption in the accessibility tree. */
  function sectionDrawing() {
    var fig = doc.querySelector('.mg-section');
    if (fig) onSeen(fig);
  }

  accountability();
  sectionDrawing();
  scaleComparator();
  isoScrub();
  commissioning();
  dimensionTicks();
})();

/* Current — project section drawings (v5)
   A scaled drawing of what was built, on the project pages whose facts carry
   real geometry. Six qualify; the rest have no dimensions to draw and get
   nothing, which is the honest outcome rather than a decorative stand-in.

   The numbers are curated here rather than parsed from the page, because the
   facts are written as prose ("~8,000 m2 over three floors", "250-ton
   structure, 4,500 m2 free span") and a parser over that would be the most
   fragile thing on the site. Every value below is traceable to a row in its
   page's facts list, and the drawing states the scale it used.

   Unlike the ornament layers, these carry information: each is a <figure>
   with a caption, left in the accessibility tree, and each prints, because
   project pages go into bid files. */
(function () {
  'use strict';

  var doc = document;
  var AR = doc.documentElement.getAttribute('dir') === 'rtl';
  if (doc.querySelector('.mg-section')) return;   /* Sidi Kerir is bespoke */

  var slug = (location.pathname.split('/').pop() || '')
    .replace(/-ar\.html$/, '').replace(/\.html$/, '');

  /* type: hall  = clear-span portal frame, from span and clear height
     type: floors = stacked floor plates, from area and floor count
     type: units  = repeated identical blocks, from unit count
     type: column = bare column elevation, from column height          */
  var P = {
    'project-central-bus-hub': {
      type: 'hall', span: 12, height: 11, bays: 4,
      en: 'Section through the hall: 12 m clear spans at 11 m to the underside, repeated across the 24,000 m&sup2; floor.',
      ar: 'مقطع في الصالة: بحور حرة 12 م بارتفاع 11 م حتى الأسفل، مكررة عبر أرضية 24,000 م².'
    },
    'project-emc-adidas': {
      type: 'hall', span: 24, height: 12, bays: 2,
      en: 'Section through the free-span hall: 4,500 m&sup2; clear of columns, carried on a 250-ton steel structure.',
      ar: 'مقطع في الصالة الحرة: 4,500 م² بلا أعمدة، محمولة على هيكل معدني بوزن 250 طنًا.'
    },
    'project-emc-8': {
      type: 'floors', floors: 3, height: 4.5,
      en: 'Section through the block: three floors totalling about 8,000 m&sup2;, on a 300-ton steel structure.',
      ar: 'مقطع في المبنى: ثلاثة طوابق بإجمالي نحو 8,000 م²، على هيكل معدني بوزن 300 طن.'
    },
    'project-cotton-club': {
      type: 'floors', floors: 4, height: 4.5,
      en: 'Section through the block: ground plus three floors of 1,400 m&sup2; each, on a 200-ton steel structure.',
      ar: 'مقطع في المبنى: دور أرضي وثلاثة طوابق بمساحة 1,400 م² لكل منها، على هيكل معدني بوزن 200 طن.'
    },
    'project-emc-calvin-klein': {
      type: 'floors', floors: 2, height: 4.5,
      en: 'Section through the block: two floors totalling 4,500 m&sup2;, on a 250-ton steel structure.',
      ar: 'مقطع في المبنى: طابقان بإجمالي 4,500 م²، على هيكل معدني بوزن 250 طنًا.'
    },
    'project-medco-plast': {
      type: 'column', height: 16,
      en: 'Elevation of the frame: 16 m columns on concrete foundations, carrying the steel structure above.',
      ar: 'واجهة الهيكل: أعمدة بارتفاع 16 م على أساسات خرسانية، تحمل الهيكل المعدني أعلاها.'
    },
    'project-touristic-villas': {
      type: 'units', units: 30, perRow: 10,
      en: 'Site layout: 30 standalone villas, each delivered complete, at Al Galala on the Red Sea.',
      ar: 'توزيع الموقع: 30 فيلا مستقلة، سُلّمت كل واحدة كاملة، بالجلالة على البحر الأحمر.'
    },
    'project-residential-apartment-buildings': {
      type: 'units', units: 8, perRow: 4,
      en: 'Site layout: 8 multi-storey residential buildings in the R1 district of the New Administrative Capital.',
      ar: 'توزيع الموقع: 8 مبانٍ سكنية متعددة الطوابق في حي R1 بالعاصمة الإدارية الجديدة.'
    }
  };

  var spec = P[slug];
  if (!spec) return;

  /* The drawing goes after the prose and before whatever follows it. Most
     pages have a challenge/solution/result block to sit above; Medco Plast
     has neither that nor a gallery, which is exactly why it needed the
     drawing most, so fall through to appending after the last paragraph of
     the detail column. */
  var anchor = doc.querySelector('.csr') || doc.querySelector('.gallery');
  var column = null;
  if (!anchor) {
    var detail = doc.querySelector('.detail');
    column = detail && detail.firstElementChild;
    if (!column) return;
  }

  var M = {};   /* each drawing returns its own svg body + viewBox */

  M.hall = function (s) {
    var px = 9;                                    /* 9px to the metre */
    var bay = s.span * px;                         /* ONE bay is the span */
    var w = bay * s.bays, h = s.height * px;
    var x0 = 70, ground = 40 + h;
    var d = '', cols = '', dim = '';
    for (var i = 0; i <= s.bays; i++) {
      cols += 'M' + (x0 + i * bay) + ' ' + ground + 'V40';
    }
    d = 'M' + x0 + ' 40h' + w;                      /* roof beam */
    var right = x0 + w;
    dim = 'M' + x0 + ' ' + (ground + 28) + 'h' + bay +
          'M' + x0 + ' ' + (ground + 22) + 'v12' +
          'M' + (x0 + bay) + ' ' + (ground + 22) + 'v12';
    return {
      vb: '0 0 ' + (right + 90) + ' ' + (ground + 54),
      body:
        '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + ground + 'H' + (right + 40) + '"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="' + cols + '"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="' + d + '"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M' + x0 + ' 34h' + w + '"/>' +
        '<g data-fade class="sx-dim">' +
          '<path d="' + dim + '"/>' +
          '<text x="' + (x0 + bay / 2) + '" y="' + (ground + 48) + '" text-anchor="middle">' + s.span + (AR ? ' م' : ' m') + '</text>' +
          '<path d="M' + (right + 24) + ' 40v' + h + 'M' + (right + 18) + ' 40h12M' + (right + 18) + ' ' + ground + 'h12"/>' +
          '<text x="' + (right + 56) + '" y="' + (40 + h / 2) + '" text-anchor="middle">' + s.height + (AR ? ' م' : ' m') + '</text>' +
        '</g>'
    };
  };

  M.floors = function (s) {
    var px = 14, fh = s.height * px, w = 300, x0 = 70;
    var ground = 30 + s.floors * fh, body = '', dim = '';
    for (var i = 0; i < s.floors; i++) {
      var y = 30 + i * fh;
      body += 'M' + x0 + ' ' + y + 'h' + w;
    }
    body += 'M' + x0 + ' ' + ground + 'h' + w;
    var right = x0 + w;
    return {
      vb: '0 0 ' + (right + 90) + ' ' + (ground + 50),
      body:
        '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + ground + 'H' + (right + 40) + '"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M' + x0 + ' 30v' + (ground - 30) + 'M' + right + ' 30v' + (ground - 30) + '"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="' + body + '"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M' + (x0 + 30) + ' ' + (30 + fh * 0.5) + 'h' + (w - 60) + '"/>' +
        '<g data-fade class="sx-dim">' +
          '<path d="M' + (right + 24) + ' 30v' + fh + 'M' + (right + 18) + ' 30h12M' + (right + 18) + ' ' + (30 + fh) + 'h12"/>' +
          '<text x="' + (right + 58) + '" y="' + (34 + fh / 2) + '" text-anchor="middle">' + s.height + (AR ? ' م' : ' m') + '</text>' +
        '</g>'
    };
  };

  M.column = function (s) {
    var px = 12, h = s.height * px, ground = 30 + h, x0 = 120;
    return {
      vb: '0 0 420 ' + (ground + 50),
      body:
        '<path data-draw="1" pathLength="1" class="sx-ground" d="M30 ' + ground + 'H390"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M' + (x0 - 26) + ' ' + ground + 'h52v16h-52z' +
          'M' + (x0 + 134) + ' ' + ground + 'h52v16h-52z"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="M' + x0 + ' ' + ground + 'V30M' + (x0 + 160) + ' ' + ground + 'V30"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M' + (x0 - 14) + ' 30h188"/>' +
        '<g data-fade class="sx-dim">' +
          '<path d="M330 30v' + h + 'M324 30h12M324 ' + ground + 'h12"/>' +
          '<text x="362" y="' + (34 + h / 2) + '" text-anchor="middle">' + s.height + (AR ? ' م' : ' m') + '</text>' +
        '</g>'
    };
  };

  M.units = function (s) {
    var cols = s.perRow, rows = Math.ceil(s.units / cols);
    var bw = 34, bh = 26, gx = 12, gy = 14, x0 = 30, y0 = 30;
    var body = '', n = 0;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols && n < s.units; c++, n++) {
        var x = x0 + c * (bw + gx), y = y0 + r * (bh + gy);
        body += 'M' + x + ' ' + y + 'h' + bw + 'v' + bh + 'h-' + bw + 'z';
      }
    }
    var W = x0 * 2 + cols * (bw + gx) - gx;
    var H = y0 * 2 + rows * (bh + gy) - gy;
    return {
      vb: '0 0 ' + W + ' ' + H,
      body:
        '<path data-draw="2" pathLength="1" class="sx-firm" d="' + body + '"/>' +
        '<path data-draw="1" pathLength="1" class="sx-ground" d="M' + (x0 - 12) + ' ' + (H - 16) + 'H' + (W - x0 + 12) + '"/>'
    };
  };

  var drawn = M[spec.type](spec);
  var fig = doc.createElement('figure');
  fig.className = 'mg-section reveal';
  fig.innerHTML =
    '<svg viewBox="' + drawn.vb + '" fill="none" aria-hidden="true" focusable="false">' + drawn.body + '</svg>' +
    '<figcaption></figcaption>';
  fig.querySelector('figcaption').innerHTML = AR ? spec.ar : spec.en;
  if (anchor) anchor.parentNode.insertBefore(fig, anchor);
  else column.appendChild(fig);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        fig.classList.add('in');
        o.unobserve(fig);
      });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' }).observe(fig);
  } else {
    fig.classList.add('in');
  }
})();

/* Service pages anchor their schematic above "How we deliver it". Design and
   Build has that heading but no .steps block, so fall through to the element
   after the scope list rather than skipping the page. */
function svcFallbackAnchor(doc) {
  var inc = doc.querySelector('.inc');
  return inc ? inc.nextElementSibling || inc : null;
}

/* Current — service schematics (v5)
   A drawn schematic of the service itself, keyed to the page's own
   "What's included" list so the labels are the page's words rather than new
   copy. Like the project sections these carry information: a figure with a
   caption, left in the accessibility tree, and they print.

   MEP is the first; the remaining nine services each need their own drawing,
   curated the same way, because a warehouse fit-out and a seawater intake
   share no useful geometry. */
(function () {
  'use strict';

  var doc = document;
  var AR = doc.documentElement.getAttribute('dir') === 'rtl';
  if (!/service-mep/.test(location.pathname)) return;

  var head = doc.querySelector('.steps') || svcFallbackAnchor(doc);
  if (!head) return;

  /* Three runs through one section, each highlighted in turn. One accent
     throughout rather than three colours, because the site has one accent
     and a traffic-light palette would not belong to it. */
  var RUNS = AR
    ? [['التكييف والتهوية', 'HVAC'], ['كشف الحريق والحماية منه', 'FIRE'], ['الكهرباء وتوزيع القوى', 'POWER']]
    : [['HVAC & ventilation', 'HVAC'], ['Fire detection & protection', 'FIRE'], ['Electrical & power distribution', 'POWER']];

  var CAP = AR
    ? 'ثلاث شبكات في مقطع واحد: التكييف والتهوية، وكشف الحريق والحماية، والكهرباء وتوزيع القوى، منسَّقة فوق السقف المستعار قبل تثبيت أي ماسورة.'
    : 'Three networks in one section: ventilation, fire protection and power distribution, coordinated above the false ceiling before a single conduit is fixed.';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  var fig = doc.createElement('figure');
  fig.className = 'mg-section mg-svc reveal';
  fig.innerHTML =
    '<svg viewBox="0 0 520 250" fill="none" aria-hidden="true" focusable="false">' +
      /* structural slab over, floor under, false ceiling between */
      '<path data-draw="1" pathLength="1" class="sx-firm" d="M40 26h440M40 226h440"/>' +
      '<path data-draw="1" pathLength="1" class="sx-ground" d="M40 140h440"/>' +
      '<path data-draw="1" pathLength="1" class="sx-firm" d="M40 26v200M480 26v200"/>' +
      /* duct run, the largest section, nearest the slab */
      '<g class="svc-run" data-run="0">' +
        '<path data-draw="2" pathLength="1" class="sx-live" d="M70 52h380M70 52v26h380V52"/>' +
        '<path data-draw="2" pathLength="1" class="sx-live" d="M150 78v22M330 78v22"/>' +
        '<circle data-pop class="sx-live-f" cx="150" cy="104" r="5"/>' +
        '<circle data-pop class="sx-live-f" cx="330" cy="104" r="5"/>' +
      '</g>' +
      /* sprinkler main and heads, below the duct, above the ceiling */
      '<g class="svc-run" data-run="1">' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M70 116h380"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M110 116v16M230 116v16M350 116v16M430 116v16"/>' +
        '<circle data-pop class="sx-live-f" cx="110" cy="134" r="3.5"/>' +
        '<circle data-pop class="sx-live-f" cx="230" cy="134" r="3.5"/>' +
        '<circle data-pop class="sx-live-f" cx="350" cy="134" r="3.5"/>' +
        '<circle data-pop class="sx-live-f" cx="430" cy="134" r="3.5"/>' +
      '</g>' +
      /* containment drop to the distribution board */
      '<g class="svc-run" data-run="2">' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M70 94h40v98"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M88 192h44v34H88z"/>' +
      '</g>' +
      '<g data-fade class="sx-dim">' +
        '<path d="M40 16h440"/>' +
        '<text x="40" y="10">' + esc(AR ? 'البلاطة الإنشائية' : 'STRUCTURAL SLAB') + '</text>' +
        '<text x="40" y="154">' + esc(AR ? 'السقف المستعار' : 'FALSE CEILING') + '</text>' +
        '<text x="140" y="214">' + esc(AR ? 'لوحة التوزيع' : 'DISTRIBUTION BOARD') + '</text>' +
      '</g>' +
    '</svg>' +
    '<div class="svc-key"></div>' +
    '<figcaption></figcaption>';

  var key = fig.querySelector('.svc-key');
  RUNS.forEach(function (r, i) {
    var b = doc.createElement('span');
    b.className = 'svc-chip';
    b.setAttribute('data-for', i);
    b.textContent = r[0];
    key.appendChild(b);
  });
  fig.querySelector('figcaption').textContent = CAP;
  head.parentNode.insertBefore(fig, head);

  /* each run lights in turn once the figure has arrived, then all settle on */
  function run() {
    fig.classList.add('in');
    var chips = [].slice.call(fig.querySelectorAll('.svc-chip'));
    var runs = [].slice.call(fig.querySelectorAll('.svc-run'));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      chips.forEach(function (c) { c.classList.add('on'); });
      runs.forEach(function (g) { g.classList.add('on'); });
      return;
    }
    runs.forEach(function (g, i) {
      setTimeout(function () {
        runs.forEach(function (o, j) { o.classList.toggle('lit', i === j); });
        chips.forEach(function (c, j) { c.classList.toggle('on', j <= i); });
        g.classList.add('on');
      }, 1200 + i * 900);
    });
    setTimeout(function () {
      runs.forEach(function (g) { g.classList.remove('lit'); g.classList.add('on'); });
    }, 1200 + runs.length * 900);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(fig); run(); } });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' }).observe(fig);
  } else {
    run();
  }
})();

/* Current — service schematics, the remaining nine (v6)
   One drawing per service, each showing what that service actually does. No
   template: a fit-out and a seawater intake share no geometry, so each is
   drawn on its own terms.

   Labels are read from the page's own "What's included" list at runtime, so
   this adds no copy and inherits correct Arabic. */
(function () {
  'use strict';

  var doc = document;
  if (doc.querySelector('.mg-svc')) return;          /* MEP already drawn */
  var slug = (location.pathname.split('/').pop() || '')
    .replace(/-ar\.html$/, '').replace(/\.html$/, '');
  if (slug.indexOf('service-') !== 0) return;

  var head = doc.querySelector('.steps') || svcFallbackAnchor(doc);
  if (!head) return;

  /* the page's own scope list supplies every label */
  var inc = [].slice.call(doc.querySelectorAll('.inc li')).map(function (li) {
    return (li.textContent || '').trim();
  });
  if (inc.length < 3) return;

  var G = 170;                      /* ground line, shared by the elevations */
  function label(i, x, y, anchor) {
    return '<text class="sx-cap" x="' + x + '" y="' + y + '"' +
           (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + (i + 1) + '</text>';
  }

  var D = {
    'service-civil-works': function () {
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h130M370 ' + G + 'h130"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M150 ' + G + 'l24 44h172l24-44"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M166 ' + G + 'v40M354 ' + G + 'v40"/>' +
        '<path data-draw="4" pathLength="1" class="sx-firm" d="M196 214v34M260 214v34M324 214v34"/>' +
        '<path data-draw="4" pathLength="1" class="sx-dim" d="M60 150h60M60 144v12M120 144v12"/>' +
        label(0, 90, 138, 'middle') + label(1, 260, 206, 'middle') + label(2, 260, 262, 'middle');
    },
    'service-commercial-administrative': function () {
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h480"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M60 ' + G + 'V40h86v130M78 56h50M78 82h50M78 108h50M78 134h50"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="M186 ' + G + 'V86h110v84M186 116h110"/>' +
        '<path data-draw="4" pathLength="1" class="sx-firm" d="M336 ' + G + 'V112l62-22 62 22v58"/>' +
        label(0, 103, 30, 'middle') + label(1, 241, 76, 'middle') + label(2, 398, 80, 'middle');
    },
    'service-concrete-steel': function () {
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h480"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M70 ' + G + 'V50h58v120M70 90h58M70 130h58"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M86 66v88M98 66v88M110 66v88"/>' +
        '<path data-draw="4" pathLength="1" class="sx-firm" d="M190 ' + G + 'V62h260v108M190 62l130-26 130 26M250 62v108M320 62v108M390 62v108"/>' +
        label(0, 99, 40, 'middle') + label(1, 152, 110, 'middle') + label(2, 320, 26, 'middle');
    },
    'service-design-build': function () {
      /* Two programmes on one time axis. Design and build run in sequence
         above and overlap below, so the saving is the difference in the two
         dimension lines rather than a claim in words. No figure is given,
         because the site publishes none. */
      return '<path data-draw="1" pathLength="1" class="sx-firm" d="M60 56h160v30H60z"/>' +
        '<path data-draw="1" pathLength="1" class="sx-firm" d="M220 56h240v30H220z"/>' +
        '<path data-draw="2" pathLength="1" class="sx-dim" d="M60 104h400M60 98v12M460 98v12"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M60 160h160v30H60z"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M150 196h210v30H150z"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M150 160v66"/>' +
        '<path data-draw="4" pathLength="1" class="sx-dim" d="M60 244h300M60 238v12M360 238v12"/>' +
        '<path data-draw="4" pathLength="1" class="sx-dim sx-existing" d="M360 244h100M460 238v12"/>' +
        label(0, 140, 48, 'middle') + label(1, 340, 48, 'middle') + label(2, 185, 152, 'middle');
    },
    'service-fit-out': function () {
      return '<path data-draw="1" pathLength="1" class="sx-firm" d="M50 40h420v180H50z"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M50 76h420"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M110 76v144M230 76v144M350 76v144"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M80 58h60M200 58h60M320 58h60M420 58h30"/>' +
        '<path data-draw="4" pathLength="1" class="sx-ground" d="M50 196h420"/>' +
        label(0, 170, 150, 'middle') + label(1, 290, 150, 'middle') + label(2, 260, 32, 'middle');
    },
    'service-general-contracting': function () {
      var out = '<path data-draw="1" pathLength="1" class="sx-live" d="M196 92h128v40H196z"/>';
      var tx = [[60, 40], [60, 112], [60, 184], [440, 40], [440, 112], [440, 184]];
      var p = '';
      tx.forEach(function (t) {
        p += 'M' + t[0] + ' ' + t[1] + 'h64v30h-64z';
      });
      out += '<path data-draw="2" pathLength="1" class="sx-firm" d="' + p + '"/>';
      var l = '';
      tx.forEach(function (t) {
        var x = t[0] < 260 ? 124 : 440, y = t[1] + 15;
        l += 'M' + x + ' ' + y + 'H' + (t[0] < 260 ? 196 : 324);
      });
      out += '<path data-draw="3" pathLength="1" class="sx-ground" d="' + l + '"/>';
      return out + label(0, 260, 84, 'middle') + label(1, 92, 32, 'middle') + label(2, 472, 32, 'middle');
    },
    'service-housing': function () {
      var p = '';
      for (var i = 0; i < 5; i++) {
        var x = 46 + i * 58;
        p += 'M' + x + ' ' + G + 'V124l22-18 22 18v46';
      }
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h480"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="' + p + '"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="M358 ' + G + 'V54h104v116M358 86h104M358 118h104M358 150h104"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M30 190h450"/>' +
        label(0, 90, 100, 'middle') + label(1, 410, 44, 'middle') + label(2, 255, 206, 'middle');
    },
    'service-process-industrial': function () {
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h480"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M60 ' + G + 'V46h380v124"/>' +
        '<path data-draw="2" pathLength="1" class="sx-firm" d="M60 46h380"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M86 74h328"/>' +
        '<path data-draw="3" pathLength="1" class="sx-live" d="M150 74v10M350 74v10"/>' +
        '<path data-draw="4" pathLength="1" class="sx-firm" d="M110 ' + G + 'h70v-26h-70zM300 ' + G + 'h80v-34h-80z"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M210 118h60v52h-60z"/>' +
        label(0, 145, 162, 'middle') + label(1, 250, 66, 'middle') + label(2, 240, 110, 'middle');
    },
    'service-renovation-turnkey': function () {
      return '<path data-draw="1" pathLength="1" class="sx-ground" d="M20 ' + G + 'h480"/>' +
        '<path data-draw="2" pathLength="1" class="sx-soft sx-existing" d="M60 ' + G + 'V56h190v114M60 90h190M60 124h190"/>' +
        '<path data-draw="3" pathLength="1" class="sx-firm" d="M250 ' + G + 'V56h190v114M250 90h190M250 124h190"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M250 40v144"/>' +
        '<path data-draw="4" pathLength="1" class="sx-live" d="M268 148h154"/>' +
        label(0, 155, 46, 'middle') + label(1, 345, 46, 'middle') + label(2, 345, 200, 'middle');
    }
  };

  /* Which scope items the three callouts point at. The default of the first
     three only holds where the drawing's parts happen to match the list
     order; on Design and Build the bars are phases, not scope items, so the
     mapping is explicit. Checked against each page's own list. */
  var IDX = {
    'service-design-build': [1, 0, 3],
    'service-general-contracting': [0, 2, 3],
    'service-renovation-turnkey': [0, 2, 1]
  };
  var pick = IDX[slug] || [0, 1, 2];

  var draw = D[slug];
  if (!draw) return;

  var fig = doc.createElement('figure');
  fig.className = 'mg-section mg-svc-plain reveal';
  fig.innerHTML =
    '<svg viewBox="0 0 520 270" fill="none" aria-hidden="true" focusable="false">' + draw() + '</svg>' +
    '<ol class="svc-legend"></ol>';
  var ol = fig.querySelector('.svc-legend');
  pick.forEach(function (i) {
    var li = doc.createElement('li');
    li.textContent = inc[i] || inc[0];
    ol.appendChild(li);
  });
  head.parentNode.insertBefore(fig, head);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(fig); fig.classList.add('in'); } });
    }, { threshold: 0, rootMargin: '0px 0px -5% 0px' }).observe(fig);
  } else {
    fig.classList.add('in');
  }
})();

/* ==========================================================================
   Motion v2 (2026-11): word-split headlines, the pinned flagship caption,
   magnetic buttons, a header that steps aside, menu row cascade.
   Everything here is skipped under prefers-reduced-motion.
   ========================================================================== */
(function motion() {
  var doc = document, body = doc.body;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (REDUCED.matches) return;
  var home = body.classList.contains('home');

  /* menu: give each row its place in the cascade (capped so long lists don't drag) */
  [].slice.call(doc.querySelectorAll('.mnav-list')).forEach(function (ul) {
    [].slice.call(ul.children).forEach(function (li, i) { li.style.setProperty('--i', Math.min(i, 10)); });
  });

  /* word-by-word headlines. Words stay whole (Arabic letters keep joining),
     the text is unchanged for screen readers, inline tags like <em> survive. */
  /* On Arabic pages each word box is a neutral inline-block, so a run of
     English words (e.g. "EMC Calvin Klein") would be laid out right-to-left
     and read backwards. Runs of Latin words, plus numbers that follow them,
     go inside one dir="ltr" span so they keep their order. */
  function isLatin(p) { return /[A-Za-z]/.test(p) && !/[؀-ۿ]/.test(p.replace(/[،؛؟]+$/, '')); }
  function isNum(p) { return /^[0-9][0-9.,–-]*$/.test(p); }
  function split(el) {
    if (!el || el.classList.contains('split')) return;
    var i = 0, rtl = getComputedStyle(el).direction === 'rtl';
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = doc.createDocumentFragment(), run = null, gap = false;
          n.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { gap = true; return; }
            var w = doc.createElement('span'), wi = doc.createElement('span');
            w.className = 'w'; wi.className = 'wi'; wi.textContent = p;
            wi.style.setProperty('--i', i++);
            w.appendChild(wi);
            if (rtl && (isLatin(p) || (run && isNum(p)))) {
              if (run) { if (gap) run.appendChild(doc.createTextNode(' ')); }
              else {
                if (gap) frag.appendChild(doc.createTextNode(' '));
                run = doc.createElement('span'); run.dir = 'ltr'; frag.appendChild(run);
              }
              run.appendChild(w);
            } else {
              run = null;
              if (gap) frag.appendChild(doc.createTextNode(' '));
              frag.appendChild(w);
            }
            gap = false;
          });
          if (gap) frag.appendChild(doc.createTextNode(' '));
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SVG') {
          walk(n);
        }
      });
    })(el);
    el.classList.add('split');
  }
  split(doc.querySelector('.hero h1') || doc.querySelector('.page-hero h1'));
  [].slice.call(doc.querySelectorAll('.sec-head h2, .cine h2')).forEach(split);

  /* flagship: the caption lands once the photo has opened (pinned), or when
     the band is well in view (browsers without scroll-driven animation) */
  var cine = doc.querySelector('.cine');
  if (cine) {
    var pinned = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
    if (pinned) {
      var onScroll = function () {
        var r = cine.getBoundingClientRect(), span = r.height - innerHeight;
        var p = span > 0 ? -r.top / span : 0;
        cine.classList.toggle('lit', p > 0.42);
      };
      addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    } else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) cine.classList.add('lit'); });
      }, { threshold: 0.4 }).observe(cine);
    } else {
      cine.classList.add('lit');
    }
  }

  /* magnetic buttons: desktop pointers only */
  if (window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    [].slice.call(doc.querySelectorAll('.hero-cta .btn, .hdr .btn-primary, .cta .btn, .careers .btn, .cta-strip .btn, .aside .btn-primary')).forEach(function (b) {
      b.classList.add('magnet');
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        var dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        b.classList.add('pull');
        b.style.translate = (dx * 6).toFixed(1) + 'px ' + (dy * 5).toFixed(1) + 'px';
      });
      b.addEventListener('pointerleave', function () {
        b.classList.remove('pull');
        b.style.translate = '';
      });
    });
  }

  /* header steps aside while scrolling down, returns on the way up */
  var hdr = doc.getElementById('hdr'), mnav = doc.getElementById('mnav');
  if (hdr) {
    var lastY = scrollY, ticking = false;
    addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = scrollY, d = y - lastY;
        var menuOpen = mnav && mnav.classList.contains('open');
        if (menuOpen || y < 160 || hdr.contains(doc.activeElement)) hdr.classList.remove('hdr-hide');
        else if (d > 6) hdr.classList.add('hdr-hide');
        else if (d < -6) hdr.classList.remove('hdr-hide');
        if (Math.abs(d) > 6) lastY = y;
        ticking = false;
      });
    }, { passive: true });
    hdr.addEventListener('focusin', function () { hdr.classList.remove('hdr-hide'); });
  }
})();

/* ==========================================================================
   Motion v3 (2026-11): gallery position dots, a marquee that answers your
   scroll speed, desktop card tilt with a light sheen, and a motion budget
   that calms things down on data saver or low-power devices.
   ========================================================================== */
(function motion3() {
  var doc = document, root = doc.documentElement;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (REDUCED.matches) return;

  /* motion budget */
  var conn = navigator.connection || {};
  var lite = conn.saveData || (window.matchMedia && matchMedia('(prefers-reduced-data: reduce)').matches) ||
             (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (lite) root.classList.add('lite');

  /* phone gallery: position dots that follow the swipe */
  var reel = doc.querySelector('.home .proj-grid');
  if (reel) {
    var cards = [].slice.call(reel.children);
    var dots = doc.createElement('div');
    dots.className = 'reel-dots';
    dots.setAttribute('aria-hidden', 'true');
    cards.forEach(function () { dots.appendChild(doc.createElement('i')); });
    reel.parentNode.insertBefore(dots, reel.nextSibling);
    var mark = function () {
      var w = cards[0] ? cards[0].getBoundingClientRect().width + 12 : 1;
      var i = Math.round(Math.abs(reel.scrollLeft) / w);
      if (reel.scrollWidth - reel.clientWidth - Math.abs(reel.scrollLeft) < 4) i = cards.length - 1;
      [].forEach.call(dots.children, function (d, k) { d.classList.toggle('on', k === i); });
    };
    var q = false;
    reel.addEventListener('scroll', function () {
      if (!q) { q = true; requestAnimationFrame(function () { q = false; mark(); }); }
    }, { passive: true });
    mark();
  }

  /* marquee: speeds up with your scroll, runs backwards when you scroll up,
     then eases back to its own pace; paused while off screen */
  var track = doc.querySelector('.mg-marquee .mg-track');
  if (track && track.getAnimations) {
    var anim = track.getAnimations()[0];
    if (anim) {
      var rate = 1, target = 1, lastY = scrollY, running = false, visible = true;
      var loop = function () {
        rate += (target - rate) * 0.08;
        target += (1 - target) * 0.06;
        anim.playbackRate = rate;
        if (Math.abs(rate - 1) > 0.01 || Math.abs(target - 1) > 0.01) requestAnimationFrame(loop);
        else { anim.playbackRate = 1; running = false; }
      };
      addEventListener('scroll', function () {
        var v = scrollY - lastY; lastY = scrollY;
        if (!visible) return;
        target = Math.max(-4, Math.min(6, 1 + v * 0.12));
        if (!running) { running = true; requestAnimationFrame(loop); }
      }, { passive: true });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          visible = es[0].isIntersecting;
          if (visible) anim.play(); else anim.pause();
        }).observe(track.parentNode);
      }
    }
  }

  /* desktop cards: tilt toward the cursor, light follows it */
  if (!lite && window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    [].slice.call(doc.querySelectorAll('.proj, .svc, .person .im')).forEach(function (c) {
      c.classList.add('tilt');
      if (getComputedStyle(c).position === 'static') c.style.position = 'relative';
      var sh = doc.createElement('span');
      sh.className = 'sheen';
      sh.setAttribute('aria-hidden', 'true');
      c.appendChild(sh);
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.classList.remove('settle');
        c.classList.add('tilting');
        c.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
        c.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
        c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      c.addEventListener('pointerleave', function () {
        c.classList.remove('tilting');
        c.classList.add('settle');
      });
    });
  }
})();

/* ==========================================================================
   Motion v4 (2026-11): reading text that brightens as you read, and lazy
   photos that fade in as they arrive.
   ========================================================================== */
(function motion4() {
  var doc = document;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (REDUCED.matches) return;

  /* lazy photos fade in when decoded (any page) */
  [].slice.call(doc.querySelectorAll('img[loading="lazy"]')).forEach(function (im) {
    if (im.complete && im.naturalWidth) return;
    im.classList.add('ld');
    var done = function () {
      im.classList.add('ld-in');
      requestAnimationFrame(function () { im.classList.remove('ld'); });
    };
    im.addEventListener('load', done, { once: true });
    im.addEventListener('error', done, { once: true });
  });

  if (!doc.body.classList.contains('home')) return;

  /* reading text: each word brightens as the paragraph moves up the screen */
  var paras = [].slice.call(doc.querySelectorAll('#services .sec-head p, #clients .sec-head p, .careers .txt p'));
  if (!paras.length) return;
  paras.forEach(function (p) {
    var words = p.textContent.trim().split(/\s+/);
    p.textContent = '';
    words.forEach(function (w, i) {
      var s = doc.createElement('span');
      s.className = 'sw';
      s.textContent = w;
      s.style.setProperty('--i', i);
      p.appendChild(s);
      if (i < words.length - 1) p.appendChild(doc.createTextNode(' '));
    });
    p.style.setProperty('--n', words.length);
    p.classList.add('scrub');
  });
  var q = false;
  var measure = function () {
    q = false;
    var vh = innerHeight;
    paras.forEach(function (p) {
      var r = p.getBoundingClientRect();
      /* starts as its top passes 88% of the screen, complete by 40% */
      var t = (vh * 0.88 - r.top) / (vh * 0.48);
      p.style.setProperty('--p', Math.max(0, Math.min(1, t)).toFixed(3));
    });
  };
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(measure); } }, { passive: true });
  addEventListener('resize', measure, { passive: true });
  measure();
})();

/* ==========================================================================
   Motion v5 (2026-11): pace-aware fade-ins, stacked service cards, a logo
   wall that ripples out from its centre.
   ========================================================================== */
(function motion5() {
  var doc = document, root = doc.documentElement;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  if (REDUCED.matches || !doc.body.classList.contains('home')) return;

  /* fade-ins run short while the visitor is flicking through, so nothing
     is still invisible when they stop; full length when they read */
  var lastY = scrollY, lastT = performance.now(), fast = false, calm;
  addEventListener('scroll', function () {
    var t = performance.now(), v = Math.abs(scrollY - lastY) / Math.max(t - lastT, 1);
    lastY = scrollY; lastT = t;
    if (v > 2.2 && !fast) { fast = true; root.style.setProperty('--rd', '.35s'); }
    clearTimeout(calm);
    calm = setTimeout(function () { fast = false; root.style.removeProperty('--rd'); }, 260);
  }, { passive: true });

  /* service cards: each one stacks a little lower than the one before */
  [].slice.call(doc.querySelectorAll('.svc-grid .svc')).forEach(function (c, i) {
    c.style.setProperty('--k', Math.min(i, 9));
  });

  /* client wall: delay grows with distance from the wall's centre */
  var cells = [].slice.call(doc.querySelectorAll('.logo-wall .cell'));
  if (cells.length) {
    var place = function () {
      if (innerWidth < 821) { cells.forEach(function (c) { c.style.removeProperty('--rip'); }); return; }
      var boxes = cells.map(function (c) { return c.getBoundingClientRect(); });
      var cx = 0, cy = 0;
      boxes.forEach(function (b) { cx += b.left + b.width / 2; cy += b.top + b.height / 2; });
      cx /= boxes.length; cy /= boxes.length;
      var far = 1;
      var d = boxes.map(function (b) {
        var x = b.left + b.width / 2 - cx, y = b.top + b.height / 2 - cy, r = Math.sqrt(x * x + y * y);
        if (r > far) far = r;
        return r;
      });
      cells.forEach(function (c, i) { c.style.setProperty('--rip', Math.round(d[i] / far * 520) + 'ms'); });
    };
    place();
    addEventListener('resize', place, { passive: true });
  }
})();

/* ==========================================================================
   Motion v6 (2026-11): scroll-built scope drawing, odometer numbers,
   section-aware header.
   ========================================================================== */
(function motion6() {
  var doc = document;
  if (!doc.body.classList.contains('home')) return;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  /* odometer numbers (the real figure stays readable to screen readers) */
  [].slice.call(doc.querySelectorAll('.stats .stat .num')).forEach(function (el) {
    var node = el.firstChild;
    if (!node || node.nodeType !== 3) return;
    var val = node.nodeValue.trim();
    if (!/^\d+$/.test(val)) return;
    var sr = doc.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = val;
    var odo = doc.createElement('span');
    odo.className = 'odo';
    odo.setAttribute('aria-hidden', 'true');
    val.split('').forEach(function (d, i) {
      var od = doc.createElement('span'), ods = doc.createElement('span');
      od.className = 'od'; ods.className = 'ods';
      for (var n = 0; n <= 9; n++) { var s = doc.createElement('span'); s.textContent = n; ods.appendChild(s); }
      ods.style.setProperty('--v', REDUCED.matches ? d : d);
      ods.style.setProperty('--dl', (i * 110) + 'ms');
      od.appendChild(ods); odo.appendChild(od);
    });
    el.replaceChild(odo, node);
    el.insertBefore(sr, odo);
  });

  /* scope drawing (built by isoScrub): lines draw in instead of fading,
     and pointing at a step in the list isolates its stage */
  var scope = doc.querySelector('.mg-scope:not(.svc3d)');
  var fig = scope && scope.querySelector('.mg-scope-fig');
  if (fig && fig.querySelector('.mg-iso-stage')) {
    [].slice.call(fig.querySelectorAll('.mg-iso-stage path')).forEach(function (pth) {
      pth.setAttribute('pathLength', '1');
    });
    fig.classList.add('iso-draw');
    [].slice.call(scope.querySelectorAll('.mg-scope-key li')).forEach(function (li, i) {
      var on = function () { scope.setAttribute('data-focus', i + 1); };
      var off = function () { scope.removeAttribute('data-focus'); };
      li.addEventListener('pointerenter', on);
      li.addEventListener('pointerleave', off);
      li.addEventListener('click', function () {
        if (scope.getAttribute('data-focus') == i + 1) off(); else on();
      });
    });
  }

  /* header: a pill slides to the link of the section in view (desktop) */
  var menu = doc.querySelector('.hdr .menu');
  if (menu && 'IntersectionObserver' in window) {
    var links = [].slice.call(menu.querySelectorAll('a[href^="#"]'));
    var pill = doc.createElement('span');
    pill.className = 'menu-pill';
    pill.setAttribute('aria-hidden', 'true');
    menu.insertBefore(pill, menu.firstChild);
    menu.classList.add('spy');
    var place = function (a) {
      links.forEach(function (l) { l.classList.toggle('active', l === a); });
      if (!a) { pill.classList.remove('on'); return; }
      pill.style.width = a.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
      pill.classList.add('on');
    };
    var current = null;
    var secs = links.map(function (l) { return doc.querySelector(l.getAttribute('href')); }).filter(Boolean);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var a = links.filter(function (l) { return l.getAttribute('href') === '#' + e.target.id; })[0];
        if (e.isIntersecting) current = a;
        else if (current === a) current = null;
      });
      place(current);
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io.observe(s); });
    addEventListener('resize', function () { place(current); }, { passive: true });
  }
})();

/* ==========================================================================
   Jump-to chips (2026-11): a bar of the page's sections under the header
   on long inner pages. Labels come from each section's eyebrow, or its
   heading when short; calls to action and questions are left out.
   ========================================================================== */
(function jumpChips() {
  var doc = document, body = doc.body, main = doc.querySelector('main');
  if (!main || body.classList.contains('home')) return;
  var hero = main.querySelector('.page-hero');
  if (!hero) return;
  var items = [], track, pre = main.querySelector('nav.jump');
  if (pre) {
    /* chips already in the page (written at build time): just wire them up */
    track = pre.querySelector('.jump-track');
    [].slice.call(track.querySelectorAll('a')).forEach(function (a) {
      var h = doc.getElementById(a.getAttribute('href').slice(1));
      if (h) items.push({ h: h, a: a });
    });
  } else [].slice.call(main.querySelectorAll('h2')).forEach(function (h) {
    if (h.closest('.page-hero, .cta, .cta-strip, form, aside, .next-proj')) return;
    var t = h.textContent.trim();
    if (/[.?!؟]$/.test(t)) return;
    var head = h.closest('.sec-head'), eb = head && head.querySelector('.eyebrow');
    var label = eb ? eb.textContent.trim() : t;
    if (!label || label.length > 30) return;
    if (!h.id) h.id = 'sec-' + (items.length + 1);
    h.classList.add('jump-target');
    var bio = h.closest('.bio'), face = bio && bio.querySelector('.ph img');
    items.push({ h: h, label: label, face: face });
  });
  if (items.length < 3) return;

  if (!pre) {
  var ar = (doc.documentElement.lang || '').indexOf('ar') === 0;
  var nav = doc.createElement('nav');
  nav.className = 'jump';
  nav.setAttribute('aria-label', ar ? 'في هذه الصفحة' : 'On this page');
  var wrap = doc.createElement('div'); wrap.className = 'wrap';
  track = doc.createElement('div'); track.className = 'jump-track';
  items.forEach(function (it) {
    var a = doc.createElement('a');
    a.href = '#' + it.h.id; a.textContent = it.label;
    if (it.face) { var f = doc.createElement('img'); f.className = 'jf'; f.alt = ''; f.src = it.face.currentSrc || it.face.src; f.loading = 'lazy'; a.insertBefore(f, a.firstChild); a.classList.add('has-face'); }
    it.a = a; track.appendChild(a);
  });
  wrap.appendChild(track); nav.appendChild(wrap);
  hero.parentNode.insertBefore(nav, hero.nextSibling);
  }

  /* stay under the header, and take its place while it steps aside */
  var hdr = doc.getElementById('hdr') || doc.querySelector('.hdr');

  /* the chip for the section being read fills in, and slides into view */
  var current = null;
  var mark = function (it) {
    if (it === current) return;
    current = it;
    items.forEach(function (x) {
      x.a.classList.toggle('on', x === it);
      if (x === it) x.a.setAttribute('aria-current', 'true'); else x.a.removeAttribute('aria-current');
    });
    if (it) {
      var a = it.a, tr = track.getBoundingClientRect(), r = a.getBoundingClientRect();
      if (r.left < tr.left + 8 || r.right > tr.right - 8) {
        track.scrollTo({ left: track.scrollLeft + (r.left - tr.left) - (tr.width - r.width) / 2, behavior: 'smooth' });
      }
    }
  };
  var q = false;
  var spy = function () {
    q = false;
    var line = innerHeight * 0.35, pick = null;
    items.forEach(function (it) { if ((it.h.closest('.bio') || it.h).getBoundingClientRect().top < line) pick = it; });
    mark(pick);
  };
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
})();

/* ==========================================================================
   Footer on phones (2026-11): the link lists fold away under their
   headings, so the footer is a few lines rather than a long column. The
   offices stay open: those are the numbers people come down here for.
   ========================================================================== */
(function footFold() {
  var doc = document;
  if (!window.matchMedia) return;
  var mq = matchMedia('(max-width: 520px)');
  [].slice.call(doc.querySelectorAll('footer .col')).forEach(function (col, i) {
    if (col.classList.contains('foot-brand') || col.querySelector('.office')) return;
    var h = col.querySelector('h2');
    if (!h) return;
    var panel = doc.createElement('div'), inner = doc.createElement('div');
    panel.className = 'ff-panel'; panel.id = 'ff-' + i; inner.className = 'ff-in';
    while (h.nextSibling) inner.appendChild(h.nextSibling);
    panel.appendChild(inner); col.appendChild(panel);
    var b = doc.createElement('button');
    b.type = 'button'; b.className = 'ff-btn';
    b.setAttribute('aria-controls', panel.id);
    b.textContent = h.textContent; h.textContent = ''; h.appendChild(b);
    col.classList.add('ff');
    var sync = function () { b.setAttribute('aria-expanded', mq.matches ? String(col.classList.contains('open')) : 'true'); };
    b.addEventListener('click', function () { if (mq.matches) { col.classList.toggle('open'); sync(); } });
    if (mq.addEventListener) mq.addEventListener('change', sync); else if (mq.addListener) mq.addListener(sync);
    sync();
  });
})();

/* ==========================================================================
   Blueprint map (2026-11): a pin and its line in the list light together.
   ========================================================================== */
(function mapLink() {
  var doc = document, band = doc.querySelector('.mapband');
  if (!band) return;
  var set = function (k, on) {
    [].slice.call(band.querySelectorAll('[data-p="' + k + '"]')).forEach(function (el) { el.classList.toggle('hot', on); });
    if (k === 'egypt') [].slice.call(band.querySelectorAll('.map-detail .pin')).forEach(function (el) { el.classList.toggle('hot', on); });
  };
  [].slice.call(band.querySelectorAll('[data-p]')).forEach(function (el) {
    var k = el.getAttribute('data-p');
    el.addEventListener('pointerenter', function () { set(k, true); });
    el.addEventListener('pointerleave', function () { set(k, false); });
    if (el.tagName === 'LI') {
      el.addEventListener('focusin', function () { set(k, true); });
      el.addEventListener('focusout', function () { set(k, false); });
    }
  });
})();

/* ==========================================================================
   Contact (2026-11): each office says whether it is open right now, in its
   own time zone; the quote card fills a thin bar as the four required
   details are completed.
   ========================================================================== */
(function contactPlus() {
  var doc = document;
  var AR = doc.documentElement.getAttribute('dir') === 'rtl';

  var cards = [].slice.call(doc.querySelectorAll('.office-card[data-tz], footer .office[data-tz]'));
  if (cards.length && window.Intl && Intl.DateTimeFormat) {
    var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var lines = cards.map(function (c) {
      var p = doc.createElement('p');
      p.className = 'ostat';
      var addr = c.querySelector('.addr');
      c.insertBefore(p, addr ? addr.nextSibling : null);
      return p;
    });
    var tick = function () {
      cards.forEach(function (c, i) {
        var parts;
        try {
          parts = new Intl.DateTimeFormat('en-US', { timeZone: c.getAttribute('data-tz'), weekday: 'short',
            hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
        } catch (e) { return; }
        var get = function (t) { var x = parts.filter(function (q) { return q.type === t; })[0]; return x ? x.value : ''; };
        var d = days[get('weekday')], hh = parseInt(get('hour'), 10), mm = get('minute');
        var open = d >= 0 && d <= 4 && hh >= 9 && hh < 17;
        var time = (hh < 10 ? '0' : '') + hh + ':' + mm;
        lines[i].classList.toggle('open', open);
        lines[i].innerHTML = '<i aria-hidden="true"></i>';
        lines[i].appendChild(doc.createTextNode(AR
          ? (open ? 'مفتوح الآن' : 'مغلق الآن') + ' · ' + time + ' بالتوقيت المحلي'
          : (open ? 'Open now' : 'Closed now') + ' · ' + time + ' local time'));
      });
    };
    tick();
    setInterval(tick, 30000);
  }

  var form = doc.querySelector('.cta-card form[data-quote]');
  if (form) {
    var req = [].slice.call(form.querySelectorAll('input[required]'));
    if (req.length) {
      var bar = doc.createElement('div');
      bar.className = 'qprog';
      bar.setAttribute('aria-hidden', 'true');
      bar.appendChild(doc.createElement('i'));
      form.parentNode.insertBefore(bar, form.parentNode.firstChild);
      var upd = function () {
        var ok = req.filter(function (el) { return el.value.trim() && el.checkValidity(); }).length;
        bar.style.setProperty('--p', (ok / req.length).toFixed(3));
        bar.classList.toggle('done', ok === req.length);
      };
      form.addEventListener('input', upd);
      form.addEventListener('change', upd);
      upd();
    }
  }
})();

/* ==========================================================================
   About, the journey (2026-11): a line fills as you read down the years,
   each milestone lights as the line reaches it, and on desktop a large
   year beside the list changes as you pass each date.
   ========================================================================== */
(function journey() {
  var doc = document, jtl = doc.querySelector('.jtl');
  if (!jtl) return;
  var items = [].slice.call(jtl.querySelectorAll('.jt'));
  if (items.length < 3) return;
  var REDUCED = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var list = jtl.querySelector('.jt-list'), now = jtl.querySelector('.jt-now');
  if (!list) {
    list = doc.createElement('div'); list.className = 'jt-list';
    items.forEach(function (it) { list.appendChild(it); });
    now = doc.createElement('div'); now.className = 'jt-now'; now.setAttribute('aria-hidden', 'true');
    now.innerHTML = '<span class="jt-now-y"></span><span class="jt-now-k"></span>';
    jtl.appendChild(now); jtl.appendChild(list);
  }
  jtl.classList.add('jtl-v');
  var yEl = now.firstChild, kEl = now.lastChild, cur = -2;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var show = function (i) {
    if (i === cur) return;
    cur = i;
    var k = Math.max(i, 0);
    items.forEach(function (it, j) { it.classList.toggle('on', j <= i); it.classList.toggle('cur', j === i); });
    yEl.textContent = (items[k].querySelector('.yr') || {}).textContent || '';
    kEl.textContent = pad(k + 1) + ' / ' + pad(items.length);
    yEl.classList.remove('flip'); void yEl.offsetWidth; yEl.classList.add('flip');
  };
  if (REDUCED.matches) { list.style.setProperty('--p', 1); show(items.length - 1); return; }
  var q = false;
  var measure = function () {
    q = false;
    var line = innerHeight * 0.55, r = list.getBoundingClientRect();
    list.style.setProperty('--p', Math.max(0, Math.min(1, (line - r.top) / r.height)).toFixed(4));
    var a = -1;
    items.forEach(function (it, j) { if (it.getBoundingClientRect().top + 14 < line) a = j; });
    show(a);
  };
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(measure); } }, { passive: true });
  addEventListener('resize', measure, { passive: true });
  measure();
})();

/* ==========================================================================
   Leadership (2026-11): each portrait becomes a cinematic card with the
   name and role laid over the photo; the bio eases in beside it.
   ========================================================================== */
(function bios() {
  var doc = document, list = [].slice.call(doc.querySelectorAll('.bio'));
  if (!list.length) return;
  list.forEach(function (b, i) {
    var ph = b.querySelector('.ph'), role = b.querySelector('.role'), h = b.querySelector('h2');
    if (!ph || !h) return;
    var cap = doc.createElement('div'); cap.className = 'ph-cap';
    if (role) cap.appendChild(role);
    cap.appendChild(h);
    ph.appendChild(cap);
    if (h.id) { b.id = h.id; h.removeAttribute('id'); b.classList.add('jump-target'); }
    var txt = ph.nextElementSibling;
    if (txt) { txt.classList.add('bio-txt'); [].slice.call(txt.children).forEach(function (c, j) { c.style.setProperty('--bd', (120 + j * 110) + 'ms'); }); }
    b.classList.add('bio-v');
    if (i % 2) b.classList.add('bio-flip');
  });
})();

/* ==========================================================================
   Clients (2026-11): the logo wall becomes two slow rows drifting in
   opposite directions. They pause under the pointer or keyboard focus;
   with reduced motion the plain grid stays.
   ========================================================================== */
(function logoDrift() {
  var doc = document, wall = doc.querySelector('.logo-wall');
  if (!wall) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cells = [].slice.call(wall.children);
  if (cells.length < 8) return;
  var half = Math.ceil(cells.length / 2), rows = doc.createElement('div');
  rows.className = 'lw-rows';
  [cells.slice(0, half), cells.slice(half)].forEach(function (set, r) {
    var row = doc.createElement('div'); row.className = 'lw-row' + (r ? ' rev' : '');
    var track = doc.createElement('div'); track.className = 'lw-track';
    set.forEach(function (c) { c.classList.remove('reveal'); c.classList.add('in'); track.appendChild(c); });
    set.forEach(function (c) {
      var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true');
      if (k.tagName === 'A') k.tabIndex = -1;
      track.appendChild(k);
    });
    track.style.setProperty('--dur', (set.length * 4.2) + 's');
    row.appendChild(track); rows.appendChild(row);
  });
  wall.parentNode.replaceChild(rows, wall);
})();

/* ==========================================================================
   Service pages, how we deliver it (2026-11): the steps run down a line
   that fills as you read, and each step lights as the line reaches it.
   ========================================================================== */
(function deliverSteps() {
  var doc = document, el = doc.querySelector('.detail .steps');
  if (!el) return;
  var items = [].slice.call(el.querySelectorAll('.step'));
  if (items.length < 2) return;
  el.classList.add('steps-v');
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.style.setProperty('--p', 1); items.forEach(function (s) { s.classList.add('on'); }); return;
  }
  var q = false;
  var measure = function () {
    q = false;
    var line = innerHeight * 0.6, r = el.getBoundingClientRect();
    el.style.setProperty('--p', Math.max(0, Math.min(1, (line - r.top) / r.height)).toFixed(4));
    items.forEach(function (s) { s.classList.toggle('on', s.getBoundingClientRect().top + 10 < line); });
  };
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(measure); } }, { passive: true });
  addEventListener('resize', measure, { passive: true });
  measure();
})();


/* Header height and hidden state, for anything held under the header
   (jump chips, the projects filter row) */
(function () {
  var doc = document, hdr = doc.querySelector('.hdr');
  if (!hdr) return;
  var setH = function () { doc.documentElement.style.setProperty('--hdr-h', hdr.offsetHeight + 'px'); };
  setH(); addEventListener('resize', setH, { passive: true });
  if (window.MutationObserver) {
    new MutationObserver(function () {
      doc.documentElement.classList.toggle('hdr-off', hdr.classList.contains('hdr-hide'));
    }).observe(hdr, { attributes: true, attributeFilter: ['class'] });
  }
})();

/* Map site list (2026-11): on a phone the city-by-city list under the map
   repeats the grid above, so it folds behind one button. Desktop keeps it
   open; the button is hidden there by CSS. */
(function () {
  var list = document.querySelector('.mapband .map-list');
  if (!list) return;
  var ar = document.documentElement.lang === 'ar';
  var n = list.querySelectorAll('a[href]').length;
  var panel = document.createElement('div');
  panel.className = 'ml-panel';
  panel.id = 'ml-panel';
  list.parentNode.insertBefore(panel, list);
  panel.appendChild(list);
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ml-toggle';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'ml-panel');
  btn.innerHTML = '<span></span><i aria-hidden="true"></i>';
  btn.firstChild.textContent = ar ? 'كل المواقع حسب المدينة (' + n + ')' : 'List all ' + n + ' sites by city';
  panel.parentNode.insertBefore(btn, panel);
  btn.addEventListener('click', function () {
    var open = panel.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });
})();

/* ==========================================================================
   Photo morph (2026-11): tapping a card whose photo leads to a project or
   service page grows that photo into the page's masthead. Only the photo
   you tapped is named for the hand-over; everything else cross-fades.
   ========================================================================== */
(function () {
  if (!('onpageswap' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var last = null;
  document.addEventListener('click', function (e) {
    last = e.target.closest && e.target.closest('a[href]');
  }, true);
  addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return;
    /* cards that glide when the filter changes must not linger as their own layers */
    [].forEach.call(document.querySelectorAll('[style*="view-transition-name"]'), function (el) {
      el.style.viewTransitionName = '';
    });
    var mine = document.querySelector('.page-hero.photo .ph-media');
    if (mine) mine.style.viewTransitionName = 'none';
    var to = e.activation && e.activation.entry && e.activation.entry.url;
    if (!to || !last || last.href.split('#')[0] !== to.split('#')[0]) return;
    if (!/\/(project|service)-[\w-]+\.html$/.test(new URL(to).pathname)) return;
    var im = last.querySelector('img');
    if (!im) return;
    var r = im.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    im.style.viewTransitionName = 'hero-photo';
  });
})();

/* ==========================================================================
   Reading progress (2026-11): a hairline at the very top of a project
   page fills as you read down to the next project.
   ========================================================================== */
(function () {
  var end = document.querySelector('.next-proj');
  if (!end || !document.querySelector('.page-hero.photo')) return;
  var bar = document.createElement('div');
  bar.className = 'readbar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);
  document.documentElement.classList.add('has-readbar');
  var q = false;
  var draw = function () {
    q = false;
    var stop = end.getBoundingClientRect().top + scrollY - innerHeight;
    var p = stop > 0 ? Math.min(1, Math.max(0, scrollY / stop)) : 1;
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    bar.classList.toggle('on', scrollY > 40);
  };
  addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener('resize', draw, { passive: true });
  draw();
})();

/* ==========================================================================
   Service pages, 3D section model (2026-11). On a page with .svc3d, capable
   devices get a pinned full-width band where scrolling builds the service
   as a section model (assets/scenes/<data-scene>.js, on assets/scene3d.js).
   The decision waits for an idle moment and only lengthens the page below
   the viewport; reload and Back restore it at once. Otherwise, and with
   reduced motion, the "How we deliver it" cards stay as they are.
   ========================================================================== */
(function svcScene() {
  'use strict';
  var doc = document, root = doc.documentElement, scope = doc.querySelector('.svc3d');
  if (!scope) return;
  var fig = scope.querySelector('.mg-scope-fig');
  var keys = [].slice.call(scope.querySelectorAll('.mg-scope-key li'));
  var name = scope.getAttribute('data-scene') || '';
  if (!fig || !keys.length || !/^[a-z-]+$/.test(name)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var AR = root.getAttribute('dir') === 'rtl';
  var anchor = scope.parentNode.querySelector('.steps') || scope.previousElementSibling || scope;
  var pinned = false, model = null, loading = false, ticking = false, last = -1;

  var KEY = 'mg3d:' + location.pathname, nav = '';
  try { nav = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (e) {}
  function remembered(v) {
    try { if (v === undefined) return sessionStorage.getItem(KEY) === '1'; sessionStorage.setItem(KEY, v ? '1' : '0'); }
    catch (e) { return false; }
  }
  function can3d(again) {
    if (/[?&]no3d\b/.test(location.search)) return false;
    if (!('IntersectionObserver' in window) || !window.WebGLRenderingContext) return false;
    if (!(window.CSS && CSS.supports && CSS.supports('height', '1svh'))) return false;
    var conn = navigator.connection || {};
    if (conn.saveData || (navigator.deviceMemory && navigator.deviceMemory < 3) ||
        (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4)) return false;
    if (!again && anchor.getBoundingClientRect().top < (innerHeight || 800)) return false;
    try {
      var c = doc.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return false;
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    } catch (e) { return false; }
    return true;
  }
  /* reach the viewport edges from inside the article column */
  function bleed() {
    var r = scope.parentNode.getBoundingClientRect(), dw = root.clientWidth;
    scope.style.width = dw + 'px';
    scope.style[AR ? 'marginRight' : 'marginLeft'] = -Math.round(AR ? dw - r.right : r.left) + 'px';
  }
  function decide(again) {
    if (pinned || !can3d(again)) return;
    pinned = true;
    remembered(true);
    bleed();
    root.classList.add('has-3d');
    new IntersectionObserver(function (es, io) {
      if (es[0].isIntersecting) { io.disconnect(); load(); }
    }, { rootMargin: '120% 0px' }).observe(scope);
    last = -1; measure();
  }
  function measure() {
    ticking = false;
    if (!pinned) return;
    var vh = innerHeight || 800, t = scope.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, -t.top / Math.max(1, t.height - vh)));
    if (p === last) return;
    last = p;
    var N = keys.length, now = Math.min(N - 1, Math.max(0, Math.floor((p - 0.04) / ((0.97 - 0.04) / N))));
    keys.forEach(function (li, i) {
      li.classList.toggle('lit', i < now || p >= 0.97);
      li.classList.toggle('now', i === now && p < 0.97);
    });
    if (model) model.set(p);
  }
  function load() {
    if (loading) return;
    loading = true;
    var imp;
    try { imp = new Function('u', 'return import(u)'); } catch (e) { return; }
    imp(new URL('assets/scenes/' + name + '.js?v=3', doc.baseURI).href).then(function (mod) {
      model = mod.mount(fig, { onLost: function () { model = null; } });
      model.set(Math.max(0, last));
    }).catch(function () { /* the captions still carry the stages */ });
  }
  if ((nav === 'reload' || nav === 'back_forward') && remembered()) decide(true);
  else if (window.requestIdleCallback) requestIdleCallback(function () { decide(false); }, { timeout: 1500 });
  else setTimeout(function () { decide(false); }, 300);

  addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(measure); }
  }, { passive: true });
  addEventListener('resize', function () { if (pinned) bleed(); measure(); }, { passive: true });
})();
