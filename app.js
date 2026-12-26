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
  var links = Array.prototype.slice.call(document.querySelectorAll(".hd .logo, .hd nav a"));
  var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));
  if (!links.length || !sections.length) return;
  var head = document.querySelector("header");
  function LINE() {        // 고정 헤더 바로 아래 기준선 (헤더 높이 + 여유 8px)
    return (head ? head.getBoundingClientRect().height : 63) + 8;
  }
  var ticking = false;

  function current() {
    var hit = null;
    for (var i = 0; i < sections.length; i++) {
      var r = sections[i].getBoundingClientRect(), line = LINE();
      if (r.top <= line && r.bottom > line) hit = sections[i];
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
      // 메인에서는 로고 옆 풀이가 켜진다. 계산 의뢰는 버튼이라 아무것도 켜지 않는다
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

  var panel = $("sim-adh");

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
    /* 0 기준이 아니라 실측 최소~최대 구간을 막대 전체 높이에 펼쳐서 온도별 차이를
       증폭한다 — 값들이 서로 가까우면(예 150~170) 0 기준 막대는 다 비슷하게 꽉 차
       보였다(2026-12-24, 사용자 지시) */
    var min = nums.length ? Math.min.apply(null, nums) : 0;
    var span = (max - min) || 1;
    host.textContent = ""; xhost.textContent = "";
    vals.forEach(function (v, i) {
      var col = document.createElement("div");
      var num = document.createElement("div");
      num.className = "num" + (i === idx ? "" : " dim");
      num.textContent = v == null ? "" : Math.round(v);
      var bar = document.createElement("div");
      bar.className = "bar" + (v == null ? " empty" : (i === idx ? " on" : ""));
      bar.style.height = v == null ? "" : (12 + ((v - min) / span) * 84) + "%";
      col.appendChild(num); col.appendChild(bar); host.appendChild(col);
      var x = document.createElement("div");
      x.className = i === idx ? "on" : ""; x.textContent = temps[i];
      xhost.appendChild(x);
    });
  }

  Promise.all([
    fetch("data/adhesion-grid.json").then(function (r) { return r.json(); }),
    fetch("data/bulk-grid.json").then(function (r) { return r.json(); })
  ]).then(function (res) {
    var D = res[0], BULK = res[1];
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
        $("pane-fwd").classList.toggle("on", b.dataset.tab === "fwd");
        $("pane-inv").classList.toggle("on", b.dataset.tab === "inv");
      });
    });

    /* ── 순설계 ── */
    /* 기본 선택은 자료가 가장 많이 찬 조합으로 잡는다. 축의 첫 항목끼리 묶으면
       아직 계산하지 않은 칸이 걸려 패널이 빈 채로 열린다. */
    var best = null;
    Object.keys(D.cells).forEach(function (k) {
      var p = k.split("|"), id = p[0] + "|" + p[1] + "|" + p[3];
      best = best || {};
      best[id] = (best[id] || 0) + 1;
    });
    var pick = Object.keys(best || {}).sort(function (a, b) { return best[b] - best[a]; })[0];
    var pp = pick ? pick.split("|") : [D.axes.mineral[0].key, D.axes.hyd[0].key, D.axes.rate[0].key];
    var st = { mineral: pp[0], hyd: pp[1], rate: pp[2], i: 2 };
    if (!D.cells[st.mineral + "|" + st.hyd + "|" + D.axes.T[st.i] + "|" + st.rate]) {
      for (var ti = 0; ti < D.axes.T.length; ti++) {
        if (D.cells[st.mineral + "|" + st.hyd + "|" + D.axes.T[ti] + "|" + st.rate]) { st.i = ti; break; }
      }
    }
    ["mineral","hyd","rate"].forEach(function (ax) {
      seg(panel.querySelector('[data-ax="' + ax + '"]'), D.axes[ax],
          function () { return st[ax]; }, function (k) { st[ax] = k; drawF(); });
    });
    var sl = $("a-t"); sl.max = String(D.axes.T.length - 1); sl.value = String(st.i);
    sl.addEventListener("input", function () { st.i = +sl.value; drawF(); });

    function cell(i) {
      return D.cells[st.mineral + "|" + st.hyd + "|" + D.axes.T[i] + "|" + st.rate] || null;
    }
    function drawF() {
      var T = D.axes.T[st.i], c = cell(st.i);
      $("a-cond").textContent = [KO["mineral:" + st.mineral], KO["hyd:" + st.hyd],
        KO["rate:" + st.rate], T + " K"].join(" · ");
      /* 벌크(밀도·체적탄성계수)는 광물·표면 상태·속도와 무관 — 바인더 자체 성질이라
         "비노화(NA)" 상태 하나와 지금 고른 온도로만 찾는다(2026-12-24, an259/an257 실측) */
      var bk = BULK.cells["NA|" + T] || null;
      $("a-density").textContent = bk ? bk.density.toFixed(3) : EM;
      $("a-bulkmod").textContent = bk ? bk.bulk_modulus.toFixed(2) : EM;
      $("a-density").classList.toggle("none", !bk);
      $("a-bulkmod").classList.toggle("none", !bk);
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

      var radarBody = $("fwd-radarbody");
      if (c) {
        radarBody.innerHTML = radarHTML([c.wos / wMax, bk ? bk.density / densMax : null, bk ? bk.ced / cedMax : null,
          c.sp / sMax, bk ? bk.bulk_modulus / bmMax : null]);
      } else {
        radarBody.innerHTML = '<p class="pr-empty">이 조건은 아직 계산하지 않아 레이더를 그릴 수 없습니다.</p>';
      }
    }

    /* ── 역설계 ── */
    var keys = Object.keys(D.cells);
    var ws = keys.map(function (k) { return D.cells[k].wos; });
    var ss = keys.map(function (k) { return D.cells[k].sp; });
    var wMin = Math.floor(Math.min.apply(null, ws)), wMax = Math.ceil(Math.max.apply(null, ws));
    var sMin = Math.floor(Math.min.apply(null, ss)), sMax = Math.ceil(Math.max.apply(null, ss));
    /* 레이더의 밀도·응집에너지밀도·탄성계수 축은 바인더 자체 성질(비노화 NA, 지금 쓰는 5개 온도)의
       최댓값 대비 수준 — 광물·표면·속도와 무관하다(2026-12-24, 레이더 축 추가 지시) */
    var bulkByT = D.axes.T.map(function (T) { return BULK.cells["NA|" + T]; }).filter(Boolean);
    var densMax = Math.max.apply(null, bulkByT.map(function (b) { return b.density; }));
    var cedMax = Math.max.apply(null, bulkByT.map(function (b) { return b.ced; }));
    var bmMax = Math.max.apply(null, bulkByT.map(function (b) { return b.bulk_modulus; }));
    $("i-wends").innerHTML = "<span>" + wMin + "</span><span>" + wMax + "</span>";
    $("i-sends").innerHTML = "<span>" + sMin + "</span><span>" + sMax + "</span>";
    var iw = $("i-w"), is = $("i-s");
    function tw(){ return wMin + (wMax - wMin) * (+iw.value / 100); }
    function ts(){ return sMin + (sMax - sMin) * (+is.value / 100); }

    /* 슬라이더를 끄는 동안은 목표값 숫자만 즉시 따라가고, 실제 비교·정렬은
       "확정" 버튼을 눌러야 (또는 "다시 검토") 일어난다 — 매 틱마다 다시 훑지 않는다 */
    var curCrit = "total";
    function updateTargets() {
      $("i-wnow").textContent = Math.round(tw()) + " mJ/m²";
      $("i-snow").textContent = Math.round(ts()) + " MPa";
      $("i-cond").textContent = "부착력 " + $("i-wnow").textContent +
        " · 인장강도 " + $("i-snow").textContent;
    }
    function scoreOf(c, W, S) {
      var dw = (c.wos - W) / (wMax - wMin), ds = (c.sp - S) / (sMax - sMin);
      if (curCrit === "wos") return Math.abs(dw);
      if (curCrit === "sp") return Math.abs(ds);
      return Math.sqrt(dw * dw + ds * ds);
    }
    /* 레이더 — 순설계와 역설계가 함께 쓴다. 값은 0~1 이고 자료가 없는 축은 null 로 준다.
       null 인 축은 "자료 없음"으로 적고 다각형도 건너뛴다. 0% 로 그리면 값이 낮다는 뜻으로
       읽힌다. 탄성계수는 체적탄성계수다.
       이름과 값은 SVG 밖 HTML 로 얹는다. 도형은 칸에 맞춰 커지고 글자는 토큰 크기를 지킨다. */
    var AXES = ["부착력", "밀도", "응집에너지밀도", "인장강도", "탄성계수"], SIDE = ["t", "r", "br", "bl", "l"], gradNo = 0;
    function radarHTML(vals) {
      var W = 340, H = 270, cx = 170, cy = 142, R = 86;
      function at(i, r) {
        var a = -Math.PI / 2 + i * 2 * Math.PI / AXES.length;
        return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      }
      function pts(list) {
        return list.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ");
      }
      vals = vals.map(function (v) { return v == null ? null : Math.min(1, Math.max(0, v)); });
      var grid = [0.5, 1].map(function (g) {
        return '<polygon points="' + pts(AXES.map(function (_, i) { return at(i, R * g); })) +
          '" fill="none" stroke="#C5CFD7"' + (g < 1 ? ' stroke-dasharray="3 3"' : '') + '/>';
      }).join("") + AXES.map(function (_, i) {
        return '<polyline points="' + pts([[cx, cy], at(i, R)]) + '" fill="none" stroke="#DCE3E8"/>';
      }).join("");
      var shape = [], labels = "";
      vals.forEach(function (v, i) {
        var p = at(i, R + 8);
        if (v != null) shape.push(at(i, R * v));
        labels += '<li class="' + SIDE[i] + '" style="left:' + (p[0] / W * 100).toFixed(1) + '%;top:' +
          (p[1] / H * 100).toFixed(1) + '%">' + AXES[i] +
          (v == null ? '<small>자료 없음</small>' : '<b>' + Math.round(v * 100) + '%</b>') + '</li>';
      });
      /* 그라데이션 id 는 그릴 때마다 새로 붙인다. 두 레이더가 같은 id 를 쓰면 휴대폰 폭에서
         숨긴(display:none) 판의 것을 가리켜 채움색이 사라진다 */
      var gid = "radarGrad" + (++gradNo);
      return '<div class="radarbig"><svg viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' +
        '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#15658F"/><stop offset="100%" stop-color="#C8610C"/></linearGradient></defs>' +
        grid + '<polygon points="' + pts(shape) + '" fill="url(#' + gid + ')" fill-opacity=".38" ' +
        'stroke="#C8610C" stroke-width="2.5" stroke-linejoin="round"/></svg><ul>' + labels + '</ul></div>';
    }
    function fitPercent(d) { return Math.round((1 - Math.min(1, Math.max(0, d))) * 100); }
    function renderRank() {
      var W = tw(), S = ts();
      var scored = keys.map(function (k) {
        return { k: k, c: D.cells[k], d: scoreOf(D.cells[k], W, S) };
      }).sort(function (a, b) { return a.d - b.d; }).slice(0, 4);

      var ol = $("i-rank"); ol.textContent = "";
      scored.forEach(function (r, n) {
        var p = r.k.split("|");
        var li = document.createElement("li");
        li.innerHTML =
          '<span class="no">' + (n + 1) + '</span>' +
          '<span class="cond">' + KO["mineral:" + p[0]] + " · " + KO["hyd:" + p[1]] +
          '<small>' + p[2] + " K · " + KO["rate:" + p[3]] +
          " · 반복 " + r.c.n + "회 · " + (D.modes[r.c.mode] || r.c.mode) + '</small></span>' +
          '<span class="vals">' + r.c.wos + " mJ/m²<small>" + r.c.sp + " MPa</small>" +
          '<b class="fitpct">적합도 ' + fitPercent(r.d) + '%</b></span>';
        ol.appendChild(li);
        if (n === 0) {
          var fitW = 1 - Math.abs(r.c.wos - W) / (wMax - wMin);
          var fitS = 1 - Math.abs(r.c.sp - S) / (sMax - sMin);
          var bk = BULK.cells["NA|" + p[2]] || null;
          $("inv-radarbody").innerHTML = radarHTML([fitW, bk ? bk.density / densMax : null, bk ? bk.ced / cedMax : null,
            fitS, bk ? bk.bulk_modulus / bmMax : null]);
        }
      });
    }
    var scanTimer = null;
    function runReview() {
      var scan = $("i-scan"), result = $("i-resultwrap");
      clearTimeout(scanTimer);
      scan.hidden = false; result.hidden = true;
      scanTimer = setTimeout(function () {
        renderRank();
        scan.hidden = true; result.hidden = false;
      }, 1300);
    }
    /* 휴대폰 폭에서는 조건과 결과를 두 단계로 나눠 보인다. 여기서는 .step2 만 달고 떼며,
       그 표식을 보는 규칙은 style.css 의 휴대폰 블록에만 있다 — 넓은 화면은 그대로다 */
    function step(id, on) {
      $(id).classList.toggle("step2", on);
      if (!window.matchMedia("(max-width:639px)").matches) return;
      if (panel.getBoundingClientRect().top < 0) panel.scrollIntoView();
      var to = on ? $(id).querySelector(".stephd") : $(id).querySelector("button, input");
      to.focus({ preventScroll: true });
    }
    $("a-go").addEventListener("click", function () { step("pane-fwd", true); });
    Array.prototype.forEach.call(panel.querySelectorAll("[data-back]"), function (b) {
      b.addEventListener("click", function () { step(b.dataset.back, false); });
    });
    iw.addEventListener("input", updateTargets);
    is.addEventListener("input", updateTargets);
    $("i-go").addEventListener("click", function () { runReview(); step("pane-inv", true); });
    $("i-rerun").addEventListener("click", runReview);
    Array.prototype.forEach.call($("sim-adh").querySelectorAll(".rankcrit button[data-crit]"), function (b) {
      b.addEventListener("click", function () {
        curCrit = b.dataset.crit;
        Array.prototype.forEach.call(b.parentNode.querySelectorAll("button[data-crit]"), function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        renderRank();
      });
    });

    drawF(); updateTargets(); renderRank();
  }).catch(function (e) { console.error("시뮬레이션 데이터를 불러오지 못했습니다.", e); });
})();

