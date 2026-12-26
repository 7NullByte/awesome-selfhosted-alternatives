(() => {
  const girls = [
    "anime-angel-angels-f4fedc8bdece753d52194942c9208a0c.png",
    "anime-catgirl-female-manga-anime-5f05a0d6d2365127d56b3201347bb931.png",
    "anime-female-manga-deviantart-anime-c21040575c55246776c9eaa04358e794.png",
    "anime-girl-desktop-wallpaper-deviantart-cute-girl-e106054dd70335cdbb959d7df059c792.png",
    "anime-tsundere-manga-yandere-anime-e0c76b7422d8e70fdf5341da4c533320.png",
    "black-hair-hime-cut-art-long-hair-asuna-c6ea18bb84fcb8462a74dd7ebc891a26.png",
    "catgirl-anime-cosplay-drawing-anime-girl-f34129e138c3da47bf75cab82eaddf35.png",
    "catgirl-anime-manga-cat-5b251b20bbdb5ad6533b7a68ba2954ad.png",
    "danganronpa-trigger-happy-havoc-desktop-wallpaper-anime-cute-girl-be9a0be822c44b3e5f11acca1109f537.png",
    "kashiwazaki-deviantart-haganai-anime-quiet-girl-e594b796e3385ff299acb51a3b4b4ee8.png",
    "nekopara-chocolate-neko-works-anime-catgirl-vanilla-65acdf9d7b8748c148f4a807beba93eb.png"
  ];

  const image = document.getElementById("waifu");
  if (!image) return;
  const selected = girls[Math.floor(Math.random() * girls.length)];
  image.src = "https://hexrays.su/cuteanimegirls/" + encodeURIComponent(selected);
  image.onerror = () => { image.style.display = "none"; };
})();

