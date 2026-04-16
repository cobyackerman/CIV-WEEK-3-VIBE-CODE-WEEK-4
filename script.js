// Average Town is a static browser game. No libraries, no backend, no saved data.
// The player records concrete measurements from individual people, then tests the average.

const stations = [
  {
    key: "height",
    icon: "H",
    label: "Height Gate",
    valueLabel: "Height",
    min: 58,
    max: 78,
    bins: 8,
    unit: "in",
    source: "Measured at intake",
    detail: "A measuring gate records standing height."
  },
  {
    key: "weight",
    icon: "W",
    label: "Scale House",
    valueLabel: "Weight",
    min: 105,
    max: 215,
    bins: 10,
    unit: "lb",
    source: "Scale room",
    detail: "A town scale turns body weight into a ledger entry."
  },
  {
    key: "chest",
    icon: "C",
    label: "Chest Tape",
    valueLabel: "Chest / build",
    min: 30,
    max: 46,
    bins: 8,
    unit: "in",
    source: "Physical examination",
    detail: "A medical tape records chest circumference as a proxy for build."
  },
  {
    key: "reading",
    icon: "R",
    label: "Reading Desk",
    valueLabel: "Reading score",
    min: 0,
    max: 100,
    bins: 10,
    unit: "/100",
    source: "School register",
    detail: "A school-style reading test becomes an educational record."
  },
  {
    key: "infractions",
    icon: "L",
    label: "Ledger Window",
    valueLabel: "Recorded infractions",
    min: 0,
    max: 8,
    bins: 9,
    unit: "",
    source: "Police or court ledger",
    detail: "The civic ledger counts accusations, arrests, or infractions."
  }
];

const matchCategories = [
  { key: "close", label: "Near the average", className: "close" },
  { key: "moderate", label: "Partly resembles it", className: "moderate" },
  { key: "high", label: "Clearly different", className: "high" }
];

const firstNames = [
  "Ada", "Mina", "Elise", "Clara", "Nora", "Iris", "Jonas", "Emile",
  "Luc", "Theo", "Hugo", "Remy", "Celine", "Noel", "Rosa", "Bastien"
];

const lastNames = [
  "Moreau", "Peeters", "Lambert", "Dubois", "Vermeulen", "Leclerc",
  "Janssen", "Laurent", "De Smet", "Vanden", "Mercier", "Bosmans"
];

const outfitColors = ["#d95f4f", "#4c7f9d", "#e7c85a", "#7963a8", "#2f8d67", "#ce7a3a"];
const skinColors = ["#f0c7a2", "#d9a172", "#b87955", "#8f5f44", "#f4d5b4"];
const hairColors = ["#2b211c", "#5a3823", "#8a603a", "#c9a15f", "#1f1d1a"];

const state = {
  gameOpen: false,
  queue: [],
  archive: [],
  convergenceHistory: [],
  selectedId: null,
  draggedId: null,
  lastRecorded: null,
  nextId: 1,
  averageProfile: createBlankAverageProfile(),
  autoRunning: false,
  finalRevealRun: false
};

let elements = {};

document.addEventListener("DOMContentLoaded", initializeGame);

/**
 * Sets up the game board.
 */
function initializeGame() {
  cacheElements();
  attachEvents();
  buildStations();
  buildSources();
  buildReadouts();
  resetGame({ keepClosed: true, scrollToTop: false });
}

/**
 * Stores DOM references used throughout the game.
 */
function cacheElements() {
  elements = {
    gameApp: document.getElementById("gameApp"),
    entryPlate: document.getElementById("top"),
    liveStatus: document.getElementById("liveStatus"),
    startGameButton: document.getElementById("startGameButton"),
    queueCount: document.getElementById("queueCount"),
    archiveCount: document.getElementById("archiveCount"),
    authorityLabel: document.getElementById("authorityLabel"),
    peopleQueue: document.getElementById("peopleQueue"),
    selectionHint: document.getElementById("selectionHint"),
    stationGrid: document.getElementById("stationGrid"),
    callPeopleButton: document.getElementById("callPeopleButton"),
    paradeButton: document.getElementById("paradeButton"),
    batchStatus: document.getElementById("batchStatus"),
    beltLane: document.getElementById("beltLane"),
    resetButton: document.getElementById("resetButton"),
    dossierPanel: document.getElementById("dossierPanel"),
    averageStamp: document.getElementById("averageStamp"),
    averagePerson: document.getElementById("averagePerson"),
    averageLine: document.getElementById("averageLine"),
    averageList: document.getElementById("averageList"),
    archiveStrip: document.getElementById("archiveStrip"),
    inspectButton: document.getElementById("inspectButton"),
    sourceGrid: document.getElementById("sourceGrid"),
    readoutGrid: document.getElementById("readoutGrid"),
    readoutMessage: document.getElementById("readoutMessage"),
    convergenceChart: document.getElementById("convergenceChart"),
    convergenceN: document.getElementById("convergenceN"),
    convergenceCaption: document.getElementById("convergenceCaption"),
    revealGate: document.getElementById("revealGate"),
    revealButton: document.getElementById("revealButton"),
    finalReveal: document.getElementById("finalReveal"),
    revealLine: document.getElementById("revealLine"),
    matchBar: document.getElementById("matchBar"),
    matchSummary: document.getElementById("matchSummary"),
    critique: document.getElementById("critique"),
    runAgainButton: document.getElementById("runAgainButton"),
    topButton: document.getElementById("topButton"),
    stationButtons: {},
    sourceCards: {},
    readoutBars: {}
  };
}

