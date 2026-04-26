// Accounts Receivable workflow.
// Node types align with legend: task, email, sms, automation, decision,
// stagechange, meeting, hold, startprocess. (`logic`, `after`, `trigger`, `end`,
// `condition` retained as aliases for backwards compat.)

const WORKFLOW = {
  title: "Accounts Receivable",
  processId: "WF-AR0001",
  client: "Maxfield Property Management",
  steps: 38,
  stages: [
    {
      id: "card-create",
      name: "Card Create",
      sub: "Hybrid Search Location",
      nodes: [
        { id: "cc-trigger", type: "startprocess", label: "Card Create" },
        { id: "cc-logic", type: "automation", title: "Lease Segment", body: "Lease Returns to Compliance Status" }
      ]
    },
    {
      id: "new",
      name: "New",
      nodes: [
        { id: "new-stage", type: "stagechange", label: "Stage Change → New" },
        { id: "new-after", type: "hold", label: "After 1 Day" },
        {
          id: "new-branch",
          type: "branch",
          branches: [
            [
              { id: "new-email-1", type: "email", title: "Email or Text", body: "Notice — Lease Returns to Compliance" }
            ],
            [
              { id: "new-stage-2", type: "stagechange", label: "Stage Change → Daily Balance Due" },
              { id: "new-task-2", type: "task", title: "Update Lease Status", body: "Lease Returns to Compliance: Daily Balance" }
            ]
          ]
        }
      ]
    },
    {
      id: "daily-balance",
      name: "Daily Balance Due",
      nodes: [
        { id: "db-task", type: "task", title: "Task", body: "Run Aged Trial Balance Report — Daily" },
        { id: "db-after", type: "hold", label: "After 7 Days" },
        { id: "db-stage", type: "stagechange", label: "Stage Change → Balance Due >$200" },
        { id: "db-task-2", type: "task", title: "Notify Customer", body: "Balance is due in 7 days" }
      ]
    },
    {
      id: "balance-due",
      name: "Balance Due >$200",
      nodes: [
        { id: "bd-email", type: "email", title: "Email or Text", body: "Past Due Reminder — Balance >$200" },
        { id: "bd-after", type: "hold", label: "After 7 Days" },
        { id: "bd-condition", type: "decision", label: "Is Balance still > $200?" },
        {
          id: "bd-branch",
          type: "branch",
          branches: [
            [
              { id: "bd-stage-yes", type: "stagechange", label: "Stage Change → Delinquent" },
              { id: "bd-task-yes", type: "task", title: "Task", body: "Move account to Delinquent stage" }
            ],
            [
              { id: "bd-task-no", type: "task", title: "Task", body: "Close — balance resolved" }
            ]
          ]
        }
      ]
    },
    {
      id: "delinquent",
      name: "Delinquent",
      nodes: [
        { id: "dq-trigger", type: "startprocess", label: "On Delinquent Entry" },
        { id: "dq-task", type: "task", title: "Task", body: "Notify Account Manager — Delinquent" },
        { id: "dq-after-1", type: "hold", label: "After 3 Days" },
        { id: "dq-email", type: "email", title: "Email or Text", body: "1st Delinquency Notice" },
        { id: "dq-after-2", type: "hold", label: "After 7 Days" },
        { id: "dq-stage", type: "stagechange", label: "Stage Change → 2nd Notice" },
        { id: "dq-email-2", type: "email", title: "Email or Text", body: "2nd Delinquency Notice — Final Demand" },
        { id: "dq-after-3", type: "hold", label: "After 7 Days" },
        { id: "dq-condition", type: "decision", label: "Is Balance Resolved?" },
        {
          id: "dq-branch",
          type: "branch",
          branches: [
            [
              { id: "dq-yes-stage", type: "stagechange", label: "Stage Change → Resolved" }
            ],
            [
              { id: "dq-no-task", type: "task", title: "Escalate", body: "Begin Collections Process", urgent: true }
            ]
          ]
        }
      ]
    },
    {
      id: "reserve-check",
      name: "Reserve Check",
      nodes: [
        { id: "rc-task-1", type: "task", title: "Lease Reserve Check", body: "Determine if Reserve is sufficient to cover Past Due" },
        { id: "rc-email", type: "email", title: "Email or Text", body: "Notify if Reserve is insufficient" },
        { id: "rc-task-2", type: "sms", title: "SMS to Customer", body: "Reserve will be applied to balance" },
        { id: "rc-task-3", type: "automation", title: "Apply Reserve", body: "Auto-apply reserve to outstanding balance" }
      ]
    },
    {
      id: "on-hold",
      name: "On Hold",
      nodes: [
        { id: "oh-task", type: "task", title: "Task", body: "Lease moved to On Hold — Pending Resolution" },
        { id: "oh-after", type: "hold", label: "After 14 Days" },
        { id: "oh-condition", type: "decision", label: "Is the Account Resolved?" },
        {
          id: "oh-branch",
          type: "branch",
          branches: [
            [
              { id: "oh-stage-yes", type: "stagechange", label: "Stage Change → Resolved" },
              { id: "oh-task-yes", type: "task", title: "Reinstate", body: "Lease Returns to Compliance" }
            ],
            [
              { id: "oh-stage-no", type: "stagechange", label: "Stage Change → Terminated" },
              { id: "oh-task-no", type: "task", title: "Move to Terminated", body: "Required Documents to Closed Stage", urgent: true }
            ]
          ]
        }
      ]
    },
    {
      id: "resolved",
      name: "Resolved",
      nodes: [
        { id: "rs-stage", type: "stagechange", label: "Stage Change → Balance Due After Lease Returns" },
        { id: "rs-task", type: "task", title: "Task", body: "Notify Account Manager — Resolved" },
        { id: "rs-end", type: "end", label: "Balance Due", color: "good" }
      ]
    },
    {
      id: "terminated",
      name: "Terminated",
      nodes: [
        { id: "tm-stage", type: "stagechange", label: "Stage Change → Terminated" },
        { id: "tm-end", type: "end", label: "Terminated", color: "bad" }
      ]
    }
  ]
};

// Legend / node-type registry
const NODE_LEGEND = [
  { type: "task",         label: "TASK",              color: "#3b82f6" },
  { type: "email",        label: "EMAIL",             color: "#ef4444" },
  { type: "sms",          label: "SMS",               color: "#0ea5e9" },
  { type: "automation",   label: "AUTOMATION",        color: "#10b981" },
  { type: "decision",     label: "DECISION",          color: "#f59e0b" },
  { type: "stagechange",  label: "STAGE CHANGE",      color: "#6b7280" },
  { type: "meeting",      label: "MEETING",           color: "#8b5cf6" },
  { type: "hold",         label: "HOLD / WAIT",       color: "#f97316" },
  { type: "startprocess", label: "START NEW PROCESS", color: "#ec4899" }
];

window.WORKFLOW = WORKFLOW;
window.NODE_LEGEND = NODE_LEGEND;
