// ─── Sandboxed iframe communication bridge ─────────────────────────────────
//
// Interactive "polaris-viz" content is user-authored HTML that we render in
// an iframe with `sandbox="allow-scripts"` ONLY (no `allow-same-origin`).
// Without `allow-same-origin`, srcdoc content gets a unique opaque origin,
// so it cannot read/write parent cookies, localStorage, or the parent DOM —
// even though it can still run its own scripts. This is the correct sandbox
// posture for untrusted-ish embedded content.
//
// Because the parent can no longer reach into `iframe.contentWindow.document`
// (that would be a cross-origin access), all communication happens over
// `postMessage`. This script is injected into every polaris-viz srcdoc so the
// iframe can report its size/headings and answer coordinate queries without
// ever needing same-origin access back out to the host page.
//
// Pulled out of MateriRenderer.tsx into its own module: this is a pure
// string generator with no React/DOM dependency of its own (the DOM APIs
// referenced inside the template string run *inside the sandboxed iframe*,
// not in this module), so it doesn't need to live inside a 2000+ line
// component file and can be unit tested in isolation.
export function buildViewerBridgeScript(role: "main" | "block"): string {
  return `
<script>
(function () {
  function getSelector(el) {
    if (!el || el === document.body) return "body";
    var path = [];
    var current = el;
    while (current && current !== document.body) {
      var index = 1;
      var sibling = current.previousElementSibling;
      while (sibling) { index++; sibling = sibling.previousElementSibling; }
      path.unshift(current.tagName.toLowerCase() + ":nth-child(" + index + ")");
      current = current.parentElement;
    }
    return "body > " + path.join(" > ");
  }

  function isSelfDark() {
    try {
      if (!document.body) return false;
      var bg = window.getComputedStyle(document.body).backgroundColor;
      var m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\)/);
      if (m) {
        var r = parseInt(m[1], 10), g = parseInt(m[2], 10), b = parseInt(m[3], 10);
        var a = m[4] !== undefined ? parseFloat(m[4]) : 1;
        if (a < 0.1) return false;
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5;
      }
    } catch (e) {}
    return false;
  }

  function applyDarkMode(enabled) {
    var styleEl = document.getElementById("polaris-darkmode-style");
    if (enabled && !isSelfDark()) {
      if (!styleEl) {
        styleEl = document.createElement("style");
        styleEl.id = "polaris-darkmode-style";
        styleEl.textContent = "html { filter: invert(1) hue-rotate(180deg) contrast(0.85) !important; background-color: #fff !important; } img, video, canvas { filter: invert(1) hue-rotate(180deg) !important; }";
        document.head.appendChild(styleEl);
      }
    } else if (styleEl) {
      styleEl.remove();
    }
  }

  function sendState() {
    var heads = Array.prototype.slice.call(document.querySelectorAll("h2, h3")).map(function (h) {
      if (!h.id) h.id = "heading-" + Math.random().toString(36).substring(2, 9);
      return { id: h.id, text: h.textContent || "", level: h.tagName.toLowerCase() === "h2" ? 2 : 3 };
    });
    try {
      window.parent.postMessage({
        source: "polaris-viz",
        role: "${role}",
        type: "state",
        height: document.documentElement.scrollHeight,
        headings: heads,
      }, "*");
    } catch (e) {}
  }

  window.addEventListener("load", sendState);
  document.addEventListener("DOMContentLoaded", sendState);
  try {
    new ResizeObserver(sendState).observe(document.documentElement);
    new MutationObserver(sendState).observe(document.body || document.documentElement, {
      attributes: true, childList: true, subtree: true,
    });
  } catch (e) {}
  setTimeout(sendState, 50);

  window.addEventListener("message", function (evt) {
    var msg = evt.data;
    if (!msg || msg.source !== "polaris-host") return;

    if (msg.type === "darkmode") {
      applyDarkMode(!!msg.enabled);
    } else if (msg.type === "requestState") {
      sendState();
    } else if (msg.type === "flashHighlight") {
      var target = document.getElementById(msg.id);
      if (target) {
        var originalBg = target.style.backgroundColor;
        target.style.backgroundColor = "#fff3cd";
        target.style.transition = "background-color 0.3s";
        setTimeout(function () {
          target.style.backgroundColor = originalBg;
        }, 2000);
      }
    } else if (msg.type === "elementFromPoint") {
      var el = document.elementFromPoint(msg.x, msg.y);
      var result = null;
      if (el && el.tagName && el.tagName.toLowerCase() !== "html") {
        var rect = el.getBoundingClientRect();
        result = {
          selector: getSelector(el),
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        };
      }
      try {
        window.parent.postMessage({
          source: "polaris-viz", role: "${role}", type: "elementFromPointResult",
          requestId: msg.requestId, result: result,
        }, "*");
      } catch (e) {}
    } else if (msg.type === "querySelectorRect") {
      var target = null;
      try { target = document.querySelector(msg.selector); } catch (e) {}
      var rectOut = null;
      if (target) {
        var r = target.getBoundingClientRect();
        rectOut = { left: r.left, top: r.top, width: r.width, height: r.height };
      }
      try {
        window.parent.postMessage({
          source: "polaris-viz", role: "${role}", type: "querySelectorRectResult",
          requestId: msg.requestId, selector: msg.selector, rect: rectOut,
        }, "*");
      } catch (e) {}
    }
  });
})();
</script>`;
}
