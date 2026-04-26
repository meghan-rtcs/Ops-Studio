// Stage column + branching layout. Connectors are drawn AFTER mount via a
// useLayoutEffect that measures DOM positions and emits SVG paths within each
// stage's bounding box (so lines never cross stages).

const { useState: useLayoutState, useLayoutEffect, useRef: useLayoutRef, useEffect: useLayoutEffect2 } = React;

function Branch({ branches }) {
  return (
    <div className="branch" data-branches={branches.length}>
      {branches.map((col, i) => (
        <div className="branch__col" key={i} data-branch-index={i}>
          {col.map((n) => (
            <div className="flow__item" key={n.id}>
              <NodeRenderer node={n} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function StageColumn({ stage }) {
  return (
    <section
      className="stage"
      data-stage-id={stage.id}
    >
      <header className="stage__header">
        <div className="stage__name">{stage.name}</div>
        {stage.sub ? <div className="stage__sub">{stage.sub}</div> : null}
      </header>
      <div className="stage__body">
        <div className="flow">
          {stage.nodes.map((n) => (
            <div className="flow__item" key={n.id}>
              {n.type === "branch" ? <Branch branches={n.branches} /> : <NodeRenderer node={n} />}
            </div>
          ))}
        </div>
        <svg className="stage__connectors" data-stage-svg={stage.id} />
      </div>
    </section>
  );
}

function drawConnectors(stageEl, svgEl) {
  if (!stageEl || !svgEl) return;
  const body = stageEl.querySelector(".stage__body");
  if (!body) return;
  const rect = body.getBoundingClientRect();
  svgEl.setAttribute("viewBox", `0 0 ${rect.width} ${rect.height}`);
  svgEl.setAttribute("width", rect.width);
  svgEl.setAttribute("height", rect.height);
  svgEl.innerHTML = "";

  const flow = body.querySelector(":scope > .flow");
  if (!flow) return;

  const items = Array.from(flow.children).filter((el) => el.classList.contains("flow__item"));

  const localBox = (el) => {
    const r = el.getBoundingClientRect();
    return {
      cx: r.left + r.width / 2 - rect.left,
      cy: r.top + r.height / 2 - rect.top,
      top: r.top - rect.top,
      bottom: r.bottom - rect.top,
      left: r.left - rect.left,
      right: r.right - rect.left,
      width: r.width,
      height: r.height
    };
  };

  // Get diamond-corner anchor points (in body-local coords) for a flow__item containing a .decision
  const diamondAnchors = (item) => {
    const shape = item.querySelector(".decision__shape");
    if (!shape) return null;
    const sr = shape.getBoundingClientRect();
    return {
      top:    { x: sr.left + sr.width / 2 - rect.left, y: sr.top - rect.top },
      bottom: { x: sr.left + sr.width / 2 - rect.left, y: sr.bottom - rect.top },
      left:   { x: sr.left - rect.left,                y: sr.top + sr.height / 2 - rect.top },
      right:  { x: sr.right - rect.left,               y: sr.top + sr.height / 2 - rect.top }
    };
  };

  const ns = "http://www.w3.org/2000/svg";

  // Arrow marker
  const defs = document.createElementNS(ns, "defs");
  defs.innerHTML =
    '<marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L8 5 L0 10 z" fill="#94a3b8"/></marker>';
  svgEl.appendChild(defs);

  const drawPath = (x1, y1, x2, y2, opts = {}) => {
    let d;
    if (opts.straight) {
      d = `M ${x1} ${y1} L ${x2} ${y2}`;
    } else if (Math.abs(x1 - x2) < 0.5) {
      d = `M ${x1} ${y1} L ${x2} ${y2}`;
    } else {
      const midY = opts.midY != null ? opts.midY : (y1 + y2) / 2;
      d = `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
    }
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", d);
    path.setAttribute("stroke", "#94a3b8");
    path.setAttribute("stroke-width", "1.25");
    path.setAttribute("fill", "none");
    if (opts.arrow !== false) path.setAttribute("marker-end", "url(#arr)");
    svgEl.appendChild(path);
    return path;
  };

  for (let i = 0; i < items.length - 1; i++) {
    const a = items[i];
    const b = items[i + 1];
    // In edit mode, nodes are wrapped in .editable-node, so use descendant
    // queries (but limit to the FIRST branch/decision under each flow__item
    // to avoid matching nested branches).
    const aBranch = a.querySelector(".branch");
    const bBranch = b.querySelector(".branch");
    const aDiamond = diamondAnchors(a);

    const aBox = localBox(a);
    const bBox = localBox(b);

    if (bBranch) {
      const cols = Array.from(bBranch.children);

      // Stretch the preceding diamond so its left/right corners align with
      // the centers of the two branch columns — gives perfectly vertical lines.
      if (aDiamond && cols.length === 2) {
        const firstA = cols[0].querySelector(".flow__item");
        const firstB = cols[1].querySelector(".flow__item");
        if (firstA && firstB) {
          const fa = localBox(firstA);
          const fb2 = localBox(firstB);
          const decision = a.querySelector(".decision");
          if (decision) {
            const targetWidth = fb2.cx - fa.cx;
            decision.style.width = `${targetWidth}px`;
            // Re-measure diamond corners after width change
            const shape = a.querySelector(".decision__shape");
            const sr = shape.getBoundingClientRect();
            aDiamond.left   = { x: sr.left  - rect.left, y: sr.top + sr.height/2 - rect.top };
            aDiamond.right  = { x: sr.right - rect.left, y: sr.top + sr.height/2 - rect.top };
            aDiamond.top    = { x: sr.left + sr.width/2 - rect.left, y: sr.top - rect.top };
            aDiamond.bottom = { x: sr.left + sr.width/2 - rect.left, y: sr.bottom - rect.top };
          }
        }
      }

      cols.forEach((col, ci) => {
        const first = col.querySelector(".flow__item");
        if (!first) return;
        const fb = localBox(first);
        if (aDiamond && cols.length === 2) {
          const anchor = ci === 0 ? aDiamond.left : aDiamond.right;
          drawPath(anchor.x, anchor.y, fb.cx, fb.top, { arrow: true });
        } else if (aDiamond && cols.length === 3) {
          const anchor = ci === 0 ? aDiamond.left : ci === 1 ? aDiamond.bottom : aDiamond.right;
          drawPath(anchor.x, anchor.y, fb.cx, fb.top, { arrow: true });
        } else {
          drawPath(aBox.cx, aBox.bottom, fb.cx, fb.top, { arrow: true });
        }
      });
    } else if (aBranch) {
      // Branch -> single next: skip merging
    } else if (aDiamond) {
      drawPath(aDiamond.bottom.x, aDiamond.bottom.y, bBox.cx, bBox.top, { arrow: true });
    } else {
      drawPath(aBox.cx, aBox.bottom, bBox.cx, bBox.top, { arrow: true });
    }
  }

  // Within each branch column, connect items top-to-bottom
  // Only consider branches that are direct descendants of THIS flow (not
  // branches nested inside other branch columns at deeper levels).
  const topBranches = items.map((it) => it.querySelector(".branch")).filter(Boolean);
  topBranches.forEach((br) => br.querySelectorAll(":scope > .branch__col").forEach((col) => {
    const colItems = Array.from(col.children).filter((el) => el.classList.contains("flow__item"));
    for (let i = 0; i < colItems.length - 1; i++) {
      const a = localBox(colItems[i]);
      const b = localBox(colItems[i + 1]);
      drawPath(a.cx, a.bottom, b.cx, b.top, { arrow: true });
    }
  }));
}

function useConnectors(rootRef, deps) {
  useLayoutEffect(() => {
    if (!rootRef.current) return;
    const draw = () => {
      const stages = rootRef.current.querySelectorAll(".stage");
      stages.forEach((s) => {
        const svg = s.querySelector("[data-stage-svg]");
        drawConnectors(s, svg);
      });
    };
    draw();
    const ro = new ResizeObserver(() => draw());
    rootRef.current.querySelectorAll(".stage__body").forEach((el) => ro.observe(el));
    window.addEventListener("resize", draw);
    const t = setTimeout(draw, 200);
    const t2 = setTimeout(draw, 600);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", draw);
      clearTimeout(t); clearTimeout(t2);
    };
  }, deps);
}

Object.assign(window, { StageColumn, useConnectors, Branch });
