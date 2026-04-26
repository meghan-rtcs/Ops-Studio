// Client folder view + SOP editor + review screen.
const { useState: useCfState, useEffect: useCfEffect } = React;

// ─── Markdown → HTML (h1-3, lists, bold, em, paragraphs, GFM tables) ─────
function mdToHtml(md) {
  if (!md) return "";
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (s) =>
    s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
     .replace(/(^|[^*])\*(?!\s)([^*]+?)\*/g, "$1<em>$2</em>")
     .replace(/`([^`]+)`/g, "<code>$1</code>");
  // Split a GFM table row "| a | b |" into ["a","b"]
  const splitRow = (row) =>
    row.replace(/^\s*\|/, "").replace(/\|\s*$/, "")
       .split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));

  const lines = md.split("\n");
  const out = [];
  let inList = false, listType = null;
  const closeList = () => { if (inList) { out.push(`</${listType}>`); inList = false; } };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.replace(/\s+$/, "");

    // Table detection: header row + separator row + body
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length &&
        /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])) {
      closeList();
      const header = splitRow(line);
      const align = splitRow(lines[i + 1]).map((s) => {
        const L = /^:/.test(s), R = /:$/.test(s);
        return L && R ? "center" : R ? "right" : L ? "left" : null;
      });
      i += 2;
      const body = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
        body.push(splitRow(lines[i])); i++;
      }
      out.push("<table class='md-table'><thead><tr>" +
        header.map((h, k) => `<th${align[k] ? ` style="text-align:${align[k]}"` : ""}>${inline(esc(h))}</th>`).join("") +
        "</tr></thead><tbody>" +
        body.map((row) =>
          "<tr>" + row.map((c, k) => `<td${align[k] ? ` style="text-align:${align[k]}"` : ""}>${inline(esc(c))}</td>`).join("") + "</tr>"
        ).join("") +
        "</tbody></table>");
      continue;
    }

    const m = line.match(/^(\s*)([-*])\s+(.*)/);
    if (line.startsWith("# ")) { closeList(); out.push(`<h1>${inline(esc(line.slice(2)))}</h1>`); }
    else if (line.startsWith("## ")) { closeList(); out.push(`<h2>${inline(esc(line.slice(3)))}</h2>`); }
    else if (line.startsWith("### ")) { closeList(); out.push(`<h3>${inline(esc(line.slice(4)))}</h3>`); }
    else if (m) {
      if (!inList) { listType = "ul"; out.push("<ul>"); inList = true; }
      out.push(`<li>${inline(esc(m[3]))}</li>`);
    }
    else if (line.trim() === "") { closeList(); }
    else { closeList(); out.push(`<p>${inline(esc(line))}</p>`); }
    i++;
  }
  closeList();
  return out.join("\n");
}

// ─── PDF export — opens a print-styled window with the SOP and triggers print ──
function exportSOPToPDF(sop, clientName) {
  const html = mdToHtml(sop.content);
  const fileName = (sop.title || "SOP").replace(/[^\w\s-]/g, "").trim();
  const w = window.open("", "_blank", "width=900,height=1100");
  if (!w) { alert("Please allow popups to export PDF."); return; }
  w.document.write(`<!doctype html>