/**
 * Connects UI events.
 */
function attachEvents() {
  elements.startGameButton.addEventListener("click", openGame);
  elements.callPeopleButton.addEventListener("click", () => callPeople(6));
  elements.paradeButton.addEventListener("click", runCensusParade);
  elements.resetButton.addEventListener("click", () => resetGame({ keepClosed: true, scrollToTop: true }));
  elements.inspectButton.addEventListener("click", inspectRandomArchivedPerson);
  elements.revealButton.addEventListener("click", runFinalReveal);
  elements.runAgainButton.addEventListener("click", () => resetGame({ keepClosed: true, scrollToTop: true }));
  elements.topButton.addEventListener("click", scrollToTop);
}

/**
 * Opens the game and fills the queue with the first townspeople.
 */
function openGame() {
  state.gameOpen = true;
  elements.entryPlate.classList.add("is-running");
  elements.gameApp.classList.remove("is-closed");
  elements.gameApp.setAttribute("aria-hidden", "false");

  if (state.queue.length === 0 && state.archive.length === 0) {
    callPeople(6, { silent: true });
  }

  updateBatchStatus("Manual mode: drop one person on one station to record one field.");
  updateAll("Drag a person to one station to record one field, or select and click.");
  announce("Average Town is open. Move people from the town gate to the stations.");

  window.setTimeout(() => {
    document.getElementById("gameBoard").scrollIntoView({ behavior: "smooth", block: "start" });
  }, 100);
}

/**
 * Adds more people to the waiting area.
 */
function callPeople(amount, options = {}) {
  for (let index = 0; index < amount; index += 1) {
    state.queue.push(createPerson());
  }

  if (state.queue.length > 0 && !getSelectedQueuedPerson()) {
    state.selectedId = state.queue[0].id;
  }

  updateAll(options.silent ? "The town gate opens." : `${amount} new townspeople entered the queue.`);
}

/**
 * Creates one person with hidden values and an empty record sheet.
 */
function createPerson() {
  const first = pick(firstNames);
  const last = pick(lastNames);
  const person = {
    id: state.nextId,
    name: `${first} ${last}`,
    skin: pick(skinColors),
    hair: pick(hairColors),
    outfit: pick(outfitColors),
    values: {},
    recorded: {}
  };

  state.nextId += 1;

  stations.forEach((station) => {
    person.values[station.key] = createStationValue(station);
    person.recorded[station.key] = null;
  });

  return person;
}

/**
 * Generates station values with gentle clustering. Infractions are skewed low.
 */
function createStationValue(station) {
  if (station.key === "infractions") {
    return Math.min(station.max, Math.floor(Math.pow(Math.random(), 2.35) * (station.max + 1)));
  }

  const bell = (Math.random() + Math.random() + Math.random()) / 3;
  return Math.round(station.min + bell * (station.max - station.min));
}

/**
 * Builds clickable station tiles.
 */
function buildStations() {
  elements.stationGrid.innerHTML = "";

  stations.forEach((station) => {
    const button = document.createElement("button");
    button.className = "station-tile";
    button.type = "button";
    button.dataset.station = station.key;
    button.title = station.detail;
    button.innerHTML = `
      <span class="station-icon" aria-hidden="true">${station.icon}</span>
      <span class="station-copy">
        <strong>${station.label}</strong>
        <span>${station.source} · records ${station.valueLabel.toLowerCase()}</span>
      </span>
      <span class="drop-label" aria-hidden="true">record</span>
    `;
    button.addEventListener("click", () => recordAtStation(station.key));
    button.addEventListener("dragover", handleStationDragOver);
    button.addEventListener("dragleave", clearStationDropState);
    button.addEventListener("drop", (event) => handleStationDrop(event, station.key));
    elements.stationGrid.appendChild(button);
    elements.stationButtons[station.key] = button;
  });
}

/**
 * Builds the explanation cards for source transparency.
 */
function buildSources() {
  elements.sourceGrid.innerHTML = "";

  stations.forEach((station, index) => {
    const card = document.createElement("article");
    card.className = "source-chip";
    card.dataset.source = station.key;
    card.title = station.detail;
    card.innerHTML = `
      <span class="source-number">${String(index + 1).padStart(2, "0")}</span>
      <strong>${station.source}</strong>
      <span>${station.valueLabel}</span>
      <small>${station.detail}</small>
    `;
    elements.sourceGrid.appendChild(card);
    elements.sourceCards[station.key] = card;
  });
}

/**
 * Builds distribution readout shells once.
 */
