// Arbaz. Native modal focus management, reusable actions and status messages.
(() => {
  const box = document.querySelector("#dialog"),
    notice = document.querySelector("#notice");
  let timer;
  function toast(text) {
    notice.textContent = text;
    notice.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (notice.hidden = true), 3800);
  }
  function dlg(title, body, submit, accept = "Save") {
    box.innerHTML =
      '<form><header><h2></h2><button type="button" aria-label="Close">×</button></header><div class="fields">' +
      body +
      '</div><p role="alert"></p>' +
      (submit
        ? '<footer><button type="button">Cancel</button><button class="primary-button" type="submit"></button></footer>'
        : "") +
      "</form>";
    box.querySelector("h2").textContent = title;
    box
      .querySelectorAll("header button,footer button[type=button]")
      .forEach((b) => (b.onclick = () => box.close()));
    if (submit) box.querySelector("[type=submit]").textContent = accept;
    box.querySelector("form").onsubmit = async (e) => {
      e.preventDefault();
      if (!submit) return;
      const button = box.querySelector("[type=submit]");
      button.disabled = true;
      try {
        await submit(new FormData(e.target));
        box.close();
      } catch (err) {
        box.querySelector("[role=alert]").textContent = err.message;
      } finally {
        button.disabled = false;
      }
    };
    if (!box.open) box.showModal();
    return box;
  }
  function pop(title, items) {
    const dialog = dlg(title, '<div class="options"></div>');
    for (const [name, action, danger] of items) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = name;
      if (danger) b.className = "danger";
      b.onclick = async () => {
        dialog.close();
        try {
          await action();
        } catch (e) {
          toast(e.message);
        }
      };
      dialog.querySelector(".options").append(b);
    }
  }
  function theme(night) {
    document.documentElement.classList.toggle("night", night);
    try {
      NovaDocStorage.write("night", night);
    } catch {
      toast("Theme changed for this tab only. Check browser storage.");
    }
  }
  Object.assign(window, { toast, dlg, pop, theme });
})();
