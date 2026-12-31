/* Member 1: dashboard rendering and navigation.
   Integration contract: document records use id, title, created, modified,
   starred, trashed, owner and sharing. Member 3 owns persistent storage. */
(function () {
  "use strict";

  const { byId, escapeHtml, formatDate, timeAgo } = window.NovaDocCore;
  const state = {
    currentView: "my-documents",
    layout: "grid",
    search: "",
  };

  function getDocuments() {
    return window.NovaDocStorage.load();
  }

  function isTrashed(doc) {
    return Boolean(doc.trashed ?? doc.deleted ?? false);
  }

  function isOwnedByCurrentUser(doc) {
    return doc.role === "Owner";
  }

  function isSharedWithCurrentUser(doc) {
    return !isOwnedByCurrentUser(doc) && !isTrashed(doc);
  }

  function getVisibleDocuments(all) {
    const query = state.search.trim().toLocaleLowerCase();
    const docs = all.filter(function (doc) {
      const trashed = isTrashed(doc);
      if (state.currentView === "my-documents" && (!isOwnedByCurrentUser(doc) || trashed)) return false;
      if (state.currentView === "shared" && !isSharedWithCurrentUser(doc)) return false;
      if (state.currentView === "recent" && (trashed || Date.now() - doc.opened > 7 * 86400000))
        return false;
      if (state.currentView === "starred" && (!doc.starred || trashed)) return false;
      if (state.currentView === "trash" && !trashed) return false;
      return (
        !query ||
        String(doc.title || "")
          .toLocaleLowerCase()
          .includes(query)
      );
    });

    const sortKey = byId("sortSelect").value;
    docs.sort(function (a, b) {
      if (sortKey === "name") return String(a.title || "").localeCompare(String(b.title || ""));
      if (sortKey === "created")
        return Number(b.created ?? b.createdAt ?? 0) - Number(a.created ?? a.createdAt ?? 0);
      return Number(b.modified ?? b.updatedAt ?? 0) - Number(a.modified ?? a.updatedAt ?? 0);
    });
    return docs;
  }

  function previewMarkup(doc) {
    const page = document.createElement("template");
    page.innerHTML = NovaDocSanitizer.sanitize(doc.html);
    page.content.querySelectorAll("li, br").forEach((node) => node.after(" "));
    const preview = Array.from(page.content.childNodes, (n) => n.textContent)
      .join(" ")
      .trim()
      .slice(0, 240);
    const badge = doc.role === "Owner" && doc.sharing.requests.length ? "Access requested" : doc.role;
    return (
      '<div class="preview-page"><strong>' +
      escapeHtml(doc.title) +
      "</strong><p>" +
      escapeHtml(preview || "Blank document") +
      '</p></div><small class="role-chip">' +
      escapeHtml(badge) +
      "</small>"
    );
  }

  function viewCopy() {
    return {
      "my-documents": [
        "My Documents",
        "Your documents",
        "Everything you've created in one place.",
        "No documents yet",
        "Create your first document and it will appear here.",
      ],
      shared: [
        "Shared with Me",
        "Shared documents",
        "Documents other people have shared with you.",
        "Nothing shared yet",
        "When someone shares a document with you, it will appear here.",
      ],
      recent: [
        "Recent",
        "Recently opened",
        "Documents you've worked on recently.",
        "No recent documents",
        "Documents you open will appear here.",
      ],
      starred: [
        "Starred",
        "Starred documents",
        "Your important documents in one place.",
        "No starred documents",
        "Star a document to find it quickly here.",
      ],
      trash: [
        "Trash",
        "Deleted documents",
        "Documents moved to trash.",
        "Trash is empty",
        "Documents you move to trash will appear here.",
      ],
    }[state.currentView];
  }

  function createCard(doc) {
    const id = escapeHtml(doc.id);
    const title = escapeHtml(doc.title || "Untitled document");
    const owner = isOwnedByCurrentUser(doc) ? "You" : escapeHtml(NovaAuth.name(doc.owner));
    const modified = doc.modified ?? doc.updatedAt;
    const trashed = isTrashed(doc);
    const starLabel = doc.starred ? "Remove from Starred" : "Add to Starred";
    return `
      <article class="document-card" data-document-id="${id}">
        <button class="card-open" type="button" data-action="open" data-id="${id}" aria-label="Open ${title}">
          <div class="doc-preview">${previewMarkup(doc)}</div>
          <div class="doc-card-info">
            <div class="doc-title-line"><span class="doc-file-icon" aria-hidden="true">▤</span><span class="doc-title">${title}</span></div>
            <div class="doc-card-meta"><span>${timeAgo(modified)}</span><span class="doc-owner"><span class="mini-avatar">${owner === "You" ? "U" : owner.slice(0, 1)}</span>${owner}</span></div>
          </div>
        </button>
        <span class="list-owner">${owner} · ${escapeHtml(doc.role)}</span>
        <span class="list-date">${formatDate(modified)}</span>
        <div class="card-actions">
          <button class="card-action ${doc.starred ? "starred" : ""}" type="button" ${trashed ? "hidden" : ""} data-action="star" data-id="${id}" aria-label="${starLabel}" title="${starLabel}">${doc.starred ? "★" : "☆"}</button>
          <button class="card-action" type="button" data-action="menu" data-id="${id}" aria-label="Document options" title="More options">⋮</button>
        </div>
      </article>`;
  }

  function render() {
    const all = getDocuments();
    const docs = getVisibleDocuments(all);
    const owned = all.filter((doc) => isOwnedByCurrentUser(doc) && !isTrashed(doc));
    const shared = all.filter(isSharedWithCurrentUser);
    const starred = all.filter((doc) => Boolean(doc.starred) && !isTrashed(doc));

    byId("myCount").textContent = owned.length;
    byId("sharedCount").textContent = shared.length;
    byId("starCount").textContent = starred.length;

    const copy = viewCopy();
    byId("pageHeading").textContent = copy[0];
    byId("listTitle").textContent = copy[1];
    byId("listDescription").textContent = copy[2];
    byId("listHint").textContent = docs.length + (docs.length === 1 ? " document" : " documents");
    byId("emptyTitle").textContent = copy[3];
    byId("emptyText").textContent = copy[4];

    byId("documentGrid").classList.toggle("list-mode", state.layout === "list");
    byId("listHead").classList.toggle("visible", state.layout === "list" && docs.length > 0);
    byId("documentGrid").innerHTML = docs.map(createCard).join("");

    const hasSearch = Boolean(state.search.trim());
    byId("emptyState").classList.toggle("hidden", docs.length > 0 || hasSearch);
    byId("noMatches").classList.toggle("hidden", docs.length > 0 || !hasSearch);
    byId("documentGrid").classList.toggle("hidden", docs.length === 0);
    byId("emptyCreateBtn").classList.toggle("hidden", state.currentView !== "my-documents");
    document.querySelectorAll(".nav-item").forEach((button) => {
      const active = button.dataset.view === state.currentView;
      button.classList.toggle("active", active);
      button.setAttribute("aria-current", active ? "page" : "false");
    });
    byId("gridViewBtn").classList.toggle("active", state.layout === "grid");
    byId("listViewBtn").classList.toggle("active", state.layout === "list");
    byId("gridViewBtn").setAttribute("aria-pressed", String(state.layout === "grid"));
    byId("listViewBtn").setAttribute("aria-pressed", String(state.layout === "list"));
  }

  function setView(view, resetSearch = false) {
    if (
      !Object.prototype.hasOwnProperty.call(
        {
          "my-documents": true,
          shared: true,
          recent: true,
          starred: true,
          trash: true,
        },
        view,
      )
    )
      return;
    if (resetSearch || state.currentView !== view) {
      state.search = "";
      byId("searchInput").value = "";
    }
    state.currentView = view;
    render();
  }

  const actions = window.NovaDocActions;
  function createDocument() {
    try {
      const doc = actions.createDoc();
      render();
      NovaDocEditor.open(doc.id);
    } catch (e) {
      toast(e.message);
    }
  }
  function menuFor(doc) {
    const id = doc.id;
    function confirmAction(label, action) {
      dlg(
        label,
        "<p>" +
          escapeHtml(doc.title) +
          (action === "delete" ? " will be permanently deleted. This cannot be undone." : "") +
          "</p>",
        async () => {
          await actions.ownerChange(id, action);
          render();
          toast("Document updated.");
        },
        label,
      );
    }
    if (doc.trashed)
      return [
        ["Restore", () => confirmAction("Restore", "restore")],
        ["Delete forever", () => confirmAction("Delete forever", "delete"), true],
      ];
    const items = [
      ["Open", () => NovaDocEditor.open(id)],
      [
        "Make a copy",
        () => {
          const copy = actions.duplicateDoc(id);
          render();
          NovaDocEditor.open(copy.id);
        },
      ],
    ];
    if (doc.role === "Owner")
      items.push(
        ["Share", () => NovaShare.share(id)],
        [
          "Rename",
          () =>
            dlg(
              "Rename document",
              '<label>Title<input autofocus name="title" value="' + escapeHtml(doc.title) + '"></label>',
              async (form) => {
                await actions.ownerChange(id, "rename", form.get("title"));
                render();
              },
              "Rename",
            ),
        ],
        ["Move to trash", () => confirmAction("Move to trash", "trash"), true],
      );
    else if (doc.role === "Viewer") items.push(["Request edit access", () => NovaShare.request(id)]);
    return items;
  }
  function handleCardAction(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    try {
      const doc = NovaDocStorage.getDocument(button.dataset.id);
      if (!doc) return render();
      switch (button.dataset.action) {
        case "open":
          if (doc.trashed) return toast("Restore this document before opening it.");
          NovaDocEditor.open(doc.id);
          break;
        case "star":
          NovaDocStorage.star(doc.id);
          render();
          break;
        case "menu":
          pop(doc.title, menuFor(doc));
          break;
      }
    } catch (e) {
      toast(e.message);
    }
  }

  function bindEvents() {
    document.querySelectorAll(".nav-item").forEach((button) => {
      button.addEventListener("click", () => setView(button.dataset.view));
    });
    ["newDocumentBtn", "introNewBtn", "emptyCreateBtn"].forEach((id) =>
      byId(id).addEventListener("click", createDocument),
    );
    byId("searchInput").addEventListener("input", (event) => {
      state.search = event.target.value;
      render();
    });
    byId("sortSelect").addEventListener("change", render);
    byId("gridViewBtn").addEventListener("click", () => {
      state.layout = "grid";
      render();
    });
    byId("listViewBtn").addEventListener("click", () => {
      state.layout = "list";
      render();
    });
    byId("documentGrid").addEventListener("click", handleCardAction);
    byId("clearSearchBtn").addEventListener("click", () => {
      state.search = "";
      byId("searchInput").value = "";
      render();
      byId("searchInput").focus();
    });
    byId("helpButton").addEventListener("click", () =>
      toast("Use the sidebar to browse documents. Search looks at document titles."),
    );
    document.addEventListener("keydown", function (event) {
      if (document.querySelector("dialog[open],.editor-open") || !NovaAuth.current()) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        byId("searchInput").focus();
      }
    });
  }

  function init() {
    document.querySelector(".brand[href]").addEventListener("click", () => setView("my-documents"));
    bindEvents();
  }

  window.NovaDocDashboard = Object.freeze({
    render,
    setView,
    menuFor,
    reload: render,
    getState: () => ({ currentView: state.currentView, layout: state.layout }),
  });

  document.addEventListener("DOMContentLoaded", init);
})();
