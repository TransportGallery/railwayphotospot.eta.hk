const LINES = {
  AEL:{name:"Airport Express",color:"#008d95",stations:{HOK:"Hong Kong",KOW:"Kowloon",TSY:"Tsing Yi",AIR:"Airport",AWE:"AsiaWorld-Expo"}},
  TCL:{name:"Tung Chung",color:"#f39800",stations:{HOK:"Hong Kong",KOW:"Kowloon",OL:"Olympic",NAC:"Nam Cheong",LAK:"Lai King",TSY:"Tsing Yi",SUN:"Sunny Bay",TUC:"Tung Chung"}},
  TML:{name:"Tuen Ma",color:"#a72832",stations:{WKS:"Wu Kai Sha",MOS:"Ma On Shan",HEM:"Heng On",TSH:"Tai Shui Hang",SHM:"Shek Mun",CIO:"City One",STW:"Sha Tin Wai",CKT:"Che Kung Temple",TAW:"Tai Wai",HIK:"Hin Keng",DIH:"Diamond Hill",KAT:"Kai Tak",SUW:"Sung Wong Toi",TKW:"To Kwa Wan",HOM:"Ho Man Tin",HUH:"Hung Hom",ETS:"East Tsim Sha Tsui",AUS:"Austin",NAC:"Nam Cheong",MEF:"Mei Foo",TWW:"Tsuen Wan West",KSR:"Kam Sheung Road",YUL:"Yuen Long",LOP:"Long Ping",TIS:"Tin Shui Wai",SIH:"Siu Hong",TUM:"Tuen Mun"}},
  EAL:{name:"East Rail",color:"#53b7e8",stations:{ADM:"Admiralty",EXC:"Exhibition Centre",HUH:"Hung Hom",MKK:"Mong Kok East",KOT:"Kowloon Tong",TAW:"Tai Wai",SHT:"Sha Tin",FOT:"Fo Tan",RAC:"Racecourse",UNI:"University",TAP:"Tai Po Market",TWO:"Tai Wo",FAN:"Fanling",SHS:"Sheung Shui",LOW:"Lok Ma Chau",LMC:"Lo Wu"}},
  SIL:{name:"South Island",color:"#b6bd00",stations:{ADM:"Admiralty",OCP:"Ocean Park",WCH:"Wong Chuk Hang",LET:"Lei Tung",SOH:"South Horizons"}},
  TWL:{name:"Tsuen Wan",color:"#e60012",stations:{CEN:"Central",ADM:"Admiralty",TST:"Tsim Sha Tsui",JOR:"Jordan",YMT:"Yau Ma Tei",MOK:"Mong Kok",PRE:"Prince Edward",SSP:"Sham Shui Po",CSW:"Cheung Sha Wan",LCK:"Lai Chi Kok",MEF:"Mei Foo",LAK:"Lai King",KWF:"Kwai Fong",KWH:"Kwai Hing",TWH:"Tai Wo Hau",TSU:"Tsuen Wan"}},
  ISL:{name:"Island",color:"#0860a8",stations:{KET:"Kennedy Town",HKU:"HKU",SYP:"Sai Ying Pun",SHW:"Sheung Wan",CEN:"Central",ADM:"Admiralty",WAC:"Wan Chai",CAN:"Causeway Bay",TIH:"Tin Hau",FOH:"Fortress Hill",NOP:"North Point",QUB:"Quarry Bay",TAK:"Tai Koo",SWH:"Sai Wan Ho",SKW:"Shau Kei Wan",HFC:"Heng Fa Chuen",CHW:"Chai Wan"}},
  KTL:{name:"Kwun Tong",color:"#7ed957",stations:{TIK:"Tiu Keng Leng",YAT:"Yau Tong",LAT:"Lam Tin",KWT:"Kwun Tong",NTK:"Ngau Tau Kok",KOB:"Kowloon Bay",CHH:"Choi Hung",DIH:"Diamond Hill",WTS:"Wong Tai Sin",LOK:"Lok Fu",KOT:"Kowloon Tong",SKM:"Shek Kip Mei",PRE:"Prince Edward",MOK:"Mong Kok",YMT:"Yau Ma Tei",HOM:"Ho Man Tin",WHA:"Whampoa"}},
  TKL:{name:"Tseung Kwan O",color:"#7d3f98",stations:{NOP:"North Point",QUB:"Quarry Bay",YAT:"Yau Tong",TIK:"Tiu Keng Leng",TKP:"Tseung Kwan O",LHP:"LOHAS Park",HAH:"Hang Hau",POA:"Po Lam"}},
  DRL:{name:"Disneyland Resort",color:"#e5198c",stations:{SUN:"Sunny Bay",DIS:"Disneyland Resort"}}
};