function buildReadouts() {
  elements.readoutGrid.innerHTML = "";

  stations.forEach((station) => {
    const card = document.createElement("article");
    card.className = "readout-card";
    card.innerHTML = `
      <h3>${station.valueLabel}</h3>
      <p>Average: <span data-average="${station.key}">--</span></p>
      <div class="mini-bars" aria-label="${station.valueLabel} distribution"></div>
    `;

    const bars = card.querySelector(".mini-bars");
    elements.readoutBars[station.key] = bars;

    for (let index = 0; index < station.bins; index += 1) {
      const bar = document.createElement("span");
      bar.className = "mini-bar";
      bar.setAttribute("aria-hidden", "true");
      bars.appendChild(bar);
    }

    elements.readoutGrid.appendChild(card);
  });
}

/**
 * Starts dragging a person token toward the record stations.
 */
function handlePersonDragStart(event, personId) {
  if (state.autoRunning) {
    event.preventDefault();
    return;
  }

  const person = state.queue.find((item) => item.id === personId);

  if (!person) {
    event.preventDefault();
    return;
  }

  state.draggedId = person.id;
  state.selectedId = person.id;
  event.currentTarget.classList.add("is-dragging");
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", String(person.id));
  elements.gameApp.classList.add("is-dragging-person");
  renderStations();
  renderDossier(
    `${person.name} is in hand: ${countRecorded(person)}/${stations.length} recorded. Drop on an unfilled station for one field.`
  );
}

/**
 * Clears drag styling when the player releases a person token.
 */
function handlePersonDragEnd() {
  state.draggedId = null;
  elements.gameApp.classList.remove("is-dragging-person");
  document.querySelectorAll(".is-dragging, .is-drag-over").forEach((node) => {
    node.classList.remove("is-dragging", "is-drag-over");
  });
  renderStations();
  updateBatchStatus("Manual mode: one drop records one field.");
}

/**
 * Allows a dragged person to be dropped only on stations they have not visited.
 */
function handleStationDragOver(event) {
  const person = state.queue.find((item) => item.id === state.draggedId);
  const stationKey = event.currentTarget.dataset.station;

  if (!person || state.autoRunning || person.recorded[stationKey] !== null) {
    return;
  }

  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  event.currentTarget.classList.add("is-drag-over");
}

/**
 * Records the dragged person when dropped on a station tile.
 */
function handleStationDrop(event, stationKey) {
  event.preventDefault();
  const personId = Number(event.dataTransfer.getData("text/plain") || state.draggedId);
  clearStationDropState(event);
  state.draggedId = null;
  elements.gameApp.classList.remove("is-dragging-person");

  if (!Number.isNaN(personId)) {
    recordAtStation(stationKey, personId);
  }
}

/**
 * Removes station hover styling used during drag-and-drop.
 */
function clearStationDropState(event) {
  event.currentTarget.classList.remove("is-drag-over");
}

/**
 * Records one selected person at a clicked station.
 */
function recordAtStation(stationKey, personId = state.selectedId) {
  if (state.autoRunning) {
    return;
  }

  const person = state.queue.find((item) => item.id === personId);

  if (!person) {
    updateAll("Drag or select a person at the town gate before using a station.");
    return;
  }

  state.selectedId = person.id;

  if (person.recorded[stationKey] !== null) {
    updateAll(`${person.name} already visited that station.`);
    return;
  }

  const station = stations.find((item) => item.key === stationKey);
  person.recorded[stationKey] = person.values[stationKey];
  state.lastRecorded = { personId: person.id, stationKey };
  flashStation(stationKey);

  if (isPersonComplete(person)) {
    completePerson(person);
    updateBatchStatus(`${person.name} reached 5/${stations.length}; archived and added to the running average.`);
    updateAll(`${person.name} completed all five fields and changed the town average.`);
    announce(`${person.name} has been added to the average.`);
  } else {
    updateBatchStatus(`${station.valueLabel} recorded for ${person.name}: ${countRecorded(person)}/${stations.length}.`);
    updateAll(`${station.valueLabel} recorded for ${person.name}. ${countRecorded(person)}/${stations.length} fields complete.`);
  }
}

/**
 * Moves a completed person from the queue to the archive.
 */
function completePerson(person) {
  state.queue = state.queue.filter((item) => item.id !== person.id);
  state.archive.push(person);
  state.averageProfile = calculateAverages();
  state.convergenceHistory.push({
    n: state.archive.length,
    height: state.averageProfile.height,
    reading: state.averageProfile.reading
  });
  state.selectedId = state.queue.length > 0 ? state.queue[0].id : null;
}

/**
 * Runs a short automatic pass while showing the same station-by-station record process.
 */
