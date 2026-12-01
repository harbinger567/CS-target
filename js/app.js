const CATEGORY_LABELS = {
  position: "定位置",
  angle: "定角度",
  line: "定線",
  util: "定グレ",
};

const SIDE_LABELS = {
  T: "T",
  CT: "CT",
  both: "両側",
};

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}`);
  return res.json();
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function loadSpotCounts(maps) {
  const counts = await Promise.all(
    maps.map(async (map) => {
      try {
        const spots = await fetchJson(`./data/spots/${map.id}.json`);
        return [map.id, spots.length];
      } catch {
        return [map.id, 0];
      }
    })
  );
  return Object.fromEntries(counts);
}

async function renderHome() {
  const root = document.querySelector("[data-map-list]");
  if (!root) return;

  const maps = await fetchJson("./data/maps.json");
  const counts = await loadSpotCounts(maps);

  root.innerHTML = maps
    .map((map, index) => {
      const count = counts[map.id] ?? 0;
      return `
        <a class="map-link" href="./map.html?id=${encodeURIComponent(map.id)}">
          <div class="map-index">${String(index + 1).padStart(2, "0")}</div>
          <div>
            <h2>${escapeHtml(map.name)}</h2>
            <p class="meta">${escapeHtml(map.nameJa)} — ${escapeHtml(map.blurb)}</p>
          </div>
          <div class="map-count">${count} 定点</div>
        </a>
      `;
    })
    .join("");
}

function spotMatches(spot, { query, side, category, area }) {
  if (side && spot.side !== side && spot.side !== "both") return false;
  if (category && spot.category !== category) return false;
  if (area && spot.area !== area) return false;
  if (!query) return true;

  const haystack = [
    spot.name,
    spot.summary,
    spot.from,
    spot.to,
    spot.area,
    ...(spot.aliases || []),
    ...(spot.tags || []),
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(query.toLowerCase());
}

function renderSpots(spots, filters) {
  const list = document.querySelector("[data-spot-list]");
  const filtered = spots.filter((spot) => spotMatches(spot, filters));

  if (!filtered.length) {
    list.innerHTML = `<p class="empty">条件に合う定点が見つかりません。</p>`;
    return;
  }

  list.innerHTML = filtered
    .map((spot, index) => {
      const aliases = (spot.aliases || []).join(" / ");
      const notes = spot.notes
        ? `<p class="notes">${escapeHtml(spot.notes)}</p>`
        : "";
      return `
        <article class="spot" style="animation-delay: ${Math.min(index * 0.04, 0.28)}s">
          <div class="spot-head">
            <h2>${escapeHtml(spot.name)}</h2>
            <div class="badges">
              <span class="badge side-${escapeHtml(spot.side)}">${escapeHtml(SIDE_LABELS[spot.side] || spot.side)}</span>
              <span class="badge cat-${escapeHtml(spot.category)}">${escapeHtml(CATEGORY_LABELS[spot.category] || spot.category)}</span>
              <span class="badge">${escapeHtml(spot.area)}</span>
            </div>
          </div>
          <div class="route">
            <div><strong>立ち位置:</strong> ${escapeHtml(spot.from)}</div>
            <div><strong>狙い先:</strong> ${escapeHtml(spot.to)}</div>
          </div>
          <p class="summary">${escapeHtml(spot.summary)}</p>
          ${aliases ? `<p class="aliases">別名: ${escapeHtml(aliases)}</p>` : ""}
          ${notes}
        </article>
      `;
    })
    .join("");
}

async function renderMapPage() {
  const mapId = qs("id");
  const titleEl = document.querySelector("[data-map-title]");
  if (!titleEl) return;

  if (!mapId) {
    titleEl.textContent = "マップが見つかりません";
    return;
  }

  const maps = await fetchJson("./data/maps.json");
  const map = maps.find((item) => item.id === mapId);
  if (!map) {
    titleEl.textContent = "マップが見つかりません";
    document.querySelector("[data-map-blurb]").textContent =
      "一覧に戻ってマップを選び直してください。";
    return;
  }

  const spots = await fetchJson(`./data/spots/${map.id}.json`);

  document.title = `${map.name} の定点 | CS Map Spots`;
  titleEl.innerHTML = `${escapeHtml(map.name)}<span class="ja">${escapeHtml(map.nameJa)}</span>`;
  document.querySelector("[data-map-blurb]").textContent = map.blurb;
  document.querySelector("[data-spot-count]").textContent = `${spots.length} 件のサンプル定点`;

  const areaSelect = document.querySelector("[data-filter-area]");
  const areas = [...new Set(spots.map((spot) => spot.area))];
  areaSelect.innerHTML =
    `<option value="">区画: すべて</option>` +
    areas
      .map((area) => `<option value="${escapeHtml(area)}">${escapeHtml(area)}</option>`)
      .join("");

  const state = { query: "", side: "", category: "", area: "" };

  const apply = () => renderSpots(spots, state);
  apply();

  document.querySelector("[data-filter-query]").addEventListener("input", (event) => {
    state.query = event.target.value.trim();
    apply();
  });
  document.querySelector("[data-filter-side]").addEventListener("change", (event) => {
    state.side = event.target.value;
    apply();
  });
  document.querySelector("[data-filter-category]").addEventListener("change", (event) => {
    state.category = event.target.value;
    apply();
  });
  areaSelect.addEventListener("change", (event) => {
    state.area = event.target.value;
    apply();
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;
  if (page === "home") {
    renderHome().catch((error) => {
      console.error(error);
      const root = document.querySelector("[data-map-list]");
      if (root) root.innerHTML = `<p class="empty">データの読み込みに失敗しました。</p>`;
    });
  }
  if (page === "map") {
    renderMapPage().catch((error) => {
      console.error(error);
      const list = document.querySelector("[data-spot-list]");
      if (list) list.innerHTML = `<p class="empty">データの読み込みに失敗しました。</p>`;
    });
  }
});
