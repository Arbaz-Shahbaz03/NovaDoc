// Arbaz. Initialize only after the dashboard and editor have registered their listeners.
document.addEventListener("DOMContentLoaded", () => {
  const store = NovaDocStorage;
  try {
    store.seed();
    theme(store.read("night", false));
  } catch (e) {
    toast(e.message);
  }
  if (store.temporary) {
    document.querySelector(".workspace-note").textContent = "Temporary · data clears on reload";
    toast("Storage blocked. This tab only keeps temporary changes.");
  }
  window.addEventListener("nova:login", () => {
    NovaDocDashboard.setView("my-documents", true);
    NovaDocEditor.route();
  });
  window.addEventListener("storage", (e) => {
    if (!NovaAuth.current() || !e.key?.startsWith(store.prefix)) return;
    const current = NovaDocEditor.getCurrent();
    if (!current) NovaDocDashboard.reload();
    else if (e.key === store.prefix + "doc." + current.id ||
             e.key === store.prefix + "star." + NovaAuth.current() + "." + current.id)
      NovaDocEditor.sync();
  });
  NovaAuth.start();
});
