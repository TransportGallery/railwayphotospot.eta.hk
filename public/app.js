const LINES = {
  AEL:{name:"Airport Express",color:"#008d95",stations:{HOK:"Hong Kong",KOW:"Kowloon",TSY:"Tsing Yi",AIR:"Airport",AWE:"AsiaWorld-Expo"}},
  TCL:{name:"Tung Chung Line",color:"#f39800",stations:{HOK:"Hong Kong",KOW:"Kowloon",OL:"Olympic",NAC:"Nam Cheong",LAK:"Lai King",TSY:"Tsing Yi",SUN:"Sunny Bay",TUC:"Tung Chung"}},
  TML:{name:"Tuen Ma Line",color:"#a72832",stations:{WKS:"Wu Kai Sha",MOS:"Ma On Shan",HEM:"Heng On",TSH:"Tai Shui Hang",SHM:"Shek Mun",CIO:"City One",STW:"Sha Tin Wai",CKT:"Che Kung Temple",TAW:"Tai Wai",HIK:"Hin Keng",DIH:"Diamond Hill",KAT:"Kai Tak",SUW:"Sung Wong Toi",TKW:"To Kwa Wan",HOM:"Ho Man Tin",HUH:"Hung Hom",ETS:"East Tsim Sha Tsui",AUS:"Austin",NAC:"Nam Cheong",MEF:"Mei Foo",TWW:"Tsuen Wan West",KSR:"Kam Sheung Road",YUL:"Yuen Long",LOP:"Long Ping",TIS:"Tin Shui Wai",SIH:"Siu Hong",TUM:"Tuen Mun"}},
  EAL:{name:"East Rail Line",color:"#53b7e8",stations:{ADM:"Admiralty",EXC:"Exhibition Centre",HUH:"Hung Hom",MKK:"Mong Kok East",KOT:"Kowloon Tong",TAW:"Tai Wai",SHT:"Sha Tin",FOT:"Fo Tan",RAC:"Racecourse",UNI:"University",TAP:"Tai Po Market",TWO:"Tai Wo",FAN:"Fanling",SHS:"Sheung Shui",LOW:"Lok Ma Chau",LMC:"Lo Wu"}},
  SIL:{name:"South Island Line",color:"#b6bd00",stations:{ADM:"Admiralty",OCP:"Ocean Park",WCH:"Wong Chuk Hang",LET:"Lei Tung",SOH:"South Horizons"}},
  TWL:{name:"Tsuen Wan Line",color:"#e60012",stations:{CEN:"Central",ADM:"Admiralty",TST:"Tsim Sha Tsui",JOR:"Jordan",YMT:"Yau Ma Tei",MOK:"Mong Kok",PRE:"Prince Edward",SSP:"Sham Shui Po",CSW:"Cheung Sha Wan",LCK:"Lai Chi Kok",MEF:"Mei Foo",LAK:"Lai King",KWF:"Kwai Fong",KWH:"Kwai Hing",TWH:"Tai Wo Hau",TSW:"Tsuen Wan"}},
  ISL:{name:"Island Line",color:"#0860a8",stations:{KET:"Kennedy Town",HKU:"HKU",SYP:"Sai Ying Pun",SHW:"Sheung Wan",CEN:"Central",ADM:"Admiralty",WAC:"Wan Chai",CAN:"Causeway Bay",TIH:"Tin Hau",FOH:"Fortress Hill",NOP:"North Point",QUB:"Quarry Bay",TAK:"Tai Koo",SWH:"Sai Wan Ho",SKW:"Shau Kei Wan",HFC:"Heng Fa Chuen",CHW:"Chai Wan"}},
  KTL:{name:"Kwun Tong Line",color:"#7ed957",stations:{TIK:"Tiu Keng Leng",YAT:"Yau Tong",LAT:"Lam Tin",KWT:"Kwun Tong",NTK:"Ngau Tau Kok",KOB:"Kowloon Bay",CHH:"Choi Hung",DIH:"Diamond Hill",WTS:"Wong Tai Sin",LOK:"Lok Fu",KOT:"Kowloon Tong",SKM:"Shek Kip Mei",PRE:"Prince Edward",MOK:"Mong Kok",YMT:"Yau Ma Tei",HOM:"Ho Man Tin",WHA:"Whampoa"}},
  TKL:{name:"Tseung Kwan O Line",color:"#7d3f98",stations:{NOP:"North Point",QUB:"Quarry Bay",YAT:"Yau Tong",TIK:"Tiu Keng Leng",TKP:"Tseung Kwan O",LHP:"LOHAS Park",HAH:"Hang Hau",POA:"Po Lam"}},
  DRL:{name:"Disneyland Resort Line",color:"#e5198c",stations:{SUN:"Sunny Bay",DIS:"Disneyland Resort"}}
};

