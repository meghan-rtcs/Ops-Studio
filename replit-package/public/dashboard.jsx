// Dashboard — sidebar + main panel + breadcrumbs.
// Routes: list (sidebar selection determines filter) → client folder.
const { useState: useDashState, useEffect: useDashEffect, useMemo: useDashMemo } = React;

const CATEGORIES = [
  { id: "consulting", label: "Consulting" },
  { id: "discovery", label: "Discovery" },
  { id: "buildout", label: "Build Out" }
];

function relTime(ms) {
  const diff = Date.now() - ms;
  const m = 60_000, h = 3_600_000, d = 86_400_000;
  if (diff < m) return "just now";
  if (diff < h) return `${Math.floor(diff / m)}m ago`;
  if (diff < d) return `${Math.floor(diff / h)}h ago`;
  if (diff < d * 30) return `${Math.floor(diff / d)}d ago`;
  return new Date(ms).toLocaleDateString();
}

// ─── Top header bar ────────────────────────────────────────────────────────
function DashHeader({ onNewWorkflow, breadcrumbs, onCrumbClick }) {
  return (
    <header className="dash-header">
      <div className="dash-header__brand">
        <img
          src="assets/rtcs-logo.png"
          alt="Real-Time Consulting Services"
          className="dash-header__logo"
        />
      </div>
      <nav className="dash-crumbs">
        {breadcrumbs.map((c, i) => (
          <React.Fragment key={i}>
            {i > 0 ? <span className="dash-crumbs__sep">/</span> : null}
            <button
              className={`dash-crumbs__item${i === breadcrumbs.length - 1 ? " is-current" : ""}`}
              onClick={() => onCrumbClick(c)}
            >{c.label}</button>
          </React.Fragment>
        ))}
      </nav>
      <button className="btn btn--primary" onClick={onNewWorkflow}>
        <span>+</span> New Workflow from Transcript
      </button>
    </header>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────
function Sidebar({ clients, selection, onSelect }) {
  const counts = useDashMemo(() => {
    const c = { current: 0, past: 0 };
    const cat = { current: {}, past: {} };
    clients.forEach((cl) => {
      c[cl.status] = (c[cl.status] || 0) + 1;
      cat[cl.status][cl.category] = (cat[cl.status][cl.category] || 0) + 1;
    });
    return { c, cat };
  }, [clients]);

  const Section = ({ status, label }) => (
    <div className="sb__section">
      <button
        className={`sb__top${selection.status === status && !selection.category ? " is-active" : ""}`}
        onClick={() => onSelect({ status, category: null })}
      >
        <span className="sb__top-label">{label}</span>
        <span className="sb__count">{counts.c[status] || 0}</span>
      </button>
      <div className="sb__cats">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`sb__cat${selection.status === status && selection.category === cat.id ? " is-active" : ""}`}
            onClick={() => onSelect({ status, category: cat.id })}
          >
            <span className={`sb__cat-dot sb__cat-dot--${cat.id}`} />
            <span>{cat.label}</span>
            <span className="sb__count sb__count--small">{counts.cat[status][cat.id] || 0}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <aside className="sb">
      <div className="sb__header">CLIENT FOLDERS</div>
      <Section status="current" label="Current Clients" />
      <Section status="past" label="Past Clients" />
    </aside>
  );
}

// ─── Folder grid ──────────────────────────────────────────────────────────
function ClientGrid({ clients, onOpen, onMenu }) {
  if (!clients.length) {
    return (
      <div className="empty">
        <div className="empty__icon">📁</div>
        <div className="empty__title">No clients here yet</div>
        <div className="empty__sub">Create a new client folder or change the filter.</div>
      </div>
    );
  }
  return (
    <div className="grid">
      {clients.map((c) => (
        <ClientCard key={c.id} client={c} onOpen={onOpen} onMenu={onMenu} />
      ))}
    </div>
  );
}

function ClientCard({ client, onOpen, onMenu }) {
  const [counts, setCounts] = useDashState({ workflows: 0, sops: 0 });
  useDashEffect(() => {
    Promise.all([API.listWorkflows(client.id), API.listSOPs(client.id)]).then(([w, s]) =>
      setCounts({ workflows: w.length, sops: s.length })
    );
  }, [client.id, client.updatedAt]);

  const cat = CATEGORIES.find((c) => c.id === client.category);
  return (
    <div className="card" onClick={() => onOpen(client)}>
      <div className="card__top">
        <div className={`card__cat card__cat--${client.category}`}>{cat?.label || client.category}</div>
        <button
          className="card__menu"
          onClick={(e) => { e.stopPropagation(); onMenu(client, e.currentTarget); }}
          title="Actions"
        >⋯</button>
      </div>
      <div className="card__icon">
        <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true">
          <path d="M3 9 a2 2 0 0 1 2-2 h7 l3 3 h12 a2 2 0 0 1 2 2 v13 a2 2 0 0 1-2 2 h-22 a2 2 0 0 1-2-2 z"
            fill="var(--rtcs-gold)" opacity=".18" />
          <path d="M3 9 a2 2 0 0 1 2-2 h7 l3 3 h12 a2 2 0 0 1 2 2 v13 a2 2 0 0 1-2 2 h-22 a2 2 0 0 1-2-2 z"
            fill="none" stroke="var(--rtcs-gold)" strokeWidth="1.5" />
        </svg>
      </div>
      <div className="card__name">{client.name}</div>
      <div className="card__meta">
        <span>{counts.workflows} workflow{counts.workflows === 1 ? "" : "s"}</span>
        <span className="card__dot">·</span>
        <span>{counts.sops} SOP{counts.sops === 1 ? "" : "s"}</span>
      </div>
      <div className="card__updated">Updated {relTime(client.updatedAt)}</div>
    </div>
  );
}

// ─── Toolbar (sort/search/new) above grid ─────────────────────────────────
function FolderToolbar({ count, sort, onSort, query, onQuery, onNewClient, title, subtitle }) {
  return (
    <div className="ftb">
      <div className="ftb__title">
        <h2>{title}</h2>
        <div className="ftb__sub">{subtitle} · {count} folder{count === 1 ? "" : "s"}</div>
      </div>
      <div className="ftb__controls">
        <div className="ftb__search">
          <span>🔍</span>
          <input
            placeholder="Search clients…"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
          />
        </div>
        <select className="ftb__sort" value={sort} onChange={(e) => onSort(e.target.value)}>
          <option value="updated">Last Updated</option>
          <option value="az">A → Z</option>
          <option value="za">Z → A</option>
          <option value="created">Date Created</option>
        </select>
        <button className="btn btn--primary" onClick={onNewClient}>
          <span>+</span> New Client
        </button>
      </div>
    </div>
  );
}

// ─── Modals ───────────────────────────────────────────────────────────────
function Modal({ title, children, onClose }) {
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h3>{title}</h3>
          <button className="modal__close" onClick={onClose}>✕</button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  );
}

