/* ============================================================
   بريق — landing page + booking wizard
   ============================================================ */
(function () {
  "use strict";

  var S = window.BareeqStore;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- static renders ---------- */
  function icon(id, cls) {
    return '<svg class="ico ' + (cls || "") + '"><use href="#' + id + '"/></svg>';
  }

  function renderServices() {
    var grid = $("#servicesGrid");
    if (!grid) return;
    grid.innerHTML = S.SERVICES.map(function (sv) {
      return '' +
        '<article class="service-card">' +
          '<span class="service-ico">' + icon(sv.icon, "ico-lg") + '</span>' +
          '<h3>' + sv.name + '</h3>' +
          '<p>' + sv.short + '</p>' +
          '<div class="service-meta">' +
            '<span class="price">من ' + sv.unitPrice + ' <small>ج.م / ' + sv.unit + '</small></span>' +
            '<span class="service-time">' + icon("i-clock") + sv.duration + '</span>' +
          '</div>' +
          '<button class="btn btn-ghost btn-block btn-sm" data-book-service="' + sv.id + '">احجز الخدمة</button>' +
        '</article>';
    }).join("");
  }

  function fillSelects() {
    var svcOpts = S.SERVICES.map(function (s) {
      return '<option value="' + s.id + '">' + s.name + ' — من ' + s.unitPrice + " ج.م</option>";
    }).join("");
    var areaOpts = S.AREAS.map(function (a) { return '<option value="' + a + '">' + a + "</option>"; }).join("");
    if ($("#quickService")) $("#quickService").innerHTML = svcOpts;
    if ($("#quickArea")) $("#quickArea").innerHTML = areaOpts;
    if ($("#cArea")) $("#cArea").innerHTML = areaOpts;
  }

  /* ---------- wizard ---------- */
  var state = {
    step: 1,
    service: "deep",
    qty: 2,
    extras: [],
    date: null,
    time: null,
    notes: "",
    name: "",
    phone: "",
    area: "",
    address: ""
  };

  var modal = $("#bookingModal");
  var lastFocus = null;

  function svc() { return S.serviceById(state.service); }

  function price() {
    var extrasTotal = state.extras.reduce(function (a, id) {
      var e = S.EXTRAS.filter(function (x) { return x.id === id; })[0];
      return a + (e ? e.price : 0);
    }, 0);
    return svc().unitPrice * state.qty + extrasTotal;
  }

  function renderLive() {
    var el = $("#livePrice");
    if (!el) return;
    var s = svc();
    el.innerHTML = '' +
      '<div class="summary-row"><span>الخدمة</span><span>' + s.name + '</span></div>' +
      '<div class="summary-row"><span>' + s.qtyLabel + '</span><span>' + state.qty + ' × ' + s.unitPrice + ' ج.م</span></div>' +
      '<div class="summary-row"><span>إضافات</span><span>' + (state.extras.length ? state.extras.length + ' إضافة' : "لا يوجد") + '</span></div>' +
      '<div class="summary-row total"><span>السعر التقديري</span><b>' + S.money(price()) + '</b></div>';
  }

  function resetState(prefill) {
    state = {
      step: 1,
      service: (prefill && prefill.service) || "deep",
      qty: 0,
      extras: [],
      date: null,
      time: null,
      notes: "",
      name: "",
      phone: "",
      area: (prefill && prefill.area) || S.AREAS[0],
      address: ""
    };
    state.qty = svc().qtyDefault;
    if ($("#detailNotes")) $("#detailNotes").value = "";
    if ($("#cName")) $("#cName").value = "";
    if ($("#cPhone")) $("#cPhone").value = "";
    if ($("#cAddress")) $("#cAddress").value = "";
    $$(".field").forEach(function (f) { f.classList.remove("has-err"); });
  }

  function openWizard(prefill, startStep) {
    lastFocus = document.activeElement;
    resetState(prefill);
    renderServiceOptions();
    renderExtras();
    renderQty();
    renderLive();
    renderDates();
    renderReview();
    go(startStep || 1);
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    setTimeout(function () { var b = $(".opt.is-sel") || $("#nextBtn"); if (b) b.focus(); }, 60);
  }

  function closeWizard() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function go(step) {
    state.step = step;
    $$(".wiz-step").forEach(function (s) {
      s.classList.toggle("active", +s.dataset.step === step);
    });
    $$("#wizardProgress .wp-step").forEach(function (w, i) {
      w.classList.toggle("active", i + 1 === step);
      w.classList.toggle("done", i + 1 < step);
    });
    $("#prevBtn").style.visibility = step === 1 ? "hidden" : "visible";
    $("#prevBtn").textContent = step === 5 ? "تمام" : "السابق";
    $("#nextBtn").textContent = step === 4 ? "تأكيد الحجز" : "التالي";
    $("#nextBtn").style.display = step === 5 ? "none" : "inline-flex";
    $("#nextBtn").disabled = false;
    $("#modalFoot").dataset.step = step;
    $(".modal-body").scrollTop = 0;
    if (step === 3) renderDates();
    if (step === 4) renderReview();
  }

  function renderServiceOptions() {
    var box = $("#serviceOptions");
    box.innerHTML = S.SERVICES.map(function (sv) {
      return '' +
        '<button type="button" class="opt' + (sv.id === state.service ? " is-sel" : "") + '" data-service="' + sv.id + '">' +
          '<span class="service-ico">' + icon(sv.icon) + '</span>' +
          '<span><b>' + sv.name + '</b><span>من ' + sv.unitPrice + ' ج.م / ' + sv.unit + ' · ' + sv.duration + '</span></span>' +
        '</button>';
    }).join("");
  }

  function renderQty() {
    var s = svc();
    $("#qtyLabel").innerHTML = s.qtyLabel + ' <span class="hint">(سعر ' + s.unitPrice + ' ج.م / ' + s.unit + ')</span>';
    $("#qtyOut").textContent = state.qty;
    var step = s.step || 1;
    $$("[data-qty]").forEach(function (b) {
      var dir = +b.dataset.qty;
      var next = state.qty + dir * step;
      b.disabled = next < s.qtyMin || next > s.qtyMax;
    });
    renderLive();
  }

  function renderExtras() {
    var box = $("#extraChips");
    box.innerHTML = S.EXTRAS.map(function (e) {
      var on = state.extras.indexOf(e.id) > -1;
      return '<button type="button" class="chip' + (on ? " is-on" : "") + '" data-extra="' + e.id + '">' +
        icon("i-check", "") + e.name + ' <small>+' + e.price + '</small></button>';
    }).join("");
    renderLive();
  }

  function renderDates() {
    var grid = $("#dateGrid");
    var today = new Date();
    var nowHour = today.getHours();
    var html = "";
    for (var i = 0; i < 7; i++) {
      var d = S.addDays(today, i);
      var iso = S.toISODate(d);
      var isFriday = d.getDay() === 5;
      var closedToday = i === 0 && nowHour >= 18;
      var booked = S.bookedSlots(iso);
      var full = booked.length >= S.SLOTS.length;
      var disabled = isFriday || closedToday || full;
      var label = i === 0 ? "النهاردة" : i === 1 ? "بكرة" : ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][d.getDay()];
      html += '<button type="button" class="date-btn' + (state.date === iso ? " is-sel" : "") + '" data-date="' + iso + '"' + (disabled ? " disabled" : "") + '>' +
        '<span>' + label + '</span><b>' + d.getDate() + '</b></button>';
    }
    grid.innerHTML = html;

    if (!state.date || $$("#dateGrid .date-btn[disabled]").some(function (b) { return b.dataset.date === state.date; })) {
      var firstOpen = $("#dateGrid .date-btn:not([disabled])");
      if (firstOpen) { state.date = firstOpen.dataset.date; firstOpen.classList.add("is-sel"); }
    }
    renderSlots();
  }

  function renderSlots() {
    var grid = $("#slotGrid");
    var booked = S.bookedSlots(state.date);
    var todayIso = S.toISODate(new Date());
    var nowHour = new Date().getHours();
    grid.innerHTML = S.SLOTS.map(function (t) {
      var h = parseInt(t.split(":")[0], 10);
      var past = state.date === todayIso && h <= nowHour + 1;
      var taken = booked.indexOf(t) > -1;
      var dis = past || taken;
      if (dis && state.time === t) state.time = null;
      return '<button type="button" class="slot' + (state.time === t ? " is-sel" : "") + '" data-slot="' + t + '"' + (dis ? " disabled" : "") + '>' + t + '</button>';
    }).join("");
    updateNextState();
  }

  function renderReview() {
    var s = svc();
    var rows = "";
    rows += '<div class="summary-row"><span>الخدمة</span><span>' + s.name + '</span></div>';
    rows += '<div class="summary-row"><span>' + s.qtyLabel + '</span><span>' + state.qty + '</span></div>';
    if (state.extras.length) {
      var names = state.extras.map(function (id) { return S.EXTRAS.filter(function (e) { return e.id === id; })[0].name; });
      rows += '<div class="summary-row"><span>إضافات</span><span>' + names.join("، ") + '</span></div>';
    }
    if (state.date) rows += '<div class="summary-row"><span>الموعد</span><span>' + S.fmtDate(state.date) + " · " + (state.time || "—") + '</span></div>';
    rows += '<div class="summary-row"><span>الحي</span><span>' + (state.area || "—") + '</span></div>';
    rows += '<div class="summary-row total"><span>السعر التقديري</span><b>' + S.money(price()) + '</b></div>';
    rows += '<div class="summary-note">السعر تقديري وبيتأكد نهائيًا قبل بدء الشغل — بدون أي إضافات غير متفق عليها.</div>';
    var el = $("#reviewSummary");
    if (el) el.innerHTML = rows;
  }

  function updateNextState() {
    if (state.step === 3) $("#nextBtn").disabled = !(state.date && state.time);
    else $("#nextBtn").disabled = false;
  }

  function validateStep(step) {
    if (step === 3 && !(state.date && state.time)) {
      toast("اختار اليوم والفترة الأول");
      return false;
    }
    if (step === 4) {
      var ok = true;
      var nameField = $("#cName").closest(".field");
      var phoneField = $("#cPhone").closest(".field");
      state.name = $("#cName").value.trim();
      state.phone = $("#cPhone").value.replace(/\s|-/g, "");
      state.area = $("#cArea").value;
      state.address = $("#cAddress").value.trim();
      if (state.name.length < 3) { nameField.classList.add("has-err"); ok = false; } else nameField.classList.remove("has-err");
      if (!/^01[0-9]{9}$/.test(state.phone)) { phoneField.classList.add("has-err"); ok = false; } else phoneField.classList.remove("has-err");
      return ok;
    }
    return true;
  }

  function submit() {
    var req = S.addRequest({
      name: state.name,
      phone: state.phone,
      area: state.area,
      address: state.address,
      service: state.service,
      qty: state.qty,
      extras: state.extras,
      date: state.date,
      time: state.time,
      notes: state.notes
    });
    $("#confirmRef").textContent = req.id;
    $("#confirmSummary").innerHTML = '' +
      '<div class="summary-row"><span>الخدمة</span><span>' + req.serviceName + '</span></div>' +
      '<div class="summary-row"><span>الموعد</span><span>' + S.fmtDate(req.date) + ' · ' + req.time + '</span></div>' +
      '<div class="summary-row"><span>الحي</span><span>' + req.area + '</span></div>' +
      '<div class="summary-row total"><span>السعر التقديري</span><b>' + S.money(req.total) + '</b></div>';
    go(5);
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;

    if (t.closest("[data-book]")) { openWizard({}, 1); return; }
    if (t.closest("[data-plan]")) { openWizard({ service: "deep" }, 2); return; }
    var sc = t.closest("[data-book-service]");
    if (sc) { openWizard({ service: sc.dataset.bookService }, 2); return; }
    if (t.closest("[data-close-modal]")) { closeWizard(); return; }

    var opt = t.closest("[data-service]");
    if (opt) {
      state.service = opt.dataset.service;
      state.qty = svc().qtyDefault;
      state.extras = [];
      renderServiceOptions(); renderQty(); renderExtras();
      return;
    }

    var qb = t.closest("[data-qty]");
    if (qb) {
      var s = svc();
      var stepSize = s.step || 1;
      state.qty = Math.min(s.qtyMax, Math.max(s.qtyMin, state.qty + (+qb.dataset.qty) * stepSize));
      renderQty();
      return;
    }

    var ex = t.closest("[data-extra]");
    if (ex) {
      var id = ex.dataset.extra;
      var idx = state.extras.indexOf(id);
      if (idx > -1) state.extras.splice(idx, 1); else state.extras.push(id);
      renderExtras();
      return;
    }

    var db = t.closest("[data-date]");
    if (db && !db.disabled) {
      state.date = db.dataset.date;
      state.time = null;
      $$("#dateGrid .date-btn").forEach(function (b) { b.classList.toggle("is-sel", b === db); });
      renderSlots();
      return;
    }

    var sl = t.closest("[data-slot]");
    if (sl && !sl.disabled) {
      state.time = sl.dataset.slot;
      $$("#slotGrid .slot").forEach(function (b) { b.classList.toggle("is-sel", b === sl); });
      updateNextState();
      return;
    }

    if (t.closest("#quickStart")) {
      openWizard({ service: $("#quickService").value, area: $("#quickArea").value }, 3);
      return;
    }
  });

  $("#nextBtn").addEventListener("click", function () {
    if (state.step === 2) state.notes = $("#detailNotes").value.trim();
    if (!validateStep(state.step)) return;
    if (state.step === 4) { submit(); return; }
    go(state.step + 1);
  });

  $("#prevBtn").addEventListener("click", function () {
    if (state.step === 5) { closeWizard(); return; }
    if (state.step > 1) go(state.step - 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && modal.classList.contains("is-open")) closeWizard();
  });

  var header = $("#siteHeader");
  var onScroll = function () {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 8);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    $("#toastText").textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ---------- boot ---------- */
  renderServices();
  fillSelects();
  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();

  // expose for debugging / screenshots
  window.__bareeqOpen = openWizard;
  window.__bareeqGo = go;
  window.__bareeqState = state;
})();