(() => {
  const $ = id => document.getElementById(id);

  const PAGE_SIZE = 100;

  const state = {
    query: "",
    category: "",
    sort: "relevance",
    limit: PAGE_SIZE,
    index: [],
    progress: { done: 0, total: 1, failed: 0 },
    cache: { key: "", results: [], total: 0 },
  };

  function buildIndex(rows) {
    const out = new Array(rows.length);
    for (let i = 0; i < rows.length; i++) {
      const item = rows[i];
      out[i] = {
        item,
        nameLc: (item.name || "").toLowerCase(),
        categoryLc: (item.category || "").toLowerCase(),
        altLc: (item.alternativeTo || "").toLowerCase(),
        descLc: (item.description || "").toLowerCase(),
        tagsLc: (item.tags || []).map(t => String(t).toLowerCase()).join(" "),
      };
    }
    return out;
  }

  function runSearch() {
    const index = state.index;
    if (!index) return { results: [], total: 0 };

    const words = state.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const cat = state.category.toLowerCase();
    const hasWords = words.length > 0;
    const scored = [];

    for (let i = 0; i < index.length; i++) {
      const entry = index[i];
      if (cat && entry.categoryLc !== cat) continue;
      if (window.CATALOG.filter && !window.CATALOG.filter(entry.item)) continue;

      if (!hasWords) {
        scored.push({ entry, score: 0 });
        continue;
      }

      let score = 0;
      let allMatch = true;

      for (let w = 0; w < words.length; w++) {
        const word = words[w];
        let ws = 0;
        if (entry.nameLc === word)               ws = 100;
        else if (entry.nameLc.startsWith(word))  ws = 60;
        else if (entry.nameLc.includes(word))    ws = 40;
        else if (entry.altLc.includes(word))     ws = 30;
        else if (entry.tagsLc.includes(word))    ws = 20;
        else if (entry.categoryLc.includes(word)) ws = 15;
        else if (entry.descLc.includes(word))    ws = 5;
        else { allMatch = false; break; }
        score += ws;
      }

      if (allMatch) scored.push({ entry, score });
    }

    if (state.sort === "relevance" && hasWords) {
      scored.sort((a, b) => b.score - a.score ||
        window.CATALOG.stars?.(b.entry.item.url) - window.CATALOG.stars?.(a.entry.item.url) || 0);
    } else if (state.sort === "name") {
      scored.sort((a, b) => (a.entry.nameLc < b.entry.nameLc ? -1 : a.entry.nameLc > b.entry.nameLc ? 1 : 0));
    } else if (state.sort === "category") {
      scored.sort((a, b) => a.entry.categoryLc.localeCompare(b.entry.categoryLc));
    }

    if (state.sort === "stars") {
      const s = window.CATALOG.stars;
      scored.sort((a, b) => s(b.entry.item.url) - s(a.entry.item.url));
    }

    const results = new Array(scored.length);
    for (let i = 0; i < scored.length; i++) results[i] = scored[i].entry.item;
    return { results, total: scored.length };
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function makeHighlighted(text, words) {
    text = String(text || "");
    if (!words.length) return document.createTextNode(text);

    const pattern = new RegExp("(" + words.map(escapeRegex).join("|") + ")", "gi");
    const parts = text.split(pattern);
    const frag = document.createDocumentFragment();

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;
      if (i % 2 === 1) {
        const mark = document.createElement("mark");
        mark.textContent = part;
        frag.appendChild(mark);
      } else {
        frag.appendChild(document.createTextNode(part));
      }
    }
    return frag;
  }

  function createLink(label, url, className) {
    if (!url) return null;
    try {
      const parsed = new URL(url);
      if (!["http:", "https:"].includes(parsed.protocol)) return null;
      const a = document.createElement("a");
      a.href = parsed.href;
      if (label) a.textContent = label;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      if (className) a.className = className;
      return a;
    } catch { return null; }
  }

  function countText(total) {
    const { done, total: all, failed } = state.progress;
    const t = window.CATALOG.t || (k => ({ results: "results", loading: "loading", none: "No results" })[k]);
    let text = total.toLocaleString() + " " + t("results");
    if (done < all) text += ` · ${t("loading")} ${done}/${all}…`;
    else if (total === 0) text = t("none");
    if (failed) text += ` · ${failed} categories failed`;
    return text;
  }

  function render() {
    const key = state.query + "|" + state.category + "|" + state.sort + "|" + state.index.length;
    if (state.cache.key !== key) {
      state.cache = { key, ...runSearch() };
    }
    const { results, total } = state.cache;

    const words = state.query.toLowerCase().trim().split(/\s+/).filter(Boolean);

    const countEl = $("n");
    countEl.textContent = countText(total);

    const more = $("m");
    if (total <= state.limit) {
      more.hidden = true;
    } else {
      more.hidden = false;
      const remaining = total - state.limit;
      const toShow = Math.min(PAGE_SIZE, remaining);
      more.textContent =
        `Show ${toShow} more · ${remaining.toLocaleString()} remaining ↓`;
    }

    const empty = $("empty");
    if (total === 0 && !DATA.loading) {
      empty.classList.add("visible");
      renderSuggestions();
    } else {
      empty.classList.remove("visible");
    }

    const list = $("l");
    const frag = document.createDocumentFragment();
    const end = Math.min(state.limit, results.length);

    for (let i = 0; i < end; i++) {
      const item = results[i];
      const li = document.createElement("li");
      li.item = item;
      li.style.setProperty("--d", Math.min(i * 10, 200) + "ms");

      const title = createLink("", item.url, "project-title");
      if (!title) continue;
      title.appendChild(makeHighlighted(item.name, words));

      const catLabel = document.createElement("small");
      catLabel.textContent = "· " + (item.category || "uncategorized");

      const desc = document.createElement("p");
      desc.className = "description";
      desc.appendChild(makeHighlighted(
        item.description || "No description available.", words
      ));

      li.append(title, catLabel);
      if (item.alternativeTo && !/^(≈|Paid )/.test(item.alternativeTo)) {
        const alt = document.createElement("small");
        alt.className = "alternative";
        alt.style.display = "block";
        alt.appendChild(makeHighlighted("Alternative to: " + item.alternativeTo, words));
        li.appendChild(alt);
      }
      li.appendChild(desc);

      if (Array.isArray(item.tags) && item.tags.length) {
        const tagsEl = document.createElement("div");
        tagsEl.className = "tags";
        for (const tag of item.tags) {
          const span = document.createElement("span");
          span.className = "tag";
          span.appendChild(makeHighlighted(tag, words));
          tagsEl.appendChild(span);
        }
        li.appendChild(tagsEl);
      }

      const links = document.createElement("div");
      links.className = "project-links";
      const demo = createLink("Demo ↗", item.demo);
      const source = createLink("Source Code ↗", item.source);
      if (demo) links.appendChild(demo);
      if (source) links.appendChild(source);
      if (links.childNodes.length) li.appendChild(links);

      frag.appendChild(li);
    }

    list.replaceChildren(frag);
    window.dispatchEvent(new Event("catalog:rendered"));
  }

  function buildCatItem(cat, count, label) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cat-item" + (state.category === cat ? " active" : "");
    btn.dataset.cat = cat;
    btn.title = label || "All categories";

    const name = document.createElement("span");
    name.className = "cat-name";
    name.textContent = label || "All";

    const cnt = document.createElement("span");
    cnt.className = "cat-count";
    cnt.textContent = count.toLocaleString();

    btn.append(name, cnt);
    btn.addEventListener("click", () => setCategory(cat));
    return btn;
  }

  function renderCategories() {
    const container = $("cats");
    if (!container) return;

    const counts = new Map();
    let sum = 0;
    for (const [file, title] of Object.entries(window.FILES || {})) {
      const n = (window.COUNTS || {})[file] || 0;
      counts.set(title, (counts.get(title) || 0) + n);
      sum += n;
    }

    container.replaceChildren();

    container.appendChild(
      buildCatItem("", sum, "All categories")
    );

    const divider = document.createElement("div");
    divider.className = "cat-divider";
    container.appendChild(divider);

    const t = window.CATALOG.t || (k => k);
    const find = document.createElement("input");
    find.type = "search";
    find.className = "cat-find";
    find.placeholder = t("findcat");
    find.setAttribute("aria-label", t("findcat"));
    container.appendChild(find);

    const groups = { alternatives: [], learn: [], mods: [], pc: [] };
    for (const [file, title] of Object.entries(window.FILES || {})) {
      const key = /^(learn|mods|pc)-/.exec(file)?.[1] || "alternatives";
      groups[key].push([title, counts.get(title)]);
    }

    for (const [key, list] of Object.entries(groups)) {
      const box = document.createElement("details");
      box.open = key === "alternatives" || list.some(([c]) => c === state.category);
      const head = document.createElement("summary");
      head.className = "cat-group";
      head.textContent = `${t(key)} (${list.length})`;
      box.appendChild(head);
      list.sort((a, b) => a[0].localeCompare(b[0]));
      for (const [cat, count] of list) box.appendChild(buildCatItem(cat, count, cat));
      container.appendChild(box);
    }

    find.addEventListener("input", () => {
      const q = find.value.trim().toLowerCase();
      container.querySelectorAll("details").forEach(box => {
        let hits = 0;
        box.querySelectorAll(".cat-item").forEach(b => {
          b.hidden = !b.dataset.cat.toLowerCase().includes(q);
          if (!b.hidden) hits++;
        });
        box.hidden = !hits;
        if (q) box.open = true;
      });
    });

    const side = document.querySelector(".sidebar-title");
    if (side) side.textContent = t("categories");
  }

  function updateCatStates() {
    document.querySelectorAll("#cats .cat-item").forEach(btn => {
      btn.classList.toggle("active", (btn.dataset.cat || "") === state.category);
    });
  }

  function setCategory(cat) {
    if (state.category === cat) return;
    state.category = cat;
    window.dispatchEvent(new CustomEvent("catalog:prioritize", { detail: cat }));
    state.limit = PAGE_SIZE;
    updateCatStates();
    syncUrl();
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSuggestions() {
    const sug = $("suggestions");
    if (!sug || !state.index) return;
    sug.replaceChildren();

    const counts = new Map();
    for (const entry of state.index) {
      const c = entry.item.category || "Uncategorized";
      counts.set(c, (counts.get(c) || 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    if (!top.length) return;

    const label = document.createElement("div");
    label.className = "suggestions-label";
    label.textContent = "Browse by category";
    sug.appendChild(label);

    const list = document.createElement("div");
    list.className = "sug-list";
    for (const [cat, count] of top) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sug-btn";
      btn.textContent = `${cat} (${count.toLocaleString()})`;
      btn.addEventListener("click", () => setCategory(cat));
      list.appendChild(btn);
    }
    sug.appendChild(list);
  }

  function syncUrl() {
    const params = new URLSearchParams();
    if (state.query) params.set("q", state.query);
    if (state.category) params.set("c", state.category);
    if (state.sort !== "relevance") params.set("s", state.sort);
    const qs = params.toString();
    history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
  }

  function readUrl() {
    const params = new URLSearchParams(location.search);

    const q = params.get("q") || "";
    state.query = q;
    $("q").value = q;

    const c = params.get("c") || "";
    const validCats = new Set(Object.values(window.FILES || {}));
    state.category = c && validCats.has(c) ? c : "";

    const s = params.get("s") || "relevance";
    state.sort = ["relevance", "name", "category", "stars"].includes(s) ? s : "relevance";
    $("sort").value = state.sort;
  }

  let timer = null;

  function onChunk(event) {
    const { rows, done, total, failed } = event.detail;
    for (const entry of buildIndex(rows)) state.index.push(entry);
    state.progress = { done, total, failed };

    if (done === total) {
      clearTimeout(timer);
      timer = null;
      if (failed === total) {
        $("n").textContent = "Failed to load";
        $("empty").classList.add("visible");
        $("empty").querySelector("strong").textContent = "Data could not be loaded";
        $("empty").querySelector("span").textContent = DATA.error;
      } else {
        render();
      }
      return;
    }

    // pełna pierwsza strona: odświeżaj tylko licznik, żeby lista nie migała
    if (!state.query && $("l").children.length >= PAGE_SIZE) {
      $("n").textContent =
        countText(state.category ? state.cache.total : state.index.length);
      return;
    }
    if (done === 1) render();
    else if (!timer) timer = setTimeout(() => { timer = null; render(); }, 700);
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  const onInput = debounce(() => {
    state.query = $("q").value;
    state.limit = PAGE_SIZE;
    syncUrl();
    render();
  }, 120);

  $("q").addEventListener("input", onInput);

  $("sort").addEventListener("change", () => {
    state.sort = $("sort").value;
    state.limit = PAGE_SIZE;
    syncUrl();
    render();
  });

  $("m").addEventListener("click", () => {
    state.limit += PAGE_SIZE;
    render();
  });

  document.addEventListener("keydown", e => {
    const active = document.activeElement;
    const inField =
      active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);

    if (e.key === "/" && !inField) {
      e.preventDefault();
      $("q").focus();
      $("q").select();
      return;
    }

    if (e.key === "Escape" && active === $("q")) {
      if ($("q").value) {
        $("q").value = "";
        state.query = "";
        state.limit = PAGE_SIZE;
        syncUrl();
        render();
      } else {
        $("q").blur();
      }
    }
  });

  window.CATALOG = {
    state,
    drawCategories: renderCategories,
    refresh() {
      state.cache.key = "";
      state.limit = PAGE_SIZE;
      render();
    },
  };

  readUrl();
  renderCategories();
  window.addEventListener("catalog:chunk", onChunk);
})();

