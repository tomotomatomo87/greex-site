/* =========================================================
   GREE X — Hero motion（Comp2.mp4 / After Effects「Comp2」再現）
   GSAP 3 + ScrollTrigger
   - タイミングは AE のキーフレーム時刻（秒）をそのまま使用
   - イージングは仮（後で指定予定）：EASE を差し替えれば全体に反映
   - ?demo：動画と同じタイミングで自動スクロール
   ========================================================= */
(function () {
  "use strict";
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  var EASE = "sine.inOut";   // 仮のイージング（AE のイージーイーズ相当）

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var _U = window.innerWidth / 1920;
  var U = function () { return _U; };   // 軽量化：毎回 innerWidth を読まない
  window.addEventListener("resize", function () { _U = window.innerWidth / 1920; });
  var u = function (n) { return function () { return n * U(); }; };
  var px = function (n) { return function () { return n * U() + "px"; }; };
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DEMO = new URLSearchParams(location.search).has("demo") || location.hash === "#demo";

  // リロードしたら必ずページトップから表示（ブラウザ・ScrollTrigger のスクロール位置の復元を止める）
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  ScrollTrigger.clearScrollMemory("manual");
  window.scrollTo(0, 0);
  window.addEventListener("beforeunload", function () { window.scrollTo(0, 0); });
  window.addEventListener("pageshow", function (e) { if (e.persisted) window.scrollTo(0, 0); });
  window.addEventListener("load", function () { window.scrollTo(0, 0); });
  window.scrollTo(0, 0);

  /* カードの切り抜き（x60 y120 w1800 h850 r40）を px で返す */
  function cardClip() {
    var k = U(), H = window.innerHeight;
    return "inset(" + 120 * k + "px " + 60 * k + "px " + (H - 970 * k) + "px " + 60 * k + "px round " + 40 * k + "px)";
  }
  function fullClip() { return "inset(0px 0px 0px 0px round 0px)"; }
  // DX CONSULTING のカードの位置：WHAT WE DO の画面（#stage）の中での位置で測る
  // （待ち〜OUR WORKS の区間では #stage が上へずれるので、画面上の位置で測ると縮小先が画面外になる）
  function stageRect() { return $("#stage").getBoundingClientRect(); }
  function mainRect() {
    var r = $(".what__main").getBoundingClientRect(), s = stageRect();
    return { top: r.top - s.top, left: r.left - s.left, right: s.right - r.right, bottom: s.bottom - r.bottom };
  }
  function placeRings() { /* DX の円は WHO の円の位置から始まり、スクロールでカードへ収まる（下の sc 参照） */ }
  // WHO WE ARE の円（トップの円）と同じ位置・大きさ → DX CONSULTING のカード内の配置
  // WHO の円（トップの円）と同じ位置・大きさ（デザイン px → 実 px。画面比率が変わってもずれない）
  function sumiFrom(x, y, size) {
    return { left: function () { return x * U(); }, top: function () { return y * U(); },
             width: function () { return size * U(); }, marginTop: 0 };
  }
  // DX CONSULTING のカード内の配置（カード幅に対する比率）
  function sumiTo(l, w) {
    return { left: function () { return mainBox().width * l; },
             top: function () { return mainBox().height / 2 - mainBox().width * w / 2; },
             width: function () { return mainBox().width * w; }, marginTop: 0 };
  }
  var SUMI_FROM = { red: sumiFrom(-350, -189, 1500),    // 左の白い円と同じ
                    blue: sumiFrom(600, -285, 1600) };  // 右のシアンの円と同じ
  // 縮小後：縮小前（画面いっぱい）の配置をそのままカードの大きさに縮める（画面中心 960,540 → カードの中心。倍率はカード幅 / 1920）
  // ＝円の重なり方・位置関係は縮小前と同じ。縮小は全体がそのままズームアウトする動きになる
  function sumiFit(x, y, size) {
    var k = function () { return mainBox().height / 1080; };
    return { left: function () { return mainBox().width / 2 + (x + size / 2 - 960) * k() - size * k() / 2; },
             top: function () { return mainBox().height / 2 + (y + size / 2 - 540) * k() - size * k() / 2; },
             width: function () { return size * k(); }, marginTop: 0 };
  }
  var SUMI_TO   = { red: sumiFit(-350, -189, 1500), blue: sumiFit(600, -285, 1600) };
  function mainBox() { var r = $(".what__main").getBoundingClientRect(), s = stageRect(); return { left: r.left - s.left, top: r.top - s.top, width: r.width, height: r.height }; }

  // 回る墨の層（#photoInk）は #photo と同じ中身：HTML を重複させず、ここで複製する（id は外す）
  (function () {
    var src = $("#photo"), dst = $("#photoInk .photo__page");
    if (!src || !dst) return;
    Array.prototype.forEach.call(src.children, function (c) {
      var k = c.cloneNode(true);
      k.removeAttribute("id");
      Array.prototype.forEach.call(k.querySelectorAll("[id]"), function (e) { e.removeAttribute("id"); });
      dst.appendChild(k);
    });
  })();
  var strips = $$(".strip");                                   // 全層の斜め写真（各層 同じ並び）
  var stripWraps = $$(".slide--strips");                       // 各層の 1 枚目
  var baseWrap = $("#slideStripsBase"), photoBase = $("#photoBase"), photoInk = $("#photoInk");
  // 1枚目の帯は内側の「トラック」ごと横に流す（スライド自体はワイプ用の切り抜きを持つので動かさない：
  // スライドごと動かすと切り抜きの枠も一緒に左へ行き、右端で帯が切れてしまう）
  var stripTracks = stripWraps.map(function (w) {
    var tr = document.createElement("div"); tr.className = "strips-track";
    while (w.firstChild) tr.appendChild(w.firstChild);
    w.appendChild(tr); return tr;
  });
  // 一番上の墨だけの層の色合成の筆は、その層の写真と同じ切り抜き（ワイプ）で出し入れする
  // （写真がまだ出ていない所に筆の色だけが先に出ると、右の円の色が急に変わって見えるため）
  var baseTint = null;
  if (photoBase) {
    var bp = photoBase.querySelector(".photo__page"), bt = photoBase.querySelectorAll(".ring--tint");
    if (bp && bt.length) { baseTint = document.createElement("div"); baseTint.className = "photo__tintclip"; Array.prototype.forEach.call(bt, function (r) { baseTint.appendChild(r); }); bp.appendChild(baseTint); }
  }
  var baseClips = [baseWrap, baseTint].filter(Boolean);
  if (photoInk && photoBase) photoInk.classList.add("is-under");   // 1枚目から始まる                        // 下の層の 1 枚目
  var slideSets = $$("#photo .photo__media, #photoInk .photo__media").map(function (m) { return Array.prototype.slice.call(m.querySelectorAll(".slide")); });   // 上の層（2 枚）のスライド
  var allSlides = [].concat.apply([], slideSets);
  var medias = $$(".photo__media");                           // 全層の画像（スクロールで一緒に拡大）
  function slidesAt(i) { return slideSets.map(function (s) { return s[i]; }); }

  gsap.set("#card", { clipPath: cardClip() });
  // カードの影：カードの切り抜き inset(上 右 下 左 round 角丸) と同じ形に置く
  var cardEl = $("#card"), shadowEl = $("#cardShadow");
  function syncShadow() {
    if (!shadowEl) return;
    // inset(上 右 下 左 round 角丸)。ブラウザは同じ値を省略して返す（例：左右が同じなら 3 つ）ので、1〜4 個の書き方として読む
    var parts = (cardEl.style.clipPath || "").replace(/^inset\(|\)$/g, "").split("round");
    var n = (parts[0].match(/-?[\d.]+/g) || []).map(Number);
    if (!n.length) return;
    var t = n[0], r = n.length > 1 ? n[1] : t, b = n.length > 2 ? n[2] : t, l = n.length > 3 ? n[3] : r;
    var rad = parts[1] ? parseFloat(parts[1]) || 0 : 0;
    var s = shadowEl.style;
    s.left = l + "px"; s.top = t + "px"; s.width = Math.max(0, window.innerWidth - l - r) + "px"; s.height = Math.max(0, window.innerHeight - t - b) + "px"; s.borderRadius = rad + "px";
  }
  syncShadow();
  gsap.set("#stage", { "--sa": "0deg", "--sl": "0deg" });
  gsap.set("#hdr, #cardWrap, #heroShadow, #heroTitle, #heroLead, #scrollCue, #heroDots, #index, .tsec-side", { opacity: 0 });
  // スクロール誘導：にじまないよう、大きさは画面に合わせて 8 の倍数の整数 px、位置も整数 px に丸める
  // マウス 31×50・すき間 14 は元の大きさ、伸びる線は元の 77 の約 80%（いずれもデザイン 1920 基準）
  (function () {
    var cue = document.getElementById("scrollCue"); if (!cue || !cue.offsetParent) return;
    var r8 = function (n) { return Math.max(8, Math.round(n * U() / 8) * 8); };
    var cw = r8(31), ch = r8(50), cg = r8(14), cl = r8(77 * 0.8);
    cue.style.setProperty("--cw", cw + "px"); cue.style.setProperty("--ch", ch + "px");
    cue.style.setProperty("--cg", cg + "px"); cue.style.setProperty("--cl", cl + "px");
    cue.style.left = Math.round(cue.offsetParent.clientWidth / 2 - cw / 2) + "px";
    cue.style.top = Math.round(976 * U()) + "px";
  })();
  gsap.set(".tsec-side", { rotation: 180 });   // 下から上へ読む向き（GSAP の移動と併用するため transform は GSAP で管理）
  placeRings();

  /* ---------------------------------------------------------
     1) 読み込み時（AE の時刻＝秒）
     --------------------------------------------------------- */
  // 斜め写真：ウィンドウの右端から順に右→左へ移動して並ぶ（フェードはカルーセル全体で行う）
  var WRAP_FROM = -70, WRAP_TO = -1171, WRAP_DUR = 13.93, WRAP_DELAY = 0.06;   // 1枚目 13 秒：流れる速さは元（350px／7.65 秒）の 1.728 倍（1.2 倍 × 3 回）
  function originX() {   // ウィンドウ右端（.photo 左端からのデザイン px）
    return window.innerWidth / U() - 60;   // 画像（.photo__media）の左端はページの x60
  }
  function stripsIn(tl, at) {
    var SLOW = 1.5;   // 斜め写真の差し込みだけ 1.5 倍の長さ
    var N = strips.length / stripWraps.length;   // 1 層あたりの枚数（1〜5 を繰り返して 10 枚）
    var starts = strips.slice(0, N).map(function (_, i) { return i * 0.05; });   // 上下 2 層は同じ番号どうしで同じ動き   // 各写真の開始の間隔 0.05 秒
    var ox = originX();
    strips.forEach(function (el, i) {
      var cs = getComputedStyle(el);
      var cx = parseFloat(cs.getPropertyValue("--x"));   // 写真の左端がウィンドウ右端から入る
      var st = starts[i % N];
      var wrapX = WRAP_FROM + (WRAP_TO - WRAP_FROM) * Math.max(0, st - WRAP_DELAY) / WRAP_DUR;
      var shift = Math.max(0, ox - (cx + wrapX));   // 右端 → 所定の位置
      tl.fromTo(el,
        { x: u(shift), y: 0 },
        { x: 0, y: 0, duration: 0.405, ease: "power3.out" }, at + st);   // 各 0.405 秒・最初速く最後に減速
    });
    // 帯全体が左へ流れる（AE: MV_ani「1」Position 3.27→10.92s）
    tl.fromTo(stripTracks, { x: u(WRAP_FROM) }, { x: u(WRAP_TO), duration: WRAP_DUR, ease: "none", overwrite: "auto" }, at + WRAP_DELAY);   // 前の流れが残っていたら止めて上書き
    return tl;
  }

  // スライド切り替え（右→左のワイプ, AE: MV_ani 2/3/4 Position, 0.53s）
  var z = 1, curSlide = 0, heroDots = $$("#heroDots i");
  var HIDE = "inset(0% 0% 0% 100%)", SHOW = "inset(0% 0% 0% 0%)";
  var SLIDE_ZOOM = 1.05, SLIDE_ZOOM_DUR = 3.5;   // 2〜4枚目の拡大（表示 約 3 秒 ＋ 次のワイプ 0.53 秒）
  function wipeTo(i) {
    var from = curSlide, next = slidesAt(i), prev = (curSlide !== i) ? slidesAt(curSlide) : null;
    curSlide = i; z += 1;
    heroDots.forEach(function (d, k) { d.classList.toggle("is-active", k === i); });   // カルーセル内の ● ページャー
    gsap.killTweensOf(next, "clipPath");
    gsap.set(next, { zIndex: z, clipPath: HIDE });
    if (i === 0) {
      if (photoBase) photoBase.classList.remove("is-off");   // 墨だけの層を戻す
      // 1枚目は背景が透明：進行中のワイプを止め、前のスライド以外は先に隠す（重なったままだと透明部分から見えてしまう）
      gsap.killTweensOf(allSlides, "clipPath");
      gsap.killTweensOf(stripTracks, "x");
      allSlides.forEach(function (s) { if (next.indexOf(s) < 0 && (!prev || prev.indexOf(s) < 0)) gsap.set(s, { clipPath: HIDE }); });
      gsap.set(strips, { x: 0, y: 0 }); gsap.set(stripTracks, { x: u(WRAP_FROM) });
      if (baseClips.length) { gsap.killTweensOf(baseClips, "clipPath"); gsap.fromTo(baseClips, { clipPath: HIDE }, { clipPath: SHOW, duration: 0.53, ease: EASE }); }   // 墨だけの層も一緒にワイプで出す
      // 前のスライドは左側だけ残して同時に消す
      if (prev) gsap.fromTo(prev, { clipPath: SHOW }, { clipPath: "inset(0% 100% 0% 0%)", duration: 0.53, ease: EASE,
        onComplete: function () { allSlides.forEach(function (s) { if (next.indexOf(s) < 0) gsap.set(s, { clipPath: HIDE }); }); } });
    }
    if (i !== 0 && photoInk) photoInk.classList.remove("is-under");   // 2〜4枚目へ：回る墨の層の筆を戻す（ワイプの始まりから）
    if (i !== 0 && from === 0 && baseWrap) {
      // 1枚目から次へ：墨だけの層（一番上）は 1枚目の画像なので、次のスライドが入ってくるのに合わせて右から消す
      gsap.killTweensOf(baseClips, "clipPath");
      gsap.fromTo(baseClips, { clipPath: SHOW }, { clipPath: "inset(0% 100% 0% 0%)", duration: 0.53, ease: EASE });
    }
    // 2〜4枚目：表示している間に 100% → 105% までゆっくり拡大（次のスライドに覆われるまで続ける）
    if (i !== 0) gsap.fromTo(next, { scale: 1 }, { scale: SLIDE_ZOOM, duration: SLIDE_ZOOM_DUR, ease: "none", overwrite: "auto" });
    return gsap.to(next, { clipPath: SHOW, duration: 0.53, ease: EASE,
      // 2〜4枚目の表示中は墨だけの層（1枚目の画像）は描かない
      onComplete: function () {
        if (curSlide !== 0) { if (photoBase) photoBase.classList.add("is-off"); }
        else if (photoInk && photoBase) photoInk.classList.add("is-under");   // 1枚目に戻りきったら、下に隠れる層の筆は描かない
      } });
  }

  var CAROUSEL_IN = 3.18;             // カルーセルのフェードイン開始（白い円の 1.1 秒後）
  var D = CAROUSEL_IN - 2.94;         // 元の写真エリア表示（2.94s）からのずれ
  var intro = gsap.timeline({ paused: true });
  intro
    // 0.67–1.00 画面が出る
    .to("#hdr", { opacity: 1, duration: 0.33, ease: EASE }, 0.67)
    // 0.87 カルーセルのセクション：メニューの 0.2 秒後にフェードイン＋105%→100%
    .fromTo("#cardWrap", { opacity: 0, scale: 1.05, transformOrigin: function () { return "50% " + 545 * U() + "px"; } },   // カード中心基準
               { opacity: 1, scale: 1, duration: 1.06, ease: "power3.out", clearProps: "transform" }, 0.87)   // 他のフェード（0.53s）の 2 倍
    .to("#heroShadow", { opacity: 0.28, duration: 1.06, ease: "power3.out" }, 0.87)
    // 筆本体（楕円パス 181° 開始・時計回り）：カルーセル部分のフェード終了の 0.5 秒前から（1.43–2.105）
    .to("#stage", { "--sa": "360deg", duration: 0.675, ease: EASE }, 1.43)        // 右の円（1.43–2.105）
    .add(function () { $("#stage").classList.add("is-drawn"); }, 2.11)      // 描き終わり：マスクを 1 枚に
    // 1 枚目のカルーセル（斜め写真）が入りきってから → 4.985 右のページャー → 5.185 下中央のスクロール（その 0.2 秒後）
    .fromTo("#scrollCue", { opacity: 0, y: u(20) }, { opacity: 1, y: 0, duration: 0.54, ease: EASE }, CAROUSEL_IN + 0.805)
    .fromTo("#heroDots", { opacity: 0 }, { opacity: 1, duration: 0.53, ease: EASE }, CAROUSEL_IN + 0.605)   // カルーセル内の ● ページャー（右のページャーと同時）
    .fromTo("#index", { opacity: 0, y: u(20) }, { opacity: 1, y: 0, duration: 0.53, ease: EASE }, CAROUSEL_IN + 0.605)   // 写真が並び終わってから（0.2 + 0.405）
    .fromTo("#sideTick", { opacity: 0 }, { opacity: 1, duration: 0.53, ease: EASE }, CAROUSEL_IN + 0.605)   // 下の線（以降のセクションでも表示したまま）
    .fromTo("#sideTop", { opacity: 0, y: u(20) }, { opacity: 1, y: 0, duration: 0.53, ease: EASE }, CAROUSEL_IN + 0.605)   // 01 TOP：下から上へフェードイン（ページャーと同時）
    // コピー（2.28）：白い円が描き終わる 0.3 秒前／リード文は 0.2 秒後（2.48）
    .fromTo("#heroTitle", { opacity: 0, y: u(30) }, { opacity: 1, y: 0, duration: 0.53, ease: EASE }, 2.28)
    .fromTo("#heroLead", { opacity: 0, y: u(30) }, { opacity: 1, y: 0, duration: 0.53, ease: EASE }, 2.48)
    // 左の白い円（右と同じ描き方）
    .to("#stage", { "--sl": "360deg", duration: 0.675, ease: EASE }, 1.905)     // 右の円の描画中に白い円（1.905–2.58）
    .add(function () { $("#stage").classList.add("is-drawn-left"); }, 2.585)
    // カルーセルを 0.5 秒でフェードイン（3.18–3.68）
    .to(".photo", { opacity: 1, duration: 0.5, ease: EASE }, CAROUSEL_IN);
  // 斜め写真・スライドは、カルーセルの表示に合わせて元の間隔のまま後ろへずらす（+D 秒）
  intro.add(function () { stripsIn(gsap.timeline(), 0); }, CAROUSEL_IN);   // 表示時のウィンドウ幅で開始位置を決める   // 全体のフェードと同時に各写真が右→左へ
  intro
    .add(function () { wipeTo(1); }, 16.18)        // メタバース（1枚目は表示から 13 秒）
    .add(function () { wipeTo(2); }, 19.15)   // Axeff
    .add(function () { wipeTo(3); }, 22.15)   // セミナー
    .add(startLoop, 25.15);                    // 以降は斜め写真から繰り返し（Web 用）

  // ループ（動画には無い部分：同じ間隔で繰り返す）
  function startLoop() {
    var loop = gsap.timeline({ repeat: -1 });
    loop.add(function () { var t = gsap.timeline(); t.add(wipeTo(0), 0); stripsIn(t, 0.2); }, 0)
        .add(function () { wipeTo(1); }, 13.0)   // 1枚目 13 秒
        .add(function () { wipeTo(2); }, 15.97)
        .add(function () { wipeTo(3); }, 18.97)
        .to({}, { duration: 3 }, 18.97);
  }

  /* ---------------------------------------------------------
     筆の回転 ＋ 筆の中を流れるグラデーション帯
     - 毎フレーム transform だけを直接書き換える（CSS 変数を使わない＝スタイル再計算・再描画なし）
     - 回転：6°/秒・一定速度（40 秒で 240°）。右の円（カード内・外）と左の切り抜きの墨が同じ角度
     - 帯：AE gradient comp（各 2.97s で下→上）。筆の回転を打ち消して常に水平
     --------------------------------------------------------- */
  var SPIN_SPEED = -6;          // 度/秒（反時計回り）
  var RING_BASE = 180;          // 太い部分が左に来る向きから開始（動画に合わせる）
  var ringPage = $("#ringPage");
  var cardRings = $$(".card > .ring--in");                 // カード内の水色の筆
  var tintRings = $$(".photo .ring--in");                  // 写真に重なる筆（写真と一緒に消える）
  var bandPage = $$("#ringPage .band"), bandCard = $$(".card > .ring--in .band");
  var spins = $$(".photo__spin"), unspins = $$(".photo__unspin"), ringLeft = $("#ringLeft");
  var ringWhite = $("#ringWhite"), sumiRed = $(".sumi--red"), sumiBlue = $(".sumi--blue");   // WHO 背景の白い円／DX CONSULTING の円
  // 縮小中の回転のイージング：速さがベル型（480〜508vh はほぼ止まり、そこから大きく上がり、中央は丸く、後半は対称にゆるやかに）
  // 速さ f(t) = exp(-(|t-0.5|/S)^P) − 端の値。累積を表にして補間（最速は一定速度の約 2.5 倍）
  var spinEase = (function () {
    var S = 0.2197, P = 4, N = 1000, C = Math.exp(-Math.pow(0.5 / S, P)), cum = [0];
    function f(t) { return Math.exp(-Math.pow(Math.abs(t - 0.5) / S, P)) - C; }
    for (var i = 1; i <= N; i++) cum[i] = cum[i - 1] + (f((i - 1) / N) + f(i / N)) / 2;
    for (var j = 0; j <= N; j++) cum[j] /= cum[N];
    return function (t) {
      if (t <= 0) return 0; if (t >= 1) return 1;
      var x = t * N, k = Math.floor(x);
      return cum[k] + (cum[k + 1] - cum[k]) * (x - k);
    };
  })();
  var shrinkSpin = { p: 0 };   // WHO → WHAT の縮小中に足す回転（0→1 で 360°）
  var motion = { angle: 0, gy: 3240, running: false, t0: 0 };

  /* 軽量化：完全に透明（opacity 0）になっている要素は回転の書き換えを止める
     ＝見た目は同じまま、毎フレームの再描画（マスク・ぼかし・合成）を減らす。
     判定はスクロールのタイムライン位置（sc.time()）で行い、境界の前後に余裕を持たせる */
  var VIS_M = 0.05;
  function vis() {
    var t = (typeof sc !== "undefined" && sc) ? sc.time() : 0;
    return {
      page:  t <= at(19.00) + VIS_M,                         // 右の円（カード外）：18.70 から 0.3 秒で消える
      photo: t <= at(18.445) + VIS_M,                        // 写真エリア：18.26 から 0.185 秒で消える
      card:  t <= at(RING_OFF) + 0.02 + VIS_M,                      // カード内の筆：暗転しきったら消える
      white: t >= at(18.26) - VIS_M && t <= at(RING_OFF) + 0.02 + VIS_M,  // WHO の白い円
      dark:  t >= at(DK) - VIS_M                                 // DX の円（暗転以降）
    };
  }
  function setT(list, v) { for (var i = 0; i < list.length; i++) list[i].style.transform = v; }
  function setBands(list, a, ty, k) {
    for (var j = 0; j < list.length; j++)
      list[j].style.transform = "rotate(" + (-a).toFixed(3) + "deg) translate3d(0," + (ty + 285 * k).toFixed(2) + "px,0)";
  }

  function renderMotion(all) {
    var k = U(), a = RING_BASE + motion.angle, v = all ? null : vis();
    var rt = "rotate(" + a.toFixed(3) + "deg)";
    var rl = "rotate(" + (180 - motion.angle).toFixed(3) + "deg)";   // 左の円は時計回り
    var ty = (motion.gy - 984) * k;   // 帯の上端（ページ座標）
    if (all || v.page)  { ringPage.style.transform = rt; setBands(bandPage, a, ty, k); }
    if (all || v.card)  { setT(cardRings, rt); setBands(bandCard, a, ty, k); }
    if (all || v.photo) { setT(tintRings, rt); setT(spins, rl); setT(unspins, "rotate(" + (motion.angle - 180).toFixed(3) + "deg)"); }   // 墨のマスク：要素ごと回して中身は逆回転（変形だけ＝描き直しなし）
    if (all || v.card) ringLeft.style.transform = rl;                    // WHAT WE DO で消える（それまでは更新）
    if (all || v.white) ringWhite.style.transform = rl;                  // WHO WE ARE の背景も回る
    if (all || v.dark)  {                                                // DX CONSULTING の円（縮小中は +1 回転：今の回転と同じ向き）
      var ex = shrinkSpin.p * 360;
      sumiRed.style.transform = "rotate(" + (180 - motion.angle + ex).toFixed(3) + "deg)";   // 左（赤）：時計回り
      sumiBlue.style.transform = "rotate(" + (a - ex).toFixed(3) + "deg)";                   // 右（青）：反時計回り
    }
  }
  gsap.ticker.add(function () {
    if (!motion.running) return;
    motion.angle = ((gsap.ticker.time - motion.t0) * SPIN_SPEED) % 360;
    renderMotion();
  });
  renderMotion(true);

  // SVG マスクを画面幅に合わせる（デザイン px → 実 px）
  window.addEventListener("resize", function () { renderMotion(true); });   // マスクの大きさは CSS（--u）で追従

  // グラデーション帯（AE: gradient comp の各レイヤー開始時刻）
  // 帯は画面の下から上まで抜けきる一定速度のループにして、色が途切れず滑らかに変化するように
  // （元の AE の速さ：約 773px/秒 を維持）
  var grad = gsap.fromTo(motion, { gy: 3240 }, { gy: -1300, duration: 5.87, ease: "sine.inOut", repeat: -1, paused: true });   // イージングあり
  var spin = { play: function () { motion.t0 = gsap.ticker.time; motion.running = true; } };

  // 画面サイズ変更時のローディング：変更中はローディングを表示し、止まったら読み直してレイアウトを整える
  var loader = $("#loader");
  var reloaded = false;
  try { reloaded = sessionStorage.getItem("hero-resize") === "1"; sessionStorage.removeItem("hero-resize"); } catch (e) {}
  if (reloaded) loader.classList.add("is-show");
  var lastW = window.innerWidth, resizeTimer;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastW) return;   // 高さだけの変化（スマホのアドレスバー等）は無視
    loader.style.setProperty("--lp", "0");
    loader.classList.add("is-show");
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      try { sessionStorage.setItem("hero-resize", "1"); } catch (e) {}
      location.reload();
    }, 400);
  });

  // 最初の読み込み：ローディングを表示し、ページ・書体・画像（OUR WORKS のサムネも含む全部）が読み込み終わってから消して開始。
  // 回線が遅くても待ちすぎないよう、最長 10 秒で開始する
  function assetsReady() {
    var imgs = Array.prototype.slice.call(document.images);
    imgs.forEach(function (img) { img.loading = "eager"; });
    var waits = imgs.map(function (img) {
      return (img.decode ? img.decode() : new Promise(function (r) { if (img.complete) r(); else img.onload = img.onerror = r; })).catch(function () {});
    });
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    var pageLoaded = new Promise(function (r) { if (document.readyState === "complete") r(); else window.addEventListener("load", r); });
    waits.push(pageLoaded);
    // 進み具合：読み込み終わった数 ÷ 全体の数 をバーに反映
    var done = 0, total = waits.length;
    waits.forEach(function (w) { w.then(function () { done++; loader.style.setProperty("--lp", (done / total).toFixed(3)); }); });
    var all = Promise.all(waits).then(function () {
      loader.style.setProperty("--lp", "1");
      return new Promise(function (r) { setTimeout(r, 350); });   // バーが伸びきるのを見せてから
    });
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 10000); })]);
  }
  function play() {
    loader.classList.remove("is-show"); document.documentElement.classList.remove("is-reloading");
    document.documentElement.classList.add("is-loaded");
    if (reduce) { intro.progress(1); return; }
    gsap.delayedCall(0.4, function () { intro.play(0); spin.play(0); grad.play(0); });   // ローディングが消えてから開始
  }
  assetsReady().then(play);

  /* ---------------------------------------------------------
     2) スクロール（AE 18.03s 以降を 0 起点で配置）
     --------------------------------------------------------- */
  var T0 = 18.03;
  // AE の時刻 → スクロールのタイムライン。FV → WHO WE ARE が出そろうまで（AE 18.03–20.17）は 200vh に引き伸ばす
  var FV_END = 20.17, FV_F = 200 / ((FV_END - 18.03) * 420 / 7.55);
  var at = function (t) { return t <= FV_END ? (t - T0) * FV_F : (t - FV_END) + (FV_END - T0) * FV_F; };

  // 写真の拡大（枠＝FV マスクの広がりと同じ進み具合 e で計算。デザイン px）
  var mediaGrow = { e: 0 };
  function growMedia() {
    var e = mediaGrow.e, Hd = window.innerHeight / U();
    var L = 60 * (1 - e), T = 120 * (1 - e), B = 970 + (Hd - 970) * e;   // 広がっていく枠（ページ座標）
    var s = Math.max(1, (400 - L) / 340, (561 - T) / 441, (B - 561) / 409);   // 円の中心 (400,561) から画像の左・上・下端まで
    gsap.set(medias, { scale: s });
  }

  /* WHO WE ARE / WHAT WE DO の中身を画面の上下中央に（中身のかたまりの中心 = 画面の高さの中心） */
  function centerBlock(sel) {
    var el = $(sel), t = 1e9, b = -1e9;
    el.style.top = "0px"; el.style.bottom = "0px";
    var base = el.getBoundingClientRect().top;
    Array.prototype.forEach.call(el.querySelectorAll("*"), function (c) {   // 子孫すべて（行は高さ 0 の入れ物のため）
      var r = c.getBoundingClientRect();
      if (!r.height || !r.width) return;
      t = Math.min(t, r.top - base); b = Math.max(b, r.bottom - base);
    });
    if (t > b) return;
    var off = window.innerHeight / 2 - (t + b) / 2;
    el.style.top = off + "px"; el.style.bottom = -off + "px";
  }
  // WHO WE ARE「人は、…」を 1 文字ずつの span に（inline のまま＝レイアウトは変わらない）
  (function splitChars(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        Array.prototype.forEach.call(n.textContent, function (ch) {
          if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
          var s = document.createElement("span"); s.className = "ch"; s.textContent = ch; frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== "BR") splitChars(n);
    });
  })($(".who__lead"));
  centerBlock("#who"); centerBlock("#what");
  // WHAT WE DO の見出しと more：暗転するレイヤー（#dark）の裏へ移す（位置は #what と同じ）
  var whatHead = document.createElement("div");
  whatHead.className = "what what-head"; whatHead.id = "whatHead"; whatHead.setAttribute("aria-hidden", "true");
  whatHead.style.top = $("#what").style.top; whatHead.style.bottom = $("#what").style.bottom;
  $("#stage").insertBefore(whatHead, $("#dark"));
  whatHead.appendChild($("#what .sec-head"));

  // スクロール時の「FV ブラー」：スクロールが始まるまでは filter を付けない（blur(0px) でも合成の負荷がかかるため）
  var blurTargets = $$("#card");
  window.addEventListener("resize", function () { requestAnimationFrame(syncShadow); });
  var sc = gsap.timeline({
    defaults: { ease: EASE },
    scrollTrigger: {
      trigger: "#scrollSpace", start: "top top", end: "bottom bottom",
      scrub: DEMO ? true : 0.8, invalidateOnRefresh: true,
      onRefresh: placeRings,
      onUpdate: function (self) { if (self.progress > 0.002 && intro.progress() < 1 && !DEMO) intro.timeScale(8); setSection(); }
    }
  });

  /* --- HERO → WHO WE ARE（200vh：長さは FV_F 倍に引き伸ばし） --- */
  // FV の文字などを消す動きは filter（不透明度）と translate（--sy / --ly）で行う。読み込み時の登場アニメーション（opacity / y）とは別の性質なので、
  // 途中の位置から始まったり、登場の途中でスクロールしても、登場アニメーションが後から表示に戻してしまうことがない
  sc.fromTo("#heroTitle", { "--sy": "0px", filter: "opacity(1)" }, { "--sy": px(-320), filter: "opacity(0)", duration: 1.5 * FV_F, immediateRender: false }, at(18.03))          // 01 … Position / Opacity
    .fromTo("#heroLead", { "--sy": "0px", filter: "opacity(1)" }, { "--sy": px(-260), filter: "opacity(0)", duration: 1.5 * FV_F, immediateRender: false }, at(18.03))
    .fromTo("#scrollCue", { filter: "opacity(1)" }, { filter: "opacity(0)", duration: 0.5 * FV_F, immediateRender: false }, at(18.03))
    .fromTo("#heroDots", { filter: "opacity(1)" }, { filter: "opacity(0)", duration: 0.3 * FV_F, immediateRender: false }, at(18.03))
    .fromTo("#heroShadow", { "--shf": 1 }, { "--shf": 0, duration: 0.5 * FV_F, immediateRender: false }, at(18.03))
    .fromTo("#card", { clipPath: cardClip }, { clipPath: fullClip, duration: 0.97 * FV_F, onUpdate: syncShadow, onStart: syncShadow }, at(18.03))   // FV マスク
    .fromTo("#bg", { backgroundColor: "#ffffff" }, { backgroundColor: "#dbdcde", duration: 0.01 * FV_F, immediateRender: false }, at(18.03) + 0.97 * FV_F)   // FV が広がりきったら後ろもグレーに（カードのぼかしの縁が白く出ないように）
    // ページ自体の地の色もグレーに：WHAT WE DO の画面（#stage）と OUR WORKS の間に一瞬すき間ができても、白が見えないように
    .fromTo([document.documentElement, document.body], { backgroundColor: "#ffffff" }, { backgroundColor: "#dbdcde", duration: 0.01 * FV_F, immediateRender: false }, at(18.03) + 0.97 * FV_F)
    .fromTo("#cardShadow", { opacity: 1 }, { opacity: 0, duration: 0.3 * FV_F, immediateRender: false }, at(18.03) + 0.67 * FV_F)   // FV が広がるにつれてカードの影を消す（WHAT WE DO と次のセクションの境目に影が出ないように）
    // 写真（画像のみ）も枠と一緒に拡大：左の円の中心から、広がる枠の左・上・下に画像の端が届く最小の倍率だけ
    .fromTo(mediaGrow, { e: 0 }, { e: 1, duration: 0.97 * FV_F, immediateRender: false, onUpdate: growMedia }, at(18.03))
    .fromTo(blurTargets, { filter: "blur(0px)" }, { filter: function () { return "blur(" + 10 * U() + "px)"; }, duration: 1.5 * FV_F, immediateRender: false,
      onReverseComplete: function () { gsap.set(blurTargets, { clearProps: "filter" }); } }, at(18.03))   // トップに戻ったら filter ごと外す // FV ブラー（円の回転が見える強さ）
    .fromTo("#ringPage", { opacity: 1 }, { opacity: 0, duration: 0.3 * FV_F, immediateRender: false }, at(18.70))
    .fromTo(".photo", { filter: "opacity(1)" }, { filter: "opacity(0)", duration: 0.185 * FV_F, immediateRender: false }, at(18.26))   // 拡大中、前の半分の時間で完全に透明に
    .fromTo(".photo", { visibility: "visible" }, { visibility: "hidden", duration: 0.001 * FV_F, immediateRender: false }, at(18.445) + VIS_M)   // 軽量化：消えた後は描画しない   // 戻ったときは元のカルーセルに                          // 写真エリアが消える
    .to("#ringWhite", { autoAlpha: 1, duration: 1.27 * FV_F }, at(18.26))
    .fromTo(root, { "--hx": "0px", "--hr": "0px", "--hb": "0px", "--hs": 0, "--hbg": 0 },
                  { "--hx": px(18), "--hr": px(30), "--hb": px(10), "--hs": 0.12, "--hbg": 1, duration: 0.33 * FV_F }, at(18.50))  // header
    .to("#hdrIn", { x: u(91.3), y: u(-3), scale: 0.905, duration: 0.33 * FV_F }, at(18.50))
    // 左下のセクション名：スクロールに合わせて下から上へフェードアウト → 次の名前が下から上へフェードイン
    .fromTo("#sideTop", { filter: "opacity(1)", "--ly": "0px" }, { filter: "opacity(0)", "--ly": px(-20), duration: 0.33 * FV_F, immediateRender: false }, at(18.87))   // 01 TOP 消える
    .fromTo("#sideWho", { opacity: 0, y: u(20) }, { opacity: 1, y: 0, duration: 0.33 * FV_F }, at(19.20))                           // 02 WHO WE ARE
    // WHO WE ARE：「人は、…」は 1 文字ずつ（フェード＋ぼかし）、それ以外はフェードイン
    // 順番：見出し → ラベル（フェードが入りきってから）→「人は、…」を上の行から 1 文字ずつ → 本文 → 2 段目
    .fromTo("#who .sec-head", { opacity: 0 }, { opacity: 1, duration: 0.25 * FV_F }, at(19.20))
    .fromTo("#who .who__row--1", { opacity: 0 }, { opacity: 1, duration: 0.01 * FV_F }, at(19.40))
    .fromTo("#who .who__row--1 .label", { opacity: 0 }, { opacity: 1, duration: 0.18 * FV_F }, at(19.40))
    .fromTo("#who .who__lead .ch", { opacity: 0, y: function () { return 18 * U(); }, filter: "blur(6px)" },
                                   { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.08 * FV_F, ease: "power2.out", stagger: { amount: 0.30 * FV_F } }, at(19.60))
    .fromTo("#who .who__row--1 .who__body, #who .who__row--1 .who__rule", { opacity: 0 }, { opacity: 1, duration: 0.12 * FV_F }, at(19.96))
    .fromTo("#who .who__row--2", { opacity: 0 }, { opacity: 1, duration: 0.12 * FV_F }, at(20.05));   // 20.17（WHO_IN）で出そろう

  /* --- WHO WE ARE → WHAT WE DO --- */
  /* WHO WE ARE → WHAT WE DO（スクロール量で指定）
     ① WHO が出そろってから暗転まで（スクロールしても変化しない区間）：160vh
     ② 暗転 100vh → 待ち 20vh → 枠と円の縮小 140vh → 文字 40vh（計 300vh）
        前半：背景と円の色が変わる → 枠と円の縮小を同時に → 最後の 2 割で文字を行ごとにずらして表示 */
  var VH_PER_S = 420 / 7.55;                 // タイムライン 1 秒あたりのスクロール量（従来と同じ）
  var vh = function (v) { return v / VH_PER_S; };   // スクロール量（vh）→ タイムラインの秒
  var WHO_IN = 20.17;                        // WHO WE ARE の 2 行目が出そろう
  var DK = WHO_IN + vh(160);                 // ① 160vh：暗転（色が変わる）開始
  var C_DUR = vh(100);                       // 暗転（背景と円の色が変わる）：100vh
  var RING_OFF = DK + C_DUR;                 // 暗転しきったら裏のカード内の円を消す
  var SHRINK = DK + C_DUR + vh(20);          // 暗転しきってから 20vh 待って、枠と円の縮小を同時に開始
  // SHRINK 以降（枠と円の縮小 → DX CONSULTING などの表示）はスクロール連動ではなく自動再生（下の auto）
  var END2 = SHRINK + vh(40);                // 自動再生の間のスクロールの余白 40vh → その後 80vh の待ち

  // ① 待ち（160vh）の間、WHO WE ARE はスクロール量の 5% だけ上へ
  sc.fromTo("#who", { y: 0 }, { y: function () { return -0.08 * window.innerHeight; }, duration: vh(160), ease: "none", immediateRender: false }, at(WHO_IN));
  sc.fromTo("#dark", { opacity: 0 }, { opacity: 1, duration: C_DUR }, at(DK))         // 暗転（背景の色が変わる）
    .fromTo(root, { "--side-c": "#1b2531" }, { "--side-c": "#ffffff", duration: C_DUR }, at(DK))   // 左下の文字：暗転（紺）の上では白
    // 暗転の中の円は WHO の円と同じ位置から始まる（白→赤／シアン→青に色が変わるようにつながる）
    .fromTo("#darkRings", { left: 0, top: 0, width: function () { return window.innerWidth; }, height: function () { return window.innerHeight; },
                            filter: function () { return "blur(" + 10 * U() + "px)"; } },
                          { left: 0, top: 0, width: function () { return window.innerWidth; }, height: function () { return window.innerHeight; },
                            filter: function () { return "blur(" + 10 * U() + "px)"; }, duration: 0.01 }, at(DK))
    .fromTo(".sumi--red", SUMI_FROM.red, Object.assign({ duration: 0.01 }, SUMI_FROM.red), at(DK))
    .fromTo(".sumi--blue", SUMI_FROM.blue, Object.assign({ duration: 0.01 }, SUMI_FROM.blue), at(DK))
    .to("#who > *", { opacity: 0, duration: C_DUR * 0.3 }, at(DK + C_DUR * 0.7))
    // WHAT WE DO の見出しと more は暗転しきった時点で裏にすでに表示（WHO と入れ替わり）→ 縮小後は DX CONSULTING だけがアニメーションで出る
    .fromTo("#whatHead .sec-head", { opacity: 0 }, { opacity: 1, duration: 0.01 }, at(RING_OFF))   // 暗転しきってから裏に表示 → 縮小で見えてくる
    .to("#card .ring", { opacity: 0, duration: 0.02 }, at(RING_OFF))
    .fromTo("#ringLeft", { opacity: 1 }, { opacity: 0, duration: 0.02, immediateRender: false }, at(RING_OFF))   // WHAT WE DO の裏に白い円を残さない
    .to({}, { duration: vh(156) }, at(END2));   // WHAT WE DO が完成してから 160vh は待ち（lower.js で 5% だけ上へ。5% 分の 8vh を引き、従来の 4vh を足した 156vh）

  // スクロールの長さ：タイムライン 1 秒あたりのスクロール量を従来と同じに保つ
  $("#scrollSpace").style.height = (100 + sc.duration() * VH_PER_S) + "vh";
  ScrollTrigger.refresh();

  /* --- 暗転しきった後、スクロールすると自動再生：枠と円の縮小 → DX CONSULTING・ボタンを順に表示 ---
     スクロールで SHRINK を越えたら再生、上に戻ったら逆再生 */
  var A_SHRINK = 1.2, A_TXT = 0.95;          // 縮小と円の 1 回転は同じ尺（1.2 秒）。文字は縮小の終わりかけから
  var A_IN = { duration: 0.7, ease: "power3.out" };
  var auto = gsap.timeline({ paused: true, defaults: { ease: "power3.inOut" } });
  auto.to(root, { "--side-c": "#1b2531", duration: A_SHRINK }, 0)                                   // 背景がグレーに戻るので黒へ
    .fromTo("#sideWho", { opacity: 1, y: 0 }, { opacity: 0, y: u(-20), duration: 0.33, ease: EASE, immediateRender: false }, 0)   // 02 WHO WE ARE 消える
    .fromTo("#dark", { clipPath: fullClip },
      { clipPath: function () { var r = mainRect(); return "inset(" + r.top + "px " + r.right + "px " + r.bottom + "px " + r.left + "px round " + 36 * U() + "px)"; },
        duration: A_SHRINK, immediateRender: false }, 0)
    .to("#darkRings", { left: function () { return mainBox().left; }, top: function () { return mainBox().top; },
                        width: function () { return mainBox().width; }, height: function () { return mainBox().height; },
                        filter: function () { return "blur(" + 10 * U() + "px)"; }, duration: A_SHRINK }, 0)
    .to(".sumi--red", Object.assign({ duration: A_SHRINK }, SUMI_TO.red), 0)
    .to(".sumi--blue", Object.assign({ duration: A_SHRINK }, SUMI_TO.blue), 0)
    .fromTo(shrinkSpin, { p: 0 }, { p: 1, duration: A_SHRINK, ease: spinEase, immediateRender: false }, 0)   // 360° 回転（縮小と同じ尺）
    .fromTo("#sideWhat", { opacity: 0, y: u(20) }, { opacity: 1, y: 0, duration: 0.5, ease: EASE }, A_TXT)   // 03 WHAT WE DO
    .set("#what .what__main", { opacity: 1 }, A_TXT)
    .fromTo("#what .what__name", { opacity: 0, y: u(24) }, Object.assign({ opacity: 1, y: 0 }, A_IN), A_TXT)
    .fromTo("#what .what__desc, #what .what__more", { opacity: 0, y: u(24) }, Object.assign({ opacity: 1, y: 0 }, A_IN), A_TXT + 0.15)
    .set("#what .what__row", { opacity: 1 }, A_TXT + 0.3)
    .fromTo("#what .what__sub:nth-child(1)", { opacity: 0, y: u(30) }, Object.assign({ opacity: 1, y: 0 }, A_IN), A_TXT + 0.3)
    .fromTo("#what .what__sub:nth-child(2)", { opacity: 0, y: u(30) }, Object.assign({ opacity: 1, y: 0 }, A_IN), A_TXT + 0.45);
  /* --- 自動再生の制御 ---
     ・下へ：スクロール位置が SHRINK を越えたら、位置を SHRINK に合わせて固定し、縮小〜文字表示を自動再生。
       再生中はスクロールを止める（数えない）。完了後からスクロールを数える（① 40vh → ② 待ち 80vh → ③ 80vh）
     ・上へ：下へのときと同じ位置を逆にたどる（③ → ② → ①）。SHRINK を上へ越えたら固定して逆再生
       → 暗転（暗い → 明るい）も自動：WHO WE ARE の位置（DK）まで自動スクロール。この間もスクロールは数えない
     ・暗転の途中で上へ：WHO WE ARE まで自動スクロール
     ・スクロールバーなどで遠くへ一気に移動したときは固定せず、表示だけ合わせる */
  var autoOn = false, lastY = window.scrollY, lastDir = 0;
  var locked = false, lockY = 0, moving = false, brightening = false;
  function yAt(t) { var s = sc.scrollTrigger; return s.start + (s.end - s.start) * t / sc.duration(); }
  function lock(y) { if (DEMO) return; locked = true; lockY = y; window.scrollTo(0, y); lastY = y; }
  function unlock() { locked = false; moving = false; lastY = window.scrollY; }
  function block(e) { if (locked) e.preventDefault(); }
  window.addEventListener("wheel", block, { passive: false });
  window.addEventListener("touchmove", block, { passive: false });
  window.addEventListener("keydown", function (e) { if (locked && [32, 33, 34, 35, 36, 38, 40].indexOf(e.keyCode) >= 0) e.preventDefault(); });
  // スクロール連動（scrub）の遅れをなくして、今のスクロール位置どおりに表示する
  function snapScrub() { var tw = sc.scrollTrigger && sc.scrollTrigger.getTween(); if (tw) tw.progress(1); }
  function backToWho() {
    if (DEMO) return;
    moving = true; locked = true;
    gsap.to(window, { scrollTo: { y: Math.round(yAt(at(DK))), autoKill: false }, duration: 1.2, ease: "power2.inOut", onComplete: unlock });
  }
  auto.eventCallback("onComplete", unlock);
  // 戻るとき：拡大（縮小の逆再生）の後半で、暗転（暗い → 明るい）も一緒に進める。
  // カクつかないように、ページはスクロールさせずに（位置は固定のまま）、スクロール連動のタイムライン（sc）を
  // 暗転し終わりの位置（RING_OFF：ここまでは見た目が変わらない）から WHO WE ARE（DK）まで直接なめらかに再生する。
  // 終わったら、見た目が同じ WHO WE ARE の位置へスクロール位置だけを合わせる
  auto.add(function () {
    if (!auto.reversed() || DEMO) return;
    moving = false; locked = true; brightening = true;   // スクロール位置は固定したまま（動いても戻す）
    var tw = sc.scrollTrigger && sc.scrollTrigger.getTween(); if (tw) tw.pause();   // 止めるだけ（kill すると、以降スクロール連動が効かなくなる）
    sc.tweenFromTo(at(RING_OFF), at(DK), { duration: (A_SHRINK / 2) / Math.abs(auto.timeScale()), ease: "power3.out",   // 拡大の後半（減速していく）と同じ動き
      onComplete: function () {
        window.scrollTo(0, Math.round(yAt(at(DK)))); ScrollTrigger.update(); snapScrub();
        gsap.set(root, { "--side-c": "#1b2531" }); lastY = window.scrollY; brightening = false; unlock();
      } });
  }, A_SHRINK / 2);
  auto.eventCallback("onReverseComplete", function () { if (!moving && !brightening) backToWho(); });   // 拡大の後半で明るくしているときは不要
  gsap.ticker.add(function () {
    var y = window.scrollY;
    if (locked) {
      if (!moving && Math.abs(y - lockY) > 1) window.scrollTo(0, lockY);   // スクロールバーなどで動いても戻す
      lastY = window.scrollY;
      return;
    }
    if (y > lastY) lastDir = 1; else if (y < lastY) lastDir = -1;
    lastY = y;
    var vhPx = window.innerHeight, yS = Math.round(yAt(at(SHRINK))), yDK = Math.round(yAt(at(DK)));   // 整数 px（固定した位置と判定の位置をそろえる）
    if (!autoOn && y >= yS) {
      autoOn = true;
      if (y > yS + 0.6 * vhPx) { auto.invalidate(); auto.pause().progress(1, true); return; }   // 一気に遠くへ：完成した状態に
      lock(yS); auto.invalidate(); auto.timeScale(1).play(); return;   // 再生のたびにカードの位置を測り直す              // 下へ：SHRINK で固定して自動再生
    }
    if (autoOn && y < yS - 2) {
      autoOn = false;
      window.dispatchEvent(new Event("what:reverse"));   // OUR WORKS の墨の円をフェードアウト（lower.js）
      if (y < yDK) { auto.pause().progress(0, true); return; }       // 一気に遠くへ：暗転前の状態に（pause しないと、再生済みのタイムラインが 0 から再生し直されて WHAT WE DO が重なる）
      lock(y); auto.timeScale(1.4).reverse(); return;          // 上へ：固定して逆再生 → 完了後に WHO WE ARE へ
    }
    if (!autoOn && lastDir < 0 && y > yDK + 0.02 * vhPx && y < yS) {   // 暗転の途中で上へ
      lock(y); backToWho();
    }
  });

  // 右のページャー・左下のラベル：今いるセクション（TOP / WHO WE ARE / WHAT WE DO）
  var idxItems = $$("#index li"), curSec = -1;
  function setSection() {
    var t = sc.time(), s = window.__lowerSec >= 0 ? window.__lowerSec : autoOn ? 2 : t >= at(19.20) ? 1 : 0;   // 下部セクション（OUR WORKS 以降）は lower.js から
    if (s === curSec) return;
    curSec = s;
    idxItems.forEach(function (li, i) { li.classList.toggle("on", i === s); });
  }
  gsap.ticker.add(setSection);   // スクラブで遅れて動くタイムラインに合わせる

  // 画面外の CSS アニメーション（CAREERS の流れる文字）は止めておく：見えないところで描画し続けない
  if ("IntersectionObserver" in window) $$(".careers__track").forEach(function (el) {
    el.classList.add("is-paused");
    new IntersectionObserver(function (es) { es.forEach(function (e) { el.classList.toggle("is-paused", !e.isIntersecting); }); }).observe(el);
  });

  var SC_END = at(END2);                      // 動画の最後の動き
  var SC_TOTAL = sc.duration();

  /* ---------------------------------------------------------
     3) カーソル
     --------------------------------------------------------- */
  var lastCur = "", cur = $("#cursor"), mx = -999, my = -999, cx = -999, cy = -999;
  window.addEventListener("mousemove", function (e) {
    mx = e.clientX; my = e.clientY;
    if (cx < -900) { cx = mx; cy = my; }
    cur.classList.add("is-on");
  });
  document.addEventListener("mouseleave", function () { cur.classList.remove("is-on"); });
  gsap.ticker.add(function () {
    cx += (mx - cx) * 0.16; cy += (my - cy) * 0.16;
    var tf = "translate(" + cx + "px," + cy + "px)";
    if (tf !== lastCur) { cur.style.transform = tf; lastCur = tf; }   // 軽量化：値が同じときは書き換えない
  });

  /* ---------------------------------------------------------
     4) デモ（?demo）：18.03s から 7.05s かけて等速スクロール
     --------------------------------------------------------- */
  if (DEMO) {
    var maxY = function () { return document.documentElement.scrollHeight - window.innerHeight; };
    var demo = gsap.timeline({ paused: true });
    demo.to(window, { scrollTo: { y: function () { return maxY() * SC_END / SC_TOTAL; }, autoKill: false }, duration: SC_END, ease: "none" }, T0 + D);   // カルーセルが後ろにずれた分だけ遅らせる
    // カーソル（AE: Shape Layer 24 のキー時刻 16.40 / 17.13 / 18.23 / 19.47 / 21.10 / 22.34 / 23.01 / 24.04）
    var W = function (r) { return function () { return window.innerWidth * r; }; };
    var Hh = function (r) { return function () { return window.innerHeight * r; }; };
    var p = { x: 0, y: 0 };
    var follow = function () { mx = p.x; my = p.y; };
    demo.set(p, { x: W(0.5), y: Hh(0.62) }, 0)
        .add(function () { cur.classList.add("is-on"); cx = p.x; cy = p.y; follow(); }, 0.7)
        .to(p, { x: W(0.47), y: Hh(0.66), duration: 0.73, ease: EASE, onUpdate: follow }, 16.40 + D)
        .to(p, { x: W(0.36), y: Hh(0.40), duration: 1.10, ease: EASE, onUpdate: follow }, 17.13 + D)
        .to(p, { x: W(0.37), y: Hh(0.36), duration: 1.24, ease: EASE, onUpdate: follow }, 18.23 + D)
        .to(p, { x: W(0.48), y: Hh(0.30), duration: 1.63, ease: EASE, onUpdate: follow }, 19.47 + D)
        .to(p, { x: W(0.44), y: Hh(0.62), duration: 1.24, ease: EASE, onUpdate: follow }, 21.10 + D)
        .to(p, { x: W(0.54), y: Hh(0.30), duration: 0.67, ease: EASE, onUpdate: follow }, 22.34 + D)
        .to(p, { x: W(0.56), y: Hh(0.24), duration: 1.03, ease: EASE, onUpdate: follow }, 23.01 + D);
    var startDemo = function () { demo.play(0); };
    if (document.readyState === "complete") startDemo(); else window.addEventListener("load", startDemo);
  }
})();
