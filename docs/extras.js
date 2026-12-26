(() => {
  const C = window.CATALOG;
  const $ = id => document.getElementById(id);
  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k)) || [];
      localStorage.setItem(k, JSON.stringify(v));
    } catch { return []; }
  };
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  };
  const btn = (text, fn, on) => {
    const b = el("button", "x-b" + (on ? " on" : ""), text);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  };
  const link = (text, url, cls = "x-b") => {
    const a = el("a", cls, text);
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    return a;
  };

  const PL = {
    title: "Znajdź zamiennik", sub: "Odkryj lepsze programy", search: "Notion, Spotify, zdjęcia…",
    instead: "Zamiast czego?", fav: "Ulubione", share: "Udostępnij", copied: "Skopiowano link",
    compare: "Porównaj", report: "Zgłoś", platform: "Każda platforma", self: "Self-hosted",
    featured: "Polecane", all: "Szukaj wszystkich", top: "Najwięcej gwiazdek", stars: "Gwiazdki", updated: "Aktualizacja",
    results: "wyników", loading: "ładowanie", none: "Brak wyników", more: "Pokaż więcej",
    note: "platforma wg opisu", empty: "Nic tu jeszcze nie ma"
  };
  const EN = {
    title: "Search alternatives", sub: "Discover better alternatives", search: "Notion, Spotify, photo…",
    instead: "Instead of…", fav: "Favorites", share: "Share", copied: "Link copied",
    compare: "Compare", report: "Report", platform: "Any platform", self: "Self-hosted",
    featured: "Featured", all: "Search everything", top: "Most stars", stars: "Stars", updated: "Updated",
    results: "results", loading: "loading", none: "No results", more: "Show more",
    note: "platform guessed from description", empty: "Nothing here yet"
  };
  let lang = "en";
  try { lang = localStorage.getItem("lang") || (navigator.language.startsWith("pl") ? "pl" : "en"); } catch {}
  const t = k => (lang === "pl" ? PL : EN)[k];
  C.t = t;

  let stars = {};
  const repo = url => (/^https:\/\/github\.com\/([^/]+\/[^/#?]+)/i.exec(url) || [])[1]?.toLowerCase().replace(/\.git$/, "");
  C.stars = url => stars[repo(url)]?.[0] ?? -1;

  const RE = {
    windows: /\bwindows\b|win32|winui|\bwpf\b|powershell/i,
    linux: /\blinux\b|\bgtk\d?\b|\bkde\b|gnome|wayland|flatpak/i,
    macos: /\bmac ?os\b|\bos ?x\b|\bmacs?\b|swiftui/i,
    android: /\bandroid\b/i,
    self: /self[- ]?host|docker|homelab/i
  };
  let platform = "", selfHosted = false;
  C.filter = item => {
    const s = item.name + " " + item.description + " " + item.category;
    return (!platform || RE[platform].test(s)) && (!selfHosted || RE.self.test(s));
  };

  let view = "";  // "", "instead", "fav", "compare"
  let picked = "";
  const favs = () => store("favs");
  const compare = new Map();

  const bar = el("div", "x-bar");
  const panel = el("div", "x-panel");
  const featured = el("div", "x-panel");
  $("q").closest(".search-box").after(bar, panel, featured);

  function drawBar() {
    const select = el("select");
    for (const [v, label] of [["", t("platform")], ["windows", "Windows"], ["linux", "Linux"], ["macos", "macOS"], ["android", "Android"]]) {
      const o = el("option", "", label); o.value = v; select.append(o);
    }
    select.value = platform;
    select.title = t("note");
    select.addEventListener("change", () => { platform = select.value; C.refresh(); });
    const share = btn(t("share"), async () => {
      try { await navigator.clipboard.writeText(location.href); share.textContent = t("copied"); } catch {}
    });
    bar.replaceChildren(
      btn(t("instead"), () => toggle("instead"), view === "instead"),
      btn(`${t("fav")} (${favs().length})`, () => toggle("fav"), view === "fav"),
      btn(`${t("compare")} (${compare.size})`, () => toggle("compare"), view === "compare"),
      select,
      btn(t("self"), () => { selfHosted = !selfHosted; drawBar(); C.refresh(); }, selfHosted),
      share,
      btn(lang === "pl" ? "EN" : "PL", () => {
        lang = lang === "pl" ? "en" : "pl";
        try { localStorage.setItem("lang", lang); } catch {}
        translate(); C.refresh();
      })
    );
  }

  function toggle(name) { view = view === name ? "" : name; drawBar(); drawPanel(); }

  function drawPanel() {
    panel.replaceChildren();
    if (view === "instead") {
      const apps = el("div", "x-row");
      for (const app of Object.keys(window.PICKS))
        apps.append(btn(app, () => { picked = app; drawPanel(); }, picked === app));
      panel.append(apps);
      if (picked) {
        const list = el("div", "x-row");
        for (const [n, u] of window.PICKS[picked]) list.append(link(n + " ↗", u));
        list.append(btn(t("all") + " →", () => {
          $("q").value = picked.split(" /")[0];
          $("q").dispatchEvent(new Event("input"));
        }));
        panel.append(list);
      }
    } else if (view === "fav") {
      const list = el("div", "x-row");
      for (const f of favs()) list.append(link(f.name, f.url), btn("✕", () => toggleFav(f)));
      panel.append(list.childNodes.length ? list : el("span", "x-meta", t("empty")));
    } else if (view === "compare") {
      if (!compare.size) return panel.append(el("span", "x-meta", t("empty")));
      const table = el("table");
      const items = [...compare.values()];
      const row = (label, fn) => {
        const tr = el("tr"); tr.append(el("th", "", label));
        for (const it of items) tr.append(el("td", "", fn(it)));
        table.append(tr);
      };
      row("", i => i.name);
      row("Kategoria / Category", i => i.category);
      row("Alternative to", i => i.alternativeTo);
      row("Opis / Description", i => i.description);
      row(t("stars"), i => C.stars(i.url) < 0 ? "–" : C.stars(i.url).toLocaleString());
      row(t("updated"), i => stars[repo(i.url)]?.[1] || "–");
      const open = el("div", "x-row");
      for (const it of items) open.append(link(it.name + " ↗", it.url), btn("✕", () => { compare.delete(it.url); drawBar(); drawPanel(); }));
      panel.append(table, open);
    }
  }

  function toggleFav(item) {
    const list = favs();
    const next = list.some(f => f.url === item.url)
      ? list.filter(f => f.url !== item.url)
      : [...list, { name: item.name, url: item.url }];
    store("favs", next); drawBar(); drawPanel(); C.refresh();
  }

  // Polecane w kategorii: wg gwiazdek, gdy stars.json istnieje
  function drawFeatured() {
    featured.replaceChildren();
    if (!C.state.category || C.state.query) return;
    let list = C.state.index
      .filter(e => e.item.category === C.state.category && C.stars(e.item.url) >= 0)
      .sort((a, b) => C.stars(b.item.url) - C.stars(a.item.url))
      .slice(0, 15).map(e => [e.item.name, e.item.url]);
    if (!list.length) {
      const urls = new Set(C.state.index.filter(e => e.item.category === C.state.category).map(e => e.item.url.toLowerCase()));
      list = Object.values(window.PICKS).flat().filter(([, u]) => urls.has(u.toLowerCase()));
      list = [...new Map(list.map(p => [p[1], p])).values()].slice(0, 15);
    }
    if (!list.length) return;
    const row = el("div", "x-row");
    row.append(el("strong", "", "★ " + t("featured")));
    for (const [n, u] of list) row.append(link(n, u));
    featured.append(row);
  }

  window.addEventListener("catalog:rendered", () => {
    const saved = new Set(favs().map(f => f.url));
    const lis = $("l").children;
    for (const li of lis) {
      const item = li.item;
      if (!item) continue;
      const row = el("div", "x-row");
      const meta = stars[repo(item.url)];
      if (meta) row.append(el("span", "x-meta", `★ ${meta[0].toLocaleString()} · ${meta[1]}`));
      row.append(
        btn(saved.has(item.url) ? "♥" : "♡", () => toggleFav(item), saved.has(item.url)),
        btn((compare.has(item.url) ? "✓ " : "+ ") + t("compare"), e => {
          if (compare.has(item.url)) compare.delete(item.url);
          else if (compare.size < 4) compare.set(item.url, item);
          e.target.textContent = (compare.has(item.url) ? "✓ " : "+ ") + t("compare");
          drawBar(); drawPanel();
        }),
        link(t("report"), "https://github.com/7NullByte/awesome-selfhosted-alternatives/issues/new?" + new URLSearchParams({
          title: `Report: ${item.name}`,
          body: `Entry: ${item.name}\nURL: ${item.url}\nCategory: ${item.category}\n\nProblem (dead link / wrong category / other):\n`
        }))
      );
      li.append(row);
    }
    drawFeatured();
  });

  function translate() {
    document.documentElement.lang = lang;
    document.querySelector("h1").textContent = t("title");
    document.querySelector(".subtitle").textContent = t("sub");
    $("q").placeholder = t("search");
    if (!$("sort").querySelector('[value="stars"]')) {
      const o = el("option"); o.value = "stars"; $("sort").append(o);
    }
    $("sort").querySelector('[value="stars"]').textContent = t("top");
    drawBar(); drawPanel();
  }

  translate();
  fetch("stars.json").then(r => r.ok ? r.json() : {}).then(data => { stars = data; C.refresh(); }).catch(() => {});
})();