/* 1080px 미만의 메뉴 여닫기. 항목을 고르거나 밖을 누르거나 Esc 를 누르면 닫힌다 */
(function () {
  "use strict";
  var hd = document.querySelector("header"), btn = hd && hd.querySelector(".mbtn");
  if (!btn) return;
  function set(on) { hd.classList.toggle("open", on); btn.setAttribute("aria-expanded", String(on)); }
  btn.addEventListener("click", function () { set(!hd.classList.contains("open")); });
  document.addEventListener("click", function (e) {
    if (e.target.closest("header nav a") || !hd.contains(e.target)) set(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && hd.classList.contains("open")) { set(false); btn.focus(); }
  });
})();

/* 막대 뒤를 흐리는 효과는 스크롤했을 때만 켠다 */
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

/* 고정 헤더 실측 높이를 --hdh 로 내보낸다. 스냅 기준틀(scroll-padding-top)과
   섹션 높이(min-height)가 이 값 하나를 보므로, 글꼴 로드·확대 배율로 헤더가
   1~2px 달라져도 섹션의 위아래가 잘리지 않는다.
   스냅 세기는 CSS 가 정한다 — 예전처럼 "모든 섹션이 한 화면에 들어올 때만"
   거는 전부-아니면-전무 방식은, 긴 섹션이 하나라도 생기는 배율(100% 확대 등)
   에서 페이지 전체의 스냅이 풀려 버렸다. */