function NewClientModal({ onClose, onCreated }) {
  const [name, setName] = useDashState("");
  const [status, setStatus] = useDashState("current");
  const [category, setCategory] = useDashState("discovery");
  const submit = async () => {
    if (!name.trim()) return;
    const c = await API.createClient({ name: name.trim(), status, category });
    onCreated(c);
  };
  return (
    <Modal title="New Client Folder" onClose={onClose}>
      <label className="field">
        <span>Client name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Maxfield Property Management" autoFocus />
      </label>
      <label className="field">
        <span>Status</span>
        <div className="seg">
          {[{ v: "current", l: "Current Client" }, { v: "past", l: "Past Client" }].map((o) => (
            <button key={o.v} className={status === o.v ? "is-on" : ""} onClick={() => setStatus(o.v)}>{o.l}</button>
          ))}
        </div>
      </label>
      <label className="field">
        <span>Category</span>
        <div className="seg">
          {CATEGORIES.map((c) => (
            <button key={c.id} className={category === c.id ? "is-on" : ""} onClick={() => setCategory(c.id)}>{c.label}</button>
          ))}
        </div>
      </label>
      <div className="modal__actions">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn btn--primary" onClick={submit} disabled={!name.trim()}>Create</button>
      </div>
    </Modal>
  );
}

