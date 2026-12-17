const LINES = {
  AEL: {
    name: "Airport Express",
    color: "#008d95",
    stations: {
      HOK: "Hong Kong", KOW: "Kowloon", TSY: "Tsing Yi", AIR: "Airport", AWE: "AsiaWorld-Expo"
    }
  },
  TCL: {
    name: "Tung Chung",
    color: "#f39800",
    stations: {
      HOK: "Hong Kong", KOW: "Kowloon", OL: "Olympic", NAC: "Nam Cheong", LAK: "Lai King", TSY: "Tsing Yi", SUN: "Sunny Bay", TUC: "Tung Chung"
    }
  },
  TML: {
    name: "Tuen Ma",
    color: "#a72832",
    stations: {
      WKS: "Wu Kai Sha", MOS: "Ma On Shan", HEM: "Heng On", TSH: "Tai Shui Hang", SHM: "Shek Mun", CIO: "City One", STW: "Sha Tin Wai", CKT: "Che Kung Temple", TAW: "Tai Wai", HIK: "Hin Keng", DIH: "Diamond Hill", KAT: "Kai Tak", SUW: "Sung Wong Toi", TKW: "To Kwa Wan", HOM: "Ho Man Tin", HUH: "Hung Hom", ETS: "East Tsim Sha Tsui", AUS: "Austin", NAC: "Nam Cheong", MEF: "Mei Foo", TWW: "Tsuen Wan West", KSR: "Kam Sheung Road", YUL: "Yuen Long", LOP: "Long Ping", TIS: "Tin Shui Wai", SIH: "Siu Hong", TUM: "Tuen Mun"
    }
  },
  EAL: {
    name: "East Rail",
    color: "#53b7e8",
    stations: {
      ADM: "Admiralty", EXC: "Exhibition Centre", HUH: "Hung Hom", MKK: "Mong Kok East", KOT: "Kowloon Tong", TAW: "Tai Wai", SHT: "Sha Tin", FOT: "Fo Tan", RAC: "Racecourse", UNI: "University", TAP: "Tai Po Market", TWO: "Tai Wo", FAN: "Fanling", SHS: "Sheung Shui", LOW: "Lok Ma Chau", LMC: "Lo Wu"
    }
  },
  SIL: {
    name: "South Island",
    color: "#b6bd00",
    stations: {
      ADM: "Admiralty", OCP: "Ocean Park", WCH: "Wong Chuk Hang", LET: "Lei Tung", SOH: "South Horizons"
    }
  },
  TWL: {
    name: "Tsuen Wan",
    color: "#e60012",
    stations: {
      CEN: "Central", ADM: "Admiralty", TST: "Tsim Sha Tsui", JOR: "Jordan", YMT: "Yau Ma Tei", MOK: "Mong Kok", PRE: "Prince Edward", SSP: "Sham Shui Po", CSW: "Cheung Sha Wan", LCK: "Lai Chi Kok", MEF: "Mei Foo", LAK: "Lai King", KWF: "Kwai Fong", KWH: "Kwai Hing", TWH: "Tai Wo Hau", TSU: "Tsuen Wan"
    }
  },
  ISL: {
    name: "Island",
    color: "#0860a8",
    stations: {
      KET: "Kennedy Town", HKU: "HKU", SWH: "Sai Ying Pun", SHW: "Sheung Wan", CEN: "Central", ADM: "Admiralty", WAC: "Wan Chai", CAN: "Causeway Bay", TIH: "Tin Hau", FOH: "Fortress Hill", NOP: "North Point", QUB: "Quarry Bay", TAK: "Tai Koo", SWH: "Sai Wan Ho", SKW: "Shau Kei Wan", HFC: "Heng Fa Chuen", CHW: "Chai Wan"
    }
  },
  KTL: {
    name: "Kwun Tong",
    color: "#7ed957",
    stations: {
      TIK: "Tiu Keng Leng", YAT: "Yau Tong", LAT: "Lam Tin", KWT: "Kwun Tong", NTK: "Ngau Tau Kok", KOB: "Kowloon Bay", CHH: "Choi Hung", DIH: "Diamond Hill", WTS: "Wong Tai Sin", LOK: "Lok Fu", KOT: "Kowloon Tong", SKM: "Shek Kip Mei", PRE: "Prince Edward", MOK: "Mong Kok", YMT: "Yau Ma Tei", HOM: "Ho Man Tin", WHA: "Whampoa"
    }
  },
  TKL: {
    name: "Tseung Kwan O",
    color: "#7d3f98",
    stations: {
      NOP: "North Point", QUB: "Quarry Bay", YAT: "Yau Tong", TIK: "Tiu Keng Leng", TKP: "Tseung Kwan O", LHP: "LOHAS Park", HAH: "Hang Hau", POA: "Po Lam"
    }
  },
  DRL: {
    name: "Disneyland Resort",
    color: "#e5198c",
    stations: { SUN: "Sunny Bay", DIS: "Disneyland Resort" }
  }
};