async function runCensusParade() {
  if (state.autoRunning) {
    return;
  }

  if (state.queue.length < 12) {
    callPeople(12, { silent: true });
  }

  state.autoRunning = true;
  toggleControls(true);
  elements.paradeButton.textContent = "Running...";
  elements.batchStatus.classList.add("is-running");
  elements.beltLane.classList.add("is-running");
  const parade = state.queue.slice(0, Math.min(state.queue.length, 12));
  updateBatchStatus(`Processing ${parade.length} people through the same five stations.`);
  announce(`Census Run started for ${parade.length} people.`);

  for (const [personIndex, person] of parade.entries()) {
    state.selectedId = person.id;
    updateAll(`Census Run selected ${person.name}.`);
    await wait(90);

    for (const [stationIndex, station] of stations.entries()) {
      person.recorded[station.key] = person.values[station.key];
      state.lastRecorded = { personId: person.id, stationKey: station.key };
      flashStation(station.key);
      updateBatchStatus(
        `Auto ${personIndex + 1}/${parade.length}: ${station.valueLabel} recorded (${stationIndex + 1}/${stations.length}).`
      );
      updateAll(`Census Run recorded ${station.valueLabel} for ${person.name}.`);
      await wait(70);
    }

    completePerson(person);
    updateBatchStatus(
      `Archived ${personIndex + 1}/${parade.length}; the running average recalculated at n=${state.archive.length}.`
    );
    updateAll(`${person.name} completed the automated census pass and entered the average.`);
    await wait(110);
  }

  state.autoRunning = false;
  toggleControls(false);
  elements.paradeButton.textContent = "Census Run";
  elements.batchStatus.classList.remove("is-running");
  elements.beltLane.classList.remove("is-running");

  if (state.queue.length < 6) {
    callPeople(6, { silent: true });
  }

  updateBatchStatus(`Census Run complete: ${parade.length} complete records entered the archive.`);
  updateAll(`${parade.length} people completed an automated census pass through all stations.`);
  announce("The Census Run is complete.");
}

/**
 * Updates all live game surfaces.
 */
function updateAll(message) {
  renderHud();
  renderQueue();
  renderStations();
  renderDossier(message);
  renderAverage();
  renderArchive();
  renderConvergence();
  renderReadouts();
  updateRevealGate();

  if (state.finalRevealRun) {
    renderFinalReveal();
  }
}

/**
 * Renders the top status bar.
 */
function renderHud() {
  const count = state.archive.length;
  const authority = getAuthorityScore(count);
  elements.queueCount.textContent = `Waiting: ${state.queue.length}`;
  elements.archiveCount.textContent = `Observed: ${count}`;
  elements.authorityLabel.textContent = `Authority: ${authority}%`;
}

/**
 * Renders the waiting people.
 */
function renderQueue() {
  elements.peopleQueue.innerHTML = "";

  if (state.queue.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-text";
    empty.textContent = "The gate is empty. Call more people into town.";
    elements.peopleQueue.appendChild(empty);
    return;
  }

  state.queue.forEach((person) => {
    const token = document.createElement("button");
    token.type = "button";
    token.className = "person-token";
    token.classList.toggle("is-selected", person.id === state.selectedId);
    token.draggable = !state.autoRunning;
    token.dataset.personId = person.id;
    token.setAttribute("aria-label", `${person.name}, ${countRecorded(person)} of ${stations.length} records complete`);
    token.innerHTML = `
      ${personSvg(person)}
      <span class="person-name">${person.name}</span>
      <span class="person-progress">${countRecorded(person)} / ${stations.length} records</span>
    `;
    token.addEventListener("dragstart", (event) => handlePersonDragStart(event, person.id));
    token.addEventListener("dragend", handlePersonDragEnd);
    token.addEventListener("click", () => {
      if (state.autoRunning) {
        return;
      }

      state.selectedId = person.id;
      updateAll(`${person.name} selected.`);
    });
    elements.peopleQueue.appendChild(token);
  });
}

/**
 * Renders station readiness for the selected person.
 */
function renderStations() {
  const person = getSelectedQueuedPerson();

  stations.forEach((station) => {
    const button = elements.stationButtons[station.key];
    const done = person && person.recorded[station.key] !== null;
    const ready = person && !done;
    button.classList.toggle("is-done", Boolean(done));
    button.classList.toggle("is-ready", Boolean(ready));
    button.disabled = state.autoRunning;
    const dropLabel = button.querySelector(".drop-label");
    if (dropLabel) {
      dropLabel.textContent = state.autoRunning ? (done ? "done" : "auto") : done ? "done" : ready ? "record" : "select";
    }
    button.setAttribute(
      "aria-label",
      `${station.label}, ${station.source}${ready ? ", ready to record one field for selected person" : done ? ", already recorded for selected person" : ""}`
    );
  });
}

/**
 * Renders the selected person's record card.
 */
