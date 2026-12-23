
import { supabase } from "./supabase.js";

// Authentication elements
const authScreen = document.getElementById("authScreen");
const dashboardApp = document.getElementById("dashboardApp");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authMessage = document.getElementById("authMessage");
const authSubmit = document.getElementById("authSubmit");
const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const nameLabel = document.getElementById("nameLabel");

// Dashboard elements
const form = document.getElementById("websiteForm");
const websiteList = document.getElementById("websiteList");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");
const logoutBtn = document.getElementById("logoutBtn");

let websites = [];
let authMode = "login";
let currentUser = null;

function showAuthMessage(message, isError = false) {
  authMessage.textContent = message;
  authMessage.classList.toggle("auth-message-error", isError);
}

function setAuthMode(mode) {
  authMode = mode;

  const isSignup = mode === "signup";

  loginTab.classList.toggle("active", !isSignup);
  signupTab.classList.toggle("active", isSignup);

  nameLabel.classList.toggle("hidden", !isSignup);
  document.getElementById("fullName").required = isSignup;

  authTitle.textContent = isSignup ? "Create your account" : "Welcome back";

  authDescription.textContent = isSignup
    ? "Join PublishMedia as a publisher."
    : "Login to manage your publishing business.";

  authSubmit.textContent = isSignup ? "Create Account" : "Login";
  showAuthMessage("");
}

loginTab.addEventListener("click", () => setAuthMode("login"));
signupTab.addEventListener("click", () => setAuthMode("signup"));

// Signup and login
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const fullName = document.getElementById("fullName").value.trim();

  authSubmit.disabled = true;
  authSubmit.textContent = "Please wait...";
  showAuthMessage("");

  try {
    if (authMode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      });

      if (error) throw error;

      if (data.session) {
        showAuthMessage("Account created successfully!");
      } else {
        showAuthMessage(
          "Account created! Please check your email and confirm your address, then log in."
        );
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      showAuthMessage("Login successful!");
    }
  } catch (error) {
    showAuthMessage(error.message || "Authentication failed.", true);
  } finally {
    authSubmit.disabled = false;
    authSubmit.textContent =
      authMode === "signup" ? "Create Account" : "Login";
  }
});

// Logout - improved error handling
logoutBtn.addEventListener("click", async () => {
  logoutBtn.disabled = true;
  const oldText = logoutBtn.textContent;
  logoutBtn.textContent = "Logging out...";

  try {
    const { error } = await supabase.auth.signOut({
      scope: "local"
    });

    if (error) {
      throw error;
    }

    showLogin();

  } catch (error) {
    console.error("Logout error:", error);

    alert(
      "Logout failed: " +
      (error.message || "Please check your internet connection and try again.")
    );

  } finally {
    logoutBtn.disabled = false;
    logoutBtn.textContent = oldText;
  }
});

// Show dashboard after login
async function showDashboard(user) {
  currentUser = user;

  authScreen.classList.add("hidden");
  dashboardApp.classList.remove("hidden");

  const name =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Publisher";

  document.getElementById("profileName").textContent = name;
  document.getElementById("profileEmail").textContent = user.email || "";

  await loadWebsites();
}

// Show login screen
function showLogin() {
  currentUser = null;
  websites = [];

  dashboardApp.classList.add("hidden");
  authScreen.classList.remove("hidden");

  websiteList.innerHTML = "";
  updateStats();
}

// Load websites from Supabase
async function loadWebsites() {
  if (!currentUser) return;

  const { data, error } = await supabase
    .from("websites")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    formMessage.textContent = error.message;
    formMessage.classList.add("auth-message-error");
    return;
  }

  websites = data || [];
  renderWebsites();
}

// Update dashboard statistics
function updateStats() {
  document.getElementById("totalWebsites").textContent = websites.length;

  document.getElementById("verifiedWebsites").textContent =
    websites.filter(site => site.verification_status === "verified").length;

  document.getElementById("pendingWebsites").textContent =
    websites.filter(site => site.verification_status === "pending").length;

  document.getElementById("websiteCount").textContent =
    `${websites.length} website${websites.length === 1 ? "" : "s"}`;
}

