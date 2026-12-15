(function () {
  "use strict";
  var root = document.documentElement;
  var btns = document.querySelectorAll(".lang button");
  function set(lang) {
    root.setAttribute("data-ui", lang);
    root.setAttribute("lang", lang === "en" ? "en" : "ko");
    Array.prototype.forEach.call(btns, function (b) {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    try { localStorage.setItem("comid-lang", lang); } catch (e) {}
  }
  var saved = "ko";
  try { saved = localStorage.getItem("comid-lang") || "ko"; } catch (e) {}
  // 언어 토글을 감춰 둔 동안에는 한국어로 고정한다. 토글을 되살리면 아래 줄을
  // set(saved === "en" ? "en" : "ko"); 로 되돌린다.
  void saved;
  set("ko");
  Array.prototype.forEach.call(btns, function (b) {
    b.addEventListener("click", function () { set(b.getAttribute("data-lang")); });
  });
})();

(function () {
  "use strict";
  var links = Array.prototype.slice.call(document.querySelectorAll(".hd nav a"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));
  if (!links.length || !sections.length) return;
  var LINE = 92;          // 고정 헤더 아래 기준선
  var ticking = false;

  function current() {
    var hit = null;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect();
      if (r.top <= LINE && r.bottom > LINE) hit = sections[i];
    }
    if (!hit && window.scrollY + window.innerHeight >= document.body.scrollHeight - 2) {
      hit = sections[sections.length - 1];   // 맨 아래
    }
    return hit;
  }
  function paint() {
    ticking = false;
    var sec = current();
    var id = sec ? "#" + sec.id : "";
    links.forEach(function (a) {
      // 내비에 없는 섹션(데이터셋·진행·문의)에서는 아무것도 켜지 않는다
      a.setAttribute("aria-current", String(a.getAttribute("href") === id));
    });
  }
  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(paint); }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  paint();
})();