function renderDossier(message) {
  const person = getSelectedQueuedPerson() || getSelectedArchivedPerson();

  if (!person) {
    elements.dossierPanel.innerHTML = `
      <p class="empty-text">No person selected. Pick someone from the town gate.</p>
    `;
    elements.selectionHint.textContent = message || "Choose a person, then record one field at a time.";
    return;
  }

  const recordedCount = countRecorded(person);
  const complete = isPersonComplete(person);
  elements.selectionHint.textContent =
    message || `${person.name}: ${recordedCount}/${stations.length} recorded. Complete slips enter the archive and affect the average.`;
  elements.dossierPanel.innerHTML = `
    <div class="dossier-head">
      ${personSvg(person)}
      <div>
        <h3>${person.name}</h3>
        <p class="hint">${complete ? "Complete observed person in the archive" : "Still walking through the stations"}</p>
      </div>
    </div>
    <div class="dossier-progress-block" aria-label="${recordedCount} of ${stations.length} fields recorded">
      <span>${recordedCount}/${stations.length} recorded</span>
      <div class="progress-rail">
        <i style="width: ${(recordedCount / stations.length) * 100}%"></i>
      </div>
    </div>
    <ul class="record-rows">
      ${stations.map((station) => {
        const value = person.recorded[station.key];
        const shownValue = value === null ? "not recorded" : formatValue(station, value);
        const className = value === null ? "missing" : "";
        const justRecorded =
          state.lastRecorded &&
          state.lastRecorded.personId === person.id &&
          state.lastRecorded.stationKey === station.key;
        return `
          <li class="${justRecorded ? "just-recorded" : ""}">
            <span>${station.valueLabel}<br><small>${station.source}</small></span>
            <strong class="${className}">${shownValue}</strong>
          </li>
        `;
      }).join("")}
    </ul>
    <p class="completion-note">
      ${complete
        ? "This completed slip is part of the printed average."
        : `All ${stations.length} fields must be recorded before ${person.name} enters the archive.`}
    </p>
  `;
}

/**
 * Renders the printed average profile.
 */
function renderAverage() {
  const count = state.archive.length;
  const authority = getAuthorityScore(count);
  elements.averagePerson.style.setProperty("--definition", (authority / 100).toString());
  elements.averageStamp.textContent = getAverageStamp(count);
  elements.averageLine.textContent = getAverageLine(count);
  elements.averageList.innerHTML = "";

  stations.forEach((station) => {
    const row = document.createElement("li");
    row.innerHTML = `
      <span>${station.valueLabel}<br><small>${station.source}</small></span>
      <strong>${formatValue(station, state.averageProfile[station.key])}</strong>
    `;
    elements.averageList.appendChild(row);
  });
}

/**
 * Renders the small archive of observed real people.
 */
function renderArchive() {
  elements.archiveStrip.innerHTML = "";
  elements.inspectButton.disabled = state.archive.length === 0 || state.autoRunning;

  if (state.archive.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-text";
    empty.textContent = "Completed people will appear here.";
    elements.archiveStrip.appendChild(empty);
    return;
  }

  state.archive.slice(-36).forEach((person) => {
    const token = document.createElement("button");
    token.type = "button";
    token.className = "archive-token";
    token.classList.toggle("is-selected", person.id === state.selectedId);
    token.title = person.name;
    token.innerHTML = personSvg(person);
    token.addEventListener("click", () => {
      state.selectedId = person.id;
      updateAll(`${person.name} inspected from the observed town.`);
    });
    elements.archiveStrip.appendChild(token);
  });
}

/**
 * Draws the running average chart that makes convergence visible.
 */
function renderConvergence() {
  const history = state.convergenceHistory;
  const count = history.length;
  elements.convergenceN.textContent = `n = ${count}`;
  elements.convergenceCaption.textContent = getConvergenceCaption(count);

  const width = 440;
  const height = 190;
  const left = 58;
  const right = 416;
  const lanes = [
    {
      key: "height",
      label: "Height avg",
      unit: "in",
      top: 28,
      bottom: 82,
      className: "height-path"
    },
    {
      key: "reading",
      label: "Reading avg",
      unit: "/100",
      top: 114,
      bottom: 168,
      className: "reading-path"
    }
  ];

  const grid = lanes.map((lane) => chartLaneMarkup(lane, left, right)).join("");

  if (count === 0) {
    elements.convergenceChart.innerHTML = `
      <title id="convergenceChartTitle">Running average chart</title>
      <desc id="convergenceChartDesc">No completed records have entered the running average yet.</desc>
      ${grid}
      <text x="${width / 2}" y="98" class="chart-empty" text-anchor="middle">
        Complete a 5/5 record to start the average.
      </text>
    `;
    return;
  }

  const paths = lanes.map((lane) => {
    const station = stations.find((item) => item.key === lane.key);
    const points = history.map((entry, index) => {
      const x = getChartX(index, count, left, right);
      const normalized = (entry[lane.key] - station.min) / (station.max - station.min);
      const y = lane.bottom - clamp(normalized, 0, 1) * (lane.bottom - lane.top);
      return { x, y, value: entry[lane.key] };
    });
    const path = pointsToPath(points);
    const latest = points[points.length - 1];
    const latestText = formatValue(station, history[count - 1][lane.key]);

    return `
      <path class="convergence-path ${lane.className}" d="${path}"></path>
      ${points.map((point) => `<circle class="chart-dot ${lane.className}" cx="${point.x}" cy="${point.y}" r="2.7"></circle>`).join("")}
      <circle class="chart-dot latest ${lane.className}" cx="${latest.x}" cy="${latest.y}" r="4.4"></circle>
      <text class="chart-value" x="${Math.max(left + 4, latest.x - 8)}" y="${Math.max(lane.top + 10, latest.y - 8)}" text-anchor="end">
        ${latestText}
      </text>
    `;
  }).join("");

  elements.convergenceChart.innerHTML = `
    <title id="convergenceChartTitle">Running average chart</title>
    <desc id="convergenceChartDesc">
      Running average height and reading score after ${count} archived ${count === 1 ? "person" : "people"}.
    </desc>
    ${grid}
    ${paths}
    <text x="${left}" y="184" class="chart-axis-label">1</text>
    <text x="${right}" y="184" class="chart-axis-label" text-anchor="end">n=${count}</text>
  `;
}

