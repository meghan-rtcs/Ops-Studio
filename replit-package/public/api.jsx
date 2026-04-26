// ─────────────────────────────────────────────────────────────────────────
// API client — single source of truth for all server-bound calls.
// Today: backed by localStorage so the prototype is fully demoable.
// In Replit: replace each function body with a fetch() call to your backend.
// Search for `// REPLACE WITH FETCH` markers.
// ─────────────────────────────────────────────────────────────────────────

const API = (() => {
  const LS_KEY = "rtcs_workflow_db_v1";

  // Schema:
  // {
  //   clients: [{ id, name, status: "current"|"past", category: "consulting"|"discovery"|"buildout",
  //               createdAt, updatedAt }],
  //   workflows: [{ id, clientId, title, processId, data: <Workflow JSON>, createdAt, updatedAt }],
  //   sops: [{ id, clientId, title, content: markdown, status: "draft"|"approved", createdAt, updatedAt }],
  //   transcripts: [{ id, clientId, content, createdAt }]
  // }

  const seed = () => ({
    clients: [
      { id: "c-maxfield", name: "Maxfield Property Management", status: "current", category: "discovery",
        createdAt: Date.now() - 86400000 * 12, updatedAt: Date.now() - 3600000 * 4 },
      { id: "c-ridgewood", name: "Ridgewood Realty Group", status: "current", category: "consulting",
        createdAt: Date.now() - 86400000 * 30, updatedAt: Date.now() - 86400000 * 2 },
      { id: "c-summit", name: "Summit Capital Holdings", status: "current", category: "buildout",
        createdAt: Date.now() - 86400000 * 60, updatedAt: Date.now() - 86400000 * 7 },
      { id: "c-northgate", name: "Northgate Property Co.", status: "past", category: "buildout",
        createdAt: Date.now() - 86400000 * 180, updatedAt: Date.now() - 86400000 * 90 },
      { id: "c-harbor", name: "Harbor Lane Apartments", status: "past", category: "consulting",
        createdAt: Date.now() - 86400000 * 220, updatedAt: Date.now() - 86400000 * 120 }
    ],
    workflows: [],
    sops: [],
    transcripts: []
  });

  const load = () => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) {
        const s = seed();
        localStorage.setItem(LS_KEY, JSON.stringify(s));
        return s;
      }
      return JSON.parse(raw);
    } catch (e) {
      const s = seed();
      localStorage.setItem(LS_KEY, JSON.stringify(s));
      return s;
    }
  };

  const save = (db) => localStorage.setItem(LS_KEY, JSON.stringify(db));
  const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 10)}`;
  const now = () => Date.now();

  // ─── Clients ──────────────────────────────────────────────────────────
  const listClients = async () => {
    // REPLACE WITH FETCH: GET /api/clients
    return load().clients;
  };

  const createClient = async ({ name, status = "current", category = "discovery" }) => {
    // REPLACE WITH FETCH: POST /api/clients
    const db = load();
    const c = { id: uid("c"), name, status, category, createdAt: now(), updatedAt: now() };
    db.clients.push(c);
    save(db);
    return c;
  };

  const updateClient = async (id, patch) => {
    // REPLACE WITH FETCH: PATCH /api/clients/:id
    const db = load();
    const c = db.clients.find((x) => x.id === id);
    if (!c) throw new Error("client not found");
    Object.assign(c, patch, { updatedAt: now() });
    save(db);
    return c;
  };

  const deleteClient = async (id) => {
    // REPLACE WITH FETCH: DELETE /api/clients/:id
    const db = load();
    db.clients = db.clients.filter((c) => c.id !== id);
    db.workflows = db.workflows.filter((w) => w.clientId !== id);
    db.sops = db.sops.filter((s) => s.clientId !== id);
    db.transcripts = db.transcripts.filter((t) => t.clientId !== id);
    save(db);
    return { ok: true };
  };

  // ─── Workflows ────────────────────────────────────────────────────────
  const listWorkflows = async (clientId) => {
    // REPLACE WITH FETCH: GET /api/clients/:clientId/workflows
    return load().workflows.filter((w) => w.clientId === clientId);
  };

  const getWorkflow = async (id) => {
    // REPLACE WITH FETCH: GET /api/workflows/:id
    return load().workflows.find((w) => w.id === id);
  };

  const createWorkflow = async ({ clientId, title, processId, data }) => {
    // REPLACE WITH FETCH: POST /api/workflows
    const db = load();
    const w = { id: uid("w"), clientId, title, processId, data, createdAt: now(), updatedAt: now() };
    db.workflows.push(w);
    const c = db.clients.find((x) => x.id === clientId); if (c) c.updatedAt = now();
    save(db);
    return w;
  };

  const updateWorkflow = async (id, patch) => {
    // REPLACE WITH FETCH: PATCH /api/workflows/:id
    const db = load();
    const w = db.workflows.find((x) => x.id === id);
    if (!w) throw new Error("workflow not found");
    Object.assign(w, patch, { updatedAt: now() });
    const c = db.clients.find((x) => x.id === w.clientId); if (c) c.updatedAt = now();
    save(db);
    return w;
  };

  const deleteWorkflow = async (id) => {
    // REPLACE WITH FETCH: DELETE /api/workflows/:id
    const db = load();
    db.workflows = db.workflows.filter((w) => w.id !== id);
    save(db);
    return { ok: true };
  };

  // ─── SOPs ─────────────────────────────────────────────────────────────
  const listSOPs = async (clientId) => {
    return load().sops.filter((s) => s.clientId === clientId);
  };

  const getSOP = async (id) => load().sops.find((s) => s.id === id);

  const createSOP = async ({ clientId, title, content, status = "draft" }) => {
    const db = load();
    const s = { id: uid("s"), clientId, title, content, status, createdAt: now(), updatedAt: now() };
    db.sops.push(s);
    const c = db.clients.find((x) => x.id === clientId); if (c) c.updatedAt = now();
    save(db);
    return s;
  };

  const updateSOP = async (id, patch) => {
    const db = load();
    const s = db.sops.find((x) => x.id === id);
    if (!s) throw new Error("sop not found");
    Object.assign(s, patch, { updatedAt: now() });
    const c = db.clients.find((x) => x.id === s.clientId); if (c) c.updatedAt = now();
    save(db);
    return s;
  };

  const deleteSOP = async (id) => {
    const db = load();
    db.sops = db.sops.filter((s) => s.id !== id);
    save(db);
    return { ok: true };
  };

  // ─── Transcript parsing (Anthropic-bound in Replit) ───────────────────
  // For demo: returns the seeded Accounts Receivable workflow + a generated SOP.
  // In Replit:
  //   POST /api/parse-transcript  body: { transcript, processName, clientName }
  //   server calls Anthropic Messages API with structured-output prompt,
  //   returns { workflow, sop, transcriptId }.
  const parseTranscript = async ({ transcript, processName, clientName }) => {
    const r = await fetch("/api/parse-transcript", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transcript, processName, clientName })
    });
    if (!r.ok) {
      const err = await r.json().catch(() => ({ error: "Server error" }));
      throw new Error(err.error || `HTTP ${r.status}`);
    }
    const { workflow, sop } = await r.json();
    // Server returns sop as { title, content } — wrap if it came back bare markdown
    const sopObj = typeof sop === "string"
      ? { title: workflow.title, content: sop }
      : sop;
    return { workflow, sop: sopObj };
  };

  // Build an SOP markdown doc from a workflow, modeled on the RTCS standard
  // SOP template (Purpose / Outcome / Scope / Who Is Involved / Procedure
  // table / Decision Logic / Pipeline Stage Summary). Used by the demo parser;
  // in Replit your backend's Anthropic call will return SOP content directly.
  const generateSOPFromWorkflow = (wf) => {
    const today = new Date().toLocaleDateString("en-US");
    const lines = [];

    // ── Header block ────────────────────────────────────────────────────
    lines.push(`# ${wf.title} Workflow`);
    lines.push("");
    lines.push(`${wf.client || "—"}`);
    lines.push("");
    lines.push("| | |");
    lines.push("|---|---|");
    lines.push(`| **Process Title** | ${wf.title} |`);
    lines.push(`| **Client Name** | ${wf.client || "—"} |`);
    lines.push(`| **Process ID** | ${wf.processId || "—"} |`);
    lines.push(`| **Date Created** | ${today} |`);
    lines.push(`| **Last Updated** | ${today} |`);
    lines.push("");

    // ── Purpose ─────────────────────────────────────────────────────────
    lines.push("## PURPOSE");
    lines.push(
      `Define the process for executing the ${wf.title.toLowerCase()} workflow at ` +
      `${wf.client || "the client"}, from initial trigger through completion, ` +
      `ensuring consistent execution across all team members and systems.`
    );
    lines.push("");

    // ── Outcome ─────────────────────────────────────────────────────────
    lines.push("## OUTCOME");
    const stageNames = wf.stages.map((s) => s.name);
    const lastStage = stageNames[stageNames.length - 1] || "the final stage";
    lines.push(
      `All accounts moving through this workflow are processed according to the ` +
      `${wf.stages.length}-stage pipeline (${stageNames.join(" → ")}), with appropriate ` +
      `customer communication, system updates, and stage transitions, ending at "${lastStage}".`
    );
    lines.push("");

    // ── Scope ───────────────────────────────────────────────────────────
    lines.push("## SCOPE AND LIMITATIONS");
    lines.push("");
    lines.push("**Included**");
    wf.stages.forEach((s) => lines.push(`- ${s.name} stage handling`));
    lines.push("- Customer communication (email, SMS, calls)");
    lines.push("- Stage transitions and status tracking");
    lines.push("- Decision logic and branching paths");
    lines.push("");
    lines.push("**Excluded**");
    lines.push("- Lead generation and sales conversion");
    lines.push("- Onboarding (handled by separate workflow)");
    lines.push("- Post-completion reporting and analytics");
    lines.push("");

    // ── Who Is Involved ─────────────────────────────────────────────────
    lines.push("## WHO IS INVOLVED");
    lines.push("");
    lines.push("| Role | Responsibility |");
    lines.push("|---|---|");
    lines.push("| **Property Manager / Account Owner** | Owns stage transitions, customer relationship, and exception handling |");
    lines.push("| **Operations Team** | Executes daily tasks, sends communications, monitors balances |");
    lines.push("| **System (Automation Platform)** | Sends emails/SMS, tracks stages, triggers tasks on schedule |");
    lines.push("| **External Systems** | Software platform, banking, document signing, accounting integrations |");
    lines.push("");

    // ── Procedure (numbered table) ──────────────────────────────────────
    lines.push("## PROCEDURE");
    lines.push("");
    lines.push("| Step | Task / Action | Responsible Party | Notes |");
    lines.push("|---|---|---|---|");
    let stepNum = 1;
    const responsibleFor = (type) => {
      if (type === "automation") return "System (Auto)";
      if (type === "email" || type === "sms") return "System (Auto)";
      if (type === "decision") return "System / PM";
      if (type === "task") return "Property Manager";
      if (type === "stage_change") return "System (Auto)";
      if (type === "meeting") return "Property Manager";
      if (type === "hold") return "System / PM";
      if (type === "start_process") return "System (Auto)";
      return "Property Manager";
    };
    const noteFor = (n, stage) => {
      if (n.type === "decision") return "Decision point — see Decision Logic below";
      if (n.type === "hold") return n.body ? n.body : "Wait period before next step";
      if (n.type === "stage_change") return `Transitions to ${stage}`;
      if (n.body) return n.body.replace(/\|/g, "\\|");
      return "";
    };
    wf.stages.forEach((stage) => {
      const walk = (nodes, branchLabel) => {
        nodes.forEach((n) => {
          if (n.type === "branch") {
            n.branches.forEach((col, i) => {
              walk(col, `Branch ${i + 1}`);
            });
            return;
          }
          const label = (n.title || n.label || "Step").replace(/\|/g, "\\|");
          const stageLabel = branchLabel ? `${stage.name} · ${branchLabel}` : stage.name;
          lines.push(
            `| ${stepNum} | ${label} | ${responsibleFor(n.type)} | _${stageLabel}_ — ${noteFor(n, stage.name)} |`
          );
          stepNum++;
        });
      };
      walk(stage.nodes, null);
    });
    lines.push("");

    // ── Decision Logic ──────────────────────────────────────────────────
    lines.push("## DECISION LOGIC");
    lines.push("");
    const decisions = [];
    const collectDec = (nodes) => nodes.forEach((n) => {
      if (n.type === "decision") decisions.push(n);
      if (n.type === "branch") n.branches.forEach((c) => collectDec(c));
    });
    wf.stages.forEach((s) => collectDec(s.nodes));
    if (decisions.length) {
      decisions.forEach((d) => {
        const q = d.title || d.label || "Decision";
        lines.push(`**${q}**`);
        lines.push("- **Yes** → Continue to next step in primary path");
        lines.push("- **No** → Route to alternate branch (follow-up, escalation, or hold)");
        lines.push("");
      });
    } else {
      lines.push("_This workflow has no formal decision branches. Update if branching is added._");
      lines.push("");
    }

    // ── Pipeline Stage Summary ──────────────────────────────────────────
    lines.push("## PIPELINE STAGE SUMMARY");
    lines.push("");
    lines.push("| Stage | Description |");
    lines.push("|---|---|");
    wf.stages.forEach((s) => {
      const stepCount = s.nodes.reduce(
        (a, x) => a + (x.type === "branch" ? x.branches.flat().length : 1), 0
      );
      lines.push(`| **${s.name}** | ${stepCount} step${stepCount === 1 ? "" : "s"} — ${s.description || "Stage handling"} |`);
    });
    lines.push("");

    // ── Exceptions & References ─────────────────────────────────────────
    lines.push("## EXCEPTIONS & ESCALATION");
    lines.push("- Disputes, legal holds, or fraud claims: pause workflow and notify Operations Lead");
    lines.push("- Customer communication failures (>2 attempts): escalate to Account Manager");
    lines.push("- System errors or data discrepancies: log incident and route to IT before continuing");
    lines.push("");
    lines.push("## REFERENCES");
    lines.push("- Source discovery transcript (on file)");
    lines.push("- Workflow diagram (linked in client folder)");
    lines.push("- Software documentation for integrated systems");

    return lines.join("\n");
  };

  // ─── Transcript storage ────────────────────────────────────────────────
  const saveTranscript = async ({ clientId, content }) => {
    const db = load();
    const t = { id: uid("t"), clientId, content, createdAt: now() };
    db.transcripts.push(t);
    save(db);
    return t;
  };

  const resetDemoData = () => { localStorage.removeItem(LS_KEY); };

  return {
    listClients, createClient, updateClient, deleteClient,
    listWorkflows, getWorkflow, createWorkflow, updateWorkflow, deleteWorkflow,
    listSOPs, getSOP, createSOP, updateSOP, deleteSOP,
    parseTranscript, saveTranscript,
    generateSOPFromWorkflow,
    resetDemoData
  };
})();

window.API = API;
