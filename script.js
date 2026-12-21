
const form = document.getElementById("websiteForm");
const websiteList = document.getElementById("websiteList");
const emptyState = document.getElementById("emptyState");
const formMessage = document.getElementById("formMessage");

let websites = JSON.parse(localStorage.getItem("publishMediaWebsites") || "[]");

function saveWebsites() {
  localStorage.setItem("publishMediaWebsites", JSON.stringify(websites));
}

function renderWebsites() {
  websiteList.innerHTML = "";

  document.getElementById("totalWebsites").textContent = websites.length;
  document.getElementById("verifiedWebsites").textContent =
    websites.filter(site => site.status === "Verified").length;
  document.getElementById("pendingWebsites").textContent =
    websites.filter(site => site.status === "Pending").length;
  document.getElementById("websiteCount").textContent =
    `${websites.length} website${websites.length === 1 ? "" : "s"}`;

  emptyState.style.display = websites.length ? "none" : "block";

  websites.forEach(site => {
    const row = document.createElement("tr");

    const cells = [
      { text: site.name, className: "site-name" },
      { text: site.niche },
      { text: Number(site.traffic || 0).toLocaleString() },
      { text: `$${site.price || 0}` },
      { text: site.status }
    ];

    const nameCell = document.createElement("td");
    const name = document.createElement("span");
    name.className = "site-name";
    name.textContent = site.name;

    const url = document.createElement("span");
    url.className = "site-url";
    url.textContent = site.url;

    nameCell.append(name, url);
    row.appendChild(nameCell);

    cells.slice(1).forEach((item, index) => {
      const cell = document.createElement("td");
      cell.textContent = item.text;

      if (index === 3) {
        const badge = document.createElement("span");
        badge.className = "pending";
        badge.textContent = item.text;
        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    const actionCell = document.createElement("td");
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Remove";
    deleteButton.addEventListener("click", () => {
      if (confirm("Remove this website from your demo dashboard?")) {
        websites = websites.filter(item => item.id !== site.id);
        saveWebsites();
        renderWebsites();
      }
    });

    actionCell.appendChild(deleteButton);
    row.appendChild(actionCell);
    websiteList.appendChild(row);
  });
}

form.addEventListener("submit", function(event) {
  event.preventDefault();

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

  const newWebsite = {
    id: Date.now().toString(),
    name: document.getElementById("siteName").value.trim(),
    url: parsedUrl.href,
    niche: document.getElementById("siteNiche").value,
    traffic: document.getElementById("siteTraffic").value,
    price: document.getElementById("sitePrice").value,
    linkPrice: document.getElementById("linkPrice").value,
    status: "Pending"
  };

  websites.push(newWebsite);
  saveWebsites();
  renderWebsites();

  form.reset();
  formMessage.textContent = "Website added to your demo dashboard successfully!";
  document.getElementById("websites").scrollIntoView({ behavior: "smooth" });
});

renderWebsites();