/**
 * Renders supporting distributions.
 */
function renderReadouts() {
  const count = state.archive.length;
  elements.readoutMessage.textContent = getReadoutMessage(count);

  stations.forEach((station) => {
    const averageNode = document.querySelector(`[data-average="${station.key}"]`);
    averageNode.textContent = formatValue(station, state.averageProfile[station.key]);

    const bins = countBins(station);
    const maxBin = Math.max(...bins, 1);
    const bars = Array.from(elements.readoutBars[station.key].children);

    bars.forEach((bar, index) => {
      const height = count === 0 ? 4 : Math.max(5, (bins[index] / maxBin) * 100);
      bar.style.height = `${height}%`;
      bar.style.opacity = count === 0 ? "0.28" : "1";
    });
  });
}

/**
 * Shows or hides the final reveal trigger.
 */
function updateRevealGate() {
  const unlocked = state.archive.length >= 30 && !state.autoRunning;
  elements.revealGate.classList.toggle("hidden", !unlocked);

  if (!unlocked) {
    state.finalRevealRun = false;
    elements.finalReveal.classList.add("hidden");
    elements.critique.classList.add("hidden");
  }
}

/**
 * Runs the final comparison of the printed average against actual townspeople.
 */
function runFinalReveal() {
  if (state.archive.length < 30) {
    return;
  }

  state.finalRevealRun = true;
  elements.finalReveal.classList.remove("hidden");
  elements.critique.classList.remove("hidden");
  renderFinalReveal();
  announce("The average has been tested against the town.");
  elements.finalReveal.scrollIntoView({ behavior: "smooth", block: "start" });
}

/**
 * Draws final match counts and interpretation.
 */
function renderFinalReveal() {
  const summary = summarizeMatches();
  const total = state.archive.length;
  const exact = countExactEmbodiments();
  const closest = findClosestPerson();

  elements.matchBar.innerHTML = "";
  elements.matchSummary.innerHTML = "";
  elements.revealLine.textContent =
    `${exact} person${exact === 1 ? "" : "s"} exactly match the printed profile. ` +
    `${closest.person.name} is closest, but still differs by ${closest.score.toFixed(1)} average points. ` +
    "The average is a useful pattern, not someone standing in the square.";

  matchCategories.forEach((category) => {
    const result = summary[category.key];
    const segment = document.createElement("span");
    segment.className = `match-segment ${category.className}`;
    segment.style.width = `${result.percent}%`;
    segment.title = `${category.label}: ${result.count}`;
    elements.matchBar.appendChild(segment);

    const card = document.createElement("article");
    card.className = "match-card";
    card.innerHTML = `
      <span>${category.label}</span>
      <strong>${result.count}</strong>
      <span>${result.percent.toFixed(1)}% of ${total}</span>
    `;
    elements.matchSummary.appendChild(card);
  });
}

/**
 * Selects a random observed person for inspection.
 */
function inspectRandomArchivedPerson() {
  if (state.archive.length === 0) {
    return;
  }

  const previous = state.selectedId;
  let person = pick(state.archive);

  if (state.archive.length > 1) {
    while (person.id === previous) {
      person = pick(state.archive);
    }
  }

  state.selectedId = person.id;
  updateAll(`${person.name} pulled from the observed town.`);
}

/**
 * Resets the entire game.
 */
function resetGame(options = {}) {
  state.gameOpen = !options.keepClosed;
  state.queue = [];
  state.archive = [];
  state.convergenceHistory = [];
  state.selectedId = null;
  state.draggedId = null;
  state.lastRecorded = null;
  state.nextId = 1;
  state.averageProfile = createBlankAverageProfile();
  state.autoRunning = false;
  state.finalRevealRun = false;
  elements.paradeButton.textContent = "Census Run";
  elements.batchStatus.classList.remove("is-running");
  elements.beltLane.classList.remove("is-running");
  updateBatchStatus("Manual mode: waiting for one person and one station.");

  elements.gameApp.classList.toggle("is-closed", options.keepClosed);
  elements.entryPlate.classList.toggle("is-running", !options.keepClosed);
  elements.gameApp.setAttribute("aria-hidden", options.keepClosed ? "true" : "false");
  elements.finalReveal.classList.add("hidden");
  elements.critique.classList.add("hidden");
  toggleControls(false);
  updateAll("The town is reset.");

  if (options.scrollToTop) {
    scrollToTop();
  }
}

