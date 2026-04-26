// Main app — top-level router with views:
//   dashboard | clientFolder | intake | sopReview | editor | sopViewer
const { useRef: useAppRef, useState: useAppState, useEffect: useAppEffect } = React;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "showLegend": true,
  "showBrand": true,
  "showPalette": true
}/*EDITMODE-END*/;

function BrandHeader({ workflow }) {
  const stepCount = workflow.stages.reduce((n, s) => {
    const count = (nodes) => nodes.reduce((a, x) => a + (x.type === "branch" ? x.branches.flat().length : 1), 0);
    return n + count(s.nodes);
  }, 0);
  return (
    <div className="brand">
      <div className="brand__text">
        <h1 className="brand__title">{(workflow.title || "WORKFLOW").toUpperCase()} PROCESS</h1>
        <div className="brand__meta">
          <div>Process ID: <strong>{workflow.processId || "—"}</strong></div>
          <div>
            Client: <strong>{workflow.client || "—"}</strong> &nbsp;|&nbsp;
            <strong>{stepCount} STEPS</strong> &nbsp;|&nbsp;
            <strong>{workflow.stages.length} STAGES</strong>
          </div>
        </div>
      </div>
      <div className="brand__logo">
        <img src="assets/rtcs-logo.png" alt="Real-Time Consulting Services" className="brand__logo-img" />
      </div>
    </div>
  );
}