const lineSelect = document.querySelector("#line-select");
const stationSelect = document.querySelector("#station-select");
const searchInput = document.querySelector("#search-input");
const directionFilter = document.querySelector("#direction-filter");
const scheduleContent = document.querySelector("#schedule-content");
const loading = document.querySelector("#loading");
const errorState = document.querySelector("#error-state");
const errorMessage = document.querySelector("#error-message");
const refreshButton = document.querySelector("#refresh-button");
const retryButton = document.querySelector("#retry-button");
const trainCount = document.querySelector("#train-count");
const stationTitle = document.querySelector("#station-title");
const stationLabel = document.querySelector("#station-label");
const updatedTime = document.querySelector("#updated-time");
const liveDot = document.querySelector("#live-dot");

let selectedDirection = "ALL";
let latestTrains = [];
let refreshTimer;

function populateLines() {
  Object.entries(LINES).forEach(([code, line]) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = `${line.name} (${code})`;
    lineSelect.append(option);
  });
  lineSelect.value = "TWL";
  populateStations();
}

function populateStations() {
  const line = LINES[lineSelect.value];
  stationSelect.replaceChildren();
  Object.entries(line.stations).forEach(([code, name]) => {
    const option = document.createElement("option");
    option.value = code;
    option.textContent = name;
    stationSelect.append(option);
  });
  stationSelect.value = Object.keys(line.stations).includes("ADM") ? "ADM" : Object.keys(line.stations)[0];
  stationLabel.textContent = `${line.name} line`;
  stationTitle.textContent = LINES[lineSelect.value].stations[stationSelect.value];
}

function minutesUntil(dateText) {
  const parts = dateText.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!parts) return null;
  const target = new Date(
    Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]),
    Number(parts[4]), Number(parts[5]), Number(parts[6])
  );
  const diff = Math.max(0, Math.ceil((target - new Date()) / 60000));
  return diff;
}

function escapeHtml(value) {
  const element = document.createElement("span");
  element.textContent = value == null ? "" : String(value);
  return element.innerHTML;
}

function renderDirectionButtons() {
  directionFilter.replaceChildren();
  ["ALL", "UP", "DOWN"].forEach((direction) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `segment${selectedDirection === direction ? " active" : ""}`;
    button.dataset.direction = direction;
    button.textContent = direction === "ALL" ? "All directions" : direction === "UP" ? "Up" : "Down";
    button.addEventListener("click", () => {
      selectedDirection = direction;
      renderDirectionButtons();
      renderSchedule();
    });
    directionFilter.append(button);
  });
}

function buildTrains(data) {
  const stationCode = stationSelect.value;
  const stationName = LINES[lineSelect.value].stations[stationCode];
  const dataForStation = data.data?.[`${lineSelect.value}-${stationCode}`] ||
    data.data?.[Object.keys(data.data || {}).find((key) => key.endsWith(`-${stationCode}`))];
  const trains = [];

  if (!dataForStation) return trains;

  ["UP", "DOWN"].forEach((direction) => {
    (dataForStation[direction] || []).forEach((train) => {
      const minutes = minutesUntil(train.time);
      trains.push({
        direction,
        destination: train.dest,
        platform: train.plat,
        route: train.route,
        time: train.time,
        minutes,
        stationName
      });
    });
  });

  return trains;
}

