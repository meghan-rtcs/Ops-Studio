// ─────────────────────────────────────────────────────────────────────────
// RTCS Workflow Builder — Express server
// Job: serve the static frontend from /public and expose /api/parse-transcript
// which calls Anthropic's API to convert a Zoom transcript into a workflow + SOP.
// ─────────────────────────────────────────────────────────────────────────
const express = require("express");
const path = require("path");
const Anthropic = require("@anthropic-ai/sdk").default;

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn("⚠️  ANTHROPIC_API_KEY not set — /api/parse-transcript will fail until you add it to Secrets.");
}
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

app.use(express.json({ limit: "5mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ─── The one and only AI endpoint ────────────────────────────────────────
app.post("/api/parse-transcript", async (req, res) => {
  try {
    const { transcript, processName, clientName } = req.body || {};
    if (!transcript || typeof transcript !== "string") {
      return res.status(400).json({ error: "transcript (string) is required" });
    }

    const systemPrompt = `You are an expert business process analyst for Real-Time Consulting Services, a property management consulting firm.
Given a discovery call transcript, extract the discussed business process and return TWO outputs as a single JSON object:

1. "workflow" — a structured pipeline diagram with this exact shape:
{
  "title": string,
  "client": string,
  "processId": string (short slug like "AR-001"),
  "stages": [
    {
      "id": string,
      "name": string,
      "description": string,
      "color": string (hex like "#B29347"),
      "nodes": [
        { "id": string, "type": "start_process"|"task"|"email"|"sms"|"automation"|"decision"|"hold"|"meeting"|"stage_change", "title": string, "body": string }
      ]
    }
  ]
}
Use "decision" for yes/no branches and "hold" for wait/timer steps. Order stages chronologically.

2. "sop" — a Standard Operating Procedure in Markdown with these sections in order:
   # <Process Name> Workflow
   metadata table (Process Title / Client Name / Process ID / Date Created / Last Updated)
   ## PURPOSE
   ## OUTCOME
   ## SCOPE AND LIMITATIONS  (with **Included** and **Excluded** bullet lists)
   ## WHO IS INVOLVED  (table: Role | Responsibility)
   ## PROCEDURE  (numbered table: Step | Task / Action | Responsible Party | Notes — one row per workflow node, walking every stage)
   ## DECISION LOGIC  (each decision: Yes path / No path)
   ## PIPELINE STAGE SUMMARY  (table: Stage | Description)
   ## EXCEPTIONS & ESCALATION
   ## REFERENCES

The SOP should be detailed and client-ready — full sentences, specific role assignments, concrete trigger conditions. The workflow is the quick visual; the SOP is all the nitty gritty.

Return ONLY valid JSON: {"workflow": {...}, "sop": {"title": "...", "content": "<markdown>"}}`;

    const userPrompt = `Process name (if known): ${processName || "(infer from transcript)"}
Client name: ${clientName || "(infer from transcript)"}

Discovery transcript:
"""
${transcript}
"""

Return the JSON object now.`;

    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 8000,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }]
    });

    const text = msg.content.find((b) => b.type === "text")?.text || "";
    // Strip code fences if the model wrapped it
    const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      // Fallback: try to find the first {...} block
      const m = cleaned.match(/\{[\s\S]*\}/);
      if (!m) throw new Error("Model did not return valid JSON: " + text.slice(0, 200));
      parsed = JSON.parse(m[0]);
    }
    res.json(parsed);
  } catch (err) {
    console.error("[parse-transcript]", err);
    res.status(500).json({ error: err.message || "Internal error" });
  }
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`✅ RTCS Workflow Builder running at http://localhost:${PORT}`);
});