/**
 * Calculates averages from completed observed people.
 */
function calculateAverages() {
  if (state.archive.length === 0) {
    return createBlankAverageProfile();
  }

  const averages = {};

  stations.forEach((station) => {
    const total = state.archive.reduce((sum, person) => sum + person.recorded[station.key], 0);
    averages[station.key] = roundToOne(total / state.archive.length);
  });

  return averages;
}

/**
 * Counts bins for a station readout.
 */
function countBins(station) {
  const bins = Array.from({ length: station.bins }, () => 0);
  const range = station.max - station.min;

  state.archive.forEach((person) => {
    const value = person.recorded[station.key];
    const rawIndex = Math.floor(((value - station.min) / range) * station.bins);
    bins[clamp(rawIndex, 0, station.bins - 1)] += 1;
  });

  return bins;
}

/**
 * Scores one person against the current average using normalized differences.
 */
function scoreAgainstAverage(person) {
  const total = stations.reduce((sum, station) => {
    const range = station.max - station.min;
    const difference = Math.abs(person.recorded[station.key] - state.averageProfile[station.key]);
    return sum + (difference / range) * 100;
  }, 0);

  return total / stations.length;
}

/**
 * Converts scores to final match categories.
 */
function getMatchCategory(score) {
  if (score <= 6) {
    return "close";
  }

  if (score <= 14) {
    return "moderate";
  }

  return "high";
}

/**
 * Summarizes all observed people into match categories.
 */
function summarizeMatches() {
  const counts = {
    close: 0,
    moderate: 0,
    high: 0
  };

  state.archive.forEach((person) => {
    counts[getMatchCategory(scoreAgainstAverage(person))] += 1;
  });

  const total = Math.max(state.archive.length, 1);
  const summary = {};

  matchCategories.forEach((category) => {
    summary[category.key] = {
      count: counts[category.key],
      percent: (counts[category.key] / total) * 100
    };
  });

  return summary;
}

/**
 * Counts exact embodiments of the printed rounded profile.
 */
function countExactEmbodiments() {
  return state.archive.filter((person) => {
    return stations.every((station) => person.recorded[station.key] === Math.round(state.averageProfile[station.key]));
  }).length;
}

/**
 * Finds the person closest to the composite.
 */
function findClosestPerson() {
  return state.archive.reduce((closest, person) => {
    const score = scoreAgainstAverage(person);
    if (!closest || score < closest.score) {
      return { person, score };
    }

    return closest;
  }, null);
}

/**
 * Creates a blank average profile.
 */
function createBlankAverageProfile() {
  const profile = {};
  stations.forEach((station) => {
    profile[station.key] = null;
  });
  return profile;
}

/**
 * Checks if a person has visited every station.
 */
function isPersonComplete(person) {
  return stations.every((station) => person.recorded[station.key] !== null);
}

/**
 * Counts recorded fields for progress text.
 */
function countRecorded(person) {
  return stations.filter((station) => person.recorded[station.key] !== null).length;
}

/**
 * Returns the selected person if they are still waiting.
 */
function getSelectedQueuedPerson() {
  return state.queue.find((person) => person.id === state.selectedId);
}

/**
 * Returns the selected person if they are already observed.
 */
function getSelectedArchivedPerson() {
  return state.archive.find((person) => person.id === state.selectedId);
}

/**
 * Provides a rhetorical authority score based only on sample size.
 */
function getAuthorityScore(count) {
  if (count === 0) return 0;
  if (count < 5) return 15;
  if (count < 15) return 35;
  if (count < 30) return 55;
  if (count < 80) return 75;
  return 92;
}

/**
 * Prints a changing stamp on the average.
 */
function getAverageStamp(count) {
  if (count === 0) return "UNPRINTED";
  if (count < 5) return "ROUGH";
  if (count < 15) return "FORMING";
  if (count < 30) return "STABILIZING";
  if (count < 80) return "OFFICIAL?";
  return "SUSPICIOUSLY CERTAIN";
}

/**
 * Explains the state of the average.
 */
function getAverageLine(count) {
  if (count === 0) {
    return "No one has completed the walk, so the average person is blank.";
  }

  if (count < 15) {
    return "A blurry composite is forming from a few real people.";
  }

  if (count < 30) {
    return "The printed person looks steadier, but it is still only arithmetic.";
  }

  return "The town average now looks official enough to become dangerous.";
}

/**
 * Explains readout stability.
 */
function getReadoutMessage(count) {
  if (count === 0) return "No completed records yet.";
  if (count < 15) return "The little distributions are jumpy.";
  if (count < 30) return "The distributions begin to settle.";
  if (count < 80) return "The patterns look increasingly convincing.";
  return "The patterns look official, even though people still differ.";
}

/**
 * Explains the running-average chart in plain language.
 */
function getConvergenceCaption(count) {
  if (count === 0) {
    return "Archive complete records to watch the average settle over sample size.";
  }

  if (count === 1) {
    return "With n=1, the average is just one person. More records will pull the line around.";
  }

  if (count < 12) {
    return "Early observations move the average sharply; each new archived person still matters.";
  }

  if (count < 30) {
    return "The running average begins to wobble less as observations accumulate.";
  }

  return "Repeated observations make the line look stable, which is where authority begins to gather.";
}

