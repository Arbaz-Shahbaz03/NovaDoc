// Arbaz. Invitations, role updates and local share links.
(() => {
  const esc = NovaDocCore.escapeHtml;
  function request(id, role = "Editor") {
    dlg(
      "Request access",
      "<p>Ask the owner for " + role.toLowerCase() + " access in this browser.</p>",
      async () => {
        await NovaDocActions.request(id, role);
        toast("Request saved for the owner.");
      },
      "Send request",
    );
  }
  function share(id) {
    const doc = NovaDocStorage.getDocument(id);
    if (!doc || doc.trashed || doc.role !== "Owner") return toast("Only the owner can manage sharing.");
    const link = location.href.split("#")[0] + "#/doc/" + encodeURIComponent(id);
    const box = dlg(
      "Share “" + doc.title + "”",
      `
      <p>Local demo · use this link in another tab of this browser. No email is sent.</p>
      <label>Invite by email</label><div class="row"><input aria-label="Invite by email" type="email" name="email" placeholder="name@example.com" autofocus required><select aria-label="Invite role" name="role"><option>Viewer</option><option>Editor</option></select></div>
      <h3>People with access</h3><div class="row"><span>${esc(doc.owner)}</span>Owner</div>
      <section id="people"></section><section id="requests"></section>
      <label>General access<select id="general"><option value="restricted">Private · invited people only</option><option value="Viewer">Public · anyone with the link can view</option><option value="Editor">Public · anyone with the link can edit</option></select></label>
      <div class="row"><input aria-label="Share link" readonly value="${esc(link)}"><button type="button" id="copyLink">Copy link</button></div>
      <small>Role and link changes save immediately. Use Invite to add a person.</small>`,
      async (form) => {
        const email = form.get("email").trim().toLowerCase();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw Error("Enter a valid email address.");
        await change((s) => {
          if (email === doc.owner || s.people.some((p) => p.email === email))
            throw Error("This person already has access.");
          s.people.push({ email, role: form.get("role") });
          s.requests = s.requests.filter((p) => p.email !== email);
        });
        toast("Person added.");
      },
      "Invite",
    );
    async function change(fn) {
      await NovaDocActions.ownerChange(id, "share", fn);
      NovaDocDashboard.reload();
    }
    async function apply(fn) {
      try {
        await change(fn);
        if (box.open && general.isConnected) share(id);
      } catch (e) {
        toast(e.message);
      }
    }
    const general = box.querySelector("#general");
    general.value = doc.sharing.generalAccess;
    general.onchange = () => apply((s) => (s.generalAccess = general.value));
    box.querySelector("#copyLink").onclick = async (e) => {
      try {
        await navigator.clipboard.writeText(link);
        e.target.textContent = "Copied";
      } catch {
        e.target.previousElementSibling.select();
        e.target.textContent = "Press Ctrl+C";
      }
    };
    for (const { email, role } of doc.sharing.people) {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML =
        "<span>" +
        esc(email) +
        '</span><select aria-label="Role for ' +
        esc(email) +
        '"><option>Viewer</option><option>Editor</option><option>Remove</option></select>';
      const select = row.querySelector("select");
      select.value = role;
      select.onchange = () =>
        apply((s) => {
          s.people = s.people.filter((p) => p.email !== email);
          if (select.value !== "Remove") s.people.push({ email, role: select.value });
        });
      box.querySelector("#people").append(row);
    }
    for (const { email, role } of doc.sharing.requests) {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML =
        "<span>" +
        esc(email) +
        " requests " +
        role +
        '</span><button type="button">Allow</button><button type="button">Deny</button>';
      row.querySelectorAll("button").forEach(
        (b, i) =>
          (b.onclick = () =>
            apply((s) => {
              s.requests = s.requests.filter((p) => p.email !== email);
              if (!i) {
                s.people = s.people.filter((p) => p.email !== email);
                s.people.push({ email, role });
              }
            })),
      );
      box.querySelector("#requests").append(row);
    }
  }
  window.addEventListener("novadoc:share-document", (e) => {
    e.preventDefault();
    share(e.detail.documentId);
  });
  window.NovaShare = { share, request };
})();
