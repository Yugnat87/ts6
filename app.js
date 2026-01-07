let rows = [];
let currentSymptomId = null;

const symptomList = document.getElementById("symptomList");
const resultDiv = document.getElementById("result");
const searchInput = document.getElementById("searchInput");
const backBtn = document.getElementById("backBtn");
const languageSelect = document.getElementById("languageSelect");

const OBS_ORDER = [
  "Field observable",
  "Requires inspection / measurement",
  "Internal / inferred"
];

const OBS_CLASS = {
  "Field observable": "obs-field",
  "Requires inspection / measurement": "obs-inspection",
  "Internal / inferred": "obs-internal"
};

const languageMap = {
  en: "English",
  fr: "French",
  es: "Spanish",
  de: "German",
  pt: "Portuguese",
  it: "Italian"
};

/* ======================
   LOAD DATA
====================== */
fetch("data.json")
  .then(res => res.json())
  .then(data => {
    rows = data;
    renderSymptomList();
  })
  .catch(() => {
    symptomList.innerHTML = "<li>Unable to load troubleshooting data</li>";
  });

/* ======================
   RENDER LIST
====================== */
function renderSymptomList() {
  symptomList.innerHTML = "";
  resultDiv.innerHTML = "";
  backBtn.style.display = "none";
  symptomList.style.display = "block";

  const query = searchInput.value.toLowerCase();

  const unique = {};
  rows.forEach(r => {
    if (!unique[r["Symptom ID"]]) {
      unique[r["Symptom ID"]] = r["Symptom on Field"];
    }
  });

  Object.entries(unique).forEach(([id, label]) => {
    if (
      id.toLowerCase().includes(query) ||
      label.toLowerCase().includes(query)
    ) {
      const li = document.createElement("li");
      li.textContent = `${id} — ${label}`;
      li.onclick = () => openSymptom(id);
      symptomList.appendChild(li);
    }
  });
}

/* ======================
   OPEN SYMPTOM
====================== */
function openSymptom(symptomId) {
  currentSymptomId = symptomId;
  symptomList.style.display = "none";
  backBtn.style.display = "inline-block";
  resultDiv.innerHTML = "";

  const group = rows.filter(r => r["Symptom ID"] === symptomId);
  if (!group.length) return;

  const title = document.createElement("h2");
  title.textContent = `${symptomId} — ${group[0]["Symptom on Field"]}`;
  resultDiv.appendChild(title);

  OBS_ORDER.forEach(level => {
    group
      .filter(r => r["Observability Level"] === level)
      .forEach(r => renderCard(r));
  });
}

/* ======================
   RENDER CARD
====================== */
function renderCard(r) {
  const card = document.createElement("div");
  card.className = `card ${OBS_CLASS[r["Observability Level"]]}`;

  card.innerHTML = `
    <p><strong>Observability:</strong> ${r["Observability Level"]}</p>
    <p><strong>Sub-issue:</strong> ${r["Sub-Issue (Observable / Physical)"]}</p>
  `;

  // SOP checklist
  if (r["SOP"] && r["SOP"] !== "SOP missing") {
    const ul = document.createElement("ul");
    r["SOP"].split("\n").forEach(step => {
      const li = document.createElement("li");
      li.innerHTML = `<input type="checkbox"> ${step}`;
      ul.appendChild(li);
    });
    card.appendChild(ul);
  } else {
    card.innerHTML += `<p class="missing">SOP missing – escalate with Symptom ID</p>`;
  }

  // Spare parts
  if (r["Spare Parts Required"] && r["Spare Parts Required"] !== "Missing") {
    card.innerHTML += `<p><strong>Spare parts:</strong> ${r["Spare Parts Required"]}</p>`;
  }

  // AI box
  if (r["AI agent"]) {
    const aiBox = document.createElement("div");
    aiBox.className = "ai-box";

    const selectedLang = languageSelect.value;
    const languagePrefix =
      selectedLang !== "en"
        ? `Help me solve in ${languageMap[selectedLang]}: `
        : "Help me solve: ";

    const context = `${languagePrefix}${r["Sub-Issue (Observable / Physical)"]} (${r["Category"]})`;

    aiBox.innerHTML = `
      <p><strong>AI support available</strong></p>
      <p><strong>Agent:</strong> ${r["AI agent"]}</p>
      <div class="ai-context" id="ctx-${Math.random()}">${context}</div>
      <button class="copy-btn">📋 Copy context</button>
      <a href="https://bloqit.atlassian.net/wiki/ai" target="_blank">🤖 Open Rovo</a>
    `;

    aiBox.querySelector(".copy-btn").onclick = () => {
      navigator.clipboard.writeText(context);
    };

    card.appendChild(aiBox);
  }

  resultDiv.appendChild(card);
}

/* ======================
   EVENTS
====================== */
searchInput.addEventListener("input", renderSymptomList);

backBtn.addEventListener("click", () => {
  currentSymptomId = null;
  renderSymptomList();
});

languageSelect.addEventListener("change", () => {
  if (currentSymptomId) openSymptom(currentSymptomId);
});
