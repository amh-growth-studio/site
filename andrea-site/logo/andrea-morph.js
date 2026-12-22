/*
 * andrea-morph.js: click-to-morph monogram, a -> m -> h
 *
 * Usage:  <div data-andrea-morph></div>  +  <script src="andrea-morph.js"></script>
 * Options (data attributes on the host element):
 *   data-aspect="1.3"      width / height of the stage
 *   data-controls="false"  hide the little a / m / h switcher under the stage
 *   data-group="kit"       hosts that share a group change letter together
 *   data-start="a"         first letter shown (a, m or h)
 * The artwork uses currentColor, so set `color` on the host (or a parent).
 *
 * How it works: the three letters are built from the same few pieces, all drawn
 * in the coordinate system of the official "a" monogram, so the "a" at rest is
 * identical to andrea-monogram.svg. A letter is just the set of pieces that are
 * switched on. Switching letters grows or shrinks each piece from its own anchor
 * while the camera glides to frame the new letter.
 */
(function () {
  "use strict";

  /* ---- artwork (units of the 1000 x 1000 monogram) ------------------------ */
  var SHOULDER = "M128 360 L170 268 C236 146 356 82 492 82 C660 82 770 176 770 344 L770 818 C770 902 808 932 886 932 L886 960 L640 960 L668 344 C668 196 604 104 492 104 C372 104 262 190 186 360 Z";
  var SHOULDER_FLAT = "M128 360 L170 268 C236 146 356 82 492 82 C660 82 770 176 770 344 L770 960 L640 960 L668 344 C668 196 604 104 492 104 C372 104 262 190 186 360 Z";
  var BOWL = "M676 458 C482 486 200 560 164 762 C142 888 234 974 366 974 C496 974 600 900 660 790 L662 742 C612 852 540 912 456 912 C372 912 318 856 330 766 C348 630 506 530 674 504 Z";

  /* A heavy stem with a hairline flag at the top left, same sculpting as the "a":
     right edge straight, left edge flaring out 28 units at the foot. */
  function stem(xr, top) {
    var xl = xr - 102;
    return "M" + xr + " 960 L" + xr + " " + top +
      " C" + (xr - 55) + " " + top + " " + (xl - 8) + " " + (top + 16) + " " + (xl - 44) + " " + (top + 68) +
      " L" + xl + " " + (top + 96) + " L" + (xl - 28) + " 960 Z";
  }

  var PITCH = 580; /* distance from one stem to the next */

  /* Each piece: path, x offset, bbox [x0,y0,x1,y1] in final coordinates, and the
     anchor it grows from / shrinks to. */
  var PIECES = {
    s1:    { d: stem(190 - PITCH, 96), tx: 0,       box: [-536, 96, -390, 960], anchor: [-455, 960] },
    s2:    { d: SHOULDER_FLAT,             tx: -PITCH,  box: [-452, 82, 190, 960],  anchor: [125, 960] },
    asc:   { d: stem(190, -210),           tx: 0,       box: [44, -210, 190, 960],  anchor: [125, 960] },
    s3:    { d: SHOULDER,                  tx: 0,       box: [128, 82, 886, 960],   anchor: [507, 521] },
    bowl:  { d: BOWL,                      tx: 0,       box: [150, 458, 676, 974],  anchor: [420, 740] }
  };
  var ORDER = ["bowl", "s1", "s2", "asc", "s3"];
  var LETTERS = { a: ["s3", "bowl"], m: ["s1", "s2", "s3"], h: ["asc", "s3"] };
  var SEQUENCE = ["a", "m", "h"];

  /* ---- helpers ------------------------------------------------------------ */
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeIn = function (t) { return t * t * t; };
  var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  function targetFor(letter, aspect) {
    var s = {}, x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    ORDER.forEach(function (k) { s[k] = LETTERS[letter].indexOf(k) > -1 ? 1 : 0; });
    LETTERS[letter].forEach(function (k) {
      var b = PIECES[k].box;
      x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
    });
    var bw = x1 - x0, bh = y1 - y0;
    var W = Math.max(bw * 1.22, bh * 1.22 * aspect);
    return { s: s, cam: [(x0 + x1) / 2, (y0 + y1) / 2, W] };
  }

  var NS = "http://www.w3.org/2000/svg";
  var styled = false;
  function injectStyle() {
    if (styled) return; styled = true;
    var css =
      ".amh{display:grid;gap:12px;justify-items:center;width:100%}" +
      ".amh-stage{display:block;width:100%;padding:0;margin:0;border:0;background:none;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;border-radius:12px}" +
      ".amh-stage:focus-visible,.amh-dot:focus-visible{outline:2px solid currentColor;outline-offset:4px}" +
      ".amh-stage svg{display:block;width:100%;height:100%;fill:currentColor;overflow:visible}" +
      ".amh-dots{display:flex;gap:6px;align-items:center;font:12px/1 var(--f-mono,'Fragment Mono',ui-monospace,Menlo,monospace);letter-spacing:.06em;text-transform:uppercase}" +
      ".amh-dot{font:inherit;letter-spacing:inherit;text-transform:inherit;color:inherit;background:none;border:0;border-bottom:1.5px solid transparent;padding:6px 8px;cursor:pointer;opacity:.45;transition:opacity .2s,border-color .2s}" +
      ".amh-dot:hover{opacity:.8}.amh-dot[aria-pressed=true]{opacity:1;border-bottom-color:currentColor}" +
      ".amh-hint{opacity:.45;margin-left:6px;pointer-events:none}";
    var el = document.createElement("style");
    el.textContent = css;
    document.head.appendChild(el);
  }

  var groups = {};

  function mount(host) {
    if (host.__amh) return host.__amh;
    injectStyle();

    var aspect = parseFloat(host.dataset.aspect) || 1.3;
    var showControls = host.dataset.controls !== "false";
    var group = host.dataset.group || null;
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var DURATION = reduce ? 0 : 1000;

    var idx = Math.max(0, SEQUENCE.indexOf(host.dataset.start || "a"));
    var cur = targetFor(SEQUENCE[idx], aspect);
    var from = null, to = null, t0 = 0, raf = 0;

    host.classList.add("amh");
    host.innerHTML = "";

    var stage = document.createElement("button");
    stage.type = "button";
    stage.className = "amh-stage";
    stage.style.aspectRatio = String(aspect);

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var nodes = {};
    ORDER.forEach(function (k) {
      var g = document.createElementNS(NS, "g");
      var p = document.createElementNS(NS, "path");
      p.setAttribute("d", PIECES[k].d);
      g.appendChild(p);
      svg.appendChild(g);
      nodes[k] = g;
    });
    stage.appendChild(svg);
    host.appendChild(stage);

    var dots = [];
    if (showControls) {
      var row = document.createElement("div");
      row.className = "amh-dots";
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Choose a letter");
      SEQUENCE.forEach(function (l, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "amh-dot"; b.textContent = l;
        b.setAttribute("aria-label", "Show " + l);
        b.addEventListener("click", function () { go(i, true); });
        row.appendChild(b); dots.push(b);
      });
      var hint = document.createElement("span");
      hint.className = "amh-hint"; hint.textContent = "click to change";
      row.appendChild(hint);
      host.appendChild(row);
    }

    function paint(state) {
      ORDER.forEach(function (k) {
        var v = state.s[k], pc = PIECES[k], g = nodes[k];
        if (v < 0.003) { g.setAttribute("visibility", "hidden"); return; }
        g.removeAttribute("visibility");
        var a = pc.anchor;
        g.setAttribute("transform",
          "translate(" + a[0] + " " + a[1] + ") scale(" + v.toFixed(4) + ") translate(" + (-a[0]) + " " + (-a[1]) + ") translate(" + pc.tx + " 0)");
      });
      var W = state.cam[2], H = W / aspect;
      svg.setAttribute("viewBox", [state.cam[0] - W / 2, state.cam[1] - H / 2, W, H].map(function (n) { return n.toFixed(2); }).join(" "));
    }

    function label() {
      var l = SEQUENCE[idx], n = SEQUENCE[(idx + 1) % SEQUENCE.length];
      stage.setAttribute("aria-label", "Andrea Moskovljevic Haddad monogram, showing " + l + ". Activate to show " + n + ".");
      dots.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === idx)); });
    }

    function frame(now) {
      var p = DURATION ? clamp((now - t0) / DURATION, 0, 1) : 1;
      var s = {};
      ORDER.forEach(function (k) {
        var a = from.s[k], b = to.s[k];
        if (a === b) { s[k] = b; return; }
        var q = b > a ? easeOut(clamp((p - 0.3) / 0.7, 0, 1)) : easeIn(clamp(p / 0.55, 0, 1));
        s[k] = a + (b - a) * q;
      });
      var e = easeInOut(p);
      cur = { s: s, cam: [0, 1, 2].map(function (i) { return from.cam[i] + (to.cam[i] - from.cam[i]) * e; }) };
      paint(cur);
      if (p < 1) raf = requestAnimationFrame(frame); else { raf = 0; cur = to; }
    }

    function go(i, fromGroup) {
      i = (i + SEQUENCE.length) % SEQUENCE.length;
      idx = i;
      label();
      from = cur; to = targetFor(SEQUENCE[i], aspect);
      t0 = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
      if (group && fromGroup !== "sync") {
        (groups[group] || []).forEach(function (o) { if (o !== api) o.go(i, "sync"); });
      }
    }

    stage.addEventListener("click", function () { go(idx + 1, true); });

    var api = { go: go, host: host };
    if (group) (groups[group] = groups[group] || []).push(api);
    host.__amh = api;
    paint(cur); label();
    return api;
  }

  function mountAll() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-andrea-morph]"), mount);
  }
  window.AndreaMorph = { mount: mount, mountAll: mountAll };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountAll); else mountAll();
})();
