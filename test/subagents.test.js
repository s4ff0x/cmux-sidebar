import { test } from "node:test";
import assert from "node:assert/strict";
import { mountSidebar, workspaces, group, agent } from "./harness.js";

const kids = [
  { id: "c1", label: "Explore the parser", running: true, startedEpoch: 100 },
  { id: "c2", label: "Check the docs", running: false, startedEpoch: 50, endedEpoch: 160 },
];
const ON = { subagentTree: true };
const state = (children = kids, now = 400) => ({
  workspaces: workspaces(
    { id: "g", title: "Work", group: "gG" },
    { id: "w", title: "Session", group: "gG", agents: [agent("working", { children })] },
    { id: "v", title: "Other", group: "gG" },
    { id: "x", title: "loose" },
  ),
  groups: [group("gG", "Work", "g")],
  now,
});

test("subagents list as a tree under their session's row", () => {
  const sb = mountSidebar(state(), ON);
  const out = sb.outline();
  assert.equal(out[0], "Work");
  assert.match(out[1], /Session/);
  assert.match(out[2], /├.*Explore the parser.*5m/);
  assert.match(out[3], /└.*Check the docs.*1m/);
  assert.match(out[4], /Other/);
});

test("a running subagent shows an orange dot, a settled one a green check", () => {
  const sb = mountSidebar(state(), ON);
  const rows = sb.rows();
  const sub = (label) => rows.find((r) => r.text.includes(label));
  assert.equal(sub("Explore the parser").indicator(), "working");
  assert.equal(sub("Check the docs").indicator(), null);
  assert.ok(!sub("Explore the parser").recent());
  sb.setData(state([{ ...kids[0], running: false, endedEpoch: 400 }, kids[1]]));
  assert.equal(sb.rows().find((r) => r.text.includes("Explore the parser")).indicator(), null);
  assert.match(sb.rows().find((r) => r.text.includes("Explore the parser")).text, /5m/); // frozen at its end
});

test("a workspace without subagents gets no extra entries, and a pruned subagent disappears", () => {
  const sb = mountSidebar(state([]), ON);
  assert.deepEqual(sb.outline(), ["Work", "  Session", "  Other", "loose"]);
  sb.setData(state(kids));
  assert.equal(sb.outline().length, 6);
  sb.setData(state([kids[0]]));
  assert.equal(sb.outline().length, 5);
});

test("a row dropped below a session's subagents stays in that session's group", () => {
  const sb = mountSidebar(state(), ON);
  // Without loose: [Work, Session, sub c1, sub c2, Other, end Work]; slot 4 sits below the subagents.
  sb.drop("x", 4);
  assert.deepEqual(sb.take().filter((a) => a.method.startsWith("workspace.group.")),
    [{ method: "workspace.group.add", params: { group_id: "gG", workspace_id: "x" } }]);
});

test("a session row with subagents costs no more than any working row", () => {
  const sb = mountSidebar(state(), ON);
  const plain = sb.renderedNodes(sb.row("Other"));
  const busy = sb.renderedNodes(sb.row("Session"));
  assert.ok(busy <= plain + 1, `session row: ${busy} nodes vs ${plain}`); // the dot only
});

test("off by default: subagents add no entries and no nodes", () => {
  const nodes = (sb) => sb.rows().reduce((n, r) => n + sb.renderedNodes(r), 0);
  const plain = mountSidebar(state([]));
  const sb = mountSidebar(state());
  assert.deepEqual(sb.outline(), ["Work", "  Session", "  Other", "loose"]);
  assert.equal(nodes(sb), nodes(plain));
  sb.setData(state([kids[0]]));
  assert.deepEqual(sb.outline(), ["Work", "  Session", "  Other", "loose"]);
});

test("only the 4 most recent subagents of a session show", () => {
  const many = Array.from({ length: 7 }, (_, i) => ({ id: "k" + i, label: "Job " + i, running: false, startedEpoch: 10, endedEpoch: 20 }));
  const sb = mountSidebar(state(many), ON);
  const subs = sb.outline().filter((l) => /Job/.test(l));
  assert.deepEqual(subs.map((l) => l.match(/Job \d/)[0]), ["Job 3", "Job 4", "Job 5", "Job 6"]);
});
