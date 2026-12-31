// Anosh. One record per document, plus per-account preferences. v2 leaves older demo data intact.
// Document = {id,title,html,owner,created,modified,revision,trashed,sharing:{generalAccess,people,requests}}
(() => {
  const prefix = "nova.v2.",
    memory = new Map();
  let temporary = false;
  try {
    localStorage.getItem(prefix);
  } catch {
    temporary = true;
  }
  function read(key, fallback = null) {
    try {
      const value = temporary ? memory.get(key) : localStorage.getItem(prefix + key);
      return value == null ? fallback : JSON.parse(value);
    } catch {
      throw Error("Cannot read workspace data. Check browser storage.");
    }
  }
  function write(key, value) {
    const data = JSON.stringify(value);
    try {
      if (temporary) memory.set(key, data);
      else localStorage.setItem(prefix + key, data);
    } catch {
      throw Error("Save failed. Free browser storage and retry.");
    }
  }
  const me = () => NovaAuth.current();
  function preference(key, fallback) {
    try {
      return read(key, fallback);
    } catch {
      toast("Could not read a workspace preference. Using the default.");
      return fallback;
    }
  }
  function raw(id) {
    try {
      const doc = read("doc." + id);
      if (doc === null) return null;
      const validPerson = (p) =>
        typeof p?.email === "string" && ["Editor", "Viewer"].includes(p.role);
      if (
        doc.id === id && typeof doc.owner === "string" && typeof doc.title === "string" &&
        typeof doc.html === "string" && Number.isInteger(doc.revision) &&
        Array.isArray(doc.sharing?.people) && doc.sharing.people.every(validPerson) &&
        Array.isArray(doc.sharing.requests) && doc.sharing.requests.every(validPerson)
      ) return doc;
    } catch {
      // Leave unreadable records untouched so the other documents remain available.
    }
    toast("A document could not be read. Its stored data was left unchanged.");
    return null;
  }
  const currentRole = (doc) => {
    if (!doc || !me()) return null;
    if (doc.owner === me()) return "Owner";
    if (doc.trashed) return null;
    return (
      doc.sharing.people.find((p) => p.email === me())?.role ||
      (["Viewer", "Editor"].includes(doc.sharing.generalAccess) ? doc.sharing.generalAccess : null)
    );
  };
  function getDocument(id) {
    const doc = raw(id),
      role = currentRole(doc);
    if (!role) return null;
    return {
      ...doc,
      role,
      starred: preference("star." + me() + "." + id, false),
      opened: preference("opened." + me() + "." + id, 0),
    };
  }
  function load() {
    if (!me()) return [];
    const keys = temporary
      ? [...memory.keys()]
      : Object.keys(localStorage)
          .filter((k) => k.startsWith(prefix))
          .map((k) => k.slice(prefix.length));
    return keys
      .filter((k) => k.startsWith("doc."))
      .map((k) => getDocument(k.slice(4)))
      .filter(
        (d) => d && (d.role === "Owner" || d.opened || d.sharing.people.some((p) => p.email === me())),
      );
  }
  function createDocument(title, html, owner = me(), id = crypto.randomUUID(), people = []) {
    if (!owner) throw Error("Choose an account first.");
    const now = Date.now();
    const doc = {
      id,
      title,
      html,
      owner,
      created: now,
      modified: now,
      revision: 1,
      trashed: false,
      sharing: { generalAccess: "restricted", people, requests: [] },
    };
    write("doc." + id, doc);
    return doc;
  }
  function seed() {
    if (read("initialized")) return;
    const exists = (id) => temporary
      ? memory.has("doc." + id)
      : localStorage.getItem(prefix + "doc." + id) !== null;
    const [a, b] = NovaAuth.accounts;
    if (!exists("welcome"))
      createDocument(
        "Web Technologies Project",
        "<h1>NovaDoc</h1><p>Our online document workspace.</p><h2>Next steps</h2><ul><li>Share this draft with the team</li><li>Review the editor together</li></ul>",
        a,
        "welcome",
      );
    if (!exists("minutes"))
      createDocument(
        "Team Meeting Minutes",
        "<h2>Team meeting</h2><p>Review document sharing and test editing in two tabs.</p>",
        a,
        "minutes",
        [{ email: b, role: "Editor" }],
      );
    if (!exists("outline"))
      createDocument(
        "Research Outline",
        "<h2>Research outline</h2><p>Compare view and edit permissions.</p>",
        b,
        "outline",
        [{ email: a, role: "Viewer" }],
      );
    write("initialized", true);
  }
  // Serialize edits on localhost. Re-read the record inside the lock before changing it.
  function update(id, fn) {
    const commit = () => {
      const doc = raw(id);
      if (!doc) throw Error("Document unavailable.");
      const result = fn(doc, currentRole(doc));
      if (result === "delete") {
        if (temporary) memory.delete("doc." + id);
        else localStorage.removeItem(prefix + "doc." + id);
      } else write("doc." + id, doc);
      return doc;
    };
    return navigator.locks
      ? navigator.locks.request(prefix + id, commit)
      : Promise.resolve().then(commit);
  }
  // Merge independent blocks or distinct text spans. Structural conflicts keep a private copy.
  function mergeEdits(base, local, remote) {
    if (base === remote || local === remote) return local;
    if (base === local) return remote;
    const parse = (html) => {
      const t = document.createElement("template");
      t.innerHTML = NovaDocSanitizer.sanitize(html);
      return t;
    };
    const a = parse(base),
      b = parse(local),
      c = parse(remote);
    function changed(old, text) {
      let start = 0,
        end = old.length,
        stop = text.length;
      while (start < end && start < stop && old[start] === text[start]) start++;
      while (end > start && stop > start && old[end - 1] === text[stop - 1]) {
        end--;
        stop--;
      }
      return { start, end, value: text.slice(start, stop) };
    }
    function combine(x, y, z) {
      if (x.isEqualNode(z) || y.isEqualNode(z)) return;
      if (x.isEqualNode(y)) {
        y.replaceWith(z.cloneNode(true));
        return;
      }
      if (x.nodeType === 3 && y.nodeType === 3 && z.nodeType === 3) {
        const [left, right] = [changed(x.data, y.data), changed(x.data, z.data)].sort(
          (u, v) => u.start - v.start,
        );
        if (left.end <= right.start && left.start !== right.start) {
          y.data =
            x.data.slice(0, left.start) +
            left.value +
            x.data.slice(left.end, right.start) +
            right.value +
            x.data.slice(right.end);
          return;
        }
      }
      if (
        x.nodeType !== 3 &&
        [y, z].every(
          (n) =>
            n.cloneNode(false).isEqualNode(x.cloneNode(false)) &&
            n.childNodes.length === x.childNodes.length,
        )
      ) {
        x.childNodes.forEach((child, i) => combine(child, y.childNodes[i], z.childNodes[i]));
        return;
      }
      throw Error("Overlapping edits.");
    }
    combine(a.content, b.content, c.content);
    return b.innerHTML;
  }
  function saveDocument(draft) {
    return update(draft.id, (doc, role) => {
      if (doc.trashed || !["Owner", "Editor"].includes(role)) throw Error("Editing access has changed.");
      if (doc.revision !== draft.revision) {
        if (draft.baseTitle === draft.title) draft.title = doc.title;
        else if (draft.baseTitle !== doc.title && doc.title !== draft.title)
          throw Error("Two title changes.");
        draft.html = mergeEdits(draft.baseHtml, draft.html, doc.html);
      }
      doc.html = NovaDocSanitizer.sanitize(draft.html);
      doc.title = draft.title.trim().slice(0, 120) || "Untitled document";
      doc.modified = Date.now();
      doc.revision++;
    });
  }
  function markOpened(id) {
    write("opened." + me() + "." + id, Date.now());
  }
  function star(id) {
    const d = getDocument(id);
    if (!d || d.trashed) throw Error("Document unavailable.");
    write("star." + me() + "." + id, !d.starred);
    return !d.starred;
  }
  window.NovaDocStorage = Object.freeze({
    load,
    getDocument,
    createDocument,
    update,
    saveDocument,
    star,
    markOpened,
    seed,
    read,
    write,
    temporary,
    prefix,
    canRequest: (id) => raw(id)?.trashed === false,
  });
})();
