// Khubaib. Tab-specific account selection for the frontend demonstration only.
(() => {
  const accounts = ["arbaz", "ayesha", "anosh", "khubaib"].map((n) => n + "@example.com");
  const key = "nova.account";
  let user = "";
  try {
    user = sessionStorage.getItem(key) || "";
  } catch {}
  const name = (email) =>
    email
      .split("@")[0]
      .replace(/[._-]/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());
  function login(email) {
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) throw Error("Enter a valid email address.");
    user = email.trim().toLowerCase();
    try {
      sessionStorage.setItem(key, user);
    } catch {
      toast("Temporary session only.");
    }
    document.querySelector("#login").hidden = true;
    document.querySelector("#appShell").classList.remove("hidden");
    document.querySelectorAll(".avatar").forEach((a) => (a.textContent = name(user).slice(0, 1)));
    document.querySelector(".profile-copy strong").textContent = name(user);
    document.querySelector(".profile-copy small").textContent = user;
    document.querySelector("#topProfileButton").setAttribute("aria-label", name(user) + " account");
    window.dispatchEvent(new Event("nova:login"));
  }
  function choose() {
    const dialog = dlg(
      "Choose a demo account",
      '<p>Google sign-in preview · local accounts only</p><div class="options"></div><label>Or use an invited demo email<input type="email" required name="email" placeholder="student@example.com"></label>',
      (form) => login(form.get("email")),
      "Continue",
    );
    for (const email of accounts) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = email;
      b.onclick = () => {
        dialog.close();
        login(email);
      };
      dialog.querySelector(".options").append(b);
    }
  }
  function profile() {
    pop(user, [
      ["Switch demo account", choose],
      [
        document.documentElement.classList.contains("night") ? "Light mode" : "Dark mode",
        () => theme(!document.documentElement.classList.contains("night")),
      ],
      [
        "Sign out",
        () => {
          try {
            sessionStorage.removeItem(key);
          } catch {}
          location.replace(location.pathname + "?signedout");
        },
        true,
      ],
    ]);
  }
  function start() {
    document.querySelector("#google").onclick = choose;
    document.querySelector("#demo").onclick = () => login(accounts[0]);
    document.querySelector("#profileButton").onclick = profile;
    document.querySelector("#topProfileButton").onclick = profile;
    if (user) login(user);
  }
  window.NovaAuth = { current: () => user, accounts, name, start };
})();