const lineMode = document.querySelector("#line-mode");
const stationMode = document.querySelector("#station-mode");
const spotMode = document.querySelector("#spot-mode");
const refreshButton = document.querySelector("#refresh-button");
const etaModeButtons = document.querySelectorAll("[data-eta-mode]");
let mode = "line";
let etaDisplayMode = "minutes";
let selectedLine = null;
let selectedDirection = "UP";
let selectedStationLine = null;
let selectedStation = null;
let photoSpots = [];
let selectedSpot = null;
let spotGroupBy = "region";
let spotLoadError = "";
let leafletMap = null;
let leafletMarkers = [];

function escapeHtml(value) {
  const span = document.createElement("span");
  span.textContent = value == null ? "" : String(value);
  return span.innerHTML;
}
function minutesUntil(dateText) {
  const match = dateText && dateText.match(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/);
  if (!match) return null;
  const target = new Date(+match[1],+match[2]-1,+match[3],+match[4],+match[5],+match[6]);
  return Math.max(0,Math.ceil((target-new Date())/60000));
}
function formatClockTime(dateText) {
  const match = dateText && dateText.match(/(?:T|\s)(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : "—";
}
function parsePlatformNumbers(value) {
  if(value==null) return [];
  const matches=String(value).match(/\d+/g);
  return [...new Set(matches||[])];
}
function platformBadgeMarkup(value,line) {
  const platforms=parsePlatformNumbers(value);
  if(!platforms.length) {
    return `<span class="platform-badge" style="--line-color:${LINES[line]?.color||"#777"}" aria-label="Platform unknown">—</span>`;
  }
  return `<span class="platform-badges" aria-label="Platform ${platforms.join(" and ")}">${platforms.map(number=>`<span class="platform-badge" style="--line-color:${LINES[line]?.color||"#777"}" aria-label="Platform ${number}">${escapeHtml(number)}</span>`).join("")}</span>`;
}
function updateEtaModeControl() {
  const showingClock = etaDisplayMode === "clock";
  etaModeButtons.forEach(button=>{
    const active=button.dataset.etaMode===etaDisplayMode;
    button.classList.toggle("active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  document.querySelectorAll(".train-row").forEach(row=>{
    const minutes = row.dataset.minutes === "" ? null : Number(row.dataset.minutes);
    const value = showingClock ? formatClockTime(row.dataset.time) :
      minutes == null ? "Scheduled" : minutes === 0 ? "Arriving" : String(minutes);
    const unit = showingClock ? "scheduled time" :
      minutes == null ? "see timetable" : minutes === 0 ? "at platform" : "minutes";
    row.querySelector(".eta strong").textContent=value;
    row.querySelector(".eta-unit").textContent=unit;
    row.querySelector(".eta").classList.toggle("imminent",!showingClock && minutes===0);
  });
}
function loadingMarkup(text="Getting the latest schedule") {
  return `<div class="loading-state"><div class="spinner"></div><p>${text}</p></div>`;
}
function lineCard(code) {
  const line = LINES[code];
  return `<button class="line-card" data-line="${code}" type="button"><span class="line-dot" style="background:${line.color}"></span><span><strong>${escapeHtml(line.name)}</strong><span>${code} · ${Object.keys(line.stations).length} stations</span></span></button>`;
}
function showMode(next) {
  mode = next;
  document.querySelectorAll(".mode-tab").forEach(tab => tab.classList.toggle("active",tab.dataset.mode===next));
  lineMode.hidden = next !== "line";
  stationMode.hidden = next !== "station";
  spotMode.hidden = next !== "spot";
  if(next==="line" && !selectedLine) renderLineHome();
  if(next==="station" && !selectedStationLine) renderStationLineHome();
  if(next==="spot") renderSpotHome();
  try { localStorage.setItem("mtr-mode",next); } catch {}
}

async function fetchSchedule(line,station) {
  const url = new URL("https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php");
  url.searchParams.set("line", line);
  url.searchParams.set("sta", station);
  try {
    const response = await fetch(url,{cache:"no-store"});
    const data = await response.json();
    if(!response.ok) throw new Error(data.error || `MTR API returned HTTP ${response.status}`);
    return data;
  } catch(error) {
    if(error instanceof TypeError) {
      throw new Error("The browser could not access the MTR API. Check the network or whether the API allows cross-origin requests (CORS).");
    }
    throw error;
  }
}
function extractTrains(data,line,station,direction) {
  const record = data.data?.[`${line}-${station}`] || data.data?.[Object.keys(data.data||{}).find(key=>key.endsWith(`-${station}`))];
  if(!record) return [];
  return (record[direction]||[]).map(train=>({...train,minutes:minutesUntil(train.time)}));
}
function trainRows(trains,line) {
  if(!trains.length) return `<div class="empty-state">No scheduled arrivals</div>`;
  return `<div class="train-list">${trains.map(train=>{
    const minutes=train.minutes;
    const showingClock=etaDisplayMode==="clock";
    const eta=showingClock?formatClockTime(train.time):minutes==null?"Scheduled":minutes===0?"Arriving":String(minutes);
    const unit=showingClock?"scheduled time":minutes==null?"see timetable":minutes===0?"at platform":"minutes";
    const destination=LINES[line]?.stations[train.dest]||train.dest||"Unknown destination";
    return `<article class="train-row" data-time="${escapeHtml(train.time||"")}" data-minutes="${minutes==null?"":minutes}"><div class="line-badge" style="--line-color:${LINES[line]?.color||"#777"}">${escapeHtml(line)}</div><div class="destination"><strong>${escapeHtml(destination)}</strong><span>${escapeHtml(train.route?`Via ${train.route}`:"Direct service")}</span></div><div class="platform-cell">${platformBadgeMarkup(train.plat,line)}</div><div class="eta ${!showingClock&&minutes===0?"imminent":""}"><strong>${escapeHtml(eta)}</strong><span class="eta-unit">${unit}</span></div></article>`;
  }).join("")}</div>`;
}

function renderLineHome() {
  lineMode.innerHTML=`<div class="panel"><h2 class="section-title">Choose a line</h2><p class="section-subtitle">Then choose a direction to view ETA at every station.</p><div class="line-grid">${Object.keys(LINES).map(lineCard).join("")}</div></div>`;
  lineMode.querySelectorAll("[data-line]").forEach(button=>button.addEventListener("click",()=>{selectedLine=button.dataset.line;renderLineDirection();}));
}
function renderLineDirection() {
  const line=LINES[selectedLine];
  lineMode.innerHTML=`<button class="back-button" type="button">← Choose another line</button><div class="panel"><h2 class="section-title">${escapeHtml(line.name)}</h2><div class="direction-bar"><button class="direction-button ${selectedDirection==="UP"?"active":""}" data-direction="UP">UP</button><button class="direction-button ${selectedDirection==="DOWN"?"active":""}" data-direction="DOWN">DOWN</button></div><div id="line-results">${loadingMarkup()}</div></div>`;
  lineMode.querySelector(".back-button").addEventListener("click",()=>{selectedLine=null;renderLineHome();});
  lineMode.querySelectorAll("[data-direction]").forEach(button=>button.addEventListener("click",()=>{
    selectedDirection=button.dataset.direction;
    lineMode.querySelectorAll("[data-direction]").forEach(item=>item.classList.toggle("active",item===button));
    loadLineStations();
  }));
  loadLineStations();
}
async function loadLineStations() {
  const results=lineMode.querySelector("#line-results");
  results.innerHTML=loadingMarkup();
  const stations=Object.entries(LINES[selectedLine].stations);
  const responses=await Promise.allSettled(stations.map(async ([code,name])=>({code,name,data:await fetchSchedule(selectedLine,code)})));
  results.innerHTML="";
  let hasData=false;
  const failures=responses.filter(response=>response.status==="rejected");
  responses.forEach((response,index)=>{
    if(response.status==="rejected") return;
    const {code,name,data}=response.value;
    const trains=extractTrains(data,selectedLine,code,selectedDirection);
    if(!trains.length) return;
    hasData=true;
    const station=document.createElement("div");
    station.className="station-result";
    station.innerHTML=`<h3>${escapeHtml(name)} <span>${escapeHtml(code)}</span></h3>${trainRows(trains,selectedLine)}`;
    results.append(station);
  });
  if(!hasData) {
    const failure=failures[0]?.reason;
    results.innerHTML=`<div class="empty-state">${failure?`<strong>Schedule unavailable</strong><br>${escapeHtml(failure.message)}`:"No arrivals found for this direction."}</div>`;
    return;
  }
  if(failures.length) {
    results.insertAdjacentHTML("afterbegin",`<p class="api-warning">Some station schedules could not be loaded.</p>`);
  }
}

function renderStationLineHome() {
  stationMode.innerHTML=`<div class="panel"><h2 class="section-title">Choose a line</h2><div class="line-grid">${Object.keys(LINES).map(lineCard).join("")}</div></div>`;
  stationMode.querySelectorAll("[data-line]").forEach(button=>button.addEventListener("click",()=>{selectedStationLine=button.dataset.line;renderStationGrid();}));
}
function renderStationGrid() {
  const line=LINES[selectedStationLine];
  stationMode.innerHTML=`<button class="back-button" type="button">← Choose another line</button><div class="panel"><h2 class="section-title">${escapeHtml(line.name)}</h2><div class="search-wrap"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4 4"></path></svg><input id="station-search" type="search" placeholder="Search station" /></div><div class="station-grid">${Object.entries(line.stations).map(([code,name])=>`<button class="station-card" data-station="${code}" type="button"><strong>${escapeHtml(name)}</strong><span>${code}</span></button>`).join("")}</div></div>`;
  stationMode.querySelector(".back-button").addEventListener("click",()=>{selectedStationLine=null;selectedStation=null;renderStationLineHome();});
  stationMode.querySelector("#station-search").addEventListener("input",event=>{
    const query=event.target.value.trim().toLowerCase();
    stationMode.querySelectorAll(".station-card").forEach(card=>{
      card.hidden=!card.textContent.toLowerCase().includes(query);
    });
  });
  stationMode.querySelectorAll("[data-station]").forEach(button=>button.addEventListener("click",()=>{selectedStation=button.dataset.station;loadSelectedStation();}));
}
async function loadSelectedStation() {
  const name=LINES[selectedStationLine].stations[selectedStation];
  stationMode.innerHTML=`<button class="back-button" type="button">← Choose another station</button><div class="summary"><div><p>Selected station</p><h2>${escapeHtml(name)}</h2></div></div><div id="station-eta">${loadingMarkup()}</div>`;
  stationMode.querySelector(".back-button").addEventListener("click",renderStationGrid);
  const matchingLines=Object.entries(LINES).filter(([,line])=>Object.hasOwn(line.stations,selectedStation));
  const target=stationMode.querySelector("#station-eta");
  const responses=await Promise.allSettled(matchingLines.map(async ([lineCode])=>({
    lineCode,
    data:await fetchSchedule(lineCode,selectedStation)
  })));
  target.innerHTML="";
  let hasData=false;
  const failures=responses.filter(response=>response.status==="rejected");

  responses.forEach(response=>{
    if(response.status==="rejected") return;
    const {lineCode,data}=response.value;
    const record=data.data?.[`${lineCode}-${selectedStation}`]||data.data?.[Object.keys(data.data||{}).find(key=>key.endsWith(`-${selectedStation}`))];
    if(!record) return;

    ["UP","DOWN"].forEach(direction=>{
      const trains=(record[direction]||[]).map(train=>({...train,minutes:minutesUntil(train.time)}));
      if(!trains.length) return;
      hasData=true;
      const group=document.createElement("div");
      group.className="station-result";
      group.innerHTML=`<h3>${escapeHtml(LINES[lineCode].name)} · ${direction==="UP"?"UP":"DOWN"} <span>${trains.length} trains</span></h3>${trainRows(trains,lineCode)}`;
      target.append(group);
    });
  });

  if(!hasData) {
    const failure=failures[0]?.reason;
    target.innerHTML=`<div class="empty-state">${failure?`<strong>Schedule unavailable</strong><br>${escapeHtml(failure.message)}`:"No arrivals found at this station."}</div>`;
  }
}

