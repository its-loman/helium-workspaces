# Workspaces interaction experiment

This is an unpacked Manifest V3 extension, not a native Helium patch. It tests the
create/switch/move/rename/remove interaction using Chromium's existing tab groups.
It never closes tabs, changes cookies, reads page content or sends network requests.
No persistent extension IDs are stored. Group restoration depends on browser
session restoration. Prefix WS: is reserved for experiment groups in the current
window; existing groups with that prefix will be treated as workspaces.

## Try it

1. Clone the feat/workspaces-prototype branch.
2. Use a disposable Helium profile or test window, not your daily session.
3. Open chrome://extensions, enable Developer mode, and choose Load unpacked.
4. Select experiments/workspaces (this folder). Open the toolbar extension.
5. Create two workspaces, move an unpinned tab, switch, rename, remove and verify
   that the original tabs remain open. Test both horizontal and vertical tabs.
6. Enable session restore and restart the test profile to check group restoration.
7. Remove the extension when finished; groups remain ordinary browser tab groups.

Limitations: collapsed group headers and ungrouped/pinned tabs remain visible.
Empty groups disappear. New tabs are not automatically assigned. There is no
workspace-specific pinning, cross-window synchronization, or native selector.
This experiment is not a replacement for native workspaces.

## Native implementation direction

The fork pins Chromium 158.0.8127.88. Use Helium's platform development build
and quilt workflow (see ../../CONTRIBUTING.md). The current persistent pins
controller demonstrates per-tab session extra data and the lazy session restore
patch demonstrates deferred loading. A native implementation should store stable
workspace IDs in tab session extra data, workspace metadata in profile prefs, and
active workspace in window session data; filter both tab presentation and tab
selection/navigation, not just paint. Preserve global persistent pins initially.
Test drag, splits, multi-selection, close/undo, restart and keyboard traversal.
Do not submit this extension as a native upstream patch. Maintainers require
approval of nontrivial features first and contributors must understand their code.
