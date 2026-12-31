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
    document.querySelector("#searchInput").value = "";
    document.querySelector("#searchInput").dispatchEvent(new Event("input"));
    NovaDocDashboard.setView("my-documents");
    NovaDocEditor.route();
  });
  window.addEventListener("storage", (e) => {
    if (!NovaAuth.current() || !e.key?.startsWith(store.prefix)) return;
    NovaDocDashboard.reload();
    if (e.key.startsWith(store.prefix + "doc.")) NovaDocEditor.sync();
  });
  NovaAuth.start();
});