// Render websites
function renderWebsites() {
  websiteList.innerHTML = "";

  updateStats();

  emptyState.style.display = websites.length ? "none" : "block";

  websites.forEach(site => {
    const row = document.createElement("tr");

    const nameCell = document.createElement("td");

    const name = document.createElement("span");
    name.className = "site-name";
    name.textContent = site.name;

    const url = document.createElement("span");
    url.className = "site-url";
    url.textContent = site.url;

    nameCell.append(name, url);
    row.appendChild(nameCell);

    const nicheCell = document.createElement("td");
    nicheCell.textContent = site.niche;
    row.appendChild(nicheCell);

    const trafficCell = document.createElement("td");
    trafficCell.textContent =
      Number(site.monthly_traffic || 0).toLocaleString();
    row.appendChild(trafficCell);

    const priceCell = document.createElement("td");
    priceCell.textContent =
      `$${Number(site.guest_post_price || 0).toFixed(2)}`;
    row.appendChild(priceCell);

    const statusCell = document.createElement("td");
    const statusBadge = document.createElement("span");
    statusBadge.className = "pending";
    statusBadge.textContent =
      site.verification_status === "verified" ? "Verified" : "Pending";

    statusCell.appendChild(statusBadge);
    row.appendChild(statusCell);

    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");

    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Remove";

    deleteButton.addEventListener("click", async () => {
      if (!confirm("Remove this website from your account?")) return;

      deleteButton.disabled = true;

      const { error } = await supabase
        .from("websites")
        .delete()
        .eq("id", site.id)
        .eq("user_id", currentUser.id);

      if (error) {
        alert(error.message);
        deleteButton.disabled = false;
        return;
      }

      await loadWebsites();
    });

    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);

    websiteList.appendChild(row);
  });
}

// Add website to Supabase
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) return;

  const urlInput = document.getElementById("siteUrl").value.trim();

  let parsedUrl;

  try {
    parsedUrl = new URL(urlInput);
  } catch {
    formMessage.textContent = "Please enter a valid website URL.";
    return;
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    formMessage.textContent = "Please use an HTTP or HTTPS website URL.";
    return;
  }

  const domain = parsedUrl.hostname.toLowerCase();

  const newWebsite = {
    user_id: currentUser.id,
    name: document.getElementById("siteName").value.trim(),
    url: parsedUrl.href,
    domain,
    niche: document.getElementById("siteNiche").value,
    monthly_traffic: Number(document.getElementById("siteTraffic").value || 0),
    guest_post_price: Number(document.getElementById("sitePrice").value || 0),
    link_insertion_price: Number(document.getElementById("linkPrice").value || 0)
  };

  const addButton = document.getElementById("addWebsiteBtn");

  addButton.disabled = true;
  addButton.textContent = "Saving...";
  formMessage.textContent = "";

  try {
    const { error } = await supabase
      .from("websites")
      .insert(newWebsite);

    if (error) throw error;

    form.reset();
    formMessage.classList.remove("auth-message-error");
    formMessage.textContent = "Website saved successfully!";

    await loadWebsites();

    document.getElementById("websites").scrollIntoView({
      behavior: "smooth"
    });

  } catch (error) {
    formMessage.classList.add("auth-message-error");
    formMessage.textContent = error.message;

  } finally {
    addButton.disabled = false;
    addButton.textContent = "Add Website →";
  }
});

// Check existing login session
async function initializeApp() {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    showAuthMessage(error.message, true);
    return;
  }

  if (data.session?.user) {
    await showDashboard(data.session.user);
  } else {
    showLogin();
  }
}

// Listen for authentication changes
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_IN" && session?.user) {
    showDashboard(session.user);
  }

  if (event === "SIGNED_OUT") {
    showLogin();
  }
});

initializeApp();
