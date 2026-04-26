// Node primitives. Color-coded by node type per NODE_LEGEND.

const COLOR_BY_TYPE = {
  task:         "#3b82f6",
  email:        "#ef4444",
  sms:          "#0ea5e9",
  automation:   "#10b981",
  decision:     "#f59e0b",
  stagechange:  "#6b7280",
  meeting:      "#8b5cf6",
  hold:         "#f97316",
  startprocess: "#ec4899",
  end:          "#1f2937"
};

const ICONS = {
  task: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2.5" y="2.5" width="11" height="11" rx="1" />
      <path d="M5 6h6M5 9h6M5 12h4" />
    </svg>
  ),
  email: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="1.5" y="3.5" width="13" height="9" rx="1" />
      <path d="M2 4.5l6 4.5 6-4.5" />
    </svg>
  ),
  sms: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 3.5h11v7h-5l-3 2.5V10.5h-3z" />
    </svg>
  ),
  automation: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="2.5" />
      <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.5 1.5M11.5 11.5L13 13M3 13l1.5-1.5M11.5 4.5L13 3" />
    </svg>
  ),
  meeting: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="6" cy="6.5" r="2"/><circle cx="11" cy="7" r="1.5"/>
      <path d="M2 13c0-2 2-3.5 4-3.5s4 1.5 4 3.5M9.5 13c0-1.5 1.5-2.5 3-2.5"/>
    </svg>
  ),
  hold: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.5 1.5" />
    </svg>
  ),
  startprocess: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor">
      <path d="M8 0L10 6h6l-5 4 2 6L8 12l-5 4 2-6L0 6h6z" />
    </svg>
  ),
  stagechange: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2 8h12M10 4l4 4-4 4"/>
    </svg>
  ),
  end: (
    <svg viewBox="0 0 16 16" width="10" height="10" fill="currentColor">
      <rect x="3" y="3" width="10" height="10" rx="1" />
    </svg>
  )
};

// ─── Generic Card Node (task / email / sms / automation / meeting) ──────────
function CardNode({ node, kind }) {
  const color = COLOR_BY_TYPE[kind] || "#64748b";
  return (
    <div
      className={`node node--${kind}${node.urgent ? " node--urgent" : ""}`}
      data-node-id={node.id}
      data-node-kind={kind}
      style={{ "--accent": color }}
    >
      <span className="node__accent" />
      <div className="node__head">
        <span className="node__icon" style={{ color }}>{ICONS[kind] || ICONS.task}</span>
        <span className="node__title">{node.title}</span>
      </div>
      {node.body ? <div className="node__text">{node.body}</div> : null}
    </div>
  );
}

// ─── Pill Nodes (startprocess / end) ───────────────────────────────────────
function PillNode({ node, kind }) {
  const color = COLOR_BY_TYPE[kind] || "#64748b";
  const palette = node.color === "good"
    ? { bg: "#fee2d4", border: "#f97316", fg: "#7c2d12" }
    : node.color === "bad"
    ? { bg: "#fde2e2", border: "#dc2626", fg: "#7f1d1d" }
    : { bg: "#fce7f3", border: color, fg: "#831843" };
  return (
    <div
      className="trigger-node"
      data-node-id={node.id}
      data-node-kind={kind}
      style={{ background: palette.bg, borderColor: palette.border, color: palette.fg }}
    >
      <span className="trigger-node__icon">{ICONS[kind]}</span>
      <span className="trigger-node__label">{node.label}</span>
    </div>
  );
}

// ─── Stage Change — slim long bar ──────────────────────────────────────────
function StageChangeNode({ node }) {
  return (
    <div className="stagechange" data-node-id={node.id} data-node-kind="stagechange">
      <span className="stagechange__dot" />
      <span className="stagechange__label">{node.label}</span>
    </div>
  );
}

// ─── Hold / Wait — small chip ──────────────────────────────────────────────
function HoldNode({ node }) {
  return (
    <div className="hold" data-node-id={node.id} data-node-kind="hold">
      <span className="hold__icon">{ICONS.hold}</span>
      <span className="hold__label">{node.label}</span>
    </div>
  );
}

// ─── Decision — true diamond shape, stretches to column width ──────────────
function DecisionNode({ node }) {
  return (
    <div className="decision" data-node-id={node.id} data-node-kind="decision">
      <svg className="decision__shape" viewBox="0 0 200 110" preserveAspectRatio="none">
        <polygon points="100,4 196,55 100,106 4,55"
                 fill="#fffbeb" stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round"
                 vectorEffect="non-scaling-stroke"/>
      </svg>
      <span className="decision__text">{node.label}</span>
      <div className="decision__labels">
        <span className="decision__yes">YES</span>
        <span className="decision__no">NO</span>
      </div>
    </div>
  );
}

// ─── Dispatcher ────────────────────────────────────────────────────────────
function NodeRenderer({ node }) {
  const t = node.type;
  // Aliases for backwards compat
  if (t === "trigger") return <PillNode node={node} kind="startprocess" />;
  if (t === "logic") return <CardNode node={node} kind="automation" />;
  if (t === "after") return <HoldNode node={node} />;
  if (t === "condition") return <DecisionNode node={node} />;

  switch (t) {
    case "startprocess": return <PillNode node={node} kind="startprocess" />;
    case "end":          return <PillNode node={node} kind="end" />;
    case "stagechange":  return <StageChangeNode node={node} />;
    case "hold":         return <HoldNode node={node} />;
    case "decision":     return <DecisionNode node={node} />;
    case "task":
    case "email":
    case "sms":
    case "automation":
    case "meeting":
      return <CardNode node={node} kind={t} />;
    default: return null;
  }
}

Object.assign(window, {
  NodeRenderer, CardNode, PillNode, StageChangeNode, HoldNode, DecisionNode,
  COLOR_BY_TYPE
});
