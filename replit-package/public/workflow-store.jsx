// Workflow store — mutable state + undo history.
// Holds an immutable copy of the workflow; mutations produce new copies and
// push to a history stack. Subscribers get notified.

const WorkflowStore = (() => {
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let state = clone(WORKFLOW);
  let history = [];
  let future = [];
  const subs = new Set();

  const notify = () => subs.forEach((fn) => fn(state));

  const commit = (next) => {
    history.push(state);
    if (history.length > 50) history.shift();
    future = [];
    state = next;
    notify();
  };

  const get = () => state;
  const subscribe = (fn) => { subs.add(fn); return () => subs.delete(fn); };

  // ─── Mutations ──
  const findStage = (s, id) => s.stages.find((x) => x.id === id);

  const addNode = (stageId, atIndex, node) => {
    const next = clone(state);
    const stage = findStage(next, stageId);
    if (!stage) return;
    const id = node.id || `n-${Math.random().toString(36).slice(2, 8)}`;
    stage.nodes.splice(atIndex, 0, { ...node, id });
    commit(next);
  };

  const updateNode = (stageId, nodeId, patch) => {
    const next = clone(state);
    const stage = findStage(next, stageId);
    if (!stage) return;
    const walk = (arr) => {
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].id === nodeId) { arr[i] = { ...arr[i], ...patch }; return true; }
        if (arr[i].type === "branch") {
          for (const col of arr[i].branches) if (walk(col)) return true;
        }
      }
      return false;
    };
    walk(stage.nodes);
    commit(next);
  };

  const deleteNode = (stageId, nodeId) => {
    const next = clone(state);
    const stage = findStage(next, stageId);
    if (!stage) return;
    const walk = (arr) => {
      for (let i = 0; i < arr.length; i++) {
        if (arr[i].id === nodeId) { arr.splice(i, 1); return true; }
        if (arr[i].type === "branch") {
          for (const col of arr[i].branches) if (walk(col)) return true;
        }
      }
      return false;
    };
    walk(stage.nodes);
    commit(next);
  };

  const moveNode = (fromStageId, nodeId, toStageId, toIndex) => {
    const next = clone(state);
    const fromStage = findStage(next, fromStageId);
    const toStage = findStage(next, toStageId);
    if (!fromStage || !toStage) return;
    let removed = null;
    const idx = fromStage.nodes.findIndex((n) => n.id === nodeId);
    if (idx >= 0) {
      [removed] = fromStage.nodes.splice(idx, 1);
    }
    if (!removed) return;
    let insertAt = toIndex;
    if (fromStageId === toStageId && idx < toIndex) insertAt -= 1;
    toStage.nodes.splice(insertAt, 0, removed);
    commit(next);
  };

  const renameStage = (stageId, name) => {
    const next = clone(state);
    const stage = findStage(next, stageId);
    if (!stage) return;
    stage.name = name;
    commit(next);
  };

  const addStage = () => {
    const next = clone(state);
    next.stages.push({
      id: `stage-${Math.random().toString(36).slice(2, 8)}`,
      name: "New Stage",
      nodes: []
    });
    commit(next);
  };

  const deleteStage = (stageId) => {
    const next = clone(state);
    next.stages = next.stages.filter((s) => s.id !== stageId);
    commit(next);
  };

  const splitIntoBranches = (stageId, nodeId, count = 2) => {
    const next = clone(state);
    const stage = findStage(next, stageId);
    if (!stage) return;
    const idx = stage.nodes.findIndex((n) => n.id === nodeId);
    if (idx < 0) return;
    const branches = Array.from({ length: count }, () => [
      { id: `n-${Math.random().toString(36).slice(2, 8)}`, type: "task", title: "New Step", body: "" }
    ]);
    stage.nodes.splice(idx + 1, 0, {
      id: `b-${Math.random().toString(36).slice(2, 8)}`,
      type: "branch",
      branches
    });
    commit(next);
  };

  const undo = () => {
    if (!history.length) return;
    future.push(state);
    state = history.pop();
    notify();
  };

  const redo = () => {
    if (!future.length) return;
    history.push(state);
    state = future.pop();
    notify();
  };

  const replaceAll = (newWorkflow) => {
    history.push(state);
    state = clone(newWorkflow);
    future = [];
    notify();
  };

  return {
    get, subscribe,
    addNode, updateNode, deleteNode, moveNode,
    renameStage, addStage, deleteStage,
    splitIntoBranches,
    undo, redo, replaceAll,
    canUndo: () => history.length > 0,
    canRedo: () => future.length > 0
  };
})();

window.WorkflowStore = WorkflowStore;

// React hook
function useWorkflow() {
  const [, force] = React.useState(0);
  React.useEffect(() => WorkflowStore.subscribe(() => force((x) => x + 1)), []);
  return WorkflowStore.get();
}
window.useWorkflow = useWorkflow;
