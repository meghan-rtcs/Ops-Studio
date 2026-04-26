// Transcript intake — now client-aware. Steps:
//   1. Client picker (existing list + "create new")
//   2. Process name + transcript paste/upload
//   3. Parse → returns { workflow, sop }
//   4. Caller routes to SOP review screen
const { useState: useIntakeState, useEffect: useIntakeEffect } = React;

const SAMPLE_TRANSCRIPT = `[Maxfield Property Management — AR Process Discovery Call]

Sarah (Ops Lead): When a new lease comes in we create a card. We tag the lease segment based on whether they're returning to compliance.

Mike (Consultant): Then what?

Sarah: After 1 day in New, we either email about lease compliance, or move them to Daily Balance Due.

Mike: Daily checks?

Sarah: Aged trial balance daily. After 7 days if balance > $200, move to "Balance Due >$200" and notify customer.

Mike: Delinquent flow?

Sarah: After another 7 days check — balance still >$200? Move to Delinquent. Otherwise close out.
Delinquent: notify account manager, 1st notice after 3 days, 2nd notice after 7, then check resolved → Resolved or escalate to collections.

Mike: Reserve check & On Hold?

Sarah: Reserve check is automated — apply if it covers past due. On Hold = under review 14 days, then resolve or terminate.`;

function TranscriptIntake({ presetClient, onParsed, onCancel }) {
  const [step, setStep] = useIntakeState(presetClient ? "input" : "pickClient");
  const [clients, setClients] = useIntakeState([]);
  const [client, setClient] = useIntakeState(presetClient || null);
  const [showCreate, setShowCreate] = useIntakeState(false);
  const [processName, setProcessName] = useIntakeState("");
  const [transcript, setTranscript] = useIntakeState("");

  useIntakeEffect(() => {
    if (!presetClient) API.listClients().then(setClients);
  }, [presetClient]);

  const startParse = async (text, c, p) => {
    setStep("parsing");
    const result = await API.parseTranscript({
      transcript: text,
      processName: p,
      clientName: c.name
    });
    await API.saveTranscript({ clientId: c.id, content: text });
    onParsed({ client: c, workflow: result.workflow, sop: { title: `${p} — Standard Operating Procedure`, content: result.sop } });
  };

  const onSample = () => {
    setProcessName("Accounts Receivable");
    setTranscript(SAMPLE_TRANSCRIPT);
    setTimeout(() => startParse(SAMPLE_TRANSCRIPT, client, "Accounts Receivable"), 50);
  };

  // ─── Parsing state
  if (step === "parsing") {
    return (
      <div className="intake">
        <div className="intake__panel intake__panel--parsing">
          <div className="parser">
            <div className="parser__pulse" />
            <div className="parser__title">Parsing transcript…</div>
            <div className="parser__steps">
              <div className="parser__step is-on">Reading conversation</div>
              <div className="parser__step is-on">Identifying stages & branches</div>
              <div className="parser__step is-on">Drafting SOP</div>
              <div className="parser__step is-on">Building workflow</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── Step 1: Pick or create client
  if (step === "pickClient") {
    const current = clients.filter((c) => c.status === "current");
    const past = clients.filter((c) => c.status === "past");
    return (
      <div className="intake">
        <div className="intake__panel">
          <IntakeBrand title="Pick a client" sub="Which client folder will this workflow be saved to?" />
          <div className="intake__clientList">
            <div className="intake__clientGroup">
              <div className="intake__clientGroupTitle">Current Clients</div>
              {current.length === 0 ? <div className="intake__empty">None yet</div> :
                current.map((c) => (
                  <button key={c.id} className="intake__client" onClick={() => { setClient(c); setStep("input"); }}>
                    <span className={`sb__cat-dot sb__cat-dot--${c.category}`} />
                    <span>{c.name}</span>
                    <span className="intake__clientCat">{CATEGORIES.find((x) => x.id === c.category)?.label}</span>
                  </button>
                ))}
            </div>
            {past.length ? (
              <div className="intake__clientGroup">
                <div className="intake__clientGroupTitle">Past Clients</div>
                {past.map((c) => (
                  <button key={c.id} className="intake__client" onClick={() => { setClient(c); setStep("input"); }}>
                    <span className={`sb__cat-dot sb__cat-dot--${c.category}`} />
                    <span>{c.name}</span>
                    <span className="intake__clientCat">{CATEGORIES.find((x) => x.id === c.category)?.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <div className="intake__actions">
            <button className="btn" onClick={onCancel}>Cancel</button>
            <button className="btn btn--primary" onClick={() => setShowCreate(true)}>+ Create New Client</button>
          </div>
        </div>
        {showCreate ? (
          <NewClientModal
            onClose={() => setShowCreate(false)}
            onCreated={(c) => { setShowCreate(false); setClient(c); setStep("input"); }}
          />
        ) : null}
      </div>
    );
  }

  // ─── Step 2: Transcript
  return (
    <div className="intake">
      <div className="intake__panel">
        <IntakeBrand title="New Workflow from Transcript" sub={`Paste a discovery-call transcript for ${client.name}.`} />
        <div className="intake__chosenClient">
          <span>Saving to:</span>
          <strong>{client.name}</strong>
          <span className={`sb__cat-dot sb__cat-dot--${client.category}`} />
          <em>{CATEGORIES.find((x) => x.id === client.category)?.label}</em>
          {!presetClient ? <button className="intake__changeClient" onClick={() => setStep("pickClient")}>Change</button> : null}
        </div>

        <label className="field">
          <span>Process name</span>
          <input value={processName} onChange={(e) => setProcessName(e.target.value)} placeholder="e.g. Accounts Receivable" />
        </label>

        <label className="field">
          <span>Call transcript</span>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Paste your transcript — speaker turns, raw text, anything works."
            rows={10}
          />
        </label>

        <div className="intake__actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="intake__sample btn" onClick={onSample}>Try with sample transcript</button>
          <button
            className="btn btn--primary"
            disabled={!transcript.trim() || !processName.trim()}
            onClick={() => startParse(transcript, client, processName)}
          >Parse & Build →</button>
        </div>
      </div>
    </div>
  );
}

function IntakeBrand({ title, sub }) {
  return (
    <div className="intake__brand">
      <img
        src="assets/rtcs-logo-light.png"
        alt="Real-Time Consulting Services"
        className="intake__logo"
      />
      <div>
        <h1 className="intake__title">{title}</h1>
        <p className="intake__sub">{sub}</p>
      </div>
    </div>
  );
}

window.TranscriptIntake = TranscriptIntake;
