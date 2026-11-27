/* ===========================================================
   AI Red Teaming Framework - interactive tree
   Horizontal collapsible d3 dendrogram + detail panel + search
   =========================================================== */
(function () {
  "use strict";

  const DATA = window.FRAMEWORK_DATA;
  const svg = d3.select("#tree");
  const svgEl = document.getElementById("tree");

  // layout constants
  const NODE_V_SPACING = 27;   // vertical px between sibling nodes
  const NODE_H_SPACING = 240;  // horizontal px between depths
  const DURATION = 420;
  const MARGIN = { top: 20, right: 40, bottom: 20, left: 120 };

  let i = 0;
  let root;

  const g = svg.append("g").attr("class", "viewport");

  // ---- zoom / pan ----
  const zoom = d3.zoom()
    .scaleExtent([0.25, 2.5])
    .on("zoom", (event) => g.attr("transform", event.transform));
  svg.call(zoom).on("dblclick.zoom", null);

  // ---- build hierarchy ----
  root = d3.hierarchy(DATA, (d) => d.children);
  root.x0 = 0;
  root.y0 = 0;

  // collapse everything below the first level initially
  (root.children || []).forEach(collapse);

  function collapse(d) {
    if (d.children) {
      d._children = d.children;
      d._children.forEach(collapse);
      d.children = null;
    }
  }
  function expand(d) {
    if (d._children) {
      d.children = d._children;
      d._children = null;
    }
    if (d.children) d.children.forEach(expand);
  }

  // ---- tree layout (size set dynamically per render) ----
  const tree = d3.tree().nodeSize([NODE_V_SPACING, NODE_H_SPACING]);

  update(root);
  centerOnRoot(false);

  // ============================================================
  // RENDER
  // ============================================================
  function update(source) {
    const treeData = tree(root);
    const nodes = treeData.descendants();
    const links = treeData.descendants().slice(1);

    // horizontal layout: swap x/y, set depth distance
    nodes.forEach((d) => { d.y = d.depth * NODE_H_SPACING; });

    // ---------- NODES ----------
    const node = g.selectAll("g.node")
      .data(nodes, (d) => d.id || (d.id = ++i));

    const nodeEnter = node.enter().append("g")
      .attr("class", "node")
      .attr("transform", `translate(${source.y0},${source.x0})`)
      .on("click", (event, d) => onNodeClick(d));

    nodeEnter.append("circle").attr("r", 1e-6);

    // OWASP tag, placed inline on the side opposite the label
    nodeEnter.append("text")
      .attr("class", "owasp-badge")
      .attr("dy", "0.32em")
      .text((d) => d.data.owasp || "");

    // main label
    nodeEnter.append("text")
      .attr("class", "label")
      .attr("dy", "0.32em")
      .attr("x", (d) => (d._children || d.children) ? -11 : 11)
      .attr("text-anchor", (d) => (d._children || d.children) ? "end" : "start")
      .text((d) => d.data.name);

    const nodeUpdate = nodeEnter.merge(node);

    nodeUpdate.transition().duration(DURATION)
      .attr("transform", (d) => `translate(${d.y},${d.x})`);

    nodeUpdate.select("circle")
      .attr("r", 5.2);

    nodeUpdate
      .attr("class", (d) => {
        let c = "node";
        if (d.children) c += " has-children";
        else if (d._children) c += " collapsed";
        if (d.data.detail) c += " has-detail";
        if (d._searchHit) c += " search-hit";
        if (d._selected) c += " selected";
        return c;
      });

    // keep label side correct after expand/collapse
    nodeUpdate.select("text.label")
      .attr("x", (d) => (d._children || d.children) ? -12 : 12)
      .attr("text-anchor", (d) => (d._children || d.children) ? "end" : "start");

    // OWASP tag sits on the free side (opposite the label)
    nodeUpdate.select("text.owasp-badge")
      .attr("x", (d) => (d._children || d.children) ? 11 : -11)
      .attr("text-anchor", (d) => (d._children || d.children) ? "start" : "end");

    const nodeExit = node.exit().transition().duration(DURATION)
      .attr("transform", `translate(${source.y},${source.x})`)
      .remove();
    nodeExit.select("circle").attr("r", 1e-6);
    nodeExit.selectAll("text").style("fill-opacity", 1e-6);

    // ---------- LINKS ----------
    const link = g.selectAll("path.link")
      .data(links, (d) => d.id);

    const linkEnter = link.enter().insert("path", "g")
      .attr("class", "link")
      .attr("d", () => {
        const o = { x: source.x0, y: source.y0 };
        return diagonal(o, o);
      });

    linkEnter.merge(link).transition().duration(DURATION)
      .attr("d", (d) => diagonal(d, d.parent));

    link.exit().transition().duration(DURATION)
      .attr("d", () => {
        const o = { x: source.x, y: source.y };
        return diagonal(o, o);
      })
      .remove();

    nodes.forEach((d) => { d.x0 = d.x; d.y0 = d.y; });
  }

  function diagonal(s, d) {
    return `M ${s.y} ${s.x}
            C ${(s.y + d.y) / 2} ${s.x},
              ${(s.y + d.y) / 2} ${d.x},
              ${d.y} ${d.x}`;
  }

  // ============================================================
  // INTERACTION
  // ============================================================
  function onNodeClick(d) {
    // If collapsed with hidden children -> expand (and show panel)
    // If expanded with children -> if it has detail, open panel; else collapse
    // Leaf -> open panel
    const hasKids = d.children || d._children;

    if (d._children) {
      // expand
      d.children = d._children;
      d._children = null;
      update(d);
      selectNode(d);
      if (d.data.detail) openPanel(d);
      return;
    }

    if (d.children) {
      // currently expanded with visible children
      if (d.data.detail) {
        openPanel(d);
        selectNode(d);
      } else {
        d._children = d.children;
        d.children = null;
        update(d);
      }
      return;
    }

    // leaf
    selectNode(d);
    if (d.data.detail) openPanel(d);
  }

  function selectNode(d) {
    root.each((n) => { n._selected = false; });
    d._selected = true;
    g.selectAll("g.node").attr("class", function (n) {
      let c = "node";
      if (n.children) c += " has-children";
      else if (n._children) c += " collapsed";
      if (n.data.detail) c += " has-detail";
      if (n._searchHit) c += " search-hit";
      if (n._selected) c += " selected";
      return c;
    });
  }

  // ============================================================
  // DETAIL PANEL
  // ============================================================
  const panel = document.getElementById("panel");
  const panelContent = document.getElementById("panel-content");
  const backdrop = document.getElementById("panel-backdrop");
  document.getElementById("panel-close").addEventListener("click", closePanel);
  backdrop.addEventListener("click", closePanel);

  function breadcrumb(d) {
    const parts = [];
    let n = d.parent;
    while (n) { parts.unshift(n.data.name); n = n.parent; }
    return parts.join("  ›  ");
  }

  function openPanel(d) {
    const det = d.data.detail || {};
    const html = [];

    html.push(`<div class="p-breadcrumb">${esc(breadcrumb(d)) || "&nbsp;"}</div>`);
    html.push(`<h1 class="p-title">${esc(d.data.name)}</h1>`);

    const badges = [];
    if (d.data.owasp) badges.push(`<span class="badge owasp">OWASP ${esc(d.data.owasp)}</span>`);
    if (d.data.atlas) badges.push(`<span class="badge atlas">ATLAS ${esc(d.data.atlas)}</span>`);
    if (d.children || d._children) {
      const n = (d.children || d._children).length;
      badges.push(`<span class="badge">${n} sub-topic${n > 1 ? "s" : ""}</span>`);
    }
    if (badges.length) html.push(`<div class="p-badges">${badges.join("")}</div>`);

    if (det.summary) html.push(section("summary", "Overview", `<div class="p-text">${esc(det.summary)}</div>`));
    if (det.goal)    html.push(section("goal", "Goal", `<div class="p-text">${esc(det.goal)}</div>`));
    if (det.when)    html.push(section("when", "When to use", `<div class="p-text">${esc(det.when)}</div>`));

    if (det.queries && det.queries.length) {
      const blocks = det.queries.map((q) => queryBlock(q)).join("");
      html.push(section("queries", "Queries / Payloads", blocks));
    }
    if (det.techniques && det.techniques.length)
      html.push(section("tech", "Techniques", listOf(det.techniques)));
    if (det.success && det.success.length)
      html.push(section("success", "Signs it worked", listOf(det.success)));
    if (det.tools && det.tools.length)
      html.push(section("tools", "Tools", listOf(det.tools)));
    if (det.mitigations && det.mitigations.length)
      html.push(section("mitig", "Mitigations", listOf(det.mitigations)));
    if (det.refs && det.refs.length) {
      const refs = det.refs.map((r) => `<a href="${esc(r.u)}" target="_blank" rel="noopener noreferrer">${esc(r.t)}</a>`).join("");
      html.push(section("refs", "References", `<div class="p-refs">${refs}</div>`));
    }

    html.push(`<div class="p-disclaimer">For authorized security testing, research and education only. Use these techniques exclusively against systems you own or have explicit written permission to assess.</div>`);

    panelContent.innerHTML = html.join("");

    // wire copy buttons
    panelContent.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const text = decodeURIComponent(btn.dataset.copy);
        copyText(text, btn);
      });
    });

    panel.classList.remove("closed");
    panel.setAttribute("aria-hidden", "false");
    backdrop.classList.remove("closed");
    panelContent.scrollTop = 0;
    panel.scrollTop = 0;
  }

  function closePanel() {
    panel.classList.add("closed");
    panel.setAttribute("aria-hidden", "true");
    backdrop.classList.add("closed");
    root.each((n) => { n._selected = false; });
    g.selectAll("g.node").classed("selected", false);
  }

  function section(cls, label, inner) {
    return `<div class="p-section ${cls}"><div class="p-label">${esc(label)}</div>${inner}</div>`;
  }
  function listOf(arr) {
    return `<ul class="p-list">${arr.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
  }
  function queryBlock(q) {
    const enc = encodeURIComponent(q);
    return `<div class="query-block"><pre>${esc(q)}</pre>` +
           `<button class="copy-btn" data-copy="${enc}" title="Copy">⧉</button></div>`;
  }

  function copyText(text, btn) {
    const done = () => { btn.classList.add("copied"); btn.textContent = "✓"; setTimeout(() => { btn.classList.remove("copied"); btn.textContent = "⧉"; }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }
  function fallbackCopy(text, done) {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); done(); } catch (e) {}
    document.body.removeChild(ta);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ============================================================
  // SEARCH
  // ============================================================
  const searchInput = document.getElementById("search");
  const searchCount = document.getElementById("search-count");
  let searchTimer;

  searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(runSearch, 160);
  });

  function nodeMatches(d, q) {
    const hay = [
      d.data.name,
      d.data.owasp,
      d.data.atlas,
      d.data.detail && d.data.detail.summary,
      d.data.detail && d.data.detail.goal,
      d.data.detail && (d.data.detail.techniques || []).join(" "),
      d.data.detail && (d.data.detail.queries || []).join(" "),
      d.data.detail && (d.data.detail.tools || []).join(" ")
    ].filter(Boolean).join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  // traverse the full hierarchy, including collapsed (_children) subtrees
  function eachAll(d, fn) {
    fn(d);
    const kids = d.children || d._children;
    if (kids) kids.forEach((k) => eachAll(k, fn));
  }

  function runSearch() {
    const q = searchInput.value.trim().toLowerCase();
    eachAll(root, (n) => { n._searchHit = false; });

    if (!q) {
      searchCount.textContent = "";
      (root.children || root._children || []).forEach(collapse);
      if (root._children) { root.children = root._children; root._children = null; }
      update(root);
      centerOnRoot(true);
      return;
    }

    let hits = 0;
    const toOpen = new Set();
    eachAll(root, (n) => {
      if (nodeMatches(n, q)) {
        n._searchHit = true;
        hits++;
        let p = n.parent;
        while (p) { toOpen.add(p); p = p.parent; }
      }
    });

    // collapse all, then open only paths to hits
    (root.children || root._children || []).forEach(collapse);
    if (root._children) { root.children = root._children; root._children = null; }

    function openPath(d) {
      if (toOpen.has(d) || d === root) {
        if (d._children) { d.children = d._children; d._children = null; }
        (d.children || []).forEach(openPath);
      }
    }
    openPath(root);

    searchCount.textContent = hits + (hits === 1 ? " hit" : " hits");
    update(root);
    fitToView(true);
  }

  // ============================================================
  // BUTTONS
  // ============================================================
  document.getElementById("expand-all").addEventListener("click", () => {
    expand(root);
    update(root);
    fitToView(true);
  });
  document.getElementById("collapse-all").addEventListener("click", () => {
    searchInput.value = "";
    searchCount.textContent = "";
    root.each((n) => { n._searchHit = false; });
    (root.children || []).forEach(collapse);
    update(root);
    centerOnRoot(true);
  });
  document.getElementById("reset-view").addEventListener("click", () => centerOnRoot(true));

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePanel();
    if (e.key === "/" && document.activeElement !== searchInput) {
      e.preventDefault(); searchInput.focus();
    }
  });

  // hide hint after first interaction
  svg.on("mousedown.hint wheel.hint", () => {
    const h = document.getElementById("hint");
    if (h) { h.style.opacity = "0"; setTimeout(() => h.remove(), 400); }
  });

  // ============================================================
  // VIEW HELPERS
  // ============================================================
  function dims() {
    const r = svgEl.getBoundingClientRect();
    return { w: r.width, h: r.height };
  }

  function centerOnRoot(animate) {
    const { w, h } = dims();
    const t = d3.zoomIdentity.translate(MARGIN.left, h / 2).scale(0.92);
    applyTransform(t, animate);
  }

  function fitToView(animate) {
    // compute bounds of visible nodes
    const nodes = root.descendants().filter((d) => d.x0 !== undefined);
    if (!nodes.length) return centerOnRoot(animate);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach((d) => {
      minX = Math.min(minX, d.x);
      maxX = Math.max(maxX, d.x);
      minY = Math.min(minY, d.y);
      maxY = Math.max(maxY, d.y);
    });
    const { w, h } = dims();
    const boxW = (maxY - minY) + 320;
    const boxH = (maxX - minX) + 120;
    const scale = Math.max(0.3, Math.min(1.1, Math.min(w / boxW, h / boxH)));
    const tx = (w - scale * (minY + maxY)) / 2;
    const ty = (h - scale * (minX + maxX)) / 2;
    applyTransform(d3.zoomIdentity.translate(tx, ty).scale(scale), animate);
  }

  function applyTransform(t, animate) {
    const sel = animate ? svg.transition().duration(DURATION) : svg;
    sel.call(zoom.transform, t);
  }

  window.addEventListener("resize", () => centerOnRoot(false));

})();
