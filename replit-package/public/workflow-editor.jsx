// Editor layer: palette, drag/drop, inline edit, hover actions, +Stage.
const { useState: useEdState, useEffect: useEdEffect, useRef: useEdRef } = React;

// ─── DnD state ─────────────────────────────────────────────────────────────
const DragState = {
  source: null, // { type: "palette"|"node", payload }
  set(s) { this.source = s; },
  clear() { this.source = null; }
};
window.DragState = DragState;

// ─── Palette ───────────────────────────────────────────────────────────────
const PALETTE_TYPES = [
  ...NODE_LEGEND,
  { type: "custom", label: "CUSTOM", color: "#6366f1" }
];

function NodePalette() {
  const onDragStart = (e, type) => {
    DragState.set({ type: "palette", payload: { nodeType: type } });
    e.dataTransfer.effectAllowed = "copy";
    e.dataTransfer.setData("text/plain", type);
  };
  return (
    <div className="palette">
      <div className="palette__title">DRAG TO ADD</div>
      <div className="palette__list">
        {PALETTE_TYPES.map((p) => (
          <div
            key={p.type}
            className="palette__item"
            draggable
            onDragStart={(e) => onDragStart(e, p.type)}
            style={{ borderColor: p.color, color: p.color }}
          >
            <span className="legend__dot" style={{ background: p.color }} />
            {p.label}
          </div>
        ))}
      </div>
      <div className="palette__hint">
        Drag onto a stage. Double-click any node to edit. Hover for ✕ delete.
      </div>
    </div>
  );
}

