import { League } from "./league.mjs";

const el = id => document.getElementById(id);
const key = "round-robin.v1";
let league, current = 0, lastSaved, storageOK = true;
const pending = new Set();

function sample() {
  const league = new League(["North", "Rovers", "Lake", "Hill", "Union", "Town"]);
  league.update("1-1", [2,0]);
  league.update("1-2", [1,1]);
  league.update("1-3", [0,1]);
  league.history.length = 0;
  current = 1;
  return league;
}

function notify(message) {
  el("notice").textContent = message;
}

function persist() {
  if (!storageOK) return;
  try {
    localStorage.setItem(key, league.save());
    lastSaved = league.save();
    el("storage").textContent = "Saved on this device";
  } catch {
    storageOK = false;
    el("storage").textContent = "Storage unavailable · use Backup";
  }
}

function standings() {
  el("status").textContent = league.names.length + " teams  ·  " + league.results.size +
    " / " + league.games.size + " matches played";
  el("undo").disabled = league.history.length === 0;
  const body = el("table");
  body.replaceChildren();
  for (const team of league.table()) {
    const row = body.insertRow();
    for (const field of ["rank","name","played","wins","draws","losses","scored","conceded","diff","points"]) {
      row.insertCell().textContent = team[field];
    }
  }
}

function scorecard(game) {
  const form = document.createElement("form");
  form.className = "match";
  function input(side) {
    const label = document.createElement("label");
    label.textContent = game[side];
    const field = document.createElement("input");
    field.id = game.id + "-" + side;
    field.inputMode = "numeric";
    field.autocomplete = "off";
    field.maxLength = 3;
    field.pattern = "[0-9]{1,3}";
    field.setAttribute("aria-label", game[side] + " goals");
    label.htmlFor = field.id;
    return [label, field];
  }
  const [a,home] = input("home"), [b,away] = input("away");
  const submit = document.createElement("button");
  const refresh = () => {
    const score = league.results.get(game.id);
    home.value = score?.[0] ?? "";
    away.value = score?.[1] ?? "";
    form.classList.toggle("saved", Boolean(score));
    form.classList.remove("changed");
    submit.textContent = score ? "Clear" : "Save";
    submit.disabled = !score;
    pending.delete(game.id);
  };
  form.append(a,home,"–",away,b,submit);
  form.oninput = () => {
    const old = league.results.get(game.id);
    const changed = home.value !== String(old?.[0] ?? "") || away.value !== String(old?.[1] ?? "");
    if (changed) pending.add(game.id);
    else pending.delete(game.id);
    form.classList.toggle("changed", changed);
    form.classList.toggle("saved", !changed && !!old);
    submit.textContent = changed || !old ? "Save" : "Clear";
    submit.disabled = changed ? (!home.value || !away.value) : !old;
  };
  form.onkeydown = event => {
    // Enter submits an edit. Clearing an existing result requires the button.
    if (event.key === "Enter" && event.target !== submit && !pending.has(game.id)) {
      event.preventDefault();
    }
  };
  form.onsubmit = event => {
    event.preventDefault();
    const score = pending.has(game.id) ? [Number(home.value), Number(away.value)] : null;
    if (score && (!home.value || !away.value)) return;
    league.update(game.id,score);
    refresh();
    standings();
    persist();
    notify("");
  };
  refresh();
  return form;
}

function render() {
  pending.clear();
  el("round").replaceChildren(...league.days.map((_,i) => new Option(
    "Round " + (i+1) + " of " + league.days.length, i
  )));
  el("round").value = current;
  el("previous").disabled = current === 0;
  el("next").disabled = current === league.days.length-1;
  const day = league.days[current];
  el("bye").textContent = day.bye ? day.bye + " has a bye" : "";
  el("matches").replaceChildren(...day.games.map(scorecard));
  standings();
}

function canLeave() {
  return !pending.size || confirm("Discard the unsaved score edits?");
}

function changeRound(index) {
  if (canLeave()) { current = index; render(); }
  else el("round").value = current;
}

function replace(next) {
  league = next;
  current = 0;
  render();
  persist();
  notify("");
}

function download(name, text, mime) {
  const anchor = document.createElement("a");
  anchor.href = URL.createObjectURL(new Blob([text],{type:mime}));
  anchor.download = name;
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(anchor.href),1000);
}

el("previous").onclick = () => changeRound(current-1);
el("next").onclick = () => changeRound(current+1);
el("round").onchange = e => changeRound(Number(e.target.value));
el("undo").onclick = () => {
  if (!canLeave()) return;
  const game = league.undo();
  if (!game) return;
  current = Number(game.split("-")[0])-1;
  render();
  persist();
};
el("new").onclick = () => {
  if (!canLeave()) return;
  el("names").value = league.names.join("\n");
  el("twice").checked = league.twice;
  el("validation").textContent = "";
  el("setup").showModal();
  el("names").select();
};
el("cancel").onclick = () => el("setup").close();
el("create").onsubmit = event => {
  event.preventDefault();
  try {
    const teams = el("names").value.split("\n").filter(s=>s.trim());
    replace(new League(teams, el("twice").checked));
    el("setup").close();
  } catch (error) {
    el("validation").textContent = error.message;
  }
};
el("backup").onclick = () => download("league.json", league.save(), "application/json");
el("csv").onclick = () => download("fixtures.csv", league.csv(), "text/csv;charset=utf-8");
el("restore").onclick = () => el("file").click();
el("file").onchange = async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size>200000) throw new Error("File too large.");
    const next = League.restore(await file.text());
    if (confirm("Replace this draw with the league in the file?")) replace(next);
  } catch (error) {
    notify("Could not load league. " + error.message);
  }
};

try {
  lastSaved = localStorage.getItem(key);
  league = lastSaved === null ? sample() : League.restore(lastSaved);
  el("storage").textContent = lastSaved === null ? "Example league · try a score" : "Loaded from this device";
} catch {
  league = sample();
  storageOK = false;
  el("storage").textContent = "Storage unavailable · use Backup";
}
window.addEventListener("storage", event => {
  if ((event.key === key || event.key === null) && event.newValue !== lastSaved) {
    storageOK = false;
    el("storage").textContent = "Changed in another tab · back up or reload";
  }
});
render();