async function renderSpotHome() {
  spotMode.innerHTML=loadingMarkup("Loading photo spots");
  try {
    const response=await fetch("./data/photo-spots.json",{cache:"no-store"});
    if(!response.ok) throw new Error(`Photo spot data returned HTTP ${response.status}`);
    photoSpots=await response.json();
    spotLoadError="";
  } catch(error) {
    photoSpots=[];
    spotLoadError=error.message;
  }
  spotMode.innerHTML=`<div class="spot-layout"><aside class="spot-sidebar"><div class="panel"><h2 class="section-title">Photo spots</h2><div class="direction-bar spot-grouping" aria-label="Group photo spots"><button class="direction-button ${spotGroupBy==="region"?"active":""}" data-spot-group="region" type="button">By region</button><button class="direction-button ${spotGroupBy==="line"?"active":""}" data-spot-group="line" type="button">By railway line</button></div><div id="spot-list"></div></div></aside><div class="map" id="spot-map"></div></div>`;
  spotMode.querySelectorAll("[data-spot-group]").forEach(button=>button.addEventListener("click",()=>{
    spotGroupBy=button.dataset.spotGroup;
    spotMode.querySelectorAll("[data-spot-group]").forEach(option=>option.classList.toggle("active",option===button));
    renderSpotList();
  }));
  renderSpotList();
  renderSpotMap();
}
function renderSpotList() {
  const list=document.querySelector("#spot-list");
  const regions=["Hong Kong","Kowloon","New Territories"];
  if(!photoSpots.length) {
    list.innerHTML=`<div class="empty-state">${spotLoadError?`Unable to load photo spots: ${escapeHtml(spotLoadError)}`:"No photo spots added yet."}</div>`;
    return;
  }
  list.innerHTML="";
  const groups=spotGroupBy==="region"
    ? regions.map(region=>({key:region,label:region,spots:photoSpots.filter(spot=>spot.region===region)}))
    : Object.entries(LINES).map(([code,line])=>({
      key:code,
      label:`${code} · ${line.name}`,
      spots:photoSpots.filter(spot=>spot.platforms.some(platform=>platform.line===code))
    }));
  groups.forEach(group=>{
    const spots=group.spots;
    if(!spots.length) return;
    const section=document.createElement("section");
    section.className="region-section";
    section.innerHTML=`<h3>${escapeHtml(group.label)}</h3><div class="spot-grid"></div>`;
    const grid=section.querySelector(".spot-grid");
    spots.forEach(spot=>{
      const card=document.createElement("button");
      card.type="button";
      card.className=`spot-card ${selectedSpot?.id===spot.id?"active":""}`;
      card.innerHTML=`<strong>${escapeHtml(spot.name)}</strong><span>${escapeHtml(spot.area||spot.region)} · ${spot.platforms.length} platform${spot.platforms.length===1?"":"s"}</span>`;
      card.addEventListener("click",()=>selectSpot(spot));
      grid.append(card);
    });
    list.append(section);
  });
}
function renderSpotMap() {
  if(typeof L==="undefined") return;
  if(!leafletMap) {
    leafletMap=L.map("spot-map").setView([22.38,114.12],11);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"&copy; OpenStreetMap"}).addTo(leafletMap);
  } else leafletMap.setView([22.38,114.12],11);
  leafletMarkers.forEach(marker=>leafletMap.removeLayer(marker));
  leafletMarkers=[];
  photoSpots.forEach(spot=>{
    if(!Number.isFinite(spot.latitude)||!Number.isFinite(spot.longitude)||!spot.latitude||!spot.longitude) return;
    const marker=L.marker([spot.latitude,spot.longitude]).addTo(leafletMap).bindPopup(`<strong>${escapeHtml(spot.name)}</strong>`);
    marker.on("click",()=>selectSpot(spot));
    leafletMarkers.push(marker);
  });
  if(leafletMarkers.length) leafletMap.fitBounds(leafletMarkers.map(marker=>marker.getLatLng()),{padding:[30,30],maxZoom:14});
}
async function selectSpot(spot) {
  selectedSpot=spot;
  renderSpotList();
  const list=document.querySelector("#spot-list");
  const detail=document.createElement("section");
  detail.className="spot-detail";
  detail.innerHTML=`<h2>${escapeHtml(spot.name)}</h2><p>${escapeHtml(spot.area||spot.region)} — ${escapeHtml(spot.description||"Railway photo location")}</p><div id="spot-eta">${loadingMarkup("Loading selected platforms")}</div>`;
  list.prepend(detail);
  if(leafletMap&&Number.isFinite(spot.latitude)&&Number.isFinite(spot.longitude)&&spot.latitude&&spot.longitude) {
    leafletMap.setView([spot.latitude,spot.longitude],15);
  }
  const target=document.querySelector("#spot-eta");
  const responses=await Promise.allSettled(spot.platforms.map(async platform=>({platform,data:await fetchSchedule(platform.line,platform.station)})));
  target.innerHTML="";
  let hasResults=false;
  responses.forEach(response=>{
    if(response.status==="rejected") return;
    const {platform,data}=response.value;
    const record=data.data?.[`${platform.line}-${platform.station}`]||data.data?.[Object.keys(data.data||{}).find(key=>key.endsWith(`-${platform.station}`))];
    if(!record) return;
    const trains=["UP","DOWN"].flatMap(direction=>(record[direction]||[]).filter(train=>{
      if(!platform.platform) return true;
      return parsePlatformNumbers(train.plat).includes(String(platform.platform).trim());
    }).map(train=>({...train,minutes:minutesUntil(train.time)})));
    if(!trains.length) return;
    const group=document.createElement("div");
    group.className="platform-eta";
    const stationName=LINES[platform.line]?.stations[platform.station]||platform.station;
    group.innerHTML=`<h4>${escapeHtml(stationName)} · ${escapeHtml(platform.line)} · Platform ${escapeHtml(platform.platform||"All")}</h4>${trainRows(trains,platform.line)}`;
    target.append(group);
    hasResults=true;
  });
  if(!hasResults) {
    const failure=responses.find(response=>response.status==="rejected")?.reason;
    target.innerHTML=`<div class="empty-state">${failure?`<strong>Schedule unavailable</strong><br>${escapeHtml(failure.message)}`:"No arrivals found for the selected platforms."}</div>`;
  }
}

document.querySelectorAll(".mode-tab").forEach(tab=>tab.addEventListener("click",()=>showMode(tab.dataset.mode)));
etaModeButtons.forEach(button=>button.addEventListener("click",()=>{
  etaDisplayMode=button.dataset.etaMode;
  try { localStorage.setItem("eta-display-mode",etaDisplayMode); } catch {}
  updateEtaModeControl();
}));
refreshButton.addEventListener("click",()=>{
  refreshButton.classList.add("loading");
  if(mode==="line"&&selectedLine) loadLineStations();
  else if(mode==="station"&&selectedStation) loadSelectedStation();
  else if(mode==="spot") renderSpotHome();
  setTimeout(()=>refreshButton.classList.remove("loading"),500);
});

let savedMode="line";
try { savedMode=localStorage.getItem("mtr-mode")||"line"; } catch {}
try { etaDisplayMode=localStorage.getItem("eta-display-mode")==="clock"?"clock":"minutes"; } catch {}
updateEtaModeControl();
showMode(savedMode);