<html><head>
<meta charset="utf-8">
<title>${fileName}</title>
<style>
  @page { size: Letter; margin: 0.75in; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
         color: #161717; line-height: 1.55; margin: 0; padding: 32px 40px; max-width: 8.5in; }
  .pdf-cover { border-bottom: 4px solid #B29347; padding-bottom: 16px; margin-bottom: 24px; }
  .pdf-cover .eyebrow { font-size: 11px; letter-spacing: 0.18em; color: #B29347; font-weight: 700; }
  .pdf-cover h1 { font-size: 28px; margin: 6px 0 4px; color: #161717; }
  .pdf-cover .sub { color: #555; font-size: 13px; }
  h1 { font-size: 22px; color: #161717; border-bottom: 2px solid #B29347; padding-bottom: 6px; margin-top: 28px; }
  h2 { font-size: 15px; color: #161717; letter-spacing: 0.08em; text-transform: uppercase; margin-top: 24px;
       border-left: 4px solid #B29347; padding-left: 10px; }
  h3 { font-size: 13px; color: #161717; margin-top: 18px; }
  p, li { font-size: 12px; }
  ul { padding-left: 20px; }
  table.md-table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11px;
                   page-break-inside: auto; }
  table.md-table tr { page-break-inside: avoid; page-break-after: auto; }
  table.md-table th { background: #161717; color: #fff; text-align: left; padding: 8px 10px;
                      font-size: 10px; letter-spacing: 0.06em; text-transform: uppercase; }
  table.md-table td { border: 1px solid #e5e5e5; padding: 7px 10px; vertical-align: top; }
  table.md-table tr:nth-child(even) td { background: #faf8f3; }
  strong { color: #161717; }
  code { background: #f5f5f5; padding: 1px 5px; border-radius: 3px; font-size: 11px; }
  .pdf-foot { margin-top: 32px; padding-top: 12px; border-top: 1px solid #ddd;
              font-size: 10px; color: #888; text-align: center; }
  @media print { .pdf-noprint { display: none; } body { padding: 0; } }
  .pdf-noprint { position: fixed; top: 12px; right: 12px; }
  .pdf-noprint button { background: #161717; color: #fff; border: 0; padding: 10px 18px;
                        font-size: 13px; font-weight: 600; cursor: pointer; border-radius: 4px; }
</style>
</head><body>
<div class="pdf-noprint"><button onclick="window.print()">Print / Save as PDF</button></div>
<div class="pdf-cover">
  <div class="eyebrow">STANDARD OPERATING PROCEDURE</div>
  <h1>${esc(sop.title)}</h1>
  <div class="sub">${clientName ? esc(clientName) + " · " : ""}Generated ${new Date().toLocaleDateString()}</div>
</div>
${html}
<div class="pdf-foot">Real-Time Consulting Services · Confidential</div>
<script>setTimeout(() => window.print(), 400);</script>
</body></html>`);
  w.document.close();
}
function esc(s) { return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

// ─── SOP editor (markdown left, preview right) ────────────────────────────
function SOPEditor({ sop, onChange, readOnly }) {
  return (
    <div className="sop-editor">
      <div className="sop-editor__pane sop-editor__pane--src">
        <div className="sop-editor__paneHead">SOURCE (Markdown)</div>
        <textarea
          value={sop.content || ""}
          onChange={(e) => onChange({ ...sop, content: e.target.value })}
          readOnly={readOnly}
          spellCheck={false}
        />
      </div>
      <div className="sop-editor__pane sop-editor__pane--prev">
        <div className="sop-editor__paneHead">PREVIEW</div>
        <article
          className="sop-preview"
          dangerouslySetInnerHTML={{ __html: mdToHtml(sop.content) }}
        />
      </div>
    </div>
  );
}

// ─── SOP Review screen (after parse, before workflow editor) ──────────────
function SOPReview({ clientId, draftSOP, draftWorkflow, onApprove, onCancel }) {
  const [sop, setSop] = useCfState(draftSOP);
  const [busy, setBusy] = useCfState(false);
  const [showApproveModal, setShowApproveModal] = useCfState(false);
  const [clientName, setClientName] = useCfState("");
  useCfEffect(() => {
    API.listClients().then((cs) => {
      const c = cs.find((x) => x.id === clientId);
      if (c) setClientName(c.name);
    });
  }, [clientId]);

  const approve = async (next) => {
    setBusy(true);
    const saved = await API.createSOP({
      clientId,
      title: sop.title || draftWorkflow.title || "Standard Operating Procedure",
      content: sop.content,
      status: "approved"
    });
    const wf = await API.createWorkflow({
      clientId,
      title: draftWorkflow.title,
      processId: draftWorkflow.processId,
      data: draftWorkflow
    });
    setBusy(false);
    onApprove({ sop: saved, workflow: wf, action: next });
  };

  return (
    <div className="sop-screen">
      <header className="sop-screen__head">
        <div className="sop-screen__brand">
          <img src="assets/rtcs-logo.png" alt="Real-Time Consulting Services" className="sop-screen__logo" />
        </div>
        <div className="sop-screen__title">
          <div className="sop-screen__eyebrow">REVIEW DRAFT SOP</div>
          <h1>{sop.title}</h1>
          <input
            className="sop-screen__rename"
            value={sop.title}
            onChange={(e) => setSop({ ...sop, title: e.target.value })}
            placeholder="SOP Title"
          />
        </div>
        <div className="sop-screen__actions">
          <button className="btn" onClick={onCancel} disabled={busy}>← Back</button>
          <button className="btn" onClick={() => exportSOPToPDF(sop, clientName)} disabled={busy}>
            ⬇ PDF
          </button>
          <button className="btn btn--primary" onClick={() => setShowApproveModal(true)} disabled={busy}>
            Approve & Save
          </button>
        </div>
      </header>
      <SOPEditor sop={sop} onChange={setSop} readOnly={busy} />

      {showApproveModal ? (
        <Modal title="Approve SOP" onClose={() => setShowApproveModal(false)}>
          <p className="modal__text">
            The SOP will be saved to this client's folder. What's next?
          </p>
          <div className="modal__actions modal__actions--col">
            <button className="btn btn--primary" onClick={() => approve("workflow")}>
              Continue to Workflow Editor →
            </button>
            <button className="btn" onClick={() => approve("dashboard")}>
              Save & Return to Dashboard
            </button>
            <button className="btn btn--ghost" onClick={() => setShowApproveModal(false)}>Cancel</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

// ─── Client Folder View (workflows + SOPs lists) ──────────────────────────
function ClientFolder({ clientId, onBack, onOpenWorkflow, onOpenSOP, onNewWorkflow }) {
  const [client, setClient] = useCfState(null);
  const [workflows, setWorkflows] = useCfState([]);
  const [sops, setSops] = useCfState([]);

  const refresh = async () => {
    const cs = await API.listClients();
    setClient(cs.find((c) => c.id === clientId));
    setWorkflows(await API.listWorkflows(clientId));
    setSops(await API.listSOPs(clientId));
  };
  useCfEffect(() => { refresh(); }, [clientId]);

  if (!client) return <div className="cf-loading">Loading…</div>;
  const cat = CATEGORIES.find((c) => c.id === client.category);

  return (
    <div className="cf">
      <header className="cf__head">
        <button className="btn btn--ghost" onClick={onBack}>← Dashboard</button>
        <div className="cf__brandstrip">
          <div className={`cf__cat cf__cat--${client.category}`}>{cat?.label}</div>
          <div className={`cf__status cf__status--${client.status}`}>
            {client.status === "current" ? "Current Client" : "Past Client"}
          </div>
        </div>
      </header>
      <div className="cf__hero">
        <h1>{client.name}</h1>
        <div className="cf__heroMeta">
          {workflows.length} workflow{workflows.length === 1 ? "" : "s"} · {sops.length} SOP{sops.length === 1 ? "" : "s"} · Updated {relTime(client.updatedAt)}
        </div>
        <button className="btn btn--primary" onClick={() => onNewWorkflow(client)}>
          <span>+</span> New Workflow from Transcript
        </button>
      </div>

      <section className="cf__section">
        <div className="cf__sectionHead">
          <h2>Workflows</h2>
          <span className="cf__sectionCount">{workflows.length}</span>
        </div>
        {workflows.length === 0 ? (
          <div className="cf__empty">No workflows yet. Create one from a discovery transcript.</div>
        ) : (
          <div className="cf__list">
            {workflows.map((w) => (
              <button key={w.id} className="cf__item" onClick={() => onOpenWorkflow(w)}>
                <div className="cf__itemIcon cf__itemIcon--wf">
                  <svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 6h6v6H4zM14 6h6v4h-6zM14 14h6v4h-6zM10 9 v6 M10 12 H14" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg>
                </div>
                <div className="cf__itemBody">
                  <div className="cf__itemTitle">{w.title}</div>
                  <div className="cf__itemMeta">{w.data.stages.length} stages · Updated {relTime(w.updatedAt)}</div>
                </div>
                <span className="cf__itemArrow">→</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="cf__section">
        <div className="cf__sectionHead">
          <h2>SOPs</h2>
          <span className="cf__sectionCount">{sops.length}</span>
        </div>
        {sops.length === 0 ? (
          <div className="cf__empty">No SOPs yet. Approve one during a workflow build to save it here.</div>
        ) : (
          <div className="cf__list">
            {sops.map((s) => (
              <button key={s.id} className="cf__item" onClick={() => onOpenSOP(s)}>
                <div className="cf__itemIcon cf__itemIcon--sop">
                  <svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 3h9l3 3v15H6z M15 3v3h3 M9 11h6 M9 14h6 M9 17h4" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg>
                </div>
                <div className="cf__itemBody">
                  <div className="cf__itemTitle">{s.title}</div>
                  <div className="cf__itemMeta">
                    <span className={`cf__statusPill cf__statusPill--${s.status}`}>{s.status}</span>
                    {" · "}Updated {relTime(s.updatedAt)}
                  </div>
                </div>
                <span className="cf__itemArrow">→</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// ─── SOP standalone view (when opened from folder) ────────────────────────
function SOPViewer({ sopId, onBack }) {
  const [sop, setSop] = useCfState(null);
  const [editing, setEditing] = useCfState(false);
  const [clientName, setClientName] = useCfState("");

  useCfEffect(() => {
    API.getSOP(sopId).then(async (s) => {
      setSop(s);
      if (s) {
        const cs = await API.listClients();
        const c = cs.find((x) => x.id === s.clientId);
        if (c) setClientName(c.name);
      }
    });
  }, [sopId]);

  if (!sop) return <div className="cf-loading">Loading…</div>;

  const save = async () => {
    await API.updateSOP(sop.id, { title: sop.title, content: sop.content });
    setEditing(false);
  };

  return (
    <div className="sop-screen">
      <header className="sop-screen__head">
        <button className="btn btn--ghost" onClick={onBack}>← Back</button>
        <div className="sop-screen__title">
          <div className="sop-screen__eyebrow">SOP — <span className={`cf__statusPill cf__statusPill--${sop.status}`}>{sop.status}</span></div>
          {editing
            ? <input className="sop-screen__rename" value={sop.title} onChange={(e) => setSop({ ...sop, title: e.target.value })} />
            : <h1>{sop.title}</h1>
          }
        </div>
        <div className="sop-screen__actions">
          {editing
            ? <><button className="btn" onClick={() => API.getSOP(sopId).then((s) => { setSop(s); setEditing(false); })}>Cancel</button>
                <button className="btn btn--primary" onClick={save}>Save</button></>
            : <>
                <button className="btn" onClick={() => exportSOPToPDF(sop, clientName)}>⬇ PDF</button>
                <button className="btn btn--primary" onClick={() => setEditing(true)}>Edit</button>
              </>}
        </div>
      </header>
      {editing
        ? <SOPEditor sop={sop} onChange={setSop} />
        : <article className="sop-preview sop-preview--solo" dangerouslySetInnerHTML={{ __html: mdToHtml(sop.content) }} />
      }
    </div>
  );
}

Object.assign(window, { ClientFolder, SOPReview, SOPViewer, mdToHtml, exportSOPToPDF });
