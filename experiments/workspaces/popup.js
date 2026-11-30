"use strict";
// Experimental UI only. Group IDs are queried live, never persisted as IDs.
const PREFIX = "WS: ";
const $ = id => document.getElementById(id);
let windowId;
let busy = false;
const managed = group => (group.title || "").startsWith(PREFIX);
const groups = async () => (await chrome.tabGroups.query({windowId})).filter(managed);
const activeTab = async () => (await chrome.tabs.query({windowId, active:true}))[0];
async function switchTo(id) {
  const all = await groups();
  if (!all.some(g => g.id === id)) throw Error("Workspace no longer exists.");
  const tabs = await chrome.tabs.query({windowId, groupId:id});
  if (!tabs.length) throw Error("Workspace is empty.");
  // Expand and activate before collapsing others: never collapse the active tab.
  await chrome.tabGroups.update(id,{collapsed:false});
  const target = tabs.find(t => t.active) || tabs.reduce((a,b) => (b.lastAccessed || 0) > (a.lastAccessed || 0) ? b : a);
  await chrome.tabs.update(target.id,{active:true});
  for (const g of all) if (g.id !== id) await chrome.tabGroups.update(g.id,{collapsed:true});
}
async function run(fn) {
  if (busy) return;
  busy = true;
  $("status").textContent = "";
  document.querySelectorAll("button").forEach(b => b.disabled = true);
  try { await fn(); }
  catch(e) { $("status").textContent = e.message || String(e); }
  finally {
    busy = false;
    try { await render(); } catch(e) { $("status").textContent = e.message; }
    document.querySelector("#create button").disabled = false;
  }
}
function button(text, action, label) {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = text; b.title = label; b.setAttribute("aria-label",label);
  b.addEventListener("click", () => run(action)); return b;
}
async function render() {
  const all = await groups(), active = await activeTab();
  $("spaces").replaceChildren();
  for (const g of all) {
    const name = g.title.slice(PREFIX.length);
    const row = document.createElement("div"); row.className = "space";
    const count = (await chrome.tabs.query({windowId,groupId:g.id})).length;
    const select = button(name + " (" + count + ")", () => switchTo(g.id), "Switch to "+name);
    select.className = "switch" + (active?.groupId === g.id ? " active" : "");
    const move = button("Move", async () => {
      const t = await activeTab();
      if (!t || t.pinned) throw Error("Select an unpinned tab first.");
      await chrome.tabs.group({tabIds:t.id,groupId:g.id});
      await switchTo(g.id);
    }, "Move current tab to "+name);
    const rename = button("Edit", async () => {
      const value = prompt("Workspace name",name)?.trim();
      if (!value) return;
      if (value.length > 60) throw Error("Name must be 60 characters or fewer.");
      if ((await groups()).some(x => x.id !== g.id && x.title === PREFIX+value)) throw Error("Name already exists.");
      await chrome.tabGroups.update(g.id,{title:PREFIX+value});
    }, "Rename "+name);
    const remove = button("×", async () => {
      if (!confirm("Remove workspace without closing its tabs?")) return;
      const tabs = await chrome.tabs.query({windowId,groupId:g.id});
      if (tabs.length) await chrome.tabs.ungroup(tabs.map(t=>t.id));
    }, "Remove "+name);
    row.append(select,move,rename,remove); $("spaces").append(row);
  }
}
$("create").addEventListener("submit", e => {
  e.preventDefault();
  run(async () => {
    const name = $("name").value.trim();
    if (!name || name.length > 60) throw Error("Enter a name up to 60 characters.");
    if ((await groups()).some(g => g.title === PREFIX+name)) throw Error("Name already exists.");
    const tab = await chrome.tabs.create({windowId,active:true});
    const id = await chrome.tabs.group({tabIds:tab.id});
    await chrome.tabGroups.update(id,{title:PREFIX+name,color:"blue"});
    $("name").value = "";
    await switchTo(id);
  });
});
(async () => {
  try {
    const win = await chrome.windows.getCurrent();
    if (win.incognito || win.type !== "normal") throw Error("Use a normal browser window.");
    windowId = win.id;
    await render();
  } catch(e) {
    $("status").textContent = e.message;
    document.querySelector("#create button").disabled = true;
  }
})();