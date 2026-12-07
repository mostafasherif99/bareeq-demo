/* ============================================================
   بريق — shared demo data + local store
   No backend: requests live in localStorage on this device only.
   ============================================================ */
(function (global) {
  "use strict";

  var KEY = "bareeq.requests.v1";
  var SEED_FLAG = "bareeq.seeded.v1";

  var SERVICES = [
    {
      id: "deep",
      name: "تنظيف شامل للمنزل",
      short: "تنظيف عميق لكل الغرف والمطبخ والحمامات",
      icon: "i-home",
      unitPrice: 425,
      unit: "غرفة",
      qtyLabel: "عدد الغرف",
      qtyDefault: 2,
      qtyMin: 1,
      qtyMax: 8,
      duration: "3–5 ساعات",
      from: 850
    },
    {
      id: "sofa",
      name: "تنظيف كنب ومجالس",
      short: "غسيل بالبخار للكنب والمجالس والمراتب",
      icon: "i-sofa",
      unitPrice: 350,
      unit: "قطعة",
      qtyLabel: "عدد القطع",
      qtyDefault: 1,
      qtyMin: 1,
      qtyMax: 10,
      duration: "2–3 ساعات",
      from: 350
    },
    {
      id: "marble",
      name: "جلي وتلميع الرخام",
      short: "جلي وتلميع الرخام والسيراميك وإزالة البقع",
      icon: "i-floor",
      unitPrice: 25,
      unit: "م²",
      qtyLabel: "المساحة (م²)",
      qtyDefault: 40,
      qtyMin: 10,
      qtyMax: 400,
      step: 10,
      duration: "2–4 ساعات",
      from: 25
    },
    {
      id: "ac",
      name: "صيانة وتنظيف التكييف",
      short: "تنظيف فلاتر ووحدات وشحن فريون عند الحاجة",
      icon: "i-ac",
      unitPrice: 300,
      unit: "وحدة",
      qtyLabel: "عدد الوحدات",
      qtyDefault: 1,
      qtyMin: 1,
      qtyMax: 8,
      duration: "1–2 ساعة",
      from: 300
    },
    {
      id: "tank",
      name: "تنظيف خزانات المياه",
      short: "تفريغ وتعقيم الخزان مع شهادة تعقيم",
      icon: "i-drop",
      unitPrice: 600,
      unit: "خزان",
      qtyLabel: "عدد الخزانات",
      qtyDefault: 1,
      qtyMin: 1,
      qtyMax: 4,
      duration: "2–3 ساعات",
      from: 600
    },
    {
      id: "windows",
      name: "تنظيف واجهات وزجاج",
      short: "تنظيف الواجهات والزجاج والبلوكات من الخارج",
      icon: "i-window",
      unitPrice: 20,
      unit: "م²",
      qtyLabel: "المساحة (م²)",
      qtyDefault: 60,
      qtyMin: 20,
      qtyMax: 500,
      step: 10,
      duration: "3–5 ساعات",
      from: 20
    }
  ];

  var EXTRAS = [
    { id: "x-cabinets", name: "تنظيف داخل الخزائن", price: 120 },
    { id: "x-balcony", name: "تنظيف الشرفات", price: 90 },
    { id: "x-carpet", name: "تنظيف السجاد", price: 150 },
    { id: "x-fridge", name: "تنظيف الثلاجة", price: 80 },
    { id: "x-pest", name: "مكافحة حشرات", price: 200 }
  ];

  var AREAS = [
    "المعادي", "مدينة نصر", "الزمالك", "مصر الجديدة", "المهندسين", "الدقي",
    "الشيخ زايد", "6 أكتوبر", "التجمع الخامس", "حلوان", "شبرا", "وسط البلد"
  ];

  var SLOTS = ["09:00", "11:00", "13:00", "15:00", "17:00", "19:00"];

  var STATUSES = [
    { id: "new", label: "جديد", cls: "st-new" },
    { id: "confirmed", label: "مؤكد", cls: "st-confirmed" },
    { id: "done", label: "تم", cls: "st-done" },
    { id: "canceled", label: "ملغي", cls: "st-canceled" }
  ];

  /* ---------- helpers ---------- */
  function money(n) {
    return Number(n || 0).toLocaleString("en-US") + " ج.م";
  }

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  function toISODate(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function addDays(d, n) {
    var c = new Date(d.getTime());
    c.setDate(c.getDate() + n);
    return c;
  }

  var AR_DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  var AR_MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  function fmtDate(iso) {
    if (!iso) return "—";
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return AR_DAYS[d.getDay()] + " " + d.getDate() + " " + AR_MONTHS[d.getMonth()];
  }

  function fmtDateShort(iso) {
    if (!iso) return "—";
    var p = iso.split("-");
    return p[2] + "/" + p[1];
  }

  function serviceById(id) {
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i];
    return SERVICES[0];
  }

  function statusById(id) {
    for (var i = 0; i < STATUSES.length; i++) if (STATUSES[i].id === id) return STATUSES[i];
    return STATUSES[0];
  }

  /* ---------- seed ---------- */
  function seedRequests() {
    var today = new Date();
    var rows = [
      { d: -6, t: "11:00", s: "deep", q: 3, area: "المعادي", name: "أحمد فتحي", phone: "01001234567", st: "done", ex: ["x-balcony"] },
      { d: -6, t: "15:00", s: "sofa", q: 2, area: "مدينة نصر", name: "هبة مصطفى", phone: "01109876543", st: "done", ex: [] },
      { d: -5, t: "09:00", s: "ac", q: 3, area: "الزمالك", name: "كريم عبد العزيز", phone: "01207654321", st: "done", ex: [] },
      { d: -5, t: "17:00", s: "deep", q: 4, area: "التجمع الخامس", name: "مي سامي", phone: "01005556677", st: "done", ex: ["x-cabinets", "x-carpet"] },
      { d: -4, t: "13:00", s: "marble", q: 80, area: "الشيخ زايد", name: "شريف الجندي", phone: "01502223344", st: "done", ex: [] },
      { d: -3, t: "11:00", s: "deep", q: 2, area: "مصر الجديدة", name: "داليا رأفت", phone: "01098765432", st: "done", ex: ["x-balcony"] },
      { d: -3, t: "19:00", s: "tank", q: 1, area: "حلوان", name: "مصطفى كامل", phone: "01114445566", st: "canceled", ex: [] },
      { d: -2, t: "09:00", s: "windows", q: 60, area: "وسط البلد", name: "عمرو ياسين", phone: "01207778899", st: "done", ex: [] },
      { d: -2, t: "15:00", s: "deep", q: 3, area: "المهندسين", name: "سلمى إبراهيم", phone: "01063334455", st: "done", ex: ["x-cabinets"] },
      { d: -1, t: "11:00", s: "sofa", q: 3, area: "الدقي", name: "طارق شوقي", phone: "01116667788", st: "confirmed", ex: ["x-carpet"] },
      { d: -1, t: "17:00", s: "deep", q: 2, area: "شبرا", name: "نرمين علي", phone: "01092221100", st: "confirmed", ex: [] },
      { d: 0, t: "09:00", s: "ac", q: 2, area: "6 أكتوبر", name: "حسام الدين", phone: "01505559900", st: "confirmed", ex: [] },
      { d: 0, t: "13:00", s: "deep", q: 3, area: "مدينة نصر", name: "ريم خالد", phone: "01001112233", st: "new", ex: ["x-balcony", "x-fridge"] },
      { d: 0, t: "19:00", s: "marble", q: 120, area: "الشيخ زايد", name: "وائل سمير", phone: "01234445566", st: "new", ex: [] },
      { d: 1, t: "11:00", s: "deep", q: 4, area: "التجمع الخامس", name: "منة الله عادل", phone: "01112220011", st: "new", ex: ["x-cabinets"] },
      { d: 1, t: "15:00", s: "tank", q: 2, area: "المعادي", name: "خالد منصور", phone: "01008889900", st: "new", ex: [] },
      { d: 2, t: "09:00", s: "windows", q: 90, area: "مصر الجديدة", name: "إيمان صبري", phone: "01500001122", st: "new", ex: [] },
      { d: 3, t: "17:00", s: "sofa", q: 1, area: "الزمالك", name: "يوسف نبيل", phone: "01229998877", st: "new", ex: ["x-fridge"] }
    ];

    return rows.map(function (r, i) {
      var svc = serviceById(r.s);
      var extras = (r.ex || []).map(function (id) {
        for (var k = 0; k < EXTRAS.length; k++) if (EXTRAS[k].id === id) return EXTRAS[k];
        return null;
      }).filter(Boolean);
      var extrasTotal = extras.reduce(function (a, e) { return a + e.price; }, 0);
      var total = svc.unitPrice * r.q + extrasTotal;
      return {
        id: "BRQ-" + (1001 + i),
        name: r.name,
        phone: r.phone,
        area: r.area,
        address: "",
        service: svc.id,
        serviceName: svc.name,
        qty: r.q,
        extras: extras.map(function (e) { return e.name; }),
        extrasTotal: extrasTotal,
        total: total,
        date: toISODate(addDays(today, r.d)),
        time: r.t,
        notes: "",
        status: r.st,
        createdAt: addDays(today, r.d - 1).toISOString(),
        history: [{ at: addDays(today, r.d - 1).toISOString(), text: "تم استلام الطلب من الموقع" }]
      };
    });
  }

  /* ---------- store ---------- */
  function read() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var list = JSON.parse(raw);
      return Array.isArray(list) ? list : null;
    } catch (e) { return null; }
  }

  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    return list;
  }

  function ensure() {
    var list = read();
    if (!list || !list.length) {
      list = write(seedRequests());
      try { localStorage.setItem(SEED_FLAG, "1"); } catch (e) {}
    }
    return list;
  }

  function getRequests() { return ensure(); }

  function addRequest(data) {
    var list = getRequests();
    var id = nextRef(list);
    var svc = serviceById(data.service);
    var extras = (data.extras || []).map(function (id) {
      for (var k = 0; k < EXTRAS.length; k++) if (EXTRAS[k].id === id) return EXTRAS[k];
      return null;
    }).filter(Boolean);
    var extrasTotal = extras.reduce(function (a, e) { return a + e.price; }, 0);
    var req = {
      id: id,
      name: data.name,
      phone: data.phone,
      area: data.area,
      address: data.address || "",
      service: svc.id,
      serviceName: svc.name,
      qty: data.qty,
      extras: extras.map(function (e) { return e.name; }),
      extrasTotal: extrasTotal,
      total: svc.unitPrice * data.qty + extrasTotal,
      date: data.date,
      time: data.time,
      notes: data.notes || "",
      status: "new",
      createdAt: new Date().toISOString(),
      history: [{ at: new Date().toISOString(), text: "تم استلام الطلب من الموقع" }]
    };
    list.unshift(req);
    write(list);
    return req;
  }

  function updateRequest(id, patch) {
    var list = getRequests();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) {
        if (patch.status && patch.status !== list[i].status) {
          list[i].history = list[i].history || [];
          list[i].history.push({ at: new Date().toISOString(), text: "تحديث الحالة إلى: " + statusById(patch.status).label });
        }
        for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) list[i][k] = patch[k];
        write(list);
        return list[i];
      }
    }
    return null;
  }

  function nextRef(list) {
    var max = 1000;
    (list || []).forEach(function (r) {
      var n = parseInt(String(r.id).replace(/\D/g, ""), 10);
      if (!isNaN(n) && n > max) max = n;
    });
    return "BRQ-" + (max + 1);
  }

  function resetDemo() { write(seedRequests()); }

  function bookedSlots(date) {
    var list = getRequests();
    return list.filter(function (r) {
      return r.date === date && r.status !== "canceled";
    }).map(function (r) { return r.time; });
  }

  global.BareeqStore = {
    SERVICES: SERVICES,
    EXTRAS: EXTRAS,
    AREAS: AREAS,
    SLOTS: SLOTS,
    STATUSES: STATUSES,
    money: money,
    fmtDate: fmtDate,
    fmtDateShort: fmtDateShort,
    toISODate: toISODate,
    addDays: addDays,
    serviceById: serviceById,
    statusById: statusById,
    getRequests: getRequests,
    addRequest: addRequest,
    updateRequest: updateRequest,
    resetDemo: resetDemo,
    bookedSlots: bookedSlots
  };
})(window);