(function () {
  "use strict";
  var root = document.documentElement;
  var head = document.querySelector("header");
  if (!head) return;
  var last = -1;
  function sync() {
    var h = Math.round(head.getBoundingClientRect().height);
    if (h > 0 && h !== last) { last = h; root.style.setProperty("--hdh", h + "px"); }
  }
  sync();
  window.addEventListener("resize", sync, { passive: true });
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(sync); }
})();

/* 휴대폰 폭의 문의 섹션 — 보내실 내용과 진행 절차를 탭으로 나눈다. 고른 쪽은 섹션의
   data-tab 에 적고, 감추는 일은 style.css 의 휴대폰 블록이 한다. */
(function () {
  "use strict";
  var sec = document.getElementById("contact"), bar = sec && sec.querySelector(".mtabs");
  if (!bar) return;
  var tabs = Array.prototype.slice.call(bar.children);
  function pick(i) {
    sec.dataset.tab = i;
    tabs.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); });
  }
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { pick(i); }); });
  bar.hidden = false;
  pick(0);
})();

/* 산출물 묶음 — 세 묶음을 같은 자리에 겹쳐 두고 탭으로 고른다. 저절로 넘기지 않는다. */
(function () {
  "use strict";
  var deck = document.querySelector(".deck"), bar = document.querySelector("#results .mtabs");
  if (!deck || !bar) return;
  var panes = Array.prototype.slice.call(deck.children);
  var tabs = Array.prototype.slice.call(bar.children);
  var at = 0, SHIFT = 5;      // 미끄러지는 폭(%)
  function show(i) {
    var prev = at, dir = i > at ? 1 : -1;
    at = i;
    panes.forEach(function (p, k) {
      var on = k === at;
      if (on && at !== prev) {           // 들어오는 판은 진행 방향 반대편에서 출발
        p.classList.add("noanim");
        p.style.transform = "translateX(" + (dir * SHIFT) + "%)";
        void p.offsetWidth;              // 위치를 먼저 확정시킨다
        p.classList.remove("noanim");
      }
      p.style.transform = !on && k === prev ? "translateX(" + (-dir * SHIFT) + "%)" : "";
      p.classList.toggle("on", on);
      p.setAttribute("aria-hidden", String(!on));
    });
    tabs.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === at)); });
  }
  tabs.forEach(function (b, k) {
    b.addEventListener("click", function () { if (k !== at) show(k); });
  });
  bar.addEventListener("keydown", function (e) {
    var d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!d) return;
    e.preventDefault();
    show((at + d + tabs.length) % tabs.length);
    tabs[at].focus();
  });
  bar.hidden = false;
  show(0);
})();