function ClientMenu({ client, onClose, onChanged, onDeleted }) {
  const move = async (patch) => {
    await API.updateClient(client.id, patch);
    onChanged();
  };
  const remove = async () => {
    if (!confirm(`Delete "${client.name}" and all its workflows + SOPs?`)) return;
    await API.deleteClient(client.id);
    onDeleted();
  };
  const otherStatus = client.status === "current" ? "past" : "current";
  return (
    <Modal title={`Manage: ${client.name}`} onClose={onClose}>
      <div className="menu-row">
        <span className="menu-row__label">Move to</span>
        <button className="btn" onClick={() => move({ status: otherStatus })}>
          {otherStatus === "current" ? "Current Clients" : "Past Clients"}
        </button>
      </div>
      <div className="menu-row">
        <span className="menu-row__label">Category</span>
        <div className="seg">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={client.category === c.id ? "is-on" : ""}
              onClick={() => move({ category: c.id })}
            >{c.label}</button>
          ))}
        </div>
      </div>
      <hr className="menu-divider" />
      <div className="menu-row">
        <button className="btn btn--danger" onClick={remove}>Delete folder</button>
      </div>
    </Modal>
  );
}

// ─── Dashboard root ───────────────────────────────────────────────────────
function Dashboard({ onOpenClient, onNewWorkflow }) {
  const [clients, setClients] = useDashState([]);
  const [selection, setSelection] = useDashState({ status: "current", category: null });
  const [sort, setSort] = useDashState("updated");
  const [query, setQuery] = useDashState("");
  const [showNew, setShowNew] = useDashState(false);
  const [menuClient, setMenuClient] = useDashState(null);

  const refresh = () => API.listClients().then(setClients);
  useDashEffect(() => { refresh(); }, []);

  const filtered = useDashMemo(() => {
    let xs = clients.filter((c) => c.status === selection.status);
    if (selection.category) xs = xs.filter((c) => c.category === selection.category);
    if (query.trim()) {
      const q = query.toLowerCase();
      xs = xs.filter((c) => c.name.toLowerCase().includes(q));
    }
    xs = [...xs];
    if (sort === "az") xs.sort((a, b) => a.name.localeCompare(b.name));
    else if (sort === "za") xs.sort((a, b) => b.name.localeCompare(a.name));
    else if (sort === "updated") xs.sort((a, b) => b.updatedAt - a.updatedAt);
    else if (sort === "created") xs.sort((a, b) => b.createdAt - a.createdAt);
    return xs;
  }, [clients, selection, query, sort]);

  const breadcrumbs = [
    { label: "Dashboard", id: "root" },
    { label: selection.status === "current" ? "Current Clients" : "Past Clients", id: "status" },
    selection.category ? { label: CATEGORIES.find((c) => c.id === selection.category).label, id: "cat" } : null
  ].filter(Boolean);

  const title = selection.category
    ? `${CATEGORIES.find((c) => c.id === selection.category).label}`
    : selection.status === "current" ? "Current Clients" : "Past Clients";
  const subtitle = selection.category
    ? `${selection.status === "current" ? "Current" : "Past"} clients in ${title.toLowerCase()}`
    : "All categories";

  return (
    <div className="dash">
      <DashHeader
        onNewWorkflow={onNewWorkflow}
        breadcrumbs={breadcrumbs}
        onCrumbClick={(c) => { if (c.id === "cat") setSelection((s) => ({ ...s, category: null })); }}
      />
      <div className="dash__body">
        <Sidebar clients={clients} selection={selection} onSelect={setSelection} />
        <main className="dash__main">
          <FolderToolbar
            count={filtered.length}
            sort={sort} onSort={setSort}
            query={query} onQuery={setQuery}
            onNewClient={() => setShowNew(true)}
            title={title}
            subtitle={subtitle}
          />
          <ClientGrid
            clients={filtered}
            onOpen={onOpenClient}
            onMenu={(c) => setMenuClient(c)}
          />
        </main>
      </div>

      {showNew ? (
        <NewClientModal
          onClose={() => setShowNew(false)}
          onCreated={(c) => { setShowNew(false); refresh(); }}
        />
      ) : null}
      {menuClient ? (
        <ClientMenu
          client={menuClient}
          onClose={() => setMenuClient(null)}
          onChanged={() => { refresh(); API.listClients().then((cs) => setMenuClient(cs.find((x) => x.id === menuClient.id) || null)); }}
          onDeleted={() => { setMenuClient(null); refresh(); }}
        />
      ) : null}
    </div>
  );
}

window.Dashboard = Dashboard;
window.relTime = relTime;
window.CATEGORIES = CATEGORIES;
