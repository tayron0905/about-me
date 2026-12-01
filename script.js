const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".navigation");

menuButton?.addEventListener("click", () => {
  const isOpen = navigation.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Menü schließen" : "Menü öffnen");
});

navigation?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navigation.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

const year = document.querySelector("#year");
if (year) year.textContent = new Date().getFullYear();

// Supabase configuration: the publishable key is intended for browser use.
// Database access is protected by Row Level Security (RLS), configured separately.
const SUPABASE_URL = "https://fnbgrsrwgbmdaoblhgvf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable__g3aFQt6yt2iSKqiG_78ag_ire3-kDP";
const supabaseClient = window.supabase?.createClient
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY)
  : null;

const aboutText = document.querySelector("#about-text");
const openEditorButton = document.querySelector("#open-editor");
const editorPanel = document.querySelector("#editor-panel");
const loginForm = document.querySelector("#login-form");
const editForm = document.querySelector("#about-edit-form");
const editText = document.querySelector("#about-edit-text");
const editorStatus = document.querySelector("#editor-status");
const logoutButton = document.querySelector("#logout-editor");

function showStatus(message, isError = false) {
  if (!editorStatus) return;
  editorStatus.textContent = message;
  editorStatus.classList.toggle("is-error", isError);
}

function showEditorForSignedInUser(isSignedIn) {
  if (loginForm) loginForm.hidden = isSignedIn;
  if (editForm) editForm.hidden = !isSignedIn;
  if (isSignedIn && editText && aboutText) editText.value = aboutText.textContent.trim();
}

async function loadAboutText() {
  if (!supabaseClient || !aboutText) return;
  const { data, error } = await supabaseClient
    .from("about_me_content")
    .select("body")
    .eq("id", "main")
    .maybeSingle();
  if (!error && data?.body) aboutText.textContent = data.body;
}

openEditorButton?.addEventListener("click", async () => {
  if (!editorPanel) return;
  editorPanel.hidden = !editorPanel.hidden;
  if (editorPanel.hidden) return;
  if (!supabaseClient) {
    showStatus("Die Verbindung zu Supabase konnte nicht geladen werden. Bitte lade die Seite neu.", true);
    return;
  }
  const { data } = await supabaseClient.auth.getSession();
  showEditorForSignedInUser(Boolean(data.session));
});

loginForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) return showStatus("Supabase ist momentan nicht erreichbar.", true);
  const email = document.querySelector("#editor-email").value.trim();
  const password = document.querySelector("#editor-password").value;
  showStatus("Anmeldung läuft …");
  const { error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) return showStatus("Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.", true);
  showEditorForSignedInUser(true);
  showStatus("Angemeldet. Du kannst deinen Text jetzt bearbeiten.");
});

editForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient || !editText || !aboutText) return;
  const { data: sessionData } = await supabaseClient.auth.getSession();
  if (!sessionData.session) {
    showEditorForSignedInUser(false);
    return showStatus("Bitte melde dich erneut an.", true);
  }
  const body = editText.value.trim();
  if (!body) return showStatus("Bitte gib einen Text ein.", true);
  showStatus("Speichere …");
  const { error } = await supabaseClient
    .from("about_me_content")
    .update({ body })
    .eq("id", "main");
  if (error) return showStatus("Speichern nicht möglich. Die Datenbank-Berechtigungen müssen noch eingerichtet werden.", true);
  aboutText.textContent = body;
  showStatus("Dein Über-mich-Text wurde gespeichert.");
});

logoutButton?.addEventListener("click", async () => {
  if (supabaseClient) await supabaseClient.auth.signOut();
  showEditorForSignedInUser(false);
  showStatus("Du bist abgemeldet.");
});

loadAboutText();