/* Member 2 (Ayesha): document editor and rich text.
   Reads and writes the open document through the `cur` object and saves it through storage.js.
   Opens when the dashboard fires `novadoc:open-document`, and the address becomes #/doc/<id>,
   so a browser refresh keeps the document open.
 */
(function () {
  "use strict";

  const { byId, escapeHtml } = window.NovaDocCore;
  const sanitizer = window.NovaDocSanitizer;
  const storage = window.NovaDocStorage;

  const AUTOSAVE_DELAY = 800;
  const ZOOM_STEPS = [50, 75, 90, 100, 125, 150, 200];
  const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48];
  const ROUTE_PATTERN = /^#\/doc\/(.+)$/;
  // Smallest blocks that can carry paragraph formatting such as line spacing.
  const BLOCK_SELECTOR = "p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, div";

  const TEXT_COLORS = [
    ["Black", "#202124"],
    ["Dark gray", "#5F6368"],
    ["Gray", "#9AA0A6"],
    ["White", "#FFFFFF"],
    ["Red", "#D93025"],
    ["Orange", "#E8710A"],
    ["Yellow", "#F9AB00"],
    ["Green", "#188038"],
    ["Teal", "#129EAF"],
    ["Blue", "#1A73E8"],
    ["Purple", "#9334E6"],
    ["Pink", "#D01884"],
  ];
  const HIGHLIGHT_COLORS = [
    ["No highlight", "transparent"],
    ["Yellow", "#FFF475"],
    ["Green", "#CCFF90"],
    ["Cyan", "#A7FFEB"],
    ["Blue", "#AECBFA"],
    ["Pink", "#FDCFE8"],
    ["Orange", "#FBD9A6"],
    ["Gray", "#E8EAED"],
  ];

  // Simple 24px outline icons (Material style paths) so no image files are needed.
  const ICONS = {
    back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
    doc: "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z",
    star: "M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z",
    starFilled:
      "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
    undo: "M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8z",
    redo: "M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6z",
    print:
      "M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z",
    bold: "M15.6 10.79c.97-.67 1.65-1.77 1.65-2.79 0-2.26-1.75-4-4-4H7v14h7.04c2.09 0 3.71-1.7 3.71-3.79 0-1.52-.86-2.82-2.15-3.42zM10 6.5h3c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-3v-3zm3.5 9H10v-3h3.5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5z",
    italic: "M10 4v3h2.21l-3.42 8H6v3h8v-3h-2.21l3.42-8H18V4z",
    underline:
      "M12 17c3.31 0 6-2.69 6-6V3h-2.5v8c0 1.93-1.57 3.5-3.5 3.5S8.5 12.93 8.5 11V3H6v8c0 3.31 2.69 6 6 6zm-7 2v2h14v-2H5z",
    strike: "M10 19h4v-3h-4v3zM5 4v3h5v3h4V7h5V4H5zM3 14h18v-2H3v2z",
    textColor: "M11 3L5.5 17h2.25l1.12-3h6.25l1.12 3h2.25L13 3h-2zm-1.38 9L12 5.67 14.38 12H9.62z",
    highlight:
      "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a.9959.9959 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
    link: "M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z",
    alignLeft: "M15 15H3v2h12v-2zm0-8H3v2h12V7zM3 13h18v-2H3v2zm0 8h18v-2H3v2zM3 3v2h18V3H3z",
    alignCenter: "M7 15v2h10v-2H7zm-4 6h18v-2H3v2zm0-8h18v-2H3v2zm4-6v2h10V7H7zM3 3v2h18V3H3z",
    alignRight: "M3 21h18v-2H3v2zm6-4h12v-2H9v2zm-6-4h18v-2H3v2zm6-4h12V7H9v2zM3 3v2h18V3H3z",
    alignJustify: "M3 21h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18v-2H3v2zm0-4h18V7H3v2zm0-6v2h18V3H3z",
    bulletList:
      "M4 10.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5 1.5-.67 1.5-1.5-.67-1.5-1.5-1.5zm0-6c-.83 0-1.5.67-1.5 1.5S3.17 7.5 4 7.5 5.5 6.83 5.5 6 4.83 4.5 4 4.5zm0 12c-.83 0-1.5.68-1.5 1.5s.68 1.5 1.5 1.5 1.5-.68 1.5-1.5-.67-1.5-1.5-1.5zM7 19h14v-2H7v2zm0-6h14v-2H7v2zm0-8v2h14V5H7z",
    numberList:
      "M2 17h2v.5H3v1h1v.5H2v1h3v-4H2v1zm1-9h1V4H2v1h1v3zm-1 3h1.8L2 13.1v.9h3v-1H3.2L5 10.9V10H2v1zm5-6v2h14V5H7zm0 14h14v-2H7v2zm0-6h14v-2H7v2z",
    indent:
      "M3 21h18v-2H3v2zM3 8v8l4-4-4-4zm8 9h10v-2H11v2zM3 3v2h18V3H3zm8 6h10V7H11v2zm0 4h10v-2H11v2z",
    outdent:
      "M11 17h10v-2H11v2zm-8-5l4 4V8l-4 4zm0 9h18v-2H3v2zM3 3v2h18V3H3zm8 6h10V7H11v2zm0 4h10v-2H11v2z",
    clear:
      "M3.27 5L2 6.27l6.97 6.97L6.5 19h3l1.57-3.66L16.73 21 18 19.73 3.55 5.27 3.27 5zM6 5v.18L8.82 8h2.4l-.72 1.68 2.1 2.1L14.21 8H20V5H6z",
  };

  // `cur` is the editor's current state. cur.doc is the open document record.
  const cur = {
    doc: null,
    dirty: false,
    changed: false,
    savedRange: null,
    pendingSize: null,
    saveTimer: 0,
    zoom: 100,
    popup: null,
    dialog: null,
  };
  const els = {};

  /* ---------- small helpers ---------- */

  function svg(pathData) {
    return (
      '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="' +
      pathData +
      '"/></svg>'
    );
  }

  const notify = window.toast;

  function isEditorOpen() {
    return Boolean(cur.doc) && !els.view.classList.contains("hidden");
  }

  /* ---------- selection handling (keeps the selection when a button is clicked) ---------- */

  function selectionInEditor() {
    const selection = window.getSelection();
    return selection.rangeCount > 0 && els.content.contains(selection.anchorNode);
  }

  function rememberSelection() {
    if (selectionInEditor()) cur.savedRange = window.getSelection().getRangeAt(0).cloneRange();
  }

  function focusEditor() {
    if (document.activeElement === els.content) return;
    els.content.focus({ preventScroll: true });
    const selection = window.getSelection();
    let range = cur.savedRange;
    if (!range || !els.content.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(els.content);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function selectionElement() {
    const selection = window.getSelection();
    if (!selectionInEditor()) return null;
    const node = selection.anchorNode;
    return node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  }

  function selectedBlocks() {
    const selection = window.getSelection();
    if (!selection.rangeCount) return [];
    const range = selection.getRangeAt(0);
    return Array.from(els.content.querySelectorAll(BLOCK_SELECTOR)).filter(function (block) {
      // only the innermost blocks, so a <div> that wraps paragraphs is skipped
      return range.intersectsNode(block) && !block.querySelector(BLOCK_SELECTOR);
    });
  }

  /* ---------- running formatting commands ---------- */

  function exec(command, value) {
    focusEditor();
    document.execCommand("styleWithCSS", false, true); // write style="..." instead of <font>
    const result = document.execCommand(command, false, value === undefined ? null : value);
    rememberSelection();
    updateToolbarState();
    return result;
  }

  function afterManualChange() {
    rememberSelection();
    updateToolbarState();
    updateCounts();
    markDirty();
  }

  // execCommand only knows font sizes 1-7, so ask for 7 and swap it for the real size in pt.
  function fixSizeSpans(points) {
    let fixed = 0;
    els.content.querySelectorAll("span, font").forEach(function (node) {
      if (node.tagName === "FONT" && node.getAttribute("size") === "7") {
        const span = document.createElement("span");
        span.append(...Array.from(node.childNodes));
        span.style.fontSize = points + "pt";
        node.replaceWith(span);
        fixed += 1;
      } else if (node.tagName === "SPAN" && /xxx-large/.test(node.style.fontSize)) {
        node.style.fontSize = points + "pt";
        fixed += 1;
      }
    });
    return fixed;
  }

  function applyFontSize(points) {
    cur.pendingSize = points; // for a caret with no selection, the span appears when typing starts
    exec("fontSize", "7");
    if (fixSizeSpans(points)) cur.pendingSize = null;
    afterManualChange();
  }

  function applyLineSpacing(value) {
    focusEditor();
    selectedBlocks().forEach(function (block) {
      block.style.lineHeight = value;
    });
    afterManualChange();
  }

  function clearFormatting() {
    exec("removeFormat");
    exec("unlink");
    selectedBlocks().forEach(function (block) {
      block.removeAttribute("style");
    });
    const element = selectionElement();
    if (element && !element.closest("li")) exec("formatBlock", "<p>");
    afterManualChange();
  }

  function applyColor(kind, value) {
    if (kind === "text") {
      exec("foreColor", value);
      els.colorBar.dataset.color = value;
    } else {
      if (!exec("hiliteColor", value)) exec("backColor", value);
      els.highlightBar.dataset.color = value === "transparent" ? "#FFF475" : value;
    }
    afterManualChange();
  }

  /* ---------- toolbar state (buttons follow the cursor) ---------- */

  const STATE_COMMANDS = {
    bold: "bold",
    italic: "italic",
    underline: "underline",
    strike: "strikeThrough",
    bulletList: "insertUnorderedList",
    numberList: "insertOrderedList",
    alignLeft: "justifyLeft",
    alignCenter: "justifyCenter",
    alignRight: "justifyRight",
    alignJustify: "justifyFull",
  };

  function nearest(list, number) {
    return list.reduce(function (best, item) {
      return Math.abs(item - number) < Math.abs(best - number) ? item : best;
    }, list[0]);
  }

  function updateToolbarState() {
    if (!isEditorOpen() || !selectionInEditor()) return;
    Object.keys(STATE_COMMANDS).forEach(function (name) {
      const button = els.toolbar.querySelector('[data-cmd="' + name + '"]');
      if (!button) return;
      let active = false;
      try {
        active = document.queryCommandState(STATE_COMMANDS[name]);
      } catch (error) {
        active = false;
      }
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    const element = selectionElement();
    if (!element) return;
    const block = element.closest("h1, h2, h3, h4, p");
    els.block.value = block ? block.tagName.toLowerCase() : "p";

    const style = window.getComputedStyle(element);
    const family = style.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    const hasFamily = Array.from(els.font.options).some(function (option) {
      return option.value === family;
    });
    els.font.value = hasFamily ? family : "Arial";
    els.size.value = String(nearest(FONT_SIZES, Math.round(parseFloat(style.fontSize) * 0.75)));

    const spaced = element.closest("p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, div");
    const lineHeight = spaced && spaced.style.lineHeight ? spaced.style.lineHeight : "1.15";
    const hasSpacing = Array.from(els.spacing.options).some(function (option) {
      return option.value === lineHeight;
    });
    els.spacing.value = hasSpacing ? lineHeight : "1.15";
  }

  /* ---------- counts, zoom, status ---------- */

  function updateCounts() {
    const text = els.content.innerText || "";
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const characters = text.replace(/\n/g, "").length;
    els.wordCount.textContent = words + (words === 1 ? " word" : " words");
    els.charCount.textContent = characters + (characters === 1 ? " character" : " characters");
    return { words, characters, charactersNoSpaces: text.replace(/\s/g, "").length };
  }

  function setZoom(percent) {
    cur.zoom = percent;
    els.page.className = "ed-page zoom-" + percent;
    els.zoom.value = String(percent);
    els.zoomLabel.textContent = percent + "%";
  }

  function stepZoom(direction) {
    const index = ZOOM_STEPS.indexOf(cur.zoom);
    const next = ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, Math.max(0, index + direction))];
    setZoom(next);
  }

  function setStatus(message) {
    els.saveStatus.textContent = message;
  }

  /* ---------- autosave ---------- */

  function readTitle() {
    return els.title.value.trim().replace(/\s+/g, " ") || "Untitled document";
  }

  function markDirty() {
    if (!cur.doc) return;
    cur.dirty = true;
    setStatus("Saving…");
    window.clearTimeout(cur.saveTimer);
    cur.saveTimer = window.setTimeout(saveNow, AUTOSAVE_DELAY);
  }

  let pending = null;
  function saveLabel() {
    return storage.temporary ? "Temporary · tab only" : "Saved in this browser";
  }
  async function saveNow() {
    clearTimeout(cur.saveTimer);
    if (pending && !(await pending)) return false;
    if (!cur.doc || !cur.dirty) return true;
    const draft = {
      ...cur.doc,
      baseTitle: cur.doc.title,
      baseHtml: cur.doc.html,
      title: readTitle(),
      html: sanitizer.sanitize(els.content.innerHTML),
    };
    const original = draft.html;
    cur.dirty = false;
    pending = storage
      .saveDocument(draft)
      .then((saved) => {
        Object.assign(cur.doc, { title: saved.title, html: saved.html, revision: saved.revision });
        if (cur.dirty && original !== saved.html) {
          recover("Edits arrived while merging.");
          return false;
        }
        if (!cur.dirty && original !== saved.html) {
          els.content.innerHTML = saved.html;
          cur.savedRange = null;
          updateCounts();
        }
        if (!cur.dirty) els.title.value = saved.title;
        cur.changed = true;
        if (!cur.dirty) setStatus(saveLabel());
        return true;
      })
      .catch((error) => {
        cur.dirty = true;
        setStatus("Unsaved · retry");
        const latest = storage.getDocument(draft.id);
        if (
          !latest ||
          latest.trashed ||
          latest.role === "Viewer" ||
          latest.revision !== draft.revision
        ) {
          recover(error.message);
        } else toast(error.message);
        return false;
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  }
  function recover(reason) {
    clearTimeout(cur.saveTimer);
    try {
      const copy = NovaDocActions.createDoc(
        readTitle().slice(0, 109) + " (recovery)",
        els.content.innerHTML,
      );
      cur.dirty = false;
      cur.changed = true;
      toast(reason + " Your draft was saved as a private copy.");
      openById(copy.id);
    } catch (e) {
      toast("Could not save. Copy your text before leaving.");
    }
  }
  function applyRole(doc) {
    const viewer = doc.role === "Viewer";
    els.title.readOnly = viewer;
    els.content.contentEditable = String(!viewer);
    els.content.setAttribute("aria-readonly", String(viewer));
    els.menubar.classList.toggle("hidden", viewer);
    els.toolbar.classList.toggle("hidden", viewer);
    els.share.textContent = viewer ? "Request edit" : doc.role === "Owner" ? "Share" : "Copy link";
    byId("mode").textContent = viewer
      ? "View only"
      : doc.role === "Owner"
        ? "Owner · Editing"
        : "Editing";
    if (viewer) {
      closePopup();
      closeDialog(false);
    }
  }
  async function sync() {
    if (pending) await pending;
    if (!cur.doc) return;
    const latest = storage.getDocument(cur.doc.id);
    if (!latest || latest.trashed) {
      if (cur.dirty) return recover("Access changed.");
      location.hash = "";
      toast("This document is no longer available.");
      return;
    }
    if (cur.dirty && (latest.role === "Viewer" || latest.revision !== cur.doc.revision))
      return saveNow();
    if (latest.revision !== cur.doc.revision) {
      els.content.innerHTML = sanitizer.sanitize(latest.html);
      els.title.value = latest.title;
      document.title = latest.title + " — NovaDoc";
      cur.savedRange = null;
      updateCounts();
      setStatus("Updated from another tab");
    }
    cur.doc = latest;
    setStarState();
    applyRole(latest);
  }

  function setStarState() {
    const starred = Boolean(cur.doc && cur.doc.starred);
    els.star.innerHTML = svg(starred ? ICONS.starFilled : ICONS.star);
    els.star.classList.toggle("starred", starred);
    els.star.setAttribute("aria-pressed", String(starred));
    els.star.setAttribute("aria-label", starred ? "Remove from Starred" : "Add to Starred");
  }

  async function openDocument(id) {
    if (!(await saveNow())) return;
    const doc = storage.getDocument(id);
    if (!doc || doc.trashed) {
      await closeEditor();
      location.hash = "";
      if (!doc && storage.canRequest(id)) NovaShare.request(id, "Viewer");
      else toast("Document missing or in Trash.");
      return;
    }
    try {
      storage.markOpened(id);
    } catch (e) {
      toast(e.message);
    }
    cur.doc = doc;
    applyRole(doc);
    NovaPresence.join(id);
    cur.dirty = false;
    cur.savedRange = null;
    cur.pendingSize = null;
    els.title.value = doc.title || "Untitled document";
    els.content.innerHTML = sanitizer.sanitize(doc.html) || "<p><br></p>";
    setStarState();
    setStatus(saveLabel());
    setZoom(100);
    updateCounts();
    document.title = readTitle() + " — NovaDoc";
    els.shell.classList.add("editor-open");
    document.body.classList.add("editor-open");
    els.view.classList.remove("hidden");
    els.content.focus({ preventScroll: true });
  }

  async function closeEditor() {
    if (els.view.classList.contains("hidden")) return;
    closePopup();
    closeDialog(false);
    if (!(await saveNow())) {
      if (!location.hash) history.replaceState(null, "", "#/doc/" + cur.doc.id);
      return;
    }
    NovaPresence.join(null);
    els.view.classList.add("hidden");
    els.shell.classList.remove("editor-open");
    document.body.classList.remove("editor-open");
    document.title = "NovaDoc — Workspace";
    cur.doc = null;
    cur.changed = false;
    NovaDocDashboard.reload();
  }

  function handleRoute() {
    if (!NovaAuth.current()) return;
    const match = ROUTE_PATTERN.exec(window.location.hash);
    if (match && /^[a-z0-9-]+$/i.test(match[1])) return openDocument(match[1]);
    return closeEditor();
  }

  function openById(id) {
    window.location.hash = "#/doc/" + encodeURIComponent(id);
  }

  async function newDocument() {
    if (!(await saveNow())) return;
    try {
      openById(NovaDocActions.createDoc().id);
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------- popups (menus and colour pickers) ---------- */

  function openPopup(anchor, kind, build) {
    if (cur.popup && cur.popup.anchor === anchor) {
      closePopup();
      return;
    }
    closePopup();
    els.popup.className = "ed-popup ed-popup-" + kind;
    els.popup.removeAttribute("role");
    els.popup.replaceChildren();
    build(els.popup);
    const rect = anchor.getBoundingClientRect();
    const width = els.popup.offsetWidth;
    els.popup.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + "px";
    els.popup.style.top = rect.bottom + 4 + "px";
    anchor.setAttribute("aria-expanded", "true");
    cur.popup = { anchor, kind };
    if (document.activeElement === anchor) els.popup.querySelector("button")?.focus();
  }

  function closePopup() {
    if (!cur.popup) return;
    if (els.popup.contains(document.activeElement)) cur.popup.anchor.focus();
    els.popup.classList.add("hidden");
    cur.popup.anchor.setAttribute("aria-expanded", "false");
    cur.popup = null;
  }

  function buildSwatches(box, colors, kind) {
    const grid = document.createElement("div");
    grid.className = "ed-swatch-grid";
    colors.forEach(function (pair) {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "ed-swatch";
      swatch.dataset.color = pair[1];
      swatch.title = pair[0];
      swatch.setAttribute("aria-label", pair[0]);
      if (pair[1] === "transparent") swatch.textContent = "×";
      swatch.addEventListener("click", function () {
        closePopup();
        applyColor(kind, pair[1]);
      });
      grid.appendChild(swatch);
    });
    box.appendChild(grid);
  }

  /* ---------- dialogs (small local version; Member 4's shared modal can replace it) ---------- */

  function openDialog(options) {
    closeDialog(false);
    rememberSelection();
    const overlay = document.createElement("div");
    overlay.className = "ed-overlay";
    const box = document.createElement("div");
    box.className = "ed-dialog";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", options.title);
    const heading = document.createElement("h2");
    heading.textContent = options.title;
    const body = document.createElement("div");
    body.className = "ed-dialog-body";
    body.appendChild(options.body);
    const footer = document.createElement("div");
    footer.className = "ed-dialog-actions";
    options.actions.forEach(function (action) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ed-btn" + (action.primary ? " ed-btn-primary" : "");
      button.textContent = action.label;
      button.addEventListener("click", function () {
        // an action can return false to keep the dialog open (for example on a validation error)
        if (!action.onClick || action.onClick() !== false) closeDialog(true);
      });
      footer.appendChild(button);
    });
    box.append(heading, body, footer);
    overlay.appendChild(box);
    overlay.addEventListener("mousedown", function (event) {
      if (event.target === overlay) closeDialog(true);
    });
    overlay.addEventListener("keydown", function (event) {
      if (event.key === "Enter" && event.target.tagName === "INPUT") {
        event.preventDefault();
        const primary = footer.querySelector(".ed-btn-primary");
        if (primary) primary.click();
      } else if (event.key === "Tab") {
        const items = Array.from(box.querySelectorAll("input, button")).filter(function (item) {
          return !item.disabled;
        });
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
    els.view.appendChild(overlay);
    cur.dialog = overlay;
    const first = box.querySelector("input, button");
    if (first) first.focus();
  }

  function closeDialog(restoreFocus) {
    if (!cur.dialog) return;
    cur.dialog.remove();
    cur.dialog = null;
    if (restoreFocus && cur.doc) focusEditor();
  }

  function dialogRow(labelText, control) {
    const row = document.createElement("label");
    row.className = "ed-field";
    const label = document.createElement("span");
    label.textContent = labelText;
    row.append(label, control);
    return row;
  }

  /* ---------- links ---------- */

  function normalizeUrl(raw) {
    let value = raw.trim();
    if (!value) return { ok: false, message: "Enter a web address." };
    if (/\s/.test(value)) return { ok: false, message: "A web address cannot contain spaces." };
    if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) {
      value = value.includes("@") && !value.includes("/") ? "mailto:" + value : "https://" + value;
    }
    const safe = sanitizer.sanitizeUrl(value);
    if (!safe) return { ok: false, message: "Only http, https, mailto and tel links are allowed." };
    if (/^https?:/i.test(safe)) {
      try {
        new URL(safe);
      } catch (error) {
        return { ok: false, message: "That web address is not valid." };
      }
    }
    return { ok: true, url: safe };
  }

  function openLinkDialog() {
    focusEditor();
    rememberSelection();
    const element = selectionElement();
    const existing = element ? element.closest("a") : null;
    const selection = window.getSelection();
    const needsText = selection.isCollapsed && !existing;

    const wrapper = document.createElement("div");
    const textInput = document.createElement("input");
    textInput.type = "text";
    textInput.placeholder = "Text to show";
    const urlInput = document.createElement("input");
    urlInput.type = "text";
    urlInput.placeholder = "https://example.com";
    urlInput.value = existing ? existing.getAttribute("href") || "" : "";
    const error = document.createElement("p");
    error.className = "ed-error";
    error.setAttribute("role", "alert");
    if (needsText) wrapper.appendChild(dialogRow("Text", textInput));
    wrapper.append(dialogRow("Link", urlInput), error);

    const actions = [{ label: "Cancel" }];
    if (existing) {
      actions.push({
        label: "Remove link",
        onClick: function () {
          focusEditor();
          exec("unlink");
          afterManualChange();
        },
      });
    }
    actions.push({
      label: "Apply",
      primary: true,
      onClick: function () {
        const result = normalizeUrl(urlInput.value);
        if (!result.ok) {
          error.textContent = result.message;
          urlInput.focus();
          return false;
        }
        focusEditor();
        if (existing) {
          existing.setAttribute("href", result.url);
        } else if (needsText) {
          exec(
            "insertHTML",
            '<a href="' +
              escapeHtml(result.url) +
              '">' +
              escapeHtml(textInput.value.trim() || result.url) +
              "</a>",
          );
        } else {
          exec("createLink", result.url);
        }
        els.content.querySelectorAll("a[href]").forEach(function (link) {
          link.setAttribute("target", "_blank");
          link.setAttribute("rel", "noopener noreferrer");
        });
        afterManualChange();
      },
    });
    openDialog({ title: existing ? "Edit link" : "Insert link", body: wrapper, actions });
  }

  /* ---------- menus ---------- */

  function item(label, run, extra) {
    return Object.assign({ label, run }, extra || {});
  }

  function menuDefinitions() {
    return {
      File: [
        item("New document", newDocument),
        item("Rename", function () {
          els.title.focus();
          els.title.select();
        }),
        "-",
        item("Download as HTML", function () {
          downloadDocument("html");
        }),
        item("Download as plain text", function () {
          downloadDocument("txt");
        }),
        "-",
        item(
          "Print",
          function () {
            window.print();
          },
          { shortcut: "Ctrl+P" },
        ),
        item("Back to documents", function () {
          window.location.hash = "";
        }),
      ],
      Edit: [
        item(
          "Undo",
          function () {
            exec("undo");
          },
          { shortcut: "Ctrl+Z" },
        ),
        item(
          "Redo",
          function () {
            exec("redo");
          },
          { shortcut: "Ctrl+Y" },
        ),
        "-",
        item(
          "Cut",
          function () {
            exec("cut");
          },
          { shortcut: "Ctrl+X" },
        ),
        item(
          "Copy",
          function () {
            exec("copy");
          },
          { shortcut: "Ctrl+C" },
        ),
        item(
          "Select all",
          function () {
            exec("selectAll");
          },
          { shortcut: "Ctrl+A" },
        ),
        "-",
        item("Clear formatting", clearFormatting),
      ],
      View: [
        item("Zoom in", function () {
          stepZoom(1);
        }),
        item("Zoom out", function () {
          stepZoom(-1);
        }),
        item("Actual size (100%)", function () {
          setZoom(100);
        }),
        "-",
        item(
          "Show word count",
          function () {
            els.statusbar.classList.toggle("counts-hidden");
          },
          { checked: !els.statusbar.classList.contains("counts-hidden") },
        ),
      ],
      Insert: [
        item("Link…", openLinkDialog, { shortcut: "Ctrl+K" }),
        item("Horizontal line", function () {
          exec("insertHorizontalRule");
          afterManualChange();
        }),
        item("Today's date", function () {
          exec(
            "insertText",
            new Intl.DateTimeFormat(undefined, {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date()),
          );
        }),
        "-",
        item("Bulleted list", function () {
          exec("insertUnorderedList");
        }),
        item("Numbered list", function () {
          exec("insertOrderedList");
        }),
      ],
      Format: [
        item(
          "Bold",
          function () {
            exec("bold");
          },
          { shortcut: "Ctrl+B" },
        ),
        item(
          "Italic",
          function () {
            exec("italic");
          },
          { shortcut: "Ctrl+I" },
        ),
        item(
          "Underline",
          function () {
            exec("underline");
          },
          { shortcut: "Ctrl+U" },
        ),
        item("Strikethrough", function () {
          exec("strikeThrough");
        }),
        item("Superscript", function () {
          exec("superscript");
        }),
        item("Subscript", function () {
          exec("subscript");
        }),
        "-",
        item("Normal text", function () {
          exec("formatBlock", "<p>");
        }),
        item("Title", function () {
          exec("formatBlock", "<h1>");
        }),
        item("Heading 1", function () {
          exec("formatBlock", "<h2>");
        }),
        item("Heading 2", function () {
          exec("formatBlock", "<h3>");
        }),
        item("Heading 3", function () {
          exec("formatBlock", "<h4>");
        }),
        "-",
        item("Clear formatting", clearFormatting),
      ],
      Tools: [
        item("Word count", openWordCountDialog),
        item(
          "Spell check",
          function () {
            els.content.spellcheck = !els.content.spellcheck;
          },
          { checked: els.content.spellcheck },
        ),
      ],
      Help: [
        item("Keyboard shortcuts", openShortcutsDialog),
        item("About this editor", function () {
          notify("NovaDoc editor: plain HTML, CSS and JavaScript. Documents are saved in this browser.");
        }),
      ],
    };
  }

  function buildMenubar() {
    Object.keys(menuDefinitions()).forEach(function (name) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ed-menu-btn";
      button.textContent = name;
      button.dataset.menu = name;
      button.setAttribute("aria-haspopup", "menu");
      button.setAttribute("aria-expanded", "false");
      els.menubar.appendChild(button);
    });
    // mousedown is cancelled so the text selection is not lost when a menu opens
    els.menubar.addEventListener("mousedown", function (event) {
      event.preventDefault();
    });
    els.menubar.addEventListener("click", function (event) {
      const button = event.target.closest("[data-menu]");
      if (button) openMenu(button);
    });
    els.menubar.addEventListener("mouseover", function (event) {
      const button = event.target.closest("[data-menu]");
      if (button && cur.popup && cur.popup.kind === "menu" && cur.popup.anchor !== button)
        openMenu(button);
    });
  }

  function openMenu(button) {
    rememberSelection();
    openPopup(button, "menu", function (box) {
      box.setAttribute("role", "menu");
      menuDefinitions()[button.dataset.menu].forEach(function (entry) {
        if (entry === "-") {
          const line = document.createElement("div");
          line.className = "ed-menu-sep";
          line.setAttribute("role", "separator");
          box.appendChild(line);
          return;
        }
        const row = document.createElement("button");
        row.type = "button";
        row.className = "ed-menu-item";
        row.setAttribute("role", "menuitem");
        const check = document.createElement("span");
        check.className = "ed-menu-check";
        check.textContent = entry.checked ? "✓" : "";
        const label = document.createElement("span");
        label.textContent = entry.label;
        const shortcut = document.createElement("span");
        shortcut.className = "ed-menu-shortcut";
        shortcut.textContent = entry.shortcut || "";
        row.append(check, label, shortcut);
        row.addEventListener("click", function () {
          closePopup();
          entry.run();
        });
        box.appendChild(row);
      });
    });
  }

  /* ---------- dialogs that show information ---------- */

  function openWordCountDialog() {
    const counts = updateCounts();
    const list = document.createElement("dl");
    list.className = "ed-facts";
    [
      ["Words", counts.words],
      ["Characters", counts.characters],
      ["Characters without spaces", counts.charactersNoSpaces],
    ].forEach(function (pair) {
      const term = document.createElement("dt");
      term.textContent = pair[0];
      const value = document.createElement("dd");
      value.textContent = String(pair[1]);
      list.append(term, value);
    });
    openDialog({ title: "Word count", body: list, actions: [{ label: "Close", primary: true }] });
  }

  function openShortcutsDialog() {
    const list = document.createElement("dl");
    list.className = "ed-facts";
    [
      ["Bold", "Ctrl+B"],
      ["Italic", "Ctrl+I"],
      ["Underline", "Ctrl+U"],
      ["Insert link", "Ctrl+K"],
      ["Save now", "Ctrl+S"],
      ["Undo", "Ctrl+Z"],
      ["Redo", "Ctrl+Y"],
      ["Print", "Ctrl+P"],
    ].forEach(function (pair) {
      const term = document.createElement("dt");
      term.textContent = pair[0];
      const value = document.createElement("dd");
      value.textContent = pair[1];
      list.append(term, value);
    });
    openDialog({
      title: "Keyboard shortcuts",
      body: list,
      actions: [{ label: "Close", primary: true }],
    });
  }

  /* ---------- downloads ---------- */

  function downloadDocument(kind) {
    const safeHtml = sanitizer.sanitize(els.content.innerHTML);
    const title = readTitle();
    let content, type;
    if (kind === "html") {
      content =
        '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' +
        escapeHtml(title) +
        "</title></head><body>" +
        safeHtml +
        "</body></html>";
      type = "text/html";
    } else {
      content = els.content.innerText;
      type = "text/plain";
    }
    const blob = new Blob([content], { type: type + ";charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = (title.replace(/[\\/:*?"<>|]+/g, "").trim() || "document") + "." + kind;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1000);
  }

  /* ---------- pasted and dropped content is always sanitised ---------- */

  function textToHtml(text) {
    const lines = String(text || "").split(/\r?\n/);
    return lines
      .map(function (line) {
        return escapeHtml(line);
      })
      .join("<br>");
  }

  function insertSafeContent(dataTransfer) {
    const html = dataTransfer.getData("text/html");
    const clean = html ? sanitizer.sanitize(html) : textToHtml(dataTransfer.getData("text/plain"));
    if (clean) exec("insertHTML", clean);
  }

  function placeCaretAtPoint(x, y) {
    let range = null;
    if (document.caretRangeFromPoint) {
      range = document.caretRangeFromPoint(x, y);
    } else if (document.caretPositionFromPoint) {
      const position = document.caretPositionFromPoint(x, y);
      if (position) {
        range = document.createRange();
        range.setStart(position.offsetNode, position.offset);
      }
    }
    if (range && els.content.contains(range.startContainer)) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  /* ---------- events ---------- */

  function handleShortcut(event) {
    if (document.querySelector("dialog[open]") || cur.doc?.role === "Viewer") return;
    if (event.key === "Escape") {
      if (cur.dialog) {
        closeDialog(true);
        event.preventDefault();
      } else if (cur.popup) {
        closePopup();
      }
      return;
    }
    if (cur.dialog) return;
    if (cur.popup && els.popup.contains(event.target)) {
      const items = Array.from(els.popup.querySelectorAll("button"));
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        items[(items.indexOf(event.target) + step + items.length) % items.length].focus();
        return;
      }
      if (event.key === "Tab") closePopup();
    }
    if (!isEditorOpen() || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    const key = event.key.toLowerCase();
    const actions = {
      b: function () {
        exec("bold");
      },
      i: function () {
        exec("italic");
      },
      u: function () {
        exec("underline");
      },
      k: openLinkDialog,
      s: function () {
        saveNow().then(function (ok) {
          notify(ok ? "Saved." : "Could not save in this browser.");
        });
      },
    };
    if (!actions[key] || event.shiftKey) return;
    event.preventDefault();
    event.stopImmediatePropagation(); // Ctrl+K is also the dashboard's search shortcut
    actions[key]();
  }

  function bindToolbar() {
    const commands = {
      undo: function () {
        exec("undo");
      },
      redo: function () {
        exec("redo");
      },
      print: function () {
        window.print();
      },
      bold: function () {
        exec("bold");
      },
      italic: function () {
        exec("italic");
      },
      underline: function () {
        exec("underline");
      },
      strike: function () {
        exec("strikeThrough");
      },
      link: openLinkDialog,
      alignLeft: function () {
        exec("justifyLeft");
      },
      alignCenter: function () {
        exec("justifyCenter");
      },
      alignRight: function () {
        exec("justifyRight");
      },
      alignJustify: function () {
        exec("justifyFull");
      },
      bulletList: function () {
        exec("insertUnorderedList");
      },
      numberList: function () {
        exec("insertOrderedList");
      },
      indent: function () {
        exec("indent");
      },
      outdent: function () {
        exec("outdent");
      },
      clear: clearFormatting,
    };
    // Buttons must not take focus away from the text, otherwise the selection would be lost.
    els.toolbar.addEventListener("mousedown", function (event) {
      if (event.target.closest("button")) event.preventDefault();
    });
    els.toolbar.addEventListener("click", function (event) {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.cmd && commands[button.dataset.cmd]) {
        closePopup();
        commands[button.dataset.cmd]();
      } else if (button.dataset.popup === "color") {
        rememberSelection();
        openPopup(button, "colors", function (box) {
          buildSwatches(box, TEXT_COLORS, "text");
        });
      } else if (button.dataset.popup === "highlight") {
        rememberSelection();
        openPopup(button, "colors", function (box) {
          buildSwatches(box, HIGHLIGHT_COLORS, "highlight");
        });
      }
    });
    els.zoom.addEventListener("change", function () {
      setZoom(Number(els.zoom.value));
    });
    els.block.addEventListener("change", function () {
      exec("formatBlock", "<" + els.block.value + ">");
    });
    els.font.addEventListener("change", function () {
      exec("fontName", els.font.value);
    });
    els.size.addEventListener("change", function () {
      applyFontSize(Number(els.size.value));
    });
    els.spacing.addEventListener("change", function () {
      applyLineSpacing(els.spacing.value);
    });
  }

  function bindContent() {
    els.content.addEventListener("input", function () {
      if (cur.pendingSize && fixSizeSpans(cur.pendingSize)) cur.pendingSize = null;
      if (!els.content.firstChild) {
        els.content.innerHTML = "<p><br></p>";
        focusEditor();
      }
      updateCounts();
      markDirty();
    });
    els.content.addEventListener("paste", function (event) {
      event.preventDefault();
      if (cur.doc?.role !== "Viewer" && event.clipboardData) insertSafeContent(event.clipboardData);
    });
    els.content.addEventListener("drop", function (event) {
      event.preventDefault();
      if (cur.doc?.role === "Viewer" || !event.dataTransfer) return;
      placeCaretAtPoint(event.clientX, event.clientY);
      insertSafeContent(event.dataTransfer);
    });
    els.content.addEventListener("click", function (event) {
      const link = event.target.closest("a[href]");
      if (link && (event.ctrlKey || event.metaKey)) {
        window.open(link.getAttribute("href"), "_blank", "noopener,noreferrer");
      }
    });
    // clicking the grey area around the page puts the cursor at the end of the text
    els.workspace.addEventListener("mousedown", function (event) {
      if (event.target === els.workspace || event.target === els.pageWrap) {
        event.preventDefault();
        els.content.focus({ preventScroll: true });
        const range = document.createRange();
        range.selectNodeContents(els.content);
        range.collapse(false);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
    document.addEventListener("selectionchange", function () {
      if (!isEditorOpen() || !selectionInEditor()) return;
      rememberSelection();
      updateToolbarState();
    });
  }

  function bindHeader() {
    els.back.addEventListener("click", function () {
      window.location.hash = "";
    });
    els.title.addEventListener("input", function () {
      document.title = readTitle() + " — NovaDoc";
      markDirty();
    });
    els.title.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        els.content.focus();
      }
    });
    els.title.addEventListener("blur", function () {
      if (!els.title.value.trim() && cur.doc) els.title.value = "Untitled document";
    });
    els.star.addEventListener("click", function () {
      if (!cur.doc) return;
      try {
        cur.doc.starred = storage.star(cur.doc.id);
        setStarState();
      } catch (e) {
        toast(e.message);
      }
    });
    byId("edTheme").onclick = () => theme(!document.documentElement.classList.contains("night"));
    els.share.onclick = async () => {
      if (!cur.doc || !(await saveNow())) return;
      if (cur.doc.role === "Viewer") return NovaShare.request(cur.doc.id);
      if (cur.doc.role === "Editor") {
        try {
          await navigator.clipboard.writeText(location.href);
          toast("Link copied. Existing permissions apply.");
        } catch {
          toast("Copy the URL from the address bar.");
        }
        return;
      }
      window.dispatchEvent(
        new CustomEvent("novadoc:share-document", {
          cancelable: true,
          detail: { documentId: cur.doc.id },
        }),
      );
    };
  }

  function bindGlobal() {
    document.addEventListener("keydown", handleShortcut, true);
    document.addEventListener("click", function (event) {
      if (cur.popup && !els.popup.contains(event.target) && !cur.popup.anchor.contains(event.target))
        closePopup();
    });
    els.popup.addEventListener("mousedown", function (event) {
      event.preventDefault();
    });
    els.workspace.addEventListener("scroll", closePopup);
    els.toolbar.addEventListener("scroll", closePopup);
    window.addEventListener("resize", closePopup);
    window.addEventListener("hashchange", handleRoute);
    // Save before the tab is hidden or closed (the browser store answers immediately).
    window.addEventListener("beforeunload", function (event) {
      if (cur.dirty || pending) {
        saveNow();
        event.preventDefault();
        event.returnValue = "";
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden && cur.dirty) saveNow();
    });

    window.addEventListener("novadoc:open-document", function (event) {
      if (event.detail && event.detail.documentId !== undefined) openById(event.detail.documentId);
    });
  }

  function init() {
    els.shell = byId("appShell");
    els.view = byId("editorView");
    els.title = byId("edTitle");
    els.star = byId("edStarBtn");
    els.back = byId("edBackBtn");
    els.share = byId("edShareBtn");
    els.saveStatus = byId("edSaveStatus");
    els.menubar = byId("edMenubar");
    els.toolbar = byId("edToolbar");
    els.zoom = byId("edZoom");
    els.block = byId("edBlock");
    els.font = byId("edFont");
    els.size = byId("edSize");
    els.spacing = byId("edSpacing");
    els.colorBar = byId("edColorBar");
    els.highlightBar = byId("edHighlightBar");
    els.workspace = byId("edWorkspace");
    els.pageWrap = byId("edPageWrap");
    els.page = byId("edPage");
    els.content = byId("edContent");
    els.statusbar = byId("edStatusbar");
    els.wordCount = byId("edWordCount");
    els.charCount = byId("edCharCount");
    els.zoomLabel = byId("edZoomLabel");
    els.popup = byId("edPopup");
    els.toast = byId("edToast");

    document.querySelectorAll("#editorView [data-icon]").forEach(function (node) {
      node.innerHTML = svg(ICONS[node.dataset.icon]);
    });
    document.execCommand("defaultParagraphSeparator", false, "p"); // Enter creates <p>, not <div>
    buildMenubar();
    bindToolbar();
    bindContent();
    bindHeader();
    bindGlobal();
  }

  window.NovaDocEditor = Object.freeze({
    open: openById,
    close: function () {
      window.location.hash = "";
    },
    save: saveNow,
    route: handleRoute,
    sync,
    getCurrent: function () {
      return cur.doc;
    },
  });

  document.addEventListener("DOMContentLoaded", init);
})();