// ─── Editable text (contentEditable) ───────────────────────────────────────
function Editable({ value, onChange, className, placeholder, multiline }) {
  const ref = useEdRef(null);
  useEdEffect(() => {
    if (ref.current && ref.current.textContent !== (value || "")) {
      ref.current.textContent = value || "";
    }
  }, [value]);
  return (
    <span
      ref={ref}
      className={`editable ${className || ""}`}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      onBlur={(e) => onChange(e.currentTarget.textContent)}
      onKeyDown={(e) => {
        if (!multiline && e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
        if (e.key === "Escape") e.currentTarget.blur();
      }}
      onClick={(e) => e.stopPropagation()}
      onDragStart={(e) => e.preventDefault()}
    />
  );
}

// ─── Editable wrapper around a node ────────────────────────────────────────
function EditableNode({ node, stageId, children }) {
  const [editing, setEditing] = useEdState(false);
  const onDoubleClick = (e) => {
    if (node.type === "branch") return;
    e.stopPropagation();
    setEditing(true);
  };
  const onDelete = (e) => {
    e.stopPropagation();
    WorkflowStore.deleteNode(stageId, node.id);
  };
  const onSplit = (e) => {
    e.stopPropagation();
    WorkflowStore.splitIntoBranches(stageId, node.id, 2);
  };
  const onDragStart = (e) => {
    DragState.set({ type: "node", payload: { stageId, nodeId: node.id } });
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", node.id);
  };
  return (
    <div
      className={`editable-node${editing ? " editable-node--editing" : ""}`}
      draggable={!editing}
      onDoubleClick={onDoubleClick}
      onDragStart={onDragStart}
    >
      {editing ? (
        <EditableNodeForm node={node} stageId={stageId} onClose={() => setEditing(false)} />
      ) : children}
      {!editing ? (
        <div className="editable-node__actions">
          {node.type !== "branch" ? (
            <button className="ena-btn" title="Split into branches" onClick={onSplit}>⑂</button>
          ) : null}
          <button className="ena-btn ena-btn--danger" title="Delete" onClick={onDelete}>✕</button>
        </div>
      ) : null}
    </div>
  );
}

function EditableNodeForm({ node, stageId, onClose }) {
  const [title, setTitle] = useEdState(node.title || node.label || "");
  const [body, setBody] = useEdState(node.body || "");
  const [type, setType] = useEdState(node.type);
  const save = () => {
    const patch = { type };
    if (node.label != null && node.title == null) patch.label = title; else patch.title = title;
    if (node.body != null || body) patch.body = body;
    WorkflowStore.updateNode(stageId, node.id, patch);
    onClose();
  };
  return (
    <div className="ena-form" onClick={(e) => e.stopPropagation()}>
      <select value={type} onChange={(e) => setType(e.target.value)}>
        {PALETTE_TYPES.map((p) => (
          <option key={p.type} value={p.type}>{p.label}</option>
        ))}
        <option value="decision">DECISION</option>
        <option value="stagechange">STAGE CHANGE</option>
        <option value="hold">HOLD / WAIT</option>
        <option value="end">END</option>
      </select>
      <input
        className="ena-form__input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title or label"
        autoFocus
      />
      <textarea
        className="ena-form__textarea"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Body (optional)"
        rows={2}
      />
      <div className="ena-form__row">
        <button onClick={onClose} className="ena-form__cancel">Cancel</button>
        <button onClick={save} className="ena-form__save">Save</button>
      </div>
    </div>
  );
}

// ─── Drop zone between nodes ───────────────────────────────────────────────
function DropZone({ stageId, atIndex }) {
  const [over, setOver] = useEdState(false);
  const onDragOver = (e) => {
    if (!DragState.source) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = DragState.source.type === "palette" ? "copy" : "move";
    setOver(true);
  };
  const onDrop = (e) => {
    e.preventDefault();
    setOver(false);
    const src = DragState.source;
    if (!src) return;
    if (src.type === "palette") {
      const t = src.payload.nodeType;
      const newNode = makeDefaultNode(t);
      WorkflowStore.addNode(stageId, atIndex, newNode);
    } else if (src.type === "node") {
      WorkflowStore.moveNode(src.payload.stageId, src.payload.nodeId, stageId, atIndex);
    }
    DragState.clear();
  };
  return (
    <div
      className={`dropzone${over ? " dropzone--over" : ""}`}
      onDragOver={onDragOver}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <button
        className="dropzone__add"
        onClick={() => {
          const t = window.prompt("Node type (task, email, sms, automation, decision, stagechange, meeting, hold, startprocess, custom, end):", "task");
          if (!t) return;
          const newNode = makeDefaultNode(t);
          WorkflowStore.addNode(stageId, atIndex, newNode);
        }}
        title="Insert here"
      >+</button>
    </div>
  );
}

function makeDefaultNode(t) {
  if (t === "stagechange") return { type: "stagechange", label: "Stage Change → ..." };
  if (t === "hold") return { type: "hold", label: "After ... Days" };
  if (t === "decision") return { type: "decision", label: "Condition?" };
  if (t === "startprocess") return { type: "startprocess", label: "Start" };
  if (t === "end") return { type: "end", label: "End", color: "neutral" };
  if (t === "custom") return { type: "custom", title: "Custom Step", body: "" };
  return { type: t, title: "New Step", body: "" };
}

// ─── Editable Stage ────────────────────────────────────────────────────────
function EditableStageHeader({ stage }) {
  return (
    <header className="stage__header stage__header--editable">
      <Editable
        value={stage.name}
        onChange={(v) => WorkflowStore.renameStage(stage.id, v)}
        className="stage__name"
        placeholder="Stage name"
      />
      <button
        className="stage__delete"
        onClick={() => {
          if (confirm(`Delete stage "${stage.name}"?`)) WorkflowStore.deleteStage(stage.id);
        }}
        title="Delete stage"
      >✕</button>
    </header>
  );
}

function EditableStage({ stage }) {
  return (
    <section className="stage stage--editable" data-stage-id={stage.id}>
      <EditableStageHeader stage={stage} />
      <div className="stage__body">
        <div className="flow">
          <DropZone stageId={stage.id} atIndex={0} />
          {stage.nodes.map((n, i) => (
            <React.Fragment key={n.id}>
              <div className="flow__item">
                <EditableNode node={n} stageId={stage.id}>
                  {n.type === "branch" ? <Branch branches={n.branches} /> : <NodeRenderer node={n} />}
                </EditableNode>
              </div>
              <DropZone stageId={stage.id} atIndex={i + 1} />
            </React.Fragment>
          ))}
        </div>
        <svg className="stage__connectors" data-stage-svg={stage.id} />
      </div>
    </section>
  );
}

function AddStageButton() {
  return (
    <div className="add-stage">
      <button onClick={() => WorkflowStore.addStage()} title="Add stage">
        <span>+</span>
        <span>Add Stage</span>
      </button>
    </div>
  );
}

Object.assign(window, {
  NodePalette, EditableStage, EditableNode, DropZone, AddStageButton, makeDefaultNode
});
