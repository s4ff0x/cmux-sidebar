# cmux-sidebar

A custom left sidebar for [cmux](https://cmux.com) that turns its flat workspace groups into a
nested tree and shows which coding agents are working and which are done.

![cmux-sidebar: nested groups, orange and green agent dots, a collapsed group that still lists its active workspaces](docs/demo.gif)

- **Nested groups.** Name a group `Work/Backend/API` and it shows as a tree you can fold.
- **Agent dots.** Orange while an agent works; green when it finished while you were in another
  workspace, until you open it.
- **Folding keeps active work visible.** A collapsed group still lists its working and finished
  workspaces.
- **Active and Favorites filters**, title colors, multi-select with bulk close, drag and drop.

Paste this into a **cmux terminal** to install:

```sh
curl -fsSL https://github.com/s4ff0x/cmux-sidebar/releases/latest/download/install.sh | sh
```

Tested with Claude Code and omp; other agents that cmux hooks into should work too
([details](#supported-agents)). Needs cmux 0.64.25 or newer.

> **Beta.** Used daily, but expect rough edges. Please
> [open an issue](https://github.com/s4ff0x/cmux-sidebar/issues) with your cmux version
> (`cmux --version`) when something looks wrong.

It runs on the cmux JS custom-sidebar runtime (one file in `~/.config/cmux/sidebars/`) and is a
fork of the upstream
[`Examples/CustomSidebars/workspaces.js`](https://github.com/manaflow-ai/cmux/blob/main/Examples/CustomSidebars/workspaces.js).
It keeps that example's behavior: select on click, inline rename (double-click), close, unread
badge, multi-select (⌘-click / ⇧-click), Close Others, and drag-and-drop.

Why I built it and how the performance work went:
[mendelson.dev/work/cmux-sidebar](https://mendelson.dev/work/cmux-sidebar/).

## Features

- **Nested groups.** Workspace groups nest by name (see below), each level indented and
  independently collapsible.
- **Activity dots.** Orange marks a workspace whose coding agent is really working, mid-turn or
  with a running subagent. Waiting for input, idle, and ended are not working. Green marks a
  workspace whose turn **finished while you were elsewhere**; it stays green until you open that
  workspace. A group header shows its own anchor workspace's dot; headers show no counts. cmux
  can keep a session at "working" after it went quiet (an interrupted Claude Code turn, an omp
  turn with a background job pending, a session restarted in the same terminal); the sidebar
  works around that, see [Supported agents](#supported-agents).
- **Group activity summary (optional, off by default).** `groupActivity: true` in **Settings**
  (below) shows `2 running` and `1 waiting` at the right of each group header: workspaces with a
  working agent and workspaces whose agent needs input, over the group's whole subtree, also
  while it is collapsed. Nothing shows for a quiet group.
- **Subagent tree (optional, off by default).** `subagentTree: true` in **Settings** (below)
  lists a session's subagents (cmux's `agents[].children`: Claude Code Agent/Task runs, omp and
  Pi subagents) under its workspace row, up to the 4 most recent: an orange dot and the elapsed
  time while one runs, a green check once it settles, until cmux prunes it. They are fixed rows
  of their own in the list; while the setting is off nothing is computed or mounted for them.
  cmux learns about Claude Code subagents from its hooks, so a background subagent
  (`run_in_background`) shows as settled as soon as its launch returns.
- **Row titles follow the agent's pane.** cmux names a workspace after its focused pane, so a
  split with a shell, a dev server or a file viewer in front hides the title the agent
  generates. The row shows the agent pane's title instead while the focused pane hosts no agent.
  A workspace you renamed keeps its name. In the rename editor, Return on the unchanged name
  changes nothing (a rename would pin the generated title as a custom one).
- **Recently finished clock (optional, off by default).** Turn it on in **Settings** (below).
  A green clock icon before the title marks a workspace whose agent finished a turn less than an
  hour ago, whether you were there or elsewhere. It hides an hour after the latest finish, and
  opening the workspace (in the sidebar or anywhere in cmux) restarts that hour. Marking it
  important or a new turn never clear it. During a new turn the clock stays beside the orange
  dot, and that turn's finish starts a new hour. A group header shows its anchor workspace's
  clock. It survives a sidebar mount in most cases (see the limits below). The sidebar tracks
  finishes while the clock is off, so turning it on shows the clocks of the last hour at once.
- **Settings.** Set them in the `SETTINGS` block at the top of
  `~/.config/cmux/sidebars/cmux-sidebar.js`: `recentClock: true` turns on the recently finished
  clock, `groupActivity: true` the group activity summary. An update replaces that file, so set them again after updating. The Settings page is
  hidden for now: `settingsPage: true` shows a gear at the right of the top bar that opens it in
  place of the list, with the recently finished clock toggle. The cmux sidebar runtime has no
  storage, so a change made on that page lasts until the sidebar mounts again (cmux launch, a
  source edit, a sidebar switch).
- **Sidebar Guide.** The `?` at the right of the top bar, or **Sidebar Guide** at the end of any
  right-click menu, shows a short guide to every icon, the top bar and the mouse, in place of the
  list. Click the guide (or the `?`) to close it.
- **Filters.** Two toggle chips sit at the top of the sidebar:
  - **Active · N** shows only workspaces with an orange or green dot.
  - **Favorites · N** shows only favorite workspaces.

  Filters work on the tree in place. Workspace rows that don't match are hidden, but every
  group header stays, with its collapse state, `+` button, and menu, so you can keep creating
  workspaces. With both chips on, a workspace shows if it matches either. The open workspace
  always shows: one you just created or opened stays until you open another, then hides if it
  doesn't match. If no row matches, a dim message under the headers says so. Filter state is
  local and resets when the sidebar mounts.
- **New workspaces open at once.** A group's `+` (or **New Workspace in Group**) and a
  double-click on the empty area open the new workspace as soon as cmux creates it.
- **Favorites.** Right-click a workspace → **Favorite** / **Unfavorite**. A favorite shows a red
  bookmark before its title. A favorite is the native cmux pin, so it persists, the built-in
  sidebar shows it as pinned, and cmux keeps it at the top of the tab order.
- **Title color.** Right-click a workspace → **Title Color** draws its title in Red, Orange,
  Yellow, Green, Teal, Blue, Purple, or Pink; **None** clears it. With a multi-selection, every
  selected row takes the color. The title color is the native cmux workspace color, so it
  persists, and the built-in sidebar shows it as the workspace's border. A color set outside this
  sidebar (the built-in sidebar, `cmux workspace-action set-color`) colors the title too.
- **Important.** Right-click a workspace → **Mark as Important** / **Unmark Important**: a
  shortcut for **Title Color → Red** / **None**. An important workspace keeps its place (it is a
  color, not a pin). cmux's own named Red (`#C0392B`) counts as important too and is drawn in the
  same red.
- **Collapse keeps active work visible.** A collapsed group hides everything except working and
  finished-unopened workspaces, listed under its header with a dim breadcrumb (`Backend › API ›`)
  when they come from a subgroup.
- **Create inside a group.** Use the hover `+` on a group header, or right-click →
  **New Workspace in Group**. Right-click a workspace → **Move to Group** lists the full tree.
- **Group folders.** Right-click a group → **Folder** → **Use …** picks one of the working
  directories of the group's workspaces; the group's `+` and **New Workspace in Group** then open
  the new workspace in that folder instead of the anchor workspace's directory. A subgroup without
  a folder of its own uses its parent's (the menu shows it as inherited); **Remove Folder** clears
  it. The runtime has no storage, so the folder is kept as a `@folder|<path>` line in the group
  anchor workspace's description, where it persists with the workspace.
- **Create at the top level.** Double-click the empty space under the list, as in the built-in
  sidebar: a new workspace opens at the end of the list, outside every group. cmux puts a custom
  sidebar inside a scroll view, so no view can reach down to the bottom edge; the empty area is a
  160 pt band under the last row instead.
- **Multi-select.** ⇧-click selects a range of rows: from the open workspace, or from your last
  click while a selection is already open. ⌘-click adds or removes one row. While 2 or more rows
  are selected, a **✕ Close N** chip shows at the right of the top bar and closes them all in one
  click; right-click a selected row → **Close N Workspaces** does the same. While that chip or
  its spinner shows, the **Active** and **Favorites** chips show only their counts, so the bar
  fits a narrow sidebar. ⌘W cannot close them: cmux sends custom sidebars no key events, and ⌘W
  is cmux's own **Close Tab**, which closes the focused terminal tab.
- **Drag and drop.** Drag a row to reorder it, or into or out of a group. While you drag, the
  group the row will land in lights up blue: its header strongly, its rows lightly; nothing lights
  up for the top level. Below each open group's last row sits a thin gap: drop the row past it to
  leave the group. Where several groups end together, each gap below steps out one more level.
  At a group's last row the pointer's X position still works too: drag left to land one level out.
- **Bulk close is one step.** Closing several workspaces hides them all at once. Until cmux has
  closed every one, a spinner shows in the top bar and the list stays still and dimmed, ignoring
  clicks and drags, so rows never vanish one by one or jump. If the open workspace is among
  them, the nearest remaining row opens first. A workspace cmux still lists after 30 seconds
  shows again.
- **Closing never asks.** cmux refuses a plain close for a favorite (pinned) workspace or one
  with a running process, so a close from this sidebar (✕, menu, or chip) unpins the favorite
  and forces the close. That ends whatever runs in the workspace, an agent included, without a
  prompt. If cmux still lists the workspace 5 seconds later, its row shows again, so a close that
  failed never looks like one that worked.

## Install

Paste this into a **cmux terminal**:

```sh
curl -fsSL https://github.com/s4ff0x/cmux-sidebar/releases/latest/download/install.sh | sh
```

This downloads the latest release into `~/.config/cmux/sidebars/cmux-sidebar.js`, validates it,
and switches the left sidebar to it. Run it from a cmux terminal: by default cmux accepts CLI
commands only from processes it started. From any other terminal the file is still installed;
then right-click the sidebar button in cmux and pick **cmux-sidebar**.

Requirements: cmux 0.64.25 or newer (tested on 0.64.25, 0.65.1 and 0.65.2), with Custom Sidebars enabled
(the default; **Settings → Custom Sidebars**).

- **Update:** run the same command again.
- **Pin a version:** `curl -fsSL https://github.com/s4ff0x/cmux-sidebar/releases/latest/download/install.sh | sh -s -- --version v0.1.0-beta`
  ([releases](https://github.com/s4ff0x/cmux-sidebar/releases)).
- **Uninstall:** `curl -fsSL https://github.com/s4ff0x/cmux-sidebar/releases/latest/download/install.sh | sh -s -- --uninstall`,
  then pick another sidebar from the sidebar button's right-click menu.
- **Without the script:** download `cmux-sidebar.js` from a
  [release](https://github.com/s4ff0x/cmux-sidebar/releases), put it in
  `~/.config/cmux/sidebars/`, and pick it from the sidebar button's right-click menu.

If a file named `cmux-sidebar.js` that this installer did not write is already there, it is moved
to a timestamped `.bak` first. If the new file fails `cmux sidebar validate`, the previous one is
put back.

## Supported agents

The activity dots read the coding-agent sessions that cmux tracks through its agent hooks. cmux
exposes no process information to sidebars, so an agent without hooks never shows as working.

**Tested:**

- **Claude Code:** works out of the box; the cmux Claude wrapper injects its hooks. Claude Code
  sends no Stop hook when you interrupt a turn (Escape), so cmux keeps the session at "working"
  until the next prompt. The sidebar treats a Claude record with no hook activity for 10 minutes
  as stale: no dot. A working Claude session reports every tool call, so a real turn rarely goes
  quiet that long; one that does loses its dot until its next tool call, and its finish still
  turns green.
- **omp:** install the hooks once with `cmux hooks omp install`, then restart running omp
  sessions (omp loads the hook extension when a session starts). omp sends no Stop hook while a
  turn "will continue" (a background job or subagent still pending), so cmux can keep the
  session at "working" for hours. omp's own terminal title says whose turn it is
  (`tui.titleState`, on by default): `π > topic: title` is your turn, `π ! …` is waiting on
  you. The sidebar reads that title and shows no orange dot for either; a turn that ends this
  way still turns green. With the setting off, the dot follows cmux's record.

For every agent, a terminal tab keeps the records of every session it ever hosted, and a
superseded one (omp `/new`, an agent restarted in the same terminal) can sit at "working" for
good. Only the newest record per terminal tab counts. The stale check runs once a minute, so a
Claude record goes stale between 10 and 11 minutes after its last hook activity.

**Untested, expected to work:** the sidebar reads cmux's generic session status (working, needs
input, idle, ended); only the two workarounds above look at the agent kind. So any agent that
cmux hooks into should show the same dots once its hooks are installed with `cmux hooks setup` (or
`cmux hooks setup <agent>`). As of cmux 0.64.25 that list is Codex, OpenCode, Pi, Gemini, Cursor
CLI, Copilot, Amp, Grok, Kimi Code, Kiro CLI, Rovo Dev, CodeBuddy, Factory, Qoder, Campfire,
and Antigravity; see cmux's
[agent hook docs](https://github.com/manaflow-ai/cmux/blob/main/docs/agent-hooks.md). Reports
for other agents are welcome.

### Limits of the green dot and clock

cmux records no "last opened" or "turn finished" time, so the sidebar watches each workspace go
from working to finished itself and keeps that in memory. That memory starts empty whenever the
sidebar mounts: on cmux launch, when the source file changes, or when you switch to another
sidebar and back (`cmux sidebar reload` with an unchanged file does not remount).

- **Green dots** start empty then: a turn that finished before the mount shows no dot.
- **Clocks** are read back from cmux data then: a workspace gets its clock if its last prompt
  was less than an hour ago and an agent that is now idle or waiting for input was active after
  that prompt (so the prompt got its answer). The hour then runs from that answer, through any
  later turns. The data can't tell in three cases, so they show no clock after a mount: the
  prompt was more than an hour ago (a long turn, or turns that ran on without a new prompt), an
  agent is mid-turn at the mount, or the agent was quit since. A restart from opening the
  workspace lives in memory too, so after a mount the hour runs from the answer again.

Toggling a filter chip remounts rows but not the sidebar, so both survive it. The hour is
measured on the wall clock and checked once a minute, so a clock icon can stay up to a minute past
its hour.

## Nesting convention

cmux groups are flat, so this sidebar encodes the hierarchy in the group **name**, using `/` as
the separator:

| Group name         | Shown as                 |
| ------------------ | ------------------------ |
| `Work`             | `Work`                   |
| `Work/Backend`     | `Backend` under `Work`   |
| `Work/Backend/API` | `API` under `Backend`    |

- Only the leaf segment is shown. Siblings are ordered by tab position.
- If a parent path has no real group (for example `Work/Backend` exists but `Work` does not),
  the sidebar shows a *virtual* header for it. A virtual header's collapse state is local and
  resets when the sidebar reloads.
- Group header menu items:
  - **New Subgroup** creates `<path>/New Group` and opens it for rename.
  - **Rename Group** edits the leaf, and descendants follow. Typing `a/b` nests further.
  - **Move Group Into ›** and **Move to Top Level** move a group together with its subtree.
  - **Ungroup** and **Delete Group** dissolve the group the cmux way: member workspaces are
    kept. Its direct subgroups move up one level.
- Drag a header to move a group with its whole subtree. Drop it right under another group's
  header (or among its rows) to nest it there; past the gaps under a group's last row it moves
  out one level per gap. Dropping at the top level un-nests it.
- Tradeoff: the built-in cmux sidebar shows the full names (`Work/Backend`).

## Development

```sh
git clone https://github.com/s4ff0x/cmux-sidebar.git
cd cmux-sidebar
./install.sh --dev   # symlinks src/cmux-sidebar.js into cmux, so saves hot-reload
npm test            # node:test suite, run against cmux's real SidebarRuntime.js
npm run check       # syntax check
cmux sidebar validate cmux-sidebar
```

The tests load the runtime from the installed app
(`/Applications/cmux.app/.../SidebarRuntime.js`). Override the path with
`CMUX_SIDEBAR_RUNTIME=/path/to/SidebarRuntime.js`.

### Releasing

1. On a Mac with cmux installed, run `npm test` on the commit you want to release (CI cannot:
   the tests need the app's runtime).
2. Tag it and push the tag: `git tag v0.2.0 && git push origin v0.2.0`.
3. `.github/workflows/release.yml` publishes a GitHub Release with `cmux-sidebar.js` and
   `install.sh` attached. The install command always fetches the newest release, so do not
   mark a release as a pre-release unless users should skip it.

### Performance

The cmux runtime re-sends a reactive prop whenever anything it read notifies, and every data
key arrives as a freshly parsed object about once a second. To keep ticks cheap, the sidebar
reads data only through change-only memos (`memo`, `memoJSON`) and gives each workspace its own
signal, so a tick costs ops only for what actually changed. `test/perf.test.js` holds this
budget on a 60-workspace, 3-level fixture: an identical tick sends 0 scene ops (it used to send
about 1144), a clock tick sends 0 while a clock icon is shown, and one agent starting work touches
only its own row and the `Active` count.

Scrolling has a different cost. The host renders the list in a non-lazy SwiftUI `ScrollView`,
and every scroll frame re-processes each rendered scene node (every node carries its own hover
tracking), so scroll cost grows with nodes per row, not with data. Rows therefore mount only what
they show: the activity dot, recently finished clock, favorite bookmark, breadcrumb, and unread
badge mount on demand (a row without a dot keeps the slot as padding; a header's dot and clock
mount the same way), and the dot is one circle. A plain row is 7 nodes
(it was 13), a header 7 (was 9), with the same pixels. On a 102-workspace sidebar this cut the
cmux main thread from about 85% to about 52% busy while scrolling, and SwiftUI's render share
from about 55% to about 29%. The same `test/perf.test.js` holds the per-row node budget.

## License

GPL-3.0-or-later, see [LICENSE](LICENSE). This sidebar is derived from cmux's
`Examples/CustomSidebars/workspaces.js` (Copyright Manaflow, Inc., GPL-3.0-or-later).
