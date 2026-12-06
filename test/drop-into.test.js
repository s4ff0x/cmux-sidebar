import { test } from "node:test";
import assert from "node:assert/strict";
import { mountSidebar, workspaces, group } from "./harness.js";

const groupOps = (sb) => sb.take().filter((a) => a.method.startsWith("workspace.group."));
const lit = (sb) => sb.rows().filter((r) => r.background === "#4C9EEB4D").map((r) => r.text);

// Work > API (only its title, no rows yet), Web; Archive at the top level; "loose" ungrouped.
const tree = (over = {}) => ({
  workspaces: workspaces(
    { id: "w", title: "Work", group: "gW" },
    { id: "a", title: "Work/API", group: "gA" },
    { id: "b", title: "Work/Web", group: "gB" },
    { id: "b1", title: "web-one", group: "gB" },
    { id: "r", title: "Archive", group: "gR" },
    { id: "x", title: "loose" },
  ),
  groups: [group("gW", "Work", "w"), group("gA", "Work/API", "a", over.gA), group("gB", "Work/Web", "b"),
    group("gR", "Archive", "r", over.gR)],
});

test("a row dropped right under an empty group's title joins it, whatever the pointer side", () => {
  for (const side of ["above", "below"]) {
    const sb = mountSidebar(tree());
    assert.deepEqual(sb.outline(), ["Work", "  API", "  Web", "    web-one", "Archive", "loose"]);
    sb.drop("x", 2, { side }); // [Work, API, | Web, ...]
    assert.deepEqual(groupOps(sb).map((a) => a.params.group_id), ["gA"], side);
  }
});

test("the row lands right after the group's title in the tabs", () => {
  const sb = mountSidebar(tree());
  sb.drop("x", 2, { side: "below" });
  const re = sb.take().find((a) => a.method === "workspace.reorder");
  assert.deepEqual(re.params, { workspace_id: "x", index: "2" });
});

test("with dropIntoCollapsed, a row dropped right under a collapsed group's title joins it and opens the group", () => {
  const sb = mountSidebar(tree({ gR: { collapsed: true } }), { dropIntoCollapsed: true });
  sb.drop("x", 7, { side: "above" }); // [..., Archive, |]
  const ops = groupOps(sb);
  assert.deepEqual(ops, [
    { method: "workspace.group.expand", params: { group_id: "gR" } },
    { method: "workspace.group.add", params: { group_id: "gR", workspace_id: "x" } },
  ]);
});

test("a group dropped right under another group's title nests into it with its subtree", () => {
  const sb = mountSidebar(tree());
  // Without Work's header: [API, Web, web-one, end Web, end Work, Archive, | loose]
  sb.drop("h:g:gW", 6, { side: "below" });
  const renames = sb.take().filter((a) => a.method === "workspace.group.rename").map((a) => [a.params.group_id, a.params.name]);
  assert.deepEqual(renames, [["gW", "Archive/Work"], ["gA", "Archive/Work/API"], ["gB", "Archive/Work/Web"]]);
});

test("with dropIntoCollapsed, a group dropped right under a collapsed group's title nests into it too", () => {
  const sb = mountSidebar(tree({ gR: { collapsed: true } }), { dropIntoCollapsed: true });
  sb.drop("h:g:gW", 6, { side: "below" });
  const renames = sb.take().filter((a) => a.method === "workspace.group.rename").map((a) => a.params.name);
  assert.deepEqual(renames, ["Archive/Work", "Archive/Work/API", "Archive/Work/Web"]);
});

test("a dragged group lights up the group it would go into, never one of its own", () => {
  const sb = mountSidebar(tree());
  sb.dragOver("h:g:gW", 6);
  assert.deepEqual(lit(sb), ["Archive"]);
  sb.dragOver("h:g:gW", 1); // under its own API
  assert.deepEqual(lit(sb), []);
  sb.dragEnd();
  assert.deepEqual(lit(sb), []);
});

// Three collapsed top-level groups, one row each.
const collapsedTree = () => ({
  workspaces: workspaces(
    { id: "a", title: "Alpha", group: "gA" },
    { id: "a1", title: "alpha-one", group: "gA" },
    { id: "b", title: "Beta", group: "gB" },
    { id: "b1", title: "beta-one", group: "gB" },
    { id: "c", title: "Gamma", group: "gC" },
    { id: "c1", title: "gamma-one", group: "gC" },
    { id: "x", title: "loose" },
  ),
  groups: [group("gA", "Alpha", "a", { collapsed: true }), group("gB", "Beta", "b", { collapsed: true }),
    group("gC", "Gamma", "c", { collapsed: true })],
});

test("by default collapsed groups stay reorderable: a group dropped under a collapsed title only moves", () => {
  const sb = mountSidebar(collapsedTree());
  sb.drop("h:g:gC", 1);
  assert.deepEqual(sb.take().map((a) => a.method), ["workspace.reorder_many"]);
});

test("by default a loose row dropped between or below collapsed groups stays loose", () => {
  for (const index of [1, 2]) {
    const sb = mountSidebar(collapsedTree());
    sb.drop("x", index, { side: "above" });
    assert.deepEqual(groupOps(sb), [], "index " + index);
  }
});

test("by default a dragged group doesn't light up a collapsed group", () => {
  const sb = mountSidebar(collapsedTree());
  sb.dragOver("h:g:gC", 1);
  assert.deepEqual(lit(sb), []);
});