const lineMode = document.querySelector("#line-mode");
const stationMode = document.querySelector("#station-mode");
const spotMode = document.querySelector("#spot-mode");
const refreshButton = document.querySelector("#refresh-button");
let mode = "line";
let selectedLine = null;
let selectedDirection = "UP";
let selectedStationLine = null;
let selectedStation = null;
let photoSpots = [];
let selectedSpot = null;
let spotGroupBy = "region";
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
  const response = await fetch(`/api/schedule?line=${encodeURIComponent(line)}&sta=${encodeURIComponent(station)}`,{cache:"no-store"});
  const data = await response.json();
  if(!response.ok) throw new Error(data.error || "Unable to load schedule");
  return data;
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
    const eta=minutes==null?"Scheduled":minutes===0?"Arriving":String(minutes);
    return `<article class="train-row"><div class="line-badge" style="--line-color:${LINES[line]?.color||"#777"}">${escapeHtml(line)}</div><div class="destination"><strong>${escapeHtml(train.dest||"Unknown destination")}</strong><span>${escapeHtml(train.route?`Via ${train.route}`:"Direct service")}</span></div><div class="platform">Platform <strong>${escapeHtml(train.plat||"—")}</strong></div><div class="eta ${minutes===0?"imminent":""}"><strong>${escapeHtml(eta)}</strong><span class="eta-unit">${minutes==null?"see timetable":minutes===0?"at platform":"minutes"}</span></div></article>`;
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
  if(!hasData) results.innerHTML=`<div class="empty-state">No arrivals found for this direction.</div>`;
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
  stationMode.innerHTML=`<button class="back-button" type="button">← Choose another station</button><div class="summary"><div><p>${escapeHtml(LINES[selectedStationLine].name)} line</p><h2>${escapeHtml(name)}</h2></div></div><div id="station-eta">${loadingMarkup()}</div>`;
  stationMode.querySelector(".back-button").addEventListener("click",renderStationGrid);
  try {
    const data=await fetchSchedule(selectedStationLine,selectedStation);
    const record=data.data?.[`${selectedStationLine}-${selectedStation}`]||data.data?.[Object.keys(data.data||{}).find(key=>key.endsWith(`-${selectedStation}`))];
    const target=stationMode.querySelector("#station-eta");
    target.innerHTML="";
    if(!record) { target.innerHTML=`<div class="empty-state">No arrivals found.</div>`; return; }
    ["UP","DOWN"].forEach(direction=>{
      const trains=(record[direction]||[]).map(train=>({...train,minutes:minutesUntil(train.time)}));
      if(!trains.length) return;
      const group=document.createElement("div");
      group.className="station-result";
      group.innerHTML=`<h3>${direction==="UP"?"UP":"DOWN"} <span>${trains.length} trains</span></h3>${trainRows(trains,selectedStationLine)}`;
      target.append(group);
    });
  } catch(error) {
    stationMode.querySelector("#station-eta").innerHTML=`<div class="error-state"><h2>Schedule unavailable</h2><p>${escapeHtml(error.message)}</p></div>`;
  }
}