function Legend() {
  return (
    <div className="legend">
      <div className="legend__title">Workflow Architecture Legend</div>
      <div className="legend__row">
        {NODE_LEGEND.map((l) => (
          <span
            key={l.type}
            className="legend__item"
            style={{ borderColor: l.color, color: l.color }}
          >
            <span className="legend__dot" style={{ background: l.color }} />
            {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Workflow Editor view ───────────────────────────────────────────────
function WorkflowEditorView({ workflowRecord, onBack }) {
  const [tweaks, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [mode, setMode] = useAppState("edit");
  const wf = useWorkflow();
  const rootRef = useAppRef(null);

  // Save throttle: persist every change to the API
  useAppEffect(() => {
    const id = setTimeout(() => {
      if (workflowRecord) API.updateWorkflow(workflowRecord.id, { data: wf, title: wf.title });
    }, 600);
    return () => clearTimeout(id);
  }, [wf]);

  useAppEffect(() => {
    document.body.classList.toggle("export-view", mode === "export");
    document.body.classList.toggle("edit-view", mode === "edit");
  }, [mode]);

  useAppEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); WorkflowStore.undo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key === "y" || (e.shiftKey && e.key === "Z"))) { e.preventDefault(); WorkflowStore.redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useConnectors(rootRef, [tweaks, mode, wf]);

  const handlePrint = () => window.print();
  const handlePng = async () => {
    if (!window.htmlToImage) {
      await new Promise((res, rej) => {
        const s = document.createElement("script");
        s.src = "https://unpkg.com/html-to-image@1.11.11/dist/html-to-image.js";
        s.onload = res; s.onerror = rej;
        document.head.appendChild(s);
      });
    }
    const wasEdit = mode === "edit";
    setMode("export");
    await new Promise((r) => setTimeout(r, 500));
    const node = document.querySelector(".workflow");
    const fullW = node.scrollWidth;
    const fullH = node.scrollHeight;
    const dataUrl = await window.htmlToImage.toPng(node, {
      backgroundColor: "#ffffff",
      pixelRatio: 2,
      width: fullW, height: fullH,
      style: { background: "#ffffff", width: fullW + "px", height: fullH + "px" }
    });
    if (wasEdit) setMode("edit");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `workflow-${(wf.title || "export").toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
  };

  const isEdit = mode === "edit";
  const StageComp = isEdit ? EditableStage : StageColumn;

  return (
    <div className="app" ref={rootRef}>
      <div className="toolbar">
        <button className="toolbar__back" onClick={onBack}>← Folder</button>
        <div className="toolbar__title">
          Workflow <small>{wf.title}{wf.client ? ` · ${wf.client}` : ""}</small>
        </div>
        <div className="toolbar__modeswitch">
          <button className={isEdit ? "is-on" : ""} onClick={() => setMode("edit")}>Edit</button>
          <button className={!isEdit ? "is-on" : ""} onClick={() => setMode("export")}>Export</button>
        </div>
        {isEdit ? (
          <>
            <button onClick={() => WorkflowStore.undo()} disabled={!WorkflowStore.canUndo()} title="Undo (⌘Z)">↶ Undo</button>
            <button onClick={() => WorkflowStore.redo()} disabled={!WorkflowStore.canRedo()} title="Redo (⇧⌘Z)">↷ Redo</button>
          </>
        ) : (
          <>
            <button onClick={handlePrint}>Print / Save PDF</button>
            <button onClick={handlePng}>Download PNG</button>
          </>
        )}
      </div>

      <div className={`work-area${isEdit && tweaks.showPalette ? " work-area--with-palette" : ""}`}>
        {isEdit && tweaks.showPalette ? <NodePalette /> : null}
        <div className="workflow">
          {tweaks.showBrand ? <BrandHeader workflow={wf} /> : null}
          {tweaks.showLegend ? <Legend /> : null}
          <div className="canvas">
            {wf.stages.map((s) => (<StageComp key={s.id} stage={s} />))}
            {isEdit ? <AddStageButton /> : null}
          </div>
        </div>
      </div>

      <TweaksPanel title="Tweaks">
        <TweakSection title="Header">
          <TweakToggle label="Show brand header" checked={tweaks.showBrand} onChange={(v) => setTweak("showBrand", v)} />
          <TweakToggle label="Show legend" checked={tweaks.showLegend} onChange={(v) => setTweak("showLegend", v)} />
        </TweakSection>
        <TweakSection title="Editor">
          <TweakToggle label="Show node palette" checked={tweaks.showPalette} onChange={(v) => setTweak("showPalette", v)} />
        </TweakSection>
      </TweaksPanel>
    </div>
  );
}

// ─── App router ─────────────────────────────────────────────────────────
function App() {
  const [view, setView] = useAppState({ name: "dashboard" });

  const goDashboard = () => setView({ name: "dashboard" });
  const openClient = (client) => setView({ name: "clientFolder", clientId: client.id });
  const newWorkflow = (presetClient) => setView({ name: "intake", presetClient: presetClient || null });
  const openWorkflow = (workflowRecord) => {
    WorkflowStore.replaceAll(workflowRecord.data);
    setView({ name: "editor", workflowRecord });
  };
  const openSOP = (sop) => setView({ name: "sopViewer", sopId: sop.id, fromClientId: sop.clientId });

  if (view.name === "dashboard") {
    return <Dashboard onOpenClient={openClient} onNewWorkflow={() => newWorkflow(null)} />;
  }

  if (view.name === "clientFolder") {
    return (
      <ClientFolder
        clientId={view.clientId}
        onBack={goDashboard}
        onOpenWorkflow={openWorkflow}
        onOpenSOP={openSOP}
        onNewWorkflow={(c) => newWorkflow(c)}
      />
    );
  }

  if (view.name === "intake") {
    return (
      <TranscriptIntake
        presetClient={view.presetClient}
        onCancel={view.presetClient ? () => openClient(view.presetClient) : goDashboard}
        onParsed={({ client, workflow, sop }) =>
          setView({ name: "sopReview", clientId: client.id, draftSOP: sop, draftWorkflow: workflow })
        }
      />
    );
  }

  if (view.name === "sopReview") {
    return (
      <SOPReview
        clientId={view.clientId}
        draftSOP={view.draftSOP}
        draftWorkflow={view.draftWorkflow}
        onCancel={() => setView({ name: "clientFolder", clientId: view.clientId })}
        onApprove={({ sop, workflow, action }) => {
          if (action === "workflow") {
            WorkflowStore.replaceAll(workflow.data);
            setView({ name: "editor", workflowRecord: workflow });
          } else {
            setView({ name: "clientFolder", clientId: view.clientId });
          }
        }}
      />
    );
  }

  if (view.name === "editor") {
    return (
      <WorkflowEditorView
        workflowRecord={view.workflowRecord}
        onBack={() => setView({ name: "clientFolder", clientId: view.workflowRecord.clientId })}
      />
    );
  }

  if (view.name === "sopViewer") {
    return (
      <SOPViewer
        sopId={view.sopId}
        onBack={() => setView({ name: "clientFolder", clientId: view.fromClientId })}
      />
    );
  }

  return null;
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