/* 히어로 그림: 결정 표면, 물층, 유기물을 차례로 쌓고 위로 당긴다.
   계산 결과가 아니라 과정을 단순하게 그린 그림이다. 난수 씨앗을 고정해 늘 같은 모양이 나온다. */
(function () {
  "use strict";
  var cv = document.getElementById("heroanim");
  if (!cv || !cv.getContext) return;
  var g = cv.getContext("2d");
  var W = 542, H = 391, CX = 271, CY = 260, S = 22.5;   // 좌표계, 중심, 알갱이 간격 1의 크기
  var DUR = 13;                                         // 한 번 재생(초)
  var COOL = "#15658F", COOL2 = "#5E9ABA", COOL3 = "#8DB6CC";
  var WARMS = ["#C8610C", "#A65108", "#DB7F2E", "#F0B981"];
  var EDGE = ["#0E4A69", "#5E9ABA", "#8A4307"];         // 층별 테두리
  var CT = Math.cos(0.4), ST = Math.sin(0.4);           // 내려다보는 각도

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x * x * (3 - 2 * x); }
  var seed = 21;
  function rnd() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }

  // 알갱이: k 층(0 결정, 1 물, 2 유기물), q 나타나는 순서, r 반지름
  var A = [], bonds = [], i, j, k;
  for (k = 0; k < 3; k++) for (i = 0; i < 10; i++) for (j = 0; j < 10; j++)
    A.push({ k: 0, x: i - 4.5, y: -k * 0.9, z: j - 4.5, c: (i + j + k) % 2 ? COOL : COOL2, q: (2 - k) * 0.28 + rnd() * 0.35, r: 0.5 });
  for (i = 0; i < 9; i++) for (j = 0; j < 9; j++)
    A.push({ k: 1, x: i - 4 + (rnd() - 0.5) * 0.5, y: 0.95 + rnd() * 0.35, z: j - 4 + (rnd() - 0.5) * 0.5, c: COOL3, q: rnd() * 0.7, r: 0.36 });
  // 유기물: 알갱이 9개짜리 사슬 44개. 후보 자리 중 이웃과 가장 먼 곳에 잇는다.
  (function () {
    var placed = [];
    for (var m = 0; m < 44; m++) {
      var p = [(rnd() - 0.5) * 6.4, 1.9 + rnd() * 5.2, (rnd() - 0.5) * 6.4], q = rnd() * 0.9, prev = -1;
      for (var b = 0; b < 9; b++) {
        var best = null, far = -1;
        for (var n = 0; n < 14; n++) {
          var a = rnd() * 6.283, u = 2 * rnd() - 1, w = Math.sqrt(1 - u * u);
          var c = b ? [p[0] + 0.86 * w * Math.cos(a), p[1] + 0.86 * u, p[2] + 0.86 * w * Math.sin(a)]
                    : [p[0] + (rnd() - 0.5) * 2, p[1] + (rnd() - 0.5) * 2, p[2] + (rnd() - 0.5) * 2];
          if (Math.abs(c[0]) > 3.7 || Math.abs(c[2]) > 3.7 || c[1] < 1.95 || c[1] > 7.4) continue;
          var d = 9;
          for (var o = 0; o < placed.length; o++) {
            var e = placed[o], dx = e[0] - c[0], dy = e[1] - c[1], dz = e[2] - c[2];
            d = Math.min(d, dx * dx + dy * dy + dz * dz);
          }
          if (d > far) { far = d; best = c; }
        }
        if (!best) break;
        p = best; placed.push(p);
        A.push({ k: 2, x: p[0], y: p[1], z: p[2], c: WARMS[m % 4], q: q, r: 0.43 });
        if (prev >= 0) bonds.push([prev, A.length - 1]);
        prev = A.length - 1;
      }
    }
  })();

  // 멀리 있는 알갱이는 흰색을 섞어 옅게 한다
  var pales = {};
  function pale(c, f) {
    f = Math.round(f * 12) / 12;
    var id = c + f;
    if (!pales[id]) {
      var n = parseInt(c.slice(1), 16);
      pales[id] = "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v + (255 - v) * f); }).join() + ")";
    }
    return pales[id];
  }
  function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }

  function draw(t) {
    var th = 0.32 + t * 0.115, co = Math.cos(th), si = Math.sin(th);
    var pull = ease(seg(t, 7.4, 10.8)), rise = 2.2 * pull, P = [], at = [], link = [];
    A.forEach(function (a, n) {
      var x = a.x, y = a.y, z = a.z, al, s;
      if (a.k === 0) { al = seg(t, a.q, a.q + 0.7); y -= (1 - ease(al)) * 3; }
      else if (a.k === 1) { s = seg(t, 1.7 + a.q, 2.6 + a.q); al = clamp(s * 2); y += (1 - ease(s)) * 5 + 0.05 * Math.sin(t * 6 + n); }
      else {
        s = seg(t, 3.4 + a.q * 1.4, 4.9 + a.q * 1.4); al = clamp(s * 2.5); y += (1 - ease(s)) * 4.5;
        var h = (a.y - 1.9) / 5.5, neck = 1 - 0.42 * pull * Math.exp(-Math.pow(h / 0.34, 2));   // 아래쪽이 가늘어진다
        x = x * neck + 0.05 * Math.sin(t * 5 + n); z *= neck;
        y += rise * (0.62 + 0.38 * ease(clamp(h / 0.5))) + 0.05 * Math.sin(t * 4.3 + n * 1.7);
      }
      if (al <= 0) return;
      var X = x * co - z * si, Z = x * si + z * co;
      P.push(at[n] = { x: CX + X * S, y: CY - (y * CT - Z * ST) * S, d: Z * CT + y * ST, al: al, a: a, n: n });
    });
    bonds.forEach(function (b) { if (at[b[0]] && at[b[1]]) link[b[1]] = at[b[0]]; });
    P.sort(function (p, q) { return p.d - q.d; });
    g.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
    g.globalAlpha = 1; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    g.lineWidth = 0.4 * S; g.lineCap = "round";
    P.forEach(function (p) {
      var f = clamp((3.2 - p.d) / 13) * 0.62, r = p.a.r * S, to = link[p.n];
      g.globalAlpha = p.al;
      if (to) { g.strokeStyle = pale(p.a.c, f); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(to.x, to.y); g.stroke(); }
      disc(p.x, p.y, r, pale(EDGE[p.a.k], f));
      disc(p.x, p.y, r - 1.4, pale(p.a.c, f));
    });
    g.globalAlpha = ease(seg(t, 12.2, DUR));            // 끝에서 흰색으로 지우고 처음으로
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  }

  // 페이지를 열면 결정 표면이 깔리는 처음부터 저절로 재생되고 계속 되풀이한다. 움직임 줄이기 설정에서도 재생한다.
  var t = 0, last = 0, seen = true;
  function fit() {
    cv.width = Math.round((cv.clientWidth || 406) * Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)));
    cv.height = Math.round(cv.width * H / W);
    draw(t);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!seen || now - last < 30) return;   // 초당 30장이면 충분하다
    t = (t + Math.min(0.1, (now - last) / 1000)) % DUR;
    last = now;
    draw(t);
  }
  if ("IntersectionObserver" in window)
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }).observe(cv);
  window.addEventListener("resize", fit);
  fit();
  requestAnimationFrame(frame);
})();