async function renderSpotHome() {
  spotMode.innerHTML=loadingMarkup("Loading photo spots");
  try {
    const response=await fetch("/api/spots",{cache:"no-store"});
    photoSpots=await response.json();
  } catch { photoSpots=[]; }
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
  if(!photoSpots.length) { list.innerHTML=`<div class="empty-state">No photo spots added yet.</div>`; return; }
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
  responses.forEach(response=>{
    if(response.status==="rejected") return;
    const {platform,data}=response.value;
    const record=data.data?.[`${platform.line}-${platform.station}`]||data.data?.[Object.keys(data.data||{}).find(key=>key.endsWith(`-${platform.station}`))];
    if(!record) return;
    const trains=["UP","DOWN"].flatMap(direction=>(record[direction]||[]).filter(train=>!platform.platform||train.plat===platform.platform).map(train=>({...train,minutes:minutesUntil(train.time)})));
    if(!trains.length) return;
    const group=document.createElement("div");
    group.className="platform-eta";
    const stationName=LINES[platform.line]?.stations[platform.station]||platform.station;
    group.innerHTML=`<h4>${escapeHtml(stationName)} · ${escapeHtml(platform.line)} · Platform ${escapeHtml(platform.platform||"All")}</h4>${trainRows(trains,platform.line)}`;
    target.append(group);
  });
  if(!target.innerHTML) target.innerHTML=`<div class="empty-state">No arrivals found for the selected platforms.</div>`;
}

async function loadAdminStatus() {
  const response=await fetch("/api/admin/status",{cache:"no-store"});
  return response.json();
}
function platformEditorRows(platforms=[]) {
  const list=platforms.length?platforms:[{line:"",station:"",platform:""}];
  return list.map((item,index)=>`<div class="platform-edit-row" data-platform-row="${index}">${lineOptions(item.line)}${stationOptions(item.line,item.station)}<input class="platform-input" value="${escapeHtml(item.platform||"")}" placeholder="Platform" aria-label="Platform" /> <button class="remove-platform" type="button" aria-label="Remove platform">×</button></div>`).join("");
}
function lineOptions(selected="") {
  return `<select class="platform-line" aria-label="Line">${Object.entries(LINES).map(([code,line])=>`<option value="${code}" ${code===selected?"selected":""}>${escapeHtml(line.name)} (${code})</option>`).join("")}</select>`;
}
function stationOptions(line="",selected="") {
  const stations=line&&LINES[line]?LINES[line].stations:{};
  return `<select class="platform-station" aria-label="Station">${Object.entries(stations).map(([code,name])=>`<option value="${code}" ${code===selected?"selected":""}>${escapeHtml(name)}</option>`).join("")}</select>`;
}
function renderSpotForm(spot=null) {
  const form=document.querySelector("#spot-form");
  form.innerHTML=`<label>Name<input name="name" value="${escapeHtml(spot?.name||"")}" required /></label><label>Area<input name="area" value="${escapeHtml(spot?.area||"")}" /></label><label>Region<select name="region"><option ${spot?.region==="Hong Kong"?"selected":""}>Hong Kong</option><option ${spot?.region==="Kowloon"?"selected":""}>Kowloon</option><option ${spot?.region==="New Territories"?"selected":""}>New Territories</option></select></label><label>Latitude<input name="latitude" type="number" step="0.000001" value="${spot?.latitude??""}" /></label><label>Longitude<input name="longitude" type="number" step="0.000001" value="${spot?.longitude??""}" /></label><label class="full">Description<textarea name="description">${escapeHtml(spot?.description||"")}</textarea></label><div class="platform-editor"><label>Platforms</label><div id="platform-editor">${platformEditorRows(spot?.platforms)}</div><button id="add-platform" class="secondary-button" type="button">+ Add platform</button></div><div class="spot-form-actions"><button class="primary-button" type="submit">${spot?"Save changes":"Add photo spot"}</button>${spot?'<button id="cancel-edit" class="secondary-button" type="button">Cancel edit</button>':""}</div>`;
  form.dataset.id=spot?.id||"";
  form.querySelectorAll(".remove-platform").forEach(button=>button.addEventListener("click",()=>{if(form.querySelectorAll(".platform-edit-row").length>1) button.closest(".platform-edit-row").remove();}));
  form.querySelectorAll(".platform-line").forEach(select=>{
    select.addEventListener("change",()=>{
      const row=select.closest(".platform-edit-row");
      const stationSelect=row.querySelector(".platform-station");
      stationSelect.outerHTML=stationOptions(select.value);
    });
  });
  form.querySelector("#add-platform").addEventListener("click",()=>{
    const editor=form.querySelector("#platform-editor");
    editor.insertAdjacentHTML("beforeend",`<div class="platform-edit-row">${lineOptions()}${stationOptions("TWL")}<input class="platform-input" placeholder="Platform" aria-label="Platform" /><button class="remove-platform" type="button" aria-label="Remove platform">×</button></div>`);
    const row=editor.lastElementChild;
    row.querySelector(".remove-platform").addEventListener("click",()=>row.remove());
    row.querySelector(".platform-line").addEventListener("change",()=>row.querySelector(".platform-station").outerHTML=stationOptions(row.querySelector(".platform-line").value));
  });
  form.querySelector("#cancel-edit")?.addEventListener("click",()=>renderSpotForm());
}
async function refreshAdminSpots() {
  const response=await fetch("/api/spots",{cache:"no-store"});
  photoSpots=await response.json();
  const container=document.querySelector("#admin-spots");
  container.innerHTML=photoSpots.length?"":`<p>No photo spots yet.</p>`;
  photoSpots.forEach(spot=>{
    const row=document.createElement("div");
    row.className="admin-spot-row";
    row.innerHTML=`<div><strong>${escapeHtml(spot.name)}</strong><br><small>${escapeHtml(spot.region)} · ${spot.platforms.length} platform(s)</small></div><div><button class="edit" type="button">Edit</button> <button class="delete" type="button">Delete</button></div>`;
    row.querySelector(".edit").addEventListener("click",()=>renderSpotForm(spot));
    row.querySelector(".delete").addEventListener("click",async()=>{
      if(!confirm(`Delete ${spot.name}?`)) return;
      await fetch(`/api/spots/${encodeURIComponent(spot.id)}`,{method:"DELETE"});
      await refreshAdminSpots();
      await renderSpotHome();
    });
    container.append(row);
  });
}

