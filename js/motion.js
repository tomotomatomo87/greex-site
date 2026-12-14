/* =========================================================
   GREE X — モーション部品（全ページ共通）
   GSAP 3 + ScrollTrigger の読み込み後、各ページのスクリプトより前に読み込む。
   window.GXMotion にまとめて公開する。仕様・使い方は MOTION.md を参照。

   ・サイズはすべて 1920px 幅のデザイン基準。GXMotion.U()（= 画面の横幅 / 1920）を掛けて使う（CSS の --u と同じ）
   ・重くしない決まり（MOTION.md「軽さの決まり」）：
     - 動かすのは transform / opacity が基本。clip-path や SVG マスクを毎フレーム変えない
     - たくさんの要素を一度に GPU レイヤーにしない（個別の小さな動きは force3D: false）
     - 画面に見えていない間は止める（IntersectionObserver）
   ========================================================= */
(function () {
  "use strict";
  var M = {};

  /* ---------- 基本値（モーションのトークン） ---------- */
  M.EASE = {
    base: "sine.inOut",      // 標準（ワイプ・切り替え・ラベルの出し入れ）
    out: "power2.out",       // 中身のフェードイン
    strongOut: "power3.out", // 素早く入って止まる（カルーセルの写真の入り）
    draw: "power3.inOut"     // 墨の円が描かれる
  };
  M.DUR = {
    wipe: 0.53,      // スライドのワイプ
    label: 0.33,     // 左下のセクション名・文字色
    enterTime: 0.5,  // 時間で出る中身（墨の円のあと）
    inkDraw: 1,      // 墨の円が描かれる
    inkFadeOut: 0.4, // 墨の円が消える（上へ戻ったとき）
    bgFade: 0.6      // 背景サムネのクロスフェード
  };

  /* ---------- 単位 ---------- */
  var _U = window.innerWidth / 1920;
  window.addEventListener("resize", function () { _U = window.innerWidth / 1920; });
  M.U = function () { return _U; };                                         // 1920 基準の倍率
  M.u = function (n) { return function () { return n * _U; }; };            // GSAP 用：n（デザイン px）→ 実 px（関数）
  M.px = function (n) { return function () { return n * _U + "px"; }; };    // 同上（"px" 付き文字列）
  M.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 画面に入っている間だけクラスを付ける（回転などの CSS アニメーションを画面外で止める） ---------- */
  M.whileVisible = function (el, cls) {
    if (!el) return;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { el.classList.toggle(cls, es[0].isIntersecting); }).observe(el);
    } else el.classList.add(cls);
  };
  /* 画面外の CSS アニメーションを止める（.is-paused { animation-play-state: paused } を CSS 側に用意） */
  M.pauseOffscreen = function (selector) {
    if (!("IntersectionObserver" in window)) return;
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el) {
      el.classList.add("is-paused");
      new IntersectionObserver(function (es) { es.forEach(function (e) { el.classList.toggle("is-paused", !e.isIntersecting); }); }).observe(el);
    });
  };

  /* ---------- 1 文字ずつの span に分ける（inline のまま＝レイアウトは変わらない。空白と <br> はそのまま） ---------- */
  M.splitChars = function splitChars(el, cls) {
    if (!el) return;
    cls = cls || "ch";
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var frag = document.createDocumentFragment();
        Array.prototype.forEach.call(n.textContent, function (ch) {
          if (/\s/.test(ch)) { frag.appendChild(document.createTextNode(ch)); return; }
          var s = document.createElement("span"); s.className = cls; s.textContent = ch; frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      } else if (n.nodeType === 1 && n.tagName !== "BR") splitChars(n, cls);
    });
  };
  /* 1 文字ずつ出す（フェード＋ぼかし＋少し下から）。tl に足す。WHO WE ARE の見出し文 */
  M.charReveal = function (tl, chars, at, opt) {
    opt = opt || {};
    return tl.fromTo(chars, { opacity: 0, y: function () { return 18 * _U; }, filter: "blur(6px)" },
      { opacity: 1, y: 0, filter: "blur(0px)", duration: opt.duration || 0.08, ease: "power2.out", stagger: { amount: opt.amount || 0.30 } }, at);
  };

  /* ---------- 読み込み待ち（ローディングのバー） ----------
     ページ・書体・画像（全部デコード）が済むまで待つ。進み具合を loader の --lp（0〜1）に入れる。最長 10 秒 */
  M.assetsReady = function (loader) {
    var imgs = Array.prototype.slice.call(document.images);
    imgs.forEach(function (img) { img.loading = "eager"; });
    var waits = imgs.map(function (img) {
      return (img.decode ? img.decode() : new Promise(function (r) { if (img.complete) r(); else img.onload = img.onerror = r; })).catch(function () {});
    });
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    var pageLoaded = new Promise(function (r) { if (document.readyState === "complete") r(); else window.addEventListener("load", r); });
    waits.push(pageLoaded);
    var done = 0, total = waits.length;
    waits.forEach(function (w) { w.then(function () { done++; if (loader) loader.style.setProperty("--lp", (done / total).toFixed(3)); }); });
    var all = Promise.all(waits).then(function () {
      if (loader) loader.style.setProperty("--lp", "1");
      return new Promise(function (r) { setTimeout(r, 350); });   // バーが伸びきるのを見せてから
    });
    return Promise.race([all, new Promise(function (r) { setTimeout(r, 10000); })]);
  };
  /* 画像の読み込み（デコード）完了を待つ Promise */
  M.imagesReady = function (imgs) {
    imgs = Array.prototype.slice.call(imgs);
    imgs.forEach(function (img) { img.loading = "eager"; img.decoding = "async"; });
    return Promise.all(imgs.map(function (img) {
      return (img.decode ? img.decode() : new Promise(function (r) { if (img.complete) r(); else img.onload = img.onerror = r; })).catch(function () {});
    }));
  };

  /* ---------- 中身のフェードイン（スクロール連動） ----------
     ぼかし＋移動＋フェード。縦の要素は下から 40、横並び（side: true）は右から 80、0.25 ずつずらして入る。
     scrub なので上に戻るとそのまま戻る。opt.start / opt.end で範囲を変えられる（既定 "top 58%" → "top 28%"） */
  M.enter = function (trigger, targets, opt) {
    opt = opt || {};
    var side = !!opt.side, d = side ? 80 : 40;
    return gsap.fromTo(targets,
      { opacity: 0, x: function () { return side ? d * _U : 0; }, y: function () { return side ? 0 : d * _U; }, filter: "blur(10px)" },
      { opacity: 1, x: 0, y: 0, filter: "blur(0px)", duration: 1, ease: M.EASE.out, stagger: side ? 0.25 : (opt.stagger || 0),
        scrollTrigger: { trigger: trigger, start: opt.start || "top 58%", end: opt.end || "top 28%", scrub: 0.8 } });
  };
  /* 時間で出す中身の初期値・終了値（墨の円のあとなど） */
  M.enterFrom = function (side) {
    return { opacity: 0, x: function () { return side ? 80 * _U : 0; }, y: function () { return side ? 0 : 40 * _U; }, filter: "blur(10px)" };
  };
  M.enterTo = { opacity: 1, x: 0, y: 0, filter: "blur(0px)", duration: 0.5, ease: "power2.out" };

  /* ---------- 墨の円が描かれる演出（セクションの背景） ----------
     sec の中の .works-ink（中に .works-ink__disk）を 240° から時計回りに描く（1 秒）→ 下の四角い背景（--rect-o）が 0.3 秒で出る
     → 中身の入れ物（--wc）→ items を順に時間でフェードイン。
     items：[要素（または要素の配列）, 開始秒（背景が出終わってから）, 横から入るか]
     ready：中身を出す前に待つ Promise（画像の読み込みなど。未完了なら背景が出たところで止めて待つ）
     返り値：{ play(), fadeOut(done), isOn(), isHold() }。円は画面に入っている間だけゆっくり回る（.is-spin） */
  M.inkScene = function (sec, items, ready) {
    var ink = sec.querySelector(".works-ink"), isReady = !ready, waiting = false;
    if (ready) ready.then(function () { isReady = true; if (waiting && on) { waiting = false; tl.play(); } });
    var tl = gsap.timeline({ paused: true })
      .fromTo(ink, { "--wa": "89deg" }, { "--wa": "151deg", duration: M.DUR.inkDraw, ease: M.EASE.draw }, 0)
      .call(function () { ink.classList.toggle("is-drawn", !tl.reversed()); }, null, 1);
    tl.fromTo(sec, { "--rect-o": 0 }, { "--rect-o": 1, duration: 0.3, ease: "power2.out" }, 1)
      .fromTo(sec, { "--wc": 0 }, { "--wc": 1, duration: 0.2, ease: "none" }, 1.3);
    if (ready) tl.call(function () { if (!isReady && !tl.reversed()) { tl.pause(1.3); waiting = true; } }, null, 1.3);
    items.forEach(function (it) {
      if (!it[0] || (it[0].length === 0)) return;
      tl.fromTo(it[0], M.enterFrom(it[2]), Object.assign({ stagger: it[2] ? 0.04 : 0, immediateRender: true }, M.enterTo), 1.3 + it[1]);
    });
    var on = false, hold = false;
    function play() { if (on) return; on = true; hold = false; gsap.killTweensOf(ink, "opacity"); gsap.set(ink, { opacity: 1 }); tl.timeScale(1).play(); }
    function fadeOut(done) {
      if (!on) return; on = false; hold = true; waiting = false;
      gsap.to(ink, { opacity: 0, duration: M.DUR.inkFadeOut, ease: "power2.out", overwrite: true, onComplete: function () {
        tl.pause(0); ink.classList.remove("is-drawn"); gsap.set(ink, { opacity: 1 }); hold = false; if (done) done();
      } });
    }
    M.whileVisible(ink, "is-spin");
    gsap.set(sec, { "--rect-o": 0, "--wc": 0 });
    return { play: play, fadeOut: fadeOut, isOn: function () { return on; }, isHold: function () { return hold; } };
  };

  /* ---------- 縦スクロールで横に流れる列（事例一覧など） ----------
     o.wrap：高さを確保する入れ物 / o.sticky：画面の縦の中央に止まる部分（見出し・タブ込み） / o.rail：横に動く列
     o.items()：今表示している項目の配列 / o.rightPad：最後の項目が止まる右の余白（デザイン px。既定 336）
     o.bgSrc(item)：背景に敷く画像の URL（省略すると背景なし） / o.bgOpacity：背景の濃さ（既定 0.6）
     動き：止まってから 100vh は 5% だけ上へ（背景は後半 50vh でフェードイン）→ 横スクロール → 100vh は 5% だけ上へ（背景は前半 50vh でフェードアウト）
     返り値：{ layout()（項目の数が変わったら呼ぶ）, move() } */
  M.hRail = function (o) {
    var wrap = o.wrap, sticky = o.sticky, rail = o.rail, items = o.items, rightPad = o.rightPad == null ? 336 : o.rightPad;
    var bgOpacity = o.bgOpacity == null ? 0.6 : o.bgOpacity;
    var maxShift = 0, stickyTop = 0, zone = 0, bgs = null, bgOn = false, bgIdx = -1;
    if (o.bgSrc) {
      bgs = document.createElement("div");
      bgs.className = "works-bgs"; bgs.setAttribute("aria-hidden", "true");
      wrap.insertBefore(bgs, sticky);
    }
    function showBg(i) {
      if (!bgs || i === bgIdx) return; bgIdx = i;
      var item = items()[i]; if (!item) return;
      var img = document.createElement("img");
      img.src = o.bgSrc(item); img.alt = "";
      bgs.appendChild(img);                                    // 新しい画像を上に重ねて 0 → 1（下の画像は残したまま → 地の色が見えない）
      gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: M.DUR.bgFade, ease: "power1.inOut", onComplete: function () {
        while (bgs.firstChild && bgs.firstChild !== img && bgs.lastChild === img) bgs.removeChild(bgs.firstChild);
      } });
    }
    function setBgOpacity(v) { if (!bgs || v === bgOn) return; bgOn = v; bgs.style.opacity = v.toFixed(3); }
    function layout() {
      var list = items();
      var last = list[list.length - 1], vh = window.innerHeight;
      maxShift = last ? Math.max(0, last.offsetLeft + last.offsetWidth + rightPad * M.U() - window.innerWidth) : 0;
      zone = vh;
      var railH = sticky.offsetHeight;
      stickyTop = Math.max(0, (vh - railH) / 2);
      var pinTop = stickyTop + 0.05 * zone;                     // 最初のゆっくりの区間で 5% 上がって中央に来るよう、5vh 下で止める
      sticky.style.top = pinTop + "px";
      wrap.style.height = (railH + zone + maxShift + zone) + "px";
      if (bgs) {                                                // 背景：中身が止まるのと同時に画面の上端に止まる
        bgs.style.height = vh + "px";
        bgs.style.marginTop = -pinTop + "px";
        bgs.style.marginBottom = -(vh - pinTop) + "px";
        bgIdx = -1; bgs.innerHTML = "";
      }
      move();
    }
    function move() {
      var d = (stickyTop + 0.05 * zone) - wrap.getBoundingClientRect().top;   // 止まってから進んだ量
      var a = Math.min(zone, Math.max(0, d));
      var h = d - zone;
      var p = maxShift ? Math.min(1, Math.max(0, h / maxShift)) : 0;
      rail.style.transform = "translate3d(" + (-p * maxShift).toFixed(1) + "px,0,0)";
      var e = Math.min(zone, Math.max(0, h - maxShift));
      var y = -0.05 * (a + e);
      sticky.style.transform = y ? "translate3d(0," + y.toFixed(1) + "px,0)" : "";
      if (!bgs) return;
      var n = items().length, op;
      if (h <= 0)            op = Math.min(1, Math.max(0, (a - 0.5 * zone) / (0.5 * zone)));
      else if (h < maxShift) op = 1;
      else                   op = Math.max(0, 1 - e / (0.5 * zone));
      if (d <= 0) op = 0;
      if (op > 0 && n) showBg(h <= 0 ? 0 : Math.min(n - 1, Math.round(p * (n - 1))));
      setBgOpacity(bgOpacity * op);
    }
    window.addEventListener("scroll", move, { passive: true });
    return { layout: layout, move: move };
  };

  window.GXMotion = M;
})();
