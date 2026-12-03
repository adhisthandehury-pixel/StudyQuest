
"use strict";

(() => {
  const supabase = window.studyQuestSupabase;

  if (!supabase) {
    document.body.innerHTML =
      "<h2>StudyQuest could not connect to Supabase. Please refresh.</h2>";
    return;
  }

  const LEGACY_KEY = "studyquest_neon_v1";
  const MIGRATION_KEY = "studyquest_neon_v1_migration_done";

  let appLoaded = false;
  let mode = "login";

  document.body.insertAdjacentHTML("afterbegin", `
    <style>
      #sq-auth {
        position: fixed;
        inset: 0;
        z-index: 999999;
        display: grid;
        place-items: center;
        padding: 20px;
        overflow-y: auto;
        background:
          radial-gradient(ellipse at 15% 10%, #45116b, transparent 45%),
          radial-gradient(ellipse at 90% 90%, #250b50, transparent 45%),
          #10051f;
        color: #f5edff;
        font-family: Inter, system-ui, sans-serif;
      }

      #sq-auth .auth-card {
        width: min(100%, 430px);
        padding: 28px;
        border: 1px solid #7133a3;
        border-radius: 22px;
        background: linear-gradient(145deg, #251037, #160821);
        box-shadow: 0 0 45px #a020ff30;
      }

      #sq-auth h1 {
        margin: 0;
        font-size: 30px;
        text-align: center;
      }

      #sq-auth .auth-subtitle {
        color: #b9a8d6;
        text-align: center;
        font-size: 13px;
        line-height: 1.6;
        margin: 10px 0 22px;
      }

      #sq-auth .auth-field {
        display: grid;
        gap: 7px;
        margin: 14px 0;
      }

      #sq-auth label {
        font-size: 12px;
        font-weight: 700;
        color: #e1c9f6;
      }

      #sq-auth input {
        width: 100%;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid #54336e;
        background: #140820;
        color: white;
        outline: none;
      }

      #sq-auth input:focus {
        border-color: #c05cff;
        box-shadow: 0 0 0 3px #a020ff20;
      }

      #sq-auth button {
        width: 100%;
        padding: 12px;
        margin-top: 10px;
        border: 1px solid #d18aff50;
        border-radius: 11px;
        background: linear-gradient(135deg, #c04dff, #812bff);
        color: white;
        font-weight: 800;
        cursor: pointer;
      }

      #sq-auth button:disabled {
        opacity: .5;
        cursor: wait;
      }

      #sq-auth .auth-secondary {
        background: #301447;
        border-color: #6b358e;
      }

      #sq-auth .auth-status {
        min-height: 20px;
        margin-top: 13px;
        color: #ffb7b7;
        font-size: 12px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      #sq-auth .auth-switch {
        margin-top: 18px;
        text-align: center;
        color: #c9addf;
        font-size: 12px;
      }

      #sq-auth .auth-switch button {
        width: auto;
        margin: 0;
        padding: 3px;
        border: 0;
        background: none;
        color: #d99aff;
      }

      #sq-auth .recovery-code {
        padding: 15px;
        margin: 16px 0;
        border: 1px dashed #c05cff;
        border-radius: 12px;
        background: #140820;
        color: #f0caff;
        font-family: monospace;
        font-size: 14px;
        text-align: center;
        overflow-wrap: anywhere;
        user-select: all;
      }

      #sq-auth .auth-warning {
        color: #ffe0a3;
        font-size: 12px;
        line-height: 1.6;
      }
    </style>

    <div id="sq-auth">
      <div class="auth-card">
        <h1>🚀 StudyQuest</h1>
        <p class="auth-subtitle">
          Your learning adventure starts here.
          Sign in or create your learner account.
        </p>
        <div id="sq-auth-content"></div>
        <div id="sq-auth-status" class="auth-status"
             role="alert"></div>
      </div>
    </div>
  `);

  const content = document.getElementById("sq-auth-content");
  const status = document.getElementById("sq-auth-status");

  function setStatus(message, isError = true) {
    status.textContent = message;
    status.style.color = isError ? "#ffb7b7" : "#a9f5d2";
  }

  function field(label, name, type = "text", extra = "") {
    return `
      <div class="auth-field">
        <label for="sq-${name}">${label}</label>
        <input id="sq-${name}" name="${name}"
          type="${type}" ${extra} required>
      </div>
    `;
  }

  function renderForm() {
    status.textContent = "";

    if (mode === "login") {
      content.innerHTML = `
        <form id="sq-auth-form">
          ${field("Username", "username", "text",
            'minlength="3" maxlength="24"')}
          ${field("Password", "password", "password",
            'minlength="10" maxlength="72"')}
          <button type="submit">Sign in</button>
        </form>
        <div class="auth-switch">
          New to StudyQuest?
          <button type="button" data-mode="register">Create account</button>
          <br><br>
          <button type="button" data-mode="recover">Recover account</button>
        </div>
      `;
    }

    if (mode === "register") {
      content.innerHTML = `
        <form id="sq-auth-form">
          ${field("Username (unique)", "username", "text",
            'minlength="3" maxlength="24" pattern="[a-zA-Z0-9_]+"')}
          ${field("Display name", "displayName", "text",
            'maxlength="32"')}
          ${field("Password (at least 10 characters)",
            "password", "password",
            'minlength="10" maxlength="72"')}
          <button type="submit">Create my account</button>
        </form>
        <div class="auth-switch">
          Already have an account?
          <button type="button" data-mode="login">Sign in</button>
        </div>
      `;
    }

    if (mode === "recover") {
      content.innerHTML = `
        <form id="sq-auth-form">
          ${field("Username", "username", "text",
            'minlength="3" maxlength="24"')}
          ${field("Recovery code", "recoveryCode", "text",
            'maxlength="32"')}
          ${field("New password", "newPassword", "password",
            'minlength="10" maxlength="72"')}
          <button type="submit">Recover account</button>
        </form>
        <div class="auth-switch">
          <button type="button" data-mode="login">Back to sign in</button>
        </div>
      `;
    }

    content.querySelectorAll("[data-mode]").forEach(button => {
      button.addEventListener("click", () => {
        mode = button.dataset.mode;
        renderForm();
      });
    });

    content.querySelector("#sq-auth-form")
      .addEventListener("submit", handleSubmit);
  }

 
async function callAuth(payload) {
  const { data, error } = await supabase.functions.invoke(
    "studyquest-auth",
    { body: payload }
  );

  if (error) {
    let details = data;

    if (!details && error.context instanceof Response) {
      try {
        details = await error.context.clone().json();
      } catch (_) {
        details = await error.context.clone().text();
      }
    }

    console.error("AUTH HTTP ERROR:", error);
    console.error("AUTH SERVER RESPONSE:", details);

    throw new Error(
      details?.error ||
      error.message ||
      "Authentication request failed."
    );
  }

  if (!data) {
    throw new Error("The authentication server returned no response.");
  }

  if (data.error || !data.success) {
    throw new Error(data.error || "Authentication failed.");
  }

  return data;
}


  async function establishSession(session) {
    if (!session?.access_token || !session?.refresh_token) {
      throw new Error("The server did not return a valid session.");
    }

    const { error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token
    });

    if (error) throw error;
  }

  function showRecoveryCode(code) {
    sessionStorage.setItem("sq_pending_recovery_code", code);

    content.innerHTML = `
      <h2>🔐 Save your recovery code</h2>
      <p class="auth-subtitle">
        Keep this code somewhere safe. It is needed if you
        ever lose access to your password.
      </p>
      <div class="recovery-code" id="sq-recovery-code"></div>
      <p class="auth-warning">
        This code is shown only once. Do not share it with anyone.
      </p>
      <button type="button" id="sq-copy-code" class="auth-secondary">
        Copy recovery code
      </button>
      <button type="button" id="sq-continue">
        I've saved it — continue
      </button>
    `;

    document.getElementById("sq-recovery-code").textContent = code;

    document.getElementById("sq-copy-code").addEventListener(
      "click",
      async () => {
        try {
          await navigator.clipboard.writeText(code);
          setStatus("Recovery code copied.", false);
        } catch (_) {
          setStatus("Select and copy the recovery code above.", false);
        }
      }
    );

    document.getElementById("sq-continue").addEventListener(
      "click",
      () => {
        sessionStorage.removeItem("sq_pending_recovery_code");
        loadApp();
      }
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const button = form.querySelector('button[type="submit"]');
    const values = Object.fromEntries(new FormData(form));

    button.disabled = true;
    button.textContent = "Please wait...";
    setStatus("");

    try {
      values.username = values.username.trim().toLowerCase();
      console.log("Submitted username:", JSON.stringify(values.username));
console.log("Username valid:", /^[a-z0-9_]{3,24}$/.test(values.username));
      let result;

      if (mode === "register") {
        result = await callAuth({
          action: "register",
          username: values.username,
          displayName: values.displayName.trim(),
          password: values.password
        });

        await establishSession(result.session);
        showRecoveryCode(result.recoveryCode);
        return;
      }

      if (mode === "login") {
        result = await callAuth({
          action: "login",
          username: values.username,
          password: values.password
        });

        await establishSession(result.session);
        loadApp();
        return;
      }

      if (mode === "recover") {
        result = await callAuth({
          action: "recover",
          username: values.username,
          recoveryCode: values.recoveryCode,
          newPassword: values.newPassword
        });

        await establishSession(result.session);
        showRecoveryCode(result.recoveryCode);
        return;
      }
    } catch (error) {
      console.error("StudyQuest authentication:", error);
      setStatus(error.message || "Something went wrong.");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        button.textContent =
          mode === "register" ? "Create my account" :
          mode === "recover" ? "Recover account" : "Sign in";
      }
    }
  }

  function loadApp() {
    if (appLoaded) return;
    appLoaded = true;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;

      if (!user) {
        appLoaded = false;
        location.reload();
        return;
      }

      const userKey = LEGACY_KEY + "_user_" + user.id;

      // Migrate old browser progress to the first account only.
      if (!localStorage.getItem(MIGRATION_KEY)) {
        const oldProgress = localStorage.getItem(LEGACY_KEY);

        if (oldProgress && !localStorage.getItem(userKey)) {
          localStorage.setItem(userKey, oldProgress);
        }

        localStorage.setItem(MIGRATION_KEY, user.id);
      }

      window.STUDYQUEST_STORAGE_KEY = userKey;

      document.getElementById("sq-auth").remove();

      const appScript = document.createElement("script");
      appScript.src = "script.js";

      appScript.onload = () => {
        const profile = document.querySelector(".profile");

        if (profile && !document.getElementById("sq-logout")) {
          const logout = document.createElement("button");
          logout.id = "sq-logout";
          logout.className = "btn secondary small";
          logout.textContent = "Log out";
          logout.style.marginLeft = "10px";

          logout.addEventListener("click", async () => {
            if (!confirm("Log out of StudyQuest?")) return;

            const { error } = await supabase.auth.signOut();

            if (error) {
              alert("Could not log out. Please try again.");
              return;
            }

            location.reload();
          });

          profile.appendChild(logout);
        }
      };

      appScript.onerror = () => {
        alert("StudyQuest could not load. Please refresh the page.");
      };

      document.body.appendChild(appScript);
    });
  }

  async function start() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      setStatus("Could not check your session. Please refresh.");
      renderForm();
      return;
    }

    const pendingCode =
      sessionStorage.getItem("sq_pending_recovery_code");

    if (data.session && pendingCode) {
      showRecoveryCode(pendingCode);
      return;
    }

    if (data.session) {
      loadApp();
      return;
    }

    renderForm();
  }

  start();
})();