document.querySelectorAll(".mode-tab").forEach(tab=>tab.addEventListener("click",()=>showMode(tab.dataset.mode)));
refreshButton.addEventListener("click",()=>{
  refreshButton.classList.add("loading");
  if(mode==="line"&&selectedLine) loadLineStations();
  else if(mode==="station"&&selectedStation) loadSelectedStation();
  else if(mode==="spot") renderSpotHome();
  setTimeout(()=>refreshButton.classList.remove("loading"),500);
});

const adminModal=document.querySelector("#admin-modal");
document.querySelector("#admin-toggle").addEventListener("click",async()=>{
  adminModal.hidden=false;
  const status=await loadAdminStatus();
  document.querySelector("#login-form").hidden=status.authenticated;
  document.querySelector("#admin-panel").hidden=!status.authenticated;
  if(status.authenticated){renderSpotForm();await refreshAdminSpots();}
});
document.querySelector("#admin-close").addEventListener("click",()=>adminModal.hidden=true);
document.querySelector(".modal-backdrop").addEventListener("click",()=>adminModal.hidden=true);
document.querySelector("#login-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const password=document.querySelector("#admin-password").value;
  const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
  if(!response.ok){document.querySelector("#login-error").textContent="Incorrect password.";return;}
  document.querySelector("#login-error").textContent="";
  document.querySelector("#login-form").hidden=true;
  document.querySelector("#admin-panel").hidden=false;
  renderSpotForm();
  await refreshAdminSpots();
});
document.querySelector("#logout-button").addEventListener("click",async()=>{
  await fetch("/api/admin/logout",{method:"POST"});
  document.querySelector("#login-form").hidden=false;
  document.querySelector("#admin-panel").hidden=true;
});
document.querySelector("#spot-form").addEventListener("submit",async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  const data=new FormData(form);
  const platforms=[...form.querySelectorAll(".platform-edit-row")].map(row=>({line:row.querySelector(".platform-line").value,station:row.querySelector(".platform-station").value,platform:row.querySelector(".platform-input").value.trim()})).filter(platform=>platform.line&&platform.station);
  const body={id:form.dataset.id||undefined,name:data.get("name"),area:data.get("area"),region:data.get("region"),latitude:data.get("latitude"),longitude:data.get("longitude"),description:data.get("description"),platforms};
  const response=await fetch("/api/spots",{method:form.dataset.id?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  if(!response.ok){alert("Unable to save photo spot.");return;}
  renderSpotForm();
  await refreshAdminSpots();
  await renderSpotHome();
});

let savedMode="line";
try { savedMode=localStorage.getItem("mtr-mode")||"line"; } catch {}
showMode(savedMode);
