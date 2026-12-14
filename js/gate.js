/* 閲覧用の簡易パスワード（確認用）
   ・一度正しいパスワードを入れたブラウザでは、次から表示しない（localStorage に記録）
   ・パスワードそのものはコードに書かず、SHA-256 のハッシュだけを持つ
   ※ ブラウザだけで判定する簡易的なもので、ファイルを直接取得されると中身は見られます（本番の認証の代わりにはなりません） */
(function () {
  var HASH = "e8856bfbcc34d31f5176d14f98c38d339ba77ffb6d6e209a6fd2bb63db899506";
  var KEY = "gx-gate";
  var html = document.documentElement, ok = false;
  try { ok = localStorage.getItem(KEY) === HASH; } catch (e) {}
  if (ok) { html.classList.add("is-authed"); window.gateReady = Promise.resolve(); return; }
  html.classList.add("is-gated");

  // SHA-256（crypto.subtle が使えない環境用の予備も持つ）
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); }
  function sha256(str) {
    var data = new TextEncoder().encode(str);
    if (window.crypto && crypto.subtle && window.isSecureContext) return crypto.subtle.digest("SHA-256", data).then(hex);
    return Promise.resolve(sha256js(data));
  }
  function sha256js(bytes) {
    var K = [], H = [1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225], i, j;
    for (i = 2, j = 0; j < 64; i++) { var p = true; for (var d = 2; d * d <= i; d++) if (i % d === 0) { p = false; break; } if (p) K[j++] = (Math.pow(i, 1 / 3) % 1) * 4294967296 | 0; }
    var l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    var bits = l * 8; for (i = 0; i < 4; i++) m[n - 1 - i] = (bits >>> (i * 8)) & 255;
    var w = new Array(64), r = function (x, s) { return (x >>> s) | (x << (32 - s)); };
    for (var o = 0; o < n; o += 64) {
      for (i = 0; i < 16; i++) w[i] = (m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3];
      for (i = 16; i < 64; i++) { var s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
      var a = H[0], b = H[1], c = H[2], dd = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        var t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (dd + t1) | 0; dd = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + dd) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (v) { return ("0000000" + (v >>> 0).toString(16)).slice(-8); }).join("");
  }

  var resolveGate; window.gateReady = new Promise(function (r) { resolveGate = r; });
  document.addEventListener("DOMContentLoaded", function () {
    var gate = document.getElementById("gate"), form = document.getElementById("gateForm"), input = document.getElementById("gatePass"), err = document.getElementById("gateErr");
    if (!gate) { resolveGate(); return; }
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 50);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      sha256(input.value.trim()).then(function (h) {
        if (h !== HASH) { err.textContent = "パスワードが違います"; input.select(); return; }
        try { localStorage.setItem(KEY, HASH); } catch (e) {}
        html.classList.remove("is-gated"); html.classList.add("is-authed");
        gate.classList.add("is-out");
        setTimeout(function () { gate.parentNode && gate.parentNode.removeChild(gate); }, 600);
        resolveGate();
      });
    });
  });
})();
