const $ = (id) => document.getElementById(id);
let EVENTS = [];

function norm(s){ return (s ?? "").toString().toLowerCase().trim(); }

function matchesText(ev, q){
  if(!q) return true;
  const hay = [ev.title, ev.description, ev.category, ...(ev.tags ?? [])].map(norm).join(" ");
  return hay.includes(q);
}

function buildCategoryOptions(){
  const sel = $("category");
  const cats = Array.from(new Set(EVENTS.map(e => e.category).filter(Boolean))).sort();
  for(const c of cats){
    const o = document.createElement("option");
    o.value = c;
    o.textContent = c;
    sel.appendChild(o);
  }
}

function badge(label){
  const el = document.createElement("span");
  el.className = "badge";
  el.textContent = label;
  return el;
}

function render(list){
  $("count").textContent = `${list.length} Events`;
  const wrap = $("cards");
  wrap.innerHTML = "";

  for(const ev of list){
    const card = document.createElement("article");
    card.className = "event";

    const img = document.createElement("img");
    img.className = "thumb";
    img.alt = ev.title ?? "Event";
    img.src = ev.image || "https://picsum.photos/seed/" + encodeURIComponent(ev.id || ev.title || "event") + "/600/400";

    const meta = document.createElement("div");
    meta.className = "meta";

    const h3 = document.createElement("h3");
    h3.textContent = ev.title ?? "Unbenannt";

    const badges = document.createElement("div");
    badges.className = "badges";
    badges.appendChild(badge(ev.category ?? "Event"));
    badges.appendChild(badge(ev.icEvent ? "IC" : "OOC"));
    if(ev.adminRequired) badges.appendChild(badge("Admin nötig"));
    if(ev.registrationRequired) badges.appendChild(badge("Anmeldung"));
    badges.appendChild(badge((ev.dimension ?? "normal").toString()));

    const kpis = document.createElement("div");
    kpis.className = "kpis";
    const mp = (ev.maxParticipants ?? 100);
    const org = (ev.organizersNeeded ?? 0);
    const dur = ev.durationMinutes ? `${ev.durationMinutes} min` : "—";
    const prize = ev.prizePool ? `$${ev.prizePool.toLocaleString("de-DE")}` : "—";
    kpis.textContent = `Max. Teilnehmer: ${mp} · Orga: ${org} · Dauer: ${dur} · Prizepool: ${prize}`;

    const desc = document.createElement("p");
    desc.className = "desc";
    desc.textContent = ev.description ?? "";

    meta.appendChild(h3);
    meta.appendChild(badges);
    meta.appendChild(kpis);
    meta.appendChild(desc);

    card.appendChild(img);
    card.appendChild(meta);
    wrap.appendChild(card);
  }
}

function filterEvents(){
  const q = norm($("q").value);
  const wanted = Number($("wantedParticipants").value);
  const orgMax = Number($("orgNeededMax").value);
  const adminRequired = $("adminRequired").checked;
  const icEvent = $("icEvent").checked;
  const regReq = $("registrationRequired").checked;
  const dimension = $("dimension").value; // all|normal|parallel
  const category = $("category").value; // all|...

  const out = EVENTS.filter(ev => {
    if(!matchesText(ev, q)) return false;

    const mp = Number(ev.maxParticipants ?? 100);
    if(mp < wanted) return false;

    const org = Number(ev.organizersNeeded ?? 0);
    if(org > orgMax) return false;

    if(adminRequired && !ev.adminRequired) return false;
    if(icEvent && !ev.icEvent) return false;
    if(regReq && !ev.registrationRequired) return false;

    if(dimension !== "all" && norm(ev.dimension) !== dimension) return false;
    if(category !== "all" && ev.category !== category) return false;

    return true;
  });

  render(out);
}

async function init(){
  const res = await fetch("events.json", { cache: "no-store" });
  EVENTS = await res.json();

  buildCategoryOptions();

  const bindInput = (id) => $(id).addEventListener("input", filterEvents);
  ["q","wantedParticipants","orgNeededMax","adminRequired","icEvent","registrationRequired","dimension","category"]
    .forEach(bindInput);

  $("wantedParticipantsVal").textContent = $("wantedParticipants").value;
  $("orgNeededMaxVal").textContent = $("orgNeededMax").value;

  $("wantedParticipants").addEventListener("input", () => $("wantedParticipantsVal").textContent = $("wantedParticipants").value);
  $("orgNeededMax").addEventListener("input", () => $("orgNeededMaxVal").textContent = $("orgNeededMax").value);

  $("reset").addEventListener("click", () => {
    $("q").value = "";
    $("wantedParticipants").value = 20;
    $("orgNeededMax").value = 4;
    $("adminRequired").checked = false;
    $("icEvent").checked = false;
    $("registrationRequired").checked = false;
    $("dimension").value = "all";
    $("category").value = "all";
    $("wantedParticipantsVal").textContent = $("wantedParticipants").value;
    $("orgNeededMaxVal").textContent = $("orgNeededMax").value;
    filterEvents();
  });

  filterEvents();
}

init().catch(err => {
  console.error(err);
  $("count").textContent = "Fehler beim Laden der Events.";
});
