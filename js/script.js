// Grow each embedded project to its full height so the portfolio scrolls as
// one page (no scrollbar inside the frame). This needs the pages to be served
// from the same site (GitHub Pages, a local server). If the browser blocks it,
// e.g. opening index.html straight from disk, the frame keeps its CSS height
// and scrolls inside instead.
const MAX_HEIGHT = 8000; // guard against pages that size themselves to the frame

function fit(frame) {
  try {
    const doc = frame.contentDocument;
    if (!doc || !doc.body) return;
    const h = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
    if (h > 0) frame.style.height = Math.min(h, MAX_HEIGHT) + "px";
  } catch (e) {
    /* cross-origin: keep the CSS fallback height */
  }
}

document.querySelectorAll(".frame iframe").forEach((frame) => {
  frame.addEventListener("load", () => {
    fit(frame);
    try {
      // Charts render after the data loads, so keep watching for size changes.
      const doc = frame.contentDocument;
      new ResizeObserver(() => fit(frame)).observe(doc.body);
    } catch (e) {}
  });
});
