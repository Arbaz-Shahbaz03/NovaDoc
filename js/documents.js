// Anosh. All changes validate the current role against the latest stored record.
(() => {
  const store = NovaDocStorage;
  function title(value) {
    const clean = value.trim();
    if (!clean || clean.length > 120) throw Error("Enter a title between 1 and 120 characters.");
    return clean;
  }
  function createDoc(name = "Untitled document", html = "<p><br></p>") {
    return store.createDocument(title(name), NovaDocSanitizer.sanitize(html));
  }
  function duplicateDoc(id) {
    const d = store.getDocument(id);
    if (!d || d.trashed) throw Error("Document unavailable.");
    return createDoc(d.title.slice(0, 113) + " (Copy)", d.html);
  }
  function ownerChange(id, action, value) {
    return store.update(id, (doc, role) => {
      if (role !== "Owner") throw Error("Only the owner can do that.");
      if (doc.trashed !== ["restore", "delete"].includes(action))
        throw Error("Document status changed. Please refresh.");
      switch (action) {
        case "delete":
          return "delete";
        case "rename":
          doc.title = title(value);
          doc.revision++;
          doc.modified = Date.now();
          break;
        case "trash":
          doc.trashed = true;
          break;
        case "restore":
          doc.trashed = false;
          break;
        case "share":
          value(doc.sharing);
          break;
        default:
          throw Error("Unknown document action.");
      }
    });
  }
  function request(id, requested = "Editor") {
    return store.update(id, (doc, role) => {
      if (doc.trashed || role === "Owner" || role === "Editor") throw Error("Refresh your access.");
      const email = NovaAuth.current();
      doc.sharing.requests = doc.sharing.requests.filter((p) => p.email !== email);
      doc.sharing.requests.push({ email, role: requested });
    });
  }
  window.NovaDocActions = { createDoc, duplicateDoc, ownerChange, request };
})();