/* 그림 애니메이션 — 움직임은 각 SVG 안에 들어 있다. 화면 밖이거나 접힌 판의 그림은 멈췄다가 보이면 이어서 재생한다 */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) e.target.unpauseAnimations(); else e.target.pauseAnimations();
    });
  }, { rootMargin: "80px" });
  document.querySelectorAll("svg").forEach(function (s) {
    if (s.pauseAnimations && s.querySelector("animate,animateTransform,animateMotion")) io.observe(s);
  });
})();

/* 향후 계획의 영상 — 고른 것 하나만 보이고, 화면에 보일 때만 재생한다. 직접 멈춘 영상은
   다시 틀지 않는다. 움직임 줄이기 설정이면 저절로 재생하지 않는다 */
(function () {
  "use strict";
  var fig = document.querySelector(".vfig"), bar = fig && fig.querySelector(".vbar");
  if (!bar) return;
  var vids = Array.prototype.slice.call(fig.querySelectorAll("video"));
  var tabs = Array.prototype.slice.call(bar.children);
  var still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  var at = 0, seen = false, held = [];

  function stop(v) { if (!v.paused) { v.dataset.auto = "1"; v.pause(); } }
  function sync() {
    vids.forEach(function (v, i) {
      if (i !== at || !seen) { stop(v); return; }
      if (still || held[i] || !v.paused) return;
      var p = v.play();
      if (p) p.catch(function () {});     // 자동 재생이 막히면 재생 버튼으로 튼다
    });
  }
  function pick(i) {
    at = i;
    vids.forEach(function (v, k) { v.hidden = k !== at; });
    tabs.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === at)); });
    sync();
  }
  vids.forEach(function (v, i) {
    v.addEventListener("pause", function () {
      if (v.dataset.auto) delete v.dataset.auto; else held[i] = true;
    });
    v.addEventListener("play", function () { held[i] = false; });
  });
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { pick(i); }); });
  bar.hidden = false;
  pick(0);
  if ("IntersectionObserver" in window)
    new IntersectionObserver(function (es) {
      seen = es[es.length - 1].intersectionRatio >= 0.4; sync();
    }, { threshold: [0, 0.4] }).observe(fig);
})();
