/* トップページ下部（OUR WORKS / NEWS & SEMINAR / CAREERS / フッター）
   - OUR WORKS：カテゴリーの絞り込み、縦スクロールに合わせた横スクロール
   - 左下のセクション名・右のインデックス・文字色（背景に合わせて黒⇔白）の切り替え */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var U = function () { return window.innerWidth / 1920; };
  window.__lowerSec = -1;

  /* ---------- OUR WORKS：絞り込み＋横スクロール ----------
     事例の列（見出し・タブ込み）が画面の縦の中央に来たら止まり、縦スクロールに合わせて横に送る。
     止まってから横に送り始めるまでの 100vh と、送り終わったあとの 100vh は、5% だけ上へ動くゆっくりの区間（背景はグレーだけ）。
     背景のサムネはゆっくりの区間の間に出し入れするので、背景の層が止まったまま切り替わり、層の端（境目）は見えない。そのあと縦スクロールに戻る。
     横スクロール中は、対象の事例のサムネを画面いっぱいに（不透明度 0.6・ぼかし 16px）背景に敷き、順にクロスフェードで切り替える */
  var rail = $("#worksRail"), railWrap = $("#works .rail-wrap"), railSticky = $("#works .rail-sticky");
  var cards = $$(".work", rail), maxShift = 0, stickyTop = 0, zone = 0;
  // 背景のサムネ（画面いっぱいに止まる層。rail-wrap の中で sticky）
  var bgs = document.createElement("div");
  bgs.className = "works-bgs"; bgs.setAttribute("aria-hidden", "true");
  railWrap.insertBefore(bgs, railSticky);
  var bgOn = false, bgIdx = -1;
  function visibleCards() { return cards.filter(function (c) { return !c.classList.contains("is-hidden"); }); }
  function showBg(i) {
    if (i === bgIdx) return; bgIdx = i;
    var card = visibleCards()[i]; if (!card) return;
    var img = document.createElement("img");
    img.src = card.querySelector(".work__visual img").getAttribute("src"); img.alt = "";
    bgs.appendChild(img);                                    // 新しいサムネを上に重ねて 0 → 1（下のサムネは残したまま → グレーが見えない）
    gsap.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power1.inOut", onComplete: function () {
      while (bgs.firstChild && bgs.firstChild !== img && bgs.lastChild === img) bgs.removeChild(bgs.firstChild);   // 下に残った古いサムネを片付ける
    } });
  }
  function setBgOpacity(v) {   // スクロール量で直接決める（時間のアニメーションにしない）
    if (v === bgOn) return; bgOn = v;
    bgs.style.opacity = v.toFixed(3);
  }
  function layoutRail() {
    var list = visibleCards();
    var last = list[list.length - 1], vh = window.innerHeight;
    maxShift = last ? Math.max(0, last.offsetLeft + last.offsetWidth + 336 * U() - window.innerWidth) : 0;   // 最後の事例が右の余白（336）の位置に来るまで
    zone = vh;                                                // 最初と最後のゆっくりの区間（各 100vh）
    var railH = railSticky.offsetHeight;
    stickyTop = Math.max(0, (vh - railH) / 2);               // 横スクロール中の位置（画面の縦の中央）
    var pinTop = stickyTop + 0.05 * zone;                     // 止まる位置：最初のゆっくりの区間で 5%（5vh）上がって中央に来るよう、5vh 下で止める
    railSticky.style.top = pinTop + "px";
    railWrap.style.height = (railH + zone + maxShift + zone) + "px";
    // 背景の層：中身が止まるのと同時に画面の上端に止まるよう、上に pinTop ずらし、高さ分は詰める
    bgs.style.height = vh + "px";
    bgs.style.marginTop = -pinTop + "px";
    bgs.style.marginBottom = -(vh - pinTop) + "px";
    bgIdx = -1; bgs.innerHTML = "";
    moveRail();
  }
  function moveRail() {
    var d = (stickyTop + 0.05 * zone) - railWrap.getBoundingClientRect().top;   // 止まってから進んだ量
    var a = Math.min(zone, Math.max(0, d));                         // 最初のゆっくりの区間で進んだ量
    var h = d - zone;                                               // 横スクロールで進んだ量
    var p = maxShift ? Math.min(1, Math.max(0, h / maxShift)) : 0;
    rail.style.transform = "translate3d(" + (-p * maxShift).toFixed(1) + "px,0,0)";
    var e = Math.min(zone, Math.max(0, h - maxShift));              // 最後のゆっくりの区間で進んだ量
    var y = -0.05 * (a + e);                                        // ゆっくりの区間だけ 5% 上へ
    railSticky.style.transform = y ? "translate3d(0," + y.toFixed(1) + "px,0)" : "";
    // 背景のサムネ：横スクロール中は 0.6。前後のゆっくりの区間（各 100vh）では、横スクロールに近い側の半分（50vh）で
    // スクロールに合わせてフェードイン／アウト（区間の端＝背景の枠が動き出す所では完全に消えているので、切れ目が見えない）
    var n = visibleCards().length, o;
    if (h <= 0)            o = Math.min(1, Math.max(0, (a - 0.5 * zone) / (0.5 * zone)));   // 最初の区間：50vh から入り始めて、横スクロール開始で 1
    else if (h < maxShift) o = 1;
    else                   o = Math.max(0, 1 - e / (0.5 * zone));                          // 最後の区間：横スクロールが終わったら 50vh かけて 0
    if (d <= 0) o = 0;
    if (o > 0 && n) showBg(h <= 0 ? 0 : Math.min(n - 1, Math.round(p * (n - 1))));
    setBgOpacity(0.6 * o);
  }
  window.addEventListener("scroll", moveRail, { passive: true });
  function relayout() { layoutRail(); if (window.ScrollTrigger) ScrollTrigger.refresh(); }
  $$("#worksFilter .chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      $$("#worksFilter .chip").forEach(function (c) { c.classList.toggle("is-active", c === chip); });
      var tag = chip.getAttribute("data-tag");
      cards.forEach(function (c) {
        var tags = c.getAttribute("data-tags").split("|");
        c.classList.toggle("is-hidden", !!tag && tags.indexOf(tag) < 0);
      });
      relayout();
    });
  });
  /* 画面が低いと、OUR WORKS の上に出る墨が WHAT WE DO のカード（MARKETING / CX）に重なる。
     カードの下端から墨の頂点（筆のかすれ込み）まで 40 以上空くように、OUR WORKS の上の余白を足す（--wgap） */
  var worksGap = 0;
  function fitWorksGap() {
    var stg = $("#stage"), row = $("#what .what__row"), sec = $("#works");
    if (!stg || !row || !sec) return;
    var rowBottom = row.getBoundingClientRect().bottom - stg.getBoundingClientRect().top;   // WHAT WE DO の画面の中での位置（動きに関係なく）
    var need = (150 + 55 + 40) * U();                                                       // 墨の頂点 150＋かすれ 55＋すき間 40
    worksGap = Math.max(0, Math.ceil(need - (window.innerHeight - rowBottom)));
    sec.style.setProperty("--wgap", worksGap + "px");
  }
  fitWorksGap();
  layoutRail();
  window.addEventListener("resize", function () { fitWorksGap(); layoutRail(); });
  window.addEventListener("load", relayout);

  /* ---------- 左下のセクション名・インデックス・文字色 ---------- */
  if (!window.gsap || !window.ScrollTrigger) return;
  var root = document.documentElement;
  var secs = $$(".lower .sec, .lower .sec-footer");   // フッターは文字色のみ切り替え（ラベルは 06 CAREERS のまま）
  var cur = -1;   // -1 = スクロール演出の区間（03 WHAT WE DO まで）
  function labelOf(i) { return i < 0 ? $("#sideWhat") : $("#" + secs[i].getAttribute("data-side")); }
  // 03 WHAT WE DO はスクロール演出側（opacity / y）でも動かしているので、別のプロパティ（filter と --ly）で出し入れする
  var sideWhat = $("#sideWhat");
  function label(el, show, off) {
    var o = { duration: 0.33, ease: "sine.inOut", overwrite: false };
    if (el === sideWhat) {
      gsap.fromTo(el, { filter: show ? "opacity(0)" : "opacity(1)", "--ly": show ? off + "px" : "0px" },
        Object.assign(o, { filter: show ? "opacity(1)" : "opacity(0)", "--ly": show ? "0px" : off + "px" }));
    } else {
      gsap.fromTo(el, { opacity: show ? 0 : 1, y: show ? off : 0 }, Object.assign(o, { opacity: show ? 1 : 0, y: show ? 0 : off }));
    }
  }
  function setLower(i) {
    if (i === cur) return;
    var fwd = i > cur, from = labelOf(cur), to = labelOf(i), d = 20 * U();
    if (from !== to) { label(from, false, fwd ? -d : d); label(to, true, fwd ? d : -d); }
    var dark = i >= 0 && secs[i].getAttribute("data-dark") === "1";
    gsap.to(root, { "--side-c": dark ? "#ffffff" : "#1b2531", duration: 0.33, ease: "sine.inOut", overwrite: false });
    window.__lowerSec = i >= 0 ? +secs[i].getAttribute("data-idx") : -1;
    cur = i;
  }
  /* ---------- WHAT WE DO → OUR WORKS：待ち 160vh（5% だけ上へ）＋ 80vh でだんだん通常のスクロールへ ----------
     h = WHAT WE DO 完成後の待ち区間に入ってからのスクロール量（vh）
     待ち：画面の動く割合 5%。最初の 80vh で墨の円が描かれ、描かれたあとも 80vh はゆっくりのまま
     （速くスクロールしても、OUR WORKS の背景・中身のフェードインが見えないように）。D = 0.05h → 160vh で 8vh
     その後 s = h − 160：割合を 5% → 100% へ 80vh かけて直線的に上げる
     → D = 8 + 0.05s + (E − 12)s² / 6400（E：s=80 での通常の位置。約 50vh）、それ以降は通常のスクロール
     ※ main.js の待ち（ダミー）は 156vh（= 160 − 8 + 4：ゆっくりの区間で余る分）
     WHAT WE DO の画面は OUR WORKS の上端にくっついて一緒に上へ */
  var stage = $("#stage"), lower = $("#lower"), scST = ScrollTrigger.getAll()[0];
  // ちらつき対策：待ち～通常スクロールに戻るまでの間は OUR WORKS 以降を position: fixed にして、
  // ブラウザのスクロールと JS の位置補正のズレ（1 フレーム遅れ）で境界線が動かないようにする。
  // 抹けた高さは spacer で埋めて、ページ全体の高さ（スクロール量）は変えない
  var spacer = document.createElement("div");
  spacer.id = "lowerSpacer"; spacer.style.height = "0px";
  lower.parentNode.insertBefore(spacer, lower);
  var fixedOn = false, inkHook = null, inkHold = false;   // inkHook：OUR WORKS の墨（待ちに入ったら描く）、inkHold：墨のフェードアウト中
  function setFixed(on) {
    if (on === fixedOn) return;
    fixedOn = on;
    if (on) {
      spacer.style.height = lower.offsetHeight + "px";
      lower.style.position = "fixed"; lower.style.left = "0"; lower.style.top = "0"; lower.style.width = "100%";
    } else {
      lower.style.position = ""; lower.style.left = ""; lower.style.top = ""; lower.style.width = "";
      spacer.style.height = "0px";
    }
  }
  function easeScroll() {
    var vh = window.innerHeight, H = scST.end - 1.56 * vh;  // 待ちの始まり（main.js のダミー 156vh の始まり）
    var h = (window.scrollY - H) / vh * 100, s = h - 160, D;
    if (h <= 0) D = 0;
    else if (s <= 0) D = 0.05 * h;
    else {
      // 通常の位置（spacer の位置）での D。ゆるやかに速くなる区間の終わり（s=80）でこれとぴったり一致させて、切り替えの段差をなくす
      var Dn = (vh - spacer.getBoundingClientRect().top) / vh * 100;
      var E = Dn - (s - 80);                                  // s=80 のときの通常の位置の D（≒ 50）
      D = s < 80 ? 8 + 0.05 * s + (E - 12) * s * s / 6400 : Dn;
    }
    var want = vh - D * vh / 100;                            // OUR WORKS の上端（画面上の位置）
    if (inkHook) inkHook(h);                                 // 墨の描画・フェードアウト（inkHold を先に決める）
    var easing = (h > 0 && s < 80) || inkHold;               // 墨のフェードアウト中は、画面の下端に置いたままにする
    setFixed(easing);
    gsap.set(lower, { y: easing ? want : 0 });               // fixed の間は画面上の位置をそのまま指定（s=80 で通常の位置と一致）
    gsap.set(stage, { y: Math.max(-vh, Math.min(0, want - vh)) });
  }
  window.addEventListener("scroll", easeScroll, { passive: true });
  window.addEventListener("resize", easeScroll);
  easeScroll();

  /* ---------- 各セクションの中身：スクロールに合わせてフェードイン ----------
     スクロール量に連動（scrub）。上に戻るとそのまま戻る。ぼかし＋移動＋フェードで、
     縦の要素は下から、横並びの要素は右から順にずらして入る */
  function enter(trigger, targets, opt) {
    opt = opt || {};
    var side = !!opt.side, d = side ? 80 : 40;
    gsap.fromTo(targets,
      { opacity: 0, x: function () { return side ? d * U() : 0; }, y: function () { return side ? 0 : d * U(); }, filter: "blur(10px)" },
      { opacity: 1, x: 0, y: 0, filter: "blur(0px)", duration: 1, ease: "power2.out", stagger: side ? 0.25 : (opt.stagger || 0),
        scrollTrigger: { trigger: trigger, start: opt.start || "top 58%", end: opt.end || "top 28%", scrub: 0.8 } });
  }
  /* ---------- 墨の丸が描かれる演出（OUR WORKS・NEWS 共通） ----------
     墨の丸の中心を軸に 240° から時計回りに描かれる（1 秒・イージングあり）→ 下の四角い背景がフェードイン（0.3 秒）
     → 背景が出たらすぐ、中身（見出し・タグ・カード）が時間で順にフェードイン。
     見えているのは丸の上側の弧（240° 起点で約 90°〜150° 進んだ範囲）だけなので、その範囲に 1 秒をかける。
     速くスクロールしても、丸より先に四角い背景や中身が見えないようにする。
     上に戻るときは 0.4 秒でフェードアウトして、描く前の状態に戻す（次に来たらまた描かれる） */
  var FROM = function (side) {
    return { opacity: 0, x: function () { return side ? 80 * U() : 0; }, y: function () { return side ? 0 : 40 * U(); }, filter: "blur(10px)" };
  };
  var TO = { opacity: 1, x: 0, y: 0, filter: "blur(0px)", duration: 0.5, ease: "power2.out" };
  function inkScene(sec, items, ready) {   // ready：中身を出す前に待つ Promise（事例のサムネの読み込みなど）
    var ink = sec.querySelector(".works-ink"), isReady = !ready, waiting = false;
    if (ready) ready.then(function () { isReady = true; if (waiting && on) { waiting = false; tl.play(); } });
    var tl = gsap.timeline({ paused: true })
      .fromTo(ink, { "--wa": "89deg" }, { "--wa": "151deg", duration: 1, ease: "power3.inOut" }, 0)
      .call(function () { ink.classList.toggle("is-drawn", !tl.reversed()); }, null, 1);
    tl.fromTo(sec, { "--rect-o": 0 }, { "--rect-o": 1, duration: 0.3, ease: "power2.out" }, 1)
           .fromTo(sec, { "--wc": 0 }, { "--wc": 1, duration: 0.2, ease: "none" }, 1.3);   // 中身の入れ物を表示（中の要素は下で順に）
    // 背景が出たところで、中身の準備（画像の読み込み）ができていなければ待つ
    if (ready) tl.call(function () { if (!isReady && !tl.reversed()) { tl.pause(1.3); waiting = true; } }, null, 1.3);
    items.forEach(function (it) {                               // [要素, 開始（背景が出終わってからの秒）, 横から入るか]
      if (!it[0] || (it[0].length === 0)) return;
      tl.fromTo(it[0], FROM(it[2]), Object.assign({ stagger: it[2] ? 0.04 : 0, immediateRender: true }, TO), 1.3 + it[1]);
    });
    var on = false, hold = false;
    function play() { if (on) return; on = true; hold = false; gsap.killTweensOf(ink, "opacity"); gsap.set(ink, { opacity: 1 }); tl.timeScale(1).play(); }
    function fadeOut(done) {
      if (!on) return; on = false; hold = true; waiting = false;
      gsap.to(ink, { opacity: 0, duration: 0.4, ease: "power2.out", overwrite: true, onComplete: function () {
        tl.pause(0); ink.classList.remove("is-drawn"); gsap.set(ink, { opacity: 1 }); hold = false; if (done) done();
      } });
    }
    // 丸はゆっくり時計回り（1 周 300 秒）。画面に入っている間だけ回す
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { ink.classList.toggle("is-spin", es[0].isIntersecting); }).observe(ink);
    } else ink.classList.add("is-spin");
    return { play: play, fadeOut: fadeOut, isOn: function () { return on; }, isHold: function () { return hold; } };
  }

  /* OUR WORKS：WHAT WE DO 完成後の待ち（画面が 5% だけ動く区間）に入ったら描く。
     上へ戻って待ちより上に出たらフェードアウト。その間は OUR WORKS を画面の下端に置いたままにする
     （通常の位置に戻すと一瞬で画面外へ消えるため）。WHAT WE DO の戻りの自動アニメーションが始まったときも、まだ見えていれば消す */
  var worksSec = $("#works");
  if (worksSec && worksSec.querySelector(".works-ink")) {
    // 事例のサムネは全部読み込んで（デコードして）から表示する。lazy をやめて最初から読み込む
    var workImgs = $$("#works .work__visual img");
    workImgs.forEach(function (img) { img.loading = "eager"; img.decoding = "async"; });
    var worksImgsReady = Promise.all(workImgs.map(function (img) {
      return (img.decode ? img.decode() : new Promise(function (r) { if (img.complete) r(); else img.onload = img.onerror = r; })).catch(function () {});
    }));
    var works = inkScene(worksSec, [
      [$("#works .st-row"), 0],
      [$("#works .filter"), 0.05],
      [$$("#works .work"), 0.1, true]
    ], worksImgsReady);
    gsap.set(worksSec, { "--rect-o": 0, "--wc": 0 });
    inkHook = function (h) {
      if (h > 0) works.play();
      else if (works.isOn()) works.fadeOut(function () { inkHold = false; easeScroll(); });
      inkHold = works.isHold();
    };
    window.addEventListener("what:reverse", function () { if (works.isOn()) works.fadeOut(function () { inkHold = false; easeScroll(); }); });
    easeScroll();
  }

  /* NEWS：墨・背景は最初から表示（表示アニメーションなし）。墨は画面に入っている間だけゆっくり回る。
     見出しとカードは NEWS・SEMINAR とも、スクロールに合わせて表示 */
  var newsSec = $("#news");
  if (newsSec) {
    var newsInk = newsSec.querySelector(".works-ink");
    if (newsInk) {
      if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (es) { newsInk.classList.toggle("is-spin", es[0].isIntersecting); }).observe(newsInk);
      } else newsInk.classList.add("is-spin");
    }
    $$("#news .block").forEach(function (b) {   // NEWS・SEMINAR とも、スクロールに合わせて表示
      enter(b.querySelector(".st-row"), b.querySelector(".st-row"));
      enter(b.querySelector(".cards"), b.querySelectorAll(".acard"), { side: true });
    });
  }
  // CAREERS（左右に並ぶ 2 つのまとまりは右から順に）
  enter("#careers", "#careers .careers__left, #careers .careers__right", { side: true, start: "top 55%", end: "top 20%" });
  // フッターはアニメーションなし

  // 左下の文字の位置（画面下から約 90px）にセクションの上端が来たら切り替え
  function update() {
    var line = window.innerHeight - 100 * U(), a = -1;
    secs.forEach(function (s, i) {
      var off = s.id === "works" ? 60 * U() + worksGap : 0;   // OUR WORKS は上のグレーの余白の分だけ遅らせて、墨が来たら切り替え
      if (s.getBoundingClientRect().top + off <= line) a = i;
    });
    setLower(a);
  }
  ScrollTrigger.create({ trigger: ".lower", start: "top bottom", end: "bottom top", onUpdate: update, onLeaveBack: function () { setLower(-1); } });
  window.addEventListener("load", update);
})();