/**
 * Returns axis and guide marks for one chart lane.
 */
function chartLaneMarkup(lane, left, right) {
  const station = stations.find((item) => item.key === lane.key);
  const middle = lane.top + (lane.bottom - lane.top) / 2;
  const middleValue = roundToOne(station.min + (station.max - station.min) / 2);

  return `
    <line class="chart-grid" x1="${left}" y1="${lane.top}" x2="${right}" y2="${lane.top}"></line>
    <line class="chart-grid" x1="${left}" y1="${middle}" x2="${right}" y2="${middle}"></line>
    <line class="chart-axis" x1="${left}" y1="${lane.bottom}" x2="${right}" y2="${lane.bottom}"></line>
    <line class="chart-axis" x1="${left}" y1="${lane.top}" x2="${left}" y2="${lane.bottom}"></line>
    <text class="chart-lane-label" x="8" y="${lane.top + 6}">${lane.label}</text>
    <text class="chart-tick" x="${left - 7}" y="${lane.top + 4}" text-anchor="end">${formatValue(station, station.max)}</text>
    <text class="chart-tick" x="${left - 7}" y="${middle + 4}" text-anchor="end">${formatValue(station, middleValue)}</text>
    <text class="chart-tick" x="${left - 7}" y="${lane.bottom + 4}" text-anchor="end">${formatValue(station, station.min)}</text>
  `;
}

/**
 * Maps a sample index onto the shared horizontal chart axis.
 */
function getChartX(index, count, left, right) {
  if (count <= 1) {
    return left;
  }

  return left + (index / (count - 1)) * (right - left);
}

/**
 * Converts chart points into a compact SVG path.
 */
function pointsToPath(points) {
  if (points.length === 1) {
    const point = points[0];
    return `M ${point.x.toFixed(1)} ${point.y.toFixed(1)} L ${(point.x + 0.2).toFixed(1)} ${point.y.toFixed(1)}`;
  }

  return points.map((point, index) => {
    const command = index === 0 ? "M" : "L";
    return `${command} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
  }).join(" ");
}

/**
 * Builds a person SVG. This is the visual asset for game pieces.
 */
function personSvg(person) {
  return `
    <svg viewBox="0 0 90 90" role="img" aria-label="${person.name}">
      <circle cx="45" cy="22" r="15" fill="${person.skin}"></circle>
      <path d="M30 22c3-12 27-12 30 0-5-7-25-7-30 0z" fill="${person.hair}"></path>
      <path d="M20 78c4-28 12-40 25-40s21 12 25 40z" fill="${person.outfit}"></path>
      <path d="M36 78c2-19 5-29 9-29s7 10 9 29z" fill="rgba(255,255,255,0.32)"></path>
      <circle cx="39" cy="23" r="2" fill="#17211c"></circle>
      <circle cx="51" cy="23" r="2" fill="#17211c"></circle>
    </svg>
  `;
}

/**
 * Formats values and averages.
 */
function formatValue(station, value) {
  if (value === null || value === undefined) {
    return "--";
  }

  const text = Number.isInteger(value) ? value.toString() : value.toFixed(1);

  if (station.unit === "/100") {
    return `${text}/100`;
  }

  return station.unit ? `${text} ${station.unit}` : text;
}

/**
 * Briefly pulses a station after recording.
 */
function flashStation(stationKey) {
  const button = elements.stationButtons[stationKey];
  const sourceCard = elements.sourceCards[stationKey];
  button.classList.remove("is-pulse");
  if (sourceCard) {
    sourceCard.classList.remove("is-pulse");
  }
  window.requestAnimationFrame(() => {
    button.classList.add("is-pulse");
    if (sourceCard) {
      sourceCard.classList.add("is-pulse");
    }
  });
}

/**
 * Updates the visible process note for manual and automatic census work.
 */
function updateBatchStatus(message) {
  if (elements.batchStatus) {
    elements.batchStatus.textContent = message;
  }
}

/**
 * Keeps the automatic Census Run slow enough to read.
 */
function wait(milliseconds) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds);
  });
}

/**
 * Enables or disables game controls.
 */
function toggleControls(disabled) {
  [
    elements.callPeopleButton,
    elements.paradeButton,
    elements.resetButton,
    elements.inspectButton,
    elements.revealButton
  ].forEach((button) => {
    button.disabled = disabled;
  });
}

/**
 * Returns a random array item.
 */
function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Rounds to one decimal place.
 */
function roundToOne(value) {
  return Math.round(value * 10) / 10;
}

/**
 * Keeps values within bounds.
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/**
 * Smooth scroll with fallback.
 */
function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });

  window.setTimeout(() => {
    if (window.scrollY > 4) {
      window.scrollTo(0, 0);
    }
  }, 650);
}

/**
 * Screen-reader update.
 */
function announce(message) {
  elements.liveStatus.textContent = message;
}
