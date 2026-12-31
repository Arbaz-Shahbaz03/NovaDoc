// Ayesha. Same-origin tabs exchange presence and text offsets, never document HTML.
(() => {
  const bus = window.BroadcastChannel && new BroadcastChannel("novadoc.presence.v2");
  const tab = crypto.randomUUID(),
    peers = new Map();
  const content = document.querySelector("#edContent"),
    page = document.querySelector("#edPage");
  let id = null,
    offset = null;
  function send(kind = "here") {
    if (id && bus) bus.postMessage({ id, tab, kind, offset, user: NovaAuth.current() });
  }
  function point(position) {
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (position <= node.length) {
        const range = new Range();
        range.setStart(node, position);
        range.collapse(true);
        return range.getBoundingClientRect();
      }
      position -= node.length;
    }
  }
  function paint() {
    const list = document.querySelector("#peers");
    list.replaceChildren();
    page.querySelectorAll(".peer-caret").forEach((el) => el.remove());
    for (const [key, p] of peers) {
      if (Date.now() - p.seen > 12000) {
        peers.delete(key);
        continue;
      }
      const badge = document.createElement("span");
      badge.textContent = NovaAuth.name(p.user);
      badge.title = p.user;
      badge.className = "peer peer" + (key.charCodeAt(0) % 3);
      list.append(badge);
      if (p.offset == null) continue;
      const rect = point(p.offset);
      if (!rect?.height) continue;
      const caret = badge.cloneNode(true),
        box = page.getBoundingClientRect();
      const scale = box.width / page.offsetWidth;
      caret.classList.add("peer-caret");
      caret.style.left = (rect.left - box.left) / scale + "px";
      caret.style.top = (rect.top - box.top) / scale + "px";
      page.append(caret);
    }
    document.querySelector("#connection").textContent =
      bus && !NovaDocStorage.temporary ? peers.size + 1 + " online · local tabs" : "Single tab";
  }
  if (bus)
    bus.onmessage = ({ data: p }) => {
      if (!id || p.id !== id || p.tab === tab) return;
      if (p.kind === "away") peers.delete(p.tab);
      else peers.set(p.tab, { ...p, seen: Date.now() });
      if (p.kind === "join") send();
      paint();
    };
  document.addEventListener("selectionchange", () => {
    const s = getSelection();
    if (!id || !s.rangeCount || !content.contains(s.focusNode)) return;
    const r = new Range();
    r.selectNodeContents(content);
    r.setEnd(s.focusNode, s.focusOffset);
    offset = r.toString().length;
    send();
  });
  window.addEventListener("pagehide", () => send("away"));
  setInterval(() => {
    if (id) {
      send();
      paint();
    }
  }, 3500);
  window.NovaPresence = {
    join(next) {
      send("away");
      id = next;
      offset = null;
      peers.clear();
      send("join");
      paint();
    },
  };
})();