(function () {
  "use strict";
  var EM = "—";
  function $(id){ return document.getElementById(id); }

  var open = $("sim-open"), panel = $("sim-adh");
  if (open) open.addEventListener("click", function () {
    var on = open.getAttribute("aria-expanded") === "true";
    open.setAttribute("aria-expanded", String(!on));
    panel.hidden = on;
    open.querySelector(".t").textContent = on ? "시뮬레이션 열기" : "시뮬레이션 닫기";
  });

  function seg(host, items, cur, onPick) {
    host.textContent = "";
    items.forEach(function (it) {
      var b = document.createElement("button");
      b.type = "button"; b.textContent = it.ko;
      b.setAttribute("aria-pressed", String(it.key === cur()));
      b.addEventListener("click", function () {
        onPick(it.key);
        Array.prototype.forEach.call(host.children, function (c) {
          c.setAttribute("aria-pressed", String(c === b));
        });
      });
      host.appendChild(b);
    });
  }
  function bars(host, xhost, vals, idx, temps) {
    var nums = vals.filter(function (v) { return v != null; });
    var max = nums.length ? Math.max.apply(null, nums) : 1;
    host.textContent = ""; xhost.textContent = "";
    vals.forEach(function (v, i) {
      var col = document.createElement("div");
      var num = document.createElement("div");
      num.className = "num" + (i === idx ? "" : " dim");
      num.textContent = v == null ? "" : Math.round(v);
      var bar = document.createElement("div");
      bar.className = "bar" + (v == null ? " empty" : (i === idx ? " on" : ""));
      bar.style.height = v == null ? "" : Math.max(4, (v / max) * 86) + "%";
      col.appendChild(num); col.appendChild(bar); host.appendChild(col);
      var x = document.createElement("div");
      x.className = i === idx ? "on" : ""; x.textContent = temps[i];
      xhost.appendChild(x);
    });
  }

  fetch("data/adhesion-grid.json").then(function (r) { return r.json(); }).then(function (D) {
    var KO = {};
    ["mineral","hyd","rate"].forEach(function (ax) {
      D.axes[ax].forEach(function (it) { KO[ax + ":" + it.key] = it.ko; });
    });

    /* 탭 */
    var tabs = panel.querySelectorAll(".tabs2 button");
    Array.prototype.forEach.call(tabs, function (b) {
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(tabs, function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        $("pane-fwd").hidden = b.dataset.tab !== "fwd";
        $("pane-inv").hidden = b.dataset.tab !== "inv";
      });
    });

    /* ── 순설계 ── */
    var st = { mineral: D.axes.mineral[0].key, hyd: D.axes.hyd[0].key,
               rate: D.axes.rate[0].key, i: 2 };
    ["mineral","hyd","rate"].forEach(function (ax) {
      seg(panel.querySelector('[data-ax="' + ax + '"]'), D.axes[ax],
          function () { return st[ax]; }, function (k) { st[ax] = k; drawF(); });
    });
    var sl = $("a-t"); sl.max = String(D.axes.T.length - 1);
    sl.addEventListener("input", function () { st.i = +sl.value; drawF(); });

    function cell(i) {
      return D.cells[st.mineral + "|" + st.hyd + "|" + D.axes.T[i] + "|" + st.rate] || null;
    }
    function drawF() {
      var T = D.axes.T[st.i], c = cell(st.i);
      $("a-tnow").textContent = T + " K";
      $("a-wos").textContent = c ? c.wos : EM;
      $("a-sp").textContent = c ? c.sp : EM;
      $("a-mode").textContent = c ? (D.modes[c.mode] || c.mode) : EM;
      $("a-n").textContent = c ? "반복 " + c.n + "회" : "";
      $("a-wossd").textContent = c && c.wos_sd != null ? "± " + c.wos_sd : "";
      $("a-spsd").textContent = c && c.sp_sd != null ? "± " + c.sp_sd : "";
      ["a-wos","a-sp","a-mode"].forEach(function (id) {
        $(id).classList.toggle("none", !c);
      });
      $("a-empty").hidden = !!c;
      bars($("a-bars"), $("a-xlab"),
           D.axes.T.map(function (_, i) { var x = cell(i); return x ? x.wos : null; }),
           st.i, D.axes.T);
    }

    /* ── 역설계 ── */
    var keys = Object.keys(D.cells);
    var ws = keys.map(function (k) { return D.cells[k].wos; });
    var ss = keys.map(function (k) { return D.cells[k].sp; });
    var wMin = Math.floor(Math.min.apply(null, ws)), wMax = Math.ceil(Math.max.apply(null, ws));
    var sMin = Math.floor(Math.min.apply(null, ss)), sMax = Math.ceil(Math.max.apply(null, ss));
    $("i-wends").innerHTML = "<span>" + wMin + "</span><span>" + wMax + "</span>";
    $("i-sends").innerHTML = "<span>" + sMin + "</span><span>" + sMax + "</span>";
    var iw = $("i-w"), is = $("i-s");
    function tw(){ return wMin + (wMax - wMin) * (+iw.value / 100); }
    function ts(){ return sMin + (sMax - sMin) * (+is.value / 100); }

    function drawI() {
      var W = tw(), S = ts();
      $("i-wnow").textContent = Math.round(W) + " mJ/m²";
      $("i-snow").textContent = Math.round(S) + " MPa";
      var scored = keys.map(function (k) {
        var c = D.cells[k];
        var dw = (c.wos - W) / (wMax - wMin), ds = (c.sp - S) / (sMax - sMin);
        return { k: k, c: c, d: Math.sqrt(dw * dw + ds * ds) };
      }).sort(function (a, b) { return a.d - b.d; }).slice(0, 5);

      var ol = $("i-rank"); ol.textContent = "";
      scored.forEach(function (r, n) {
        var p = r.k.split("|");
        var li = document.createElement("li");
        li.innerHTML =
          '<span class="no">' + (n + 1) + '</span>' +
          '<span class="cond">' + KO["mineral:" + p[0]] + " · " + KO["hyd:" + p[1]] +
          '<small>' + p[2] + " K · " + KO["rate:" + p[3]] +
          " · 반복 " + r.c.n + "회 · " + (D.modes[r.c.mode] || r.c.mode) + '</small></span>' +
          '<span class="vals">' + r.c.wos + " mJ/m²<small>" + r.c.sp + " MPa</small></span>";
        ol.appendChild(li);
      });
    }
    iw.addEventListener("input", drawI);
    is.addEventListener("input", drawI);

    var f = D.fixed;
    $("a-note").innerHTML =
      "<b>조건</b> " + f.geometry + " · " + f.binder + " · " + f.load + " · " + f.strain +
      " &nbsp;<b>방법</b> " + D.generated.method +
      " &nbsp;<b>출처</b> " + D.generated.source + " (집계 " + D.generated.aggregated_on + ")";
    drawF(); drawI();
  }).catch(function () {
    var n = $("a-note"); if (n) n.textContent = "데이터를 불러오지 못했습니다.";
  });
})();

/* 헤더 구분선은 스크롤했을 때만 보인다 */
(function () {
  "use strict";
  var hd = document.querySelector("header");
  if (!hd) return;
  var on = false;
  function sync() {
    var want = window.scrollY > 4;
    if (want !== on) { on = want; hd.classList.toggle("scrolled", on); }
  }
  sync();
  window.addEventListener("scroll", sync, { passive: true });
})();

/* 섹션 스냅 세기 — 모든 섹션이 한 화면에 들어올 때만 완전히 건다.
   한 섹션이라도 화면보다 길면 proximity 로 둔다. mandatory 면 그 섹션
   가운데에서 손을 떼는 순간 위아래로 튕겨 내용을 볼 수 없다. */
(function () {
  "use strict";
  var root = document.documentElement;
  var head = document.querySelector("header");
  var on = window.matchMedia("(min-width:960px) and (min-height:640px)");
  var calm = window.matchMedia("(prefers-reduced-motion:reduce)");
  var secs = document.querySelectorAll("main > section");
  if (!head || !secs.length) return;
  function sync() {
    if (!on.matches || calm.matches) { root.style.scrollSnapType = ""; return; }
    var avail = window.innerHeight - head.offsetHeight;
    var fits = Array.prototype.every.call(secs, function (s) {
      return s.offsetHeight <= avail + 2;
    });
    root.style.scrollSnapType = fits ? "y mandatory" : "y proximity";
  }
  sync();
  window.addEventListener("resize", sync, { passive: true });
})();