function renderSchedule() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = latestTrains.filter((train) => {
    const directionMatch = selectedDirection === "ALL" || train.direction === selectedDirection;
    const searchMatch = !query || String(train.destination || "").toLowerCase().includes(query);
    return directionMatch && searchMatch;
  });

  trainCount.textContent = filtered.length;
  scheduleContent.replaceChildren();

  if (!filtered.length) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = latestTrains.length ? "No trains match your filters." : "No scheduled arrivals found.";
    scheduleContent.append(empty);
    return;
  }

  const groups = [
    { key: "UP", label: "Upbound" },
    { key: "DOWN", label: "Downbound" }
  ];

  groups.forEach((group) => {
    const trains = filtered.filter((train) => train.direction === group.key);
    if (!trains.length) return;

    const section = document.createElement("div");
    section.className = "direction-group";
    section.innerHTML = `
      <h3 class="direction-heading">
        <span class="direction-arrow">${group.key === "UP" ? "↑" : "↓"}</span>
        ${group.label}
      </h3>
      <div class="train-list"></div>
    `;
    const list = section.querySelector(".train-list");

    trains.forEach((train) => {
      const minutes = train.minutes;
      const etaText = minutes == null ? "Scheduled" : minutes === 0 ? "Arriving" : String(minutes);
      const row = document.createElement("article");
      row.className = "train-row";
      row.innerHTML = `
        <div class="line-badge" style="--line-color:${LINES[lineSelect.value].color}">
          ${escapeHtml(lineSelect.value)}
        </div>
        <div class="train-destination">
          <strong>${escapeHtml(train.destination || "Unknown destination")}</strong>
          <span>${escapeHtml(train.route ? `Via ${train.route}` : "Direct service")}</span>
        </div>
        <div class="platform">Platform <strong>${escapeHtml(train.platform || "—")}</strong></div>
        <div class="eta ${minutes === 0 ? "imminent" : ""}">
          <strong>${escapeHtml(etaText)}</strong>
          <span class="eta-unit">${minutes == null ? "see timetable" : minutes === 0 ? "at platform" : "minutes"}</span>
        </div>
      `;
      list.append(row);
    });
    scheduleContent.append(section);
  });
}

async function loadSchedule() {
  loading.hidden = false;
  errorState.hidden = true;
  scheduleContent.hidden = true;
  refreshButton.classList.add("loading");
  liveDot.classList.remove("offline");

  try {
    const params = new URLSearchParams({
      line: lineSelect.value,
      sta: stationSelect.value
    });
    const response = await fetch(`/api/schedule?${params}`, { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load the schedule.");

    latestTrains = buildTrains(data);
    const apiTime = data.sys_time;
    updatedTime.textContent = apiTime ? `Updated ${apiTime.slice(11, 16)}` : "Updated just now";
    stationTitle.textContent = LINES[lineSelect.value].stations[stationSelect.value];
    stationLabel.textContent = `${LINES[lineSelect.value].name} line`;
    renderSchedule();
  } catch (error) {
    latestTrains = [];
    trainCount.textContent = "—";
    liveDot.classList.add("offline");
    updatedTime.textContent = "Live data unavailable";
    errorMessage.textContent = error.message;
    errorState.hidden = false;
  } finally {
    loading.hidden = true;
    scheduleContent.hidden = false;
    refreshButton.classList.remove("loading");
  }
}

lineSelect.addEventListener("change", () => {
  populateStations();
  selectedDirection = "ALL";
  renderDirectionButtons();
  loadSchedule();
});

stationSelect.addEventListener("change", () => {
  stationTitle.textContent = LINES[lineSelect.value].stations[stationSelect.value];
  selectedDirection = "ALL";
  renderDirectionButtons();
  loadSchedule();
});

searchInput.addEventListener("input", renderSchedule);
refreshButton.addEventListener("click", loadSchedule);
retryButton.addEventListener("click", loadSchedule);

populateLines();
renderDirectionButtons();
loadSchedule();
refreshTimer = setInterval(loadSchedule, 30000);
