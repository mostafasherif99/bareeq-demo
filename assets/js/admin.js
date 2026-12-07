/* ============================================================
   بريق — admin dashboard logic (local demo data)
   ============================================================ */
(function () {
  "use strict";

  var S = window.BareeqStore;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SESSION = "bareeq.admin.session";

  var filters = { status: "all", q: "" };
  var currentId = null;

  /* ---------- auth ---------- */
  function showApp() {
    $("#loginView").style.display = "none";
    $("#appView").style.display = "block";
    renderAll();
  }

  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#loginEmail").value.trim().toLowerCase();
    var pass = $("#loginPass").value;
    if (email === "admin@bareeq.demo" && pass === "demo1234") {
      try { sessionStorage.setItem(SESSION, "1"); } catch (err) {}
      $("#loginErr").style.display = "none";
      showApp();
    } else {
      $("#loginErr").style.display = "block";
    }
  });

  $("#logoutBtn").addEventListener("click", function () {
    try { sessionStorage.removeItem(SESSION); } catch (e) {}
    location.reload();
  });

  /* ---------- helpers ---------- */
  function todayISO() { return S.toISODate(new Date()); }

  function sum(list) { return list.reduce(function (a, r) { return a + (r.total || 0); }, 0); }

  function dayLabel(iso) {
    var t = todayISO();
    if (iso === t) return "النهاردة";
    if (iso === S.toISODate(S.addDays(new Date(), 1))) return "بكرة";
    return S.fmtDate(iso);
  }

  function serviceColor(i) {
    return ["#0e7a63", "#35b79a", "#ef6a4c", "#f2a03d", "#4a5b96", "#8a6fbf"][i % 6];
  }

  /* ---------- render ---------- */
  function renderAll() {
    var list = S.getRequests();
    renderKpis(list);
    renderChart(list);
    renderDonut(list);
    renderUpcoming(list);
    renderLatest(list);
    renderOrders(list);
    $("#tabCount").textContent = "(" + list.filter(function (r) { return r.status === "new"; }).length + ")";
    $("#overviewSub").textContent = "آخر تحديث: " + new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) + " · البيانات تجريبية ومحفوظة على هذا الجهاز";
  }

  function renderKpis(list) {
    var today = todayISO();
    var todayList = list.filter(function (r) { return r.date === today && r.status !== "canceled"; });
    var news = list.filter(function (r) { return r.status === "new"; });
    var pipeline = list.filter(function (r) { return r.status === "new" || r.status === "confirmed"; });
    var active = list.filter(function (r) { return r.status !== "canceled"; });
    var avg = active.length ? Math.round(sum(active) / active.length) : 0;

    var cards = [
      { label: "طلبات النهاردة", value: todayList.length, sub: "من " + list.length + " طلب إجمالي", cls: "", icon: "i-cal" },
      { label: "طلبات جديدة", value: news.length, sub: "بانتظار التأكيد", cls: news.length ? "warn" : "", icon: "i-bolt" },
      { label: "إيراد متوقع", value: S.money(sum(pipeline)), sub: "طلبات جديدة ومؤكدة", cls: "up", icon: "i-money" },
      { label: "متوسط قيمة الطلب", value: S.money(avg), sub: "بدون الطلبات الملغية", cls: "", icon: "i-grid" }
    ];

    $("#kpiGrid").innerHTML = cards.map(function (c) {
      return '<div class="kpi">' +
        '<div class="kpi-top"><span class="k-label">' + c.label + '</span>' +
        '<span class="k-ico"><svg class="ico" style="width:17px;height:17px"><use href="#' + c.icon + '"/></svg></span></div>' +
        '<b>' + c.value + '</b><small class="' + c.cls + '">' + c.sub + '</small></div>';
    }).join("");
  }

  function renderChart(list) {
    var days = [];
    var counts = [];
    for (var i = 6; i >= 0; i--) {
      var d = S.addDays(new Date(), -i);
      var iso = S.toISODate(d);
      days.push({ iso: iso, label: S.fmtDateShort(iso), today: i === 0 });
      counts.push(list.filter(function (r) { return r.date === iso && r.status !== "canceled"; }).length);
    }
    var max = Math.max.apply(null, counts.concat([1]));
    $("#weekChart").innerHTML = days.map(function (d, idx) {
      var h = Math.round((counts[idx] / max) * 100);
      return '<div class="col' + (d.today ? " is-today" : "") + '">' +
        '<div class="bar" style="height:' + Math.max(h, 3) + '%"><b>' + counts[idx] + '</b></div>' +
        '<span>' + d.label + '</span></div>';
    }).join("");
  }

  function renderDonut(list) {
    var active = list.filter(function (r) { return r.status !== "canceled"; });
    var bySvc = {};
    active.forEach(function (r) { bySvc[r.service] = (bySvc[r.service] || 0) + 1; });
    var entries = Object.keys(bySvc).map(function (k) { return { id: k, n: bySvc[k], name: S.serviceById(k).name }; })
      .sort(function (a, b) { return b.n - a.n; });
    var total = active.length || 1;

    var acc = 0;
    var stops = entries.map(function (e, i) {
      var from = (acc / total) * 100;
      acc += e.n;
      var to = (acc / total) * 100;
      return serviceColor(i) + " " + from.toFixed(1) + "% " + to.toFixed(1) + "%";
    });
    $("#donut").style.background = entries.length
      ? "conic-gradient(" + stops.join(",") + ")"
      : "#eef2ee";
    $("#donutTotal").textContent = active.length;
    $("#donutLegend").innerHTML = entries.map(function (e, i) {
      return '<li><i style="background:' + serviceColor(i) + '"></i>' + e.name +
        '<b>' + Math.round((e.n / total) * 100) + '%</b></li>';
    }).join("") || '<li style="color:#5c6f6a">مفيش بيانات كفاية</li>';
  }

  function renderUpcoming(list) {
    var today = todayISO();
    var up = list.filter(function (r) {
      return r.date >= today && (r.status === "new" || r.status === "confirmed");
    }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); }).slice(0, 5);

    $("#upcomingList").innerHTML = up.map(function (r) {
      return '<div class="up-row">' +
        '<div class="up-when">' + r.time + '<span>' + dayLabel(r.date) + '</span></div>' +
        '<div style="flex:1"><b>' + r.name + '</b><small>' + r.serviceName + ' · ' + r.area + '</small></div>' +
        '<span class="status-select ' + S.statusById(r.status).cls + '" style="cursor:default">' + S.statusById(r.status).label + '</span>' +
        '</div>';
    }).join("") || '<div class="empty" style="padding:26px">مفيش مواعيد قادمة.</div>';
  }

  function renderLatest(list) {
    var latest = list.slice().sort(function (a, b) {
      return String(b.createdAt).localeCompare(String(a.createdAt));
    }).slice(0, 5);
    $("#latestList").innerHTML = latest.map(function (r) {
      return '<div class="up-row">' +
        '<span class="avatar" style="width:32px;height:32px;font-size:12px">' + r.name.trim().charAt(0) + '</span>' +
        '<div style="flex:1"><b>' + r.name + '</b><small>' + r.id + ' · ' + r.serviceName + '</small></div>' +
        '<b style="font-size:13px">' + S.money(r.total) + '</b>' +
        '</div>';
    }).join("");
  }

  function renderFilters(list) {
    var counts = { all: list.length };
    S.STATUSES.forEach(function (s) { counts[s.id] = list.filter(function (r) { return r.status === s.id; }).length; });
    var items = [{ id: "all", label: "الكل" }].concat(S.STATUSES.map(function (s) { return { id: s.id, label: s.label }; }));
    $("#statusFilters").innerHTML = items.map(function (it) {
      return '<button class="fchip' + (filters.status === it.id ? " is-active" : "") + '" data-filter="' + it.id + '">' +
        it.label + ' <b>' + (counts[it.id] || 0) + '</b></button>';
    }).join("");
  }

  function renderOrders(list) {
    renderFilters(list);
    var q = filters.q.trim().toLowerCase();
    var rows = list.filter(function (r) {
      if (filters.status !== "all" && r.status !== filters.status) return false;
      if (!q) return true;
      return (r.name + " " + r.phone + " " + r.id + " " + r.area + " " + r.serviceName).toLowerCase().indexOf(q) > -1;
    }).sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });

    $("#ordersEmpty").style.display = rows.length ? "none" : "block";
    $("#ordersBody").innerHTML = rows.map(function (r) {
      var st = S.statusById(r.status);
      return '<tr data-id="' + r.id + '">' +
        '<td data-label="الطلب"><span class="t-ref">' + r.id + '</span></td>' +
        '<td class="t-client" data-label="العميل"><b>' + r.name + '</b><small dir="ltr">' + r.phone + '</small></td>' +
        '<td class="t-svc" data-label="الخدمة">' + r.serviceName + '<small>' + r.qty + ' ' + S.serviceById(r.service).unit + (r.extras.length ? " · +" + r.extras.length + " إضافة" : "") + '</small></td>' +
        '<td class="t-svc" data-label="الموعد">' + dayLabel(r.date) + '<small>' + r.time + '</small></td>' +
        '<td data-label="الحي">' + r.area + '</td>' +
        '<td class="t-money" data-label="القيمة">' + S.money(r.total) + '</td>' +
        '<td data-label="الحالة"><select class="status-select ' + st.cls + '" data-status="' + r.id + '">' +
          S.STATUSES.map(function (s) { return '<option value="' + s.id + '"' + (s.id === r.status ? " selected" : "") + '>' + s.label + '</option>'; }).join("") +
        '</select></td>' +
        '<td data-label=""><button class="row-btn" data-open="' + r.id + '">تفاصيل</button></td>' +
        '</tr>';
    }).join("");
  }

  /* ---------- drawer ---------- */
  function openDrawer(id) {
    var list = S.getRequests();
    var r = list.filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    currentId = id;
    var st = S.statusById(r.status);
    $("#drawerRef").textContent = r.id + " · " + r.name;
    $("#drawerMeta").textContent = S.fmtDate(r.date) + " · " + r.time + " · " + r.area;
    $("#drawerBody").innerHTML = '' +
      '<div class="section-label">تفاصيل الطلب</div>' +
      '<div class="dl">' +
        row("الخدمة", r.serviceName) +
        row("الكمية", r.qty + " " + S.serviceById(r.service).unit) +
        row("إضافات", r.extras.length ? r.extras.join("، ") : "لا يوجد") +
        row("الموبايل", '<span dir="ltr">' + r.phone + '</span>') +
        row("العنوان", r.address || r.area) +
        row("ملاحظات العميل", r.notes || "—") +
        row("الحالة", '<span class="status-select ' + st.cls + '" style="cursor:default">' + st.label + '</span>') +
        '<div class="dl-row total"><span>القيمة التقديرية</span><b>' + S.money(r.total) + '</b></div>' +
      '</div>' +
      '<div class="section-label">سجل الطلب</div>' +
      '<div class="timeline">' +
        (r.history || []).slice().reverse().map(function (h) {
          return '<div class="tl-item">' + h.text + '<small>' + new Date(h.at).toLocaleString("ar-EG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + '</small></div>';
        }).join("") +
      '</div>';

    $("#drawerStatusBtns").innerHTML = S.STATUSES.map(function (s) {
      return '<button class="btn btn-sm ' + (s.id === r.status ? "btn-primary" : "btn-ghost") + '" data-set-status="' + s.id + '">' + s.label + '</button>';
    }).join("");

    $("#drawer").classList.add("is-open");
    $("#drawer").setAttribute("aria-hidden", "false");
  }

  function row(label, val) {
    return '<div class="dl-row"><span>' + label + '</span><b>' + val + '</b></div>';
  }

  function closeDrawer() {
    $("#drawer").classList.remove("is-open");
    $("#drawer").setAttribute("aria-hidden", "true");
    currentId = null;
  }

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var t = e.target;

    var tab = t.closest("[data-tab]");
    if (tab) {
      $$(".tabs button").forEach(function (b) { b.classList.toggle("is-active", b === tab); });
      $$(".view").forEach(function (v) { v.classList.toggle("is-active", v.id === "view-" + tab.dataset.tab); });
      return;
    }
    var jump = t.closest("[data-tab-jump]");
    if (jump) { $('.tabs button[data-tab="' + jump.dataset.tabJump + '"]').click(); return; }

    var f = t.closest("[data-filter]");
    if (f) { filters.status = f.dataset.filter; renderOrders(S.getRequests()); return; }

    var open = t.closest("[data-open]");
    if (open) { openDrawer(open.dataset.open); return; }
    if (t.closest("[data-close-drawer]")) { closeDrawer(); return; }

    var setSt = t.closest("[data-set-status]");
    if (setSt && currentId) {
      S.updateRequest(currentId, { status: setSt.dataset.setStatus });
      renderAll();
      openDrawer(currentId);
      toast("تم تحديث حالة الطلب إلى: " + S.statusById(setSt.dataset.setStatus).label);
      return;
    }
  });

  document.addEventListener("change", function (e) {
    var sel = e.target.closest("[data-status]");
    if (sel) {
      S.updateRequest(sel.dataset.status, { status: sel.value });
      renderAll();
      toast("تم تحديث حالة الطلب " + sel.dataset.status + " إلى: " + S.statusById(sel.value).label);
    }
  });

  $("#searchInput").addEventListener("input", function (e) {
    filters.q = e.target.value;
    renderOrders(S.getRequests());
  });

  $("#refreshBtn").addEventListener("click", function () { renderAll(); toast("تم تحديث البيانات"); });

  $("#resetBtn").addEventListener("click", function () {
    if (!window.confirm("إعادة تعيين بيانات العرض التجريبي؟ الطلبات اللي أضفتها هتتشال.")) return;
    S.resetDemo();
    renderAll();
    toast("تمت إعادة تعيين البيانات التجريبية");
  });

  $("#exportBtn").addEventListener("click", function () {
    var list = S.getRequests();
    var head = ["رقم الطلب", "الاسم", "الموبايل", "الخدمة", "الكمية", "التاريخ", "الفترة", "الحي", "القيمة", "الحالة"];
    var lines = [head.join(",")];
    list.forEach(function (r) {
      lines.push([r.id, r.name, r.phone, r.serviceName, r.qty, r.date, r.time, r.area, r.total, S.statusById(r.status).label]
        .map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(","));
    });
    var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "bareeq-orders-" + todayISO() + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    toast("تم تصدير " + list.length + " طلب إلى CSV");
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeDrawer();
  });

  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    $("#toastText").textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ---------- boot ---------- */
  var signedIn = false;
  try { signedIn = sessionStorage.getItem(SESSION) === "1"; } catch (e) {}
  if (signedIn) showApp();
  window.__bareeqAdmin = { showApp: showApp, renderAll: renderAll };
})();
