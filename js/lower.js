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
  var cards = $$(".work", rail);
  function visibleCards() { return cards.filter(function (c) { return !c.classList.contains("is-hidden"); }); }
  var worksRail = GXMotion.hRail({   // 部品：js/motion.js（MOTION.md「横スクロールの列」）
    wrap: railWrap, sticky: railSticky, rail: rail, items: visibleCards, rightPad: 336,
    bgSrc: function (card) { return card.querySelector(".work__visual img").getAttribute("src"); }, bgOpacity: 0.6
  });
  var layoutRail = worksRail.layout;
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
  /* ---------- WHAT WE DO → OUR WORKS：待ち 200vh（5% だけ上へ）＋ 100vh でだんだん通常のスクロールへ ----------
     h = WHAT WE DO 完成後の待ち区間に入ってからのスクロール量（vh）
     待ち：画面の動く割合 5%。この間に墨の円が描かれる
     （速くスクロールしても、OUR WORKS の背景・中身のフェードインが見えないように）。D = 0.05h → 200vh で 10vh
     その後 s = h − 200：割合を 5% → 100% へ 100vh かけて上げる
     → D = 10 + 0.05s + (E − 15)s² / 10000（E：s=100 での通常の位置）、それ以降は通常のスクロール
     ※ main.js の待ち（ダミー）は 194vh（= 200 − 10 + 4：ゆっくりの区間で余る分）
     WHAT WE DO の画面は OUR WORKS の上端にくっついて一緒に上へ */
  var stage = $("#stage"), lower = $("#lower"), scST = ScrollTrigger.getAll()[0];
  var EW_WAIT = 200, EW_RAMP = 100, EW_DUMMY = 194;   // 待ち・通常へ戻る区間・main.js のダミー（vh。main.js と合わせる）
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
    var vh = window.innerHeight, H = scST.end - (EW_DUMMY / 100) * vh;  // 待ちの始まり（main.js のダミーの始まり）
    var h = (window.scrollY - H) / vh * 100, s = h - EW_WAIT, D;
    if (h <= 0) D = 0;
    else if (s <= 0) D = 0.05 * h;
    else {
      // 通常の位置（spacer の位置）での D。ゆるやかに速くなる区間の終わり（s=EW_RAMP）でこれとぴったり一致させて、切り替えの段差をなくす
      var Dn = (vh - spacer.getBoundingClientRect().top) / vh * 100;
      var E = Dn - (s - EW_RAMP);                             // s=EW_RAMP のときの通常の位置の D
      var D0 = 0.05 * EW_WAIT;                                // 待ちの終わりの D（10vh）
      D = s < EW_RAMP ? D0 + 0.05 * s + (E - D0 - 0.05 * EW_RAMP) * s * s / (EW_RAMP * EW_RAMP) : Dn;
    }
    var want = vh - D * vh / 100;                            // OUR WORKS の上端（画面上の位置）
    if (inkHook) inkHook(h);                                 // 墨の描画・フェードアウト（inkHold を先に決める）
    var easing = (h > 0 && s < EW_RAMP) || inkHold;               // 墨のフェードアウト中は、画面の下端に置いたままにする
    setFixed(easing);
    gsap.set(lower, { y: easing ? want : 0 });               // fixed の間は画面上の位置をそのまま指定（s=EW_RAMP で通常の位置と一致）
    gsap.set(stage, { y: Math.max(-vh, Math.min(0, want - vh)) });
  }
  window.addEventListener("scroll", easeScroll, { passive: true });
  window.addEventListener("resize", easeScroll);
  easeScroll();

  /* ---------- 各セクションの中身：スクロールに合わせてフェードイン ----------
     スクロール量に連動（scrub）。上に戻るとそのまま戻る。ぼかし＋移動＋フェードで、
     縦の要素は下から、横並びの要素は右から順にずらして入る */
  var enter = GXMotion.enter;         // 部品：中身のフェードイン（MOTION.md「中身のフェードイン」）
  /* 墨の丸が描かれる演出（OUR WORKS）：部品 GXMotion.inkScene（MOTION.md「墨の円が描かれる背景」） */

  /* OUR WORKS：WHAT WE DO 完成後の待ち（画面が 5% だけ動く区間）に入ったら描く。
     上へ戻って待ちより上に出たらフェードアウト。その間は OUR WORKS を画面の下端に置いたままにする
     （通常の位置に戻すと一瞬で画面外へ消えるため）。WHAT WE DO の戻りの自動アニメーションが始まったときも、まだ見えていれば消す */
  var worksSec = $("#works");
  if (worksSec && worksSec.querySelector(".works-ink")) {
    // 事例のサムネは全部読み込んで（デコードして）から表示する
    var worksImgsReady = GXMotion.imagesReady($$("#works .work__visual img"));
    var works = GXMotion.inkScene(worksSec, [
      [$("#works .st-row"), 0],
      [$("#works .filter"), 0.05],
      [$$("#works .work"), 0.1, true]
    ], worksImgsReady);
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
    GXMotion.whileVisible(newsSec.querySelector(".works-ink"), "is-spin");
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
