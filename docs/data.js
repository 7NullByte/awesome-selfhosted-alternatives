
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const BASE_URL =
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/categories/`;

  const CACHE_KEY = "search-alternatives-cache-v4";
  const CACHE_TIME = 12 * 60 * 60 * 1000;

  const CATEGORIES = {
    "ai.md": "Artificial intelligence",
    "automation.md": "Automation",
    "cloud-storage.md": "Cloud and files",
    "communication.md": "Communication",
    "design.md": "Design and creative work",
    "development.md": "Programming and DevOps",
    "education.md": "Education and learning",
    "entertainment.md": "Entertainment and games",
    "finance.md": "Business, finance and e-commerce",
    "health.md": "Health and fitness",
    "maps-travel.md": "Maps and travel",
    "media.md": "Multimedia",
    "monitoring.md": "Monitoring and observability",
    "networking.md": "Networking and remote access",
    "privacy.md": "Privacy and security",
    "productivity.md": "Productivity",
    "utilities.md": "Utilities and other apps"
  };

  const FILES = Object.keys(CATEGORIES);

  window.DATA = {
    cats: [],
    rows: [],
    loading: true,
    error: null
  };

  function notify(event) {
    window.dispatchEvent(new Event(event));
  }

  function readCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY));

      if (
        cached &&
        Array.isArray(cached.cats) &&
        Array.isArray(cached.rows) &&
        cached.rows.length
      ) {
        return cached;
      }
    } catch (error) {
      console.warn("Cache read error:", error);
    }

    return null;
  }

  function saveCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        cats: data.cats,
        rows: data.rows,
        savedAt: Date.now()
      }));
    } catch (error) {
      console.warn("Cache save error:", error);
    }
  }

  function clean(text) {
    return text
      .replace(/<[^>]*>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/~~(.*?)~~/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getLinks(text) {
    return [
      ...text.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)
    ].map(match => ({
      label: clean(match[1]),
      url: match[2].replace(/&amp;/g, "&")
    }));
  }

  function parseTableRow(line, category) {
    const cells = line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map(cell => cell.trim());

    if (cells.length < 4) return null;

    if (!/^\d+\.?$/.test(cells[0])) return null;

    const programCell = cells[1];
    const alternativeCell = cells[2];
    const descriptionCell = cells.slice(3).join(" | ");

    const programLinks = getLinks(programCell);

    if (!programLinks.length) return null;

    const project = programLinks[0];

    if (!project.label || !project.url) return null;

    let description = clean(
      descriptionCell.replace(
        /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        "$1"
      )
    );

    const alternatives = clean(
      alternativeCell.replace(
        /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
        "$1"
      )
    );

    const extraLinks = getLinks(descriptionCell);

    const demo = extraLinks.find(link =>
      /demo|live|preview/i.test(link.label)
    );

    const source = extraLinks.find(link =>
      /source code|github|gitlab/i.test(link.label)
    );

    const tags = [
      ...descriptionCell.matchAll(/`([^`]+)`/g)
    ].map(match => clean(match[1]));

    return {
      name: project.label,
      url: project.url,
      category,
      alternativeTo: alternatives,
      description,
      demo: demo?.url || "",
      source: source?.url || "",
      tags
    };
  }

  function parseMarkdown(markdown, category) {
    const rows = [];
    const seen = new Set();

    for (const line of markdown.split(/\r?\n/)) {
      const trimmed = line.trim();

      if (!trimmed.startsWith("|")) continue;
      if (/^\|[\s:|-]+\|$/.test(trimmed)) continue;

      const item = parseTableRow(trimmed, category);

      if (!item || seen.has(item.url)) continue;

      seen.add(item.url);
      rows.push(item);
    }

    return rows;
  }

  async function fetchCategory(filename) {
    const url = BASE_URL + encodeURIComponent(filename);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `${filename}: HTTP ${response.status}`
      );
    }

    const markdown = await response.text();
    const category = CATEGORIES[filename];

    return parseMarkdown(markdown, category);
  }

  async function refresh() {
    const results = await Promise.allSettled(
      FILES.map(fetchCategory)
    );

    const rows = results
      .filter(result => result.status === "fulfilled")
      .flatMap(result => result.value);

    const failed = results.filter(
      result => result.status === "rejected"
    );

    if (!rows.length) {
      throw new Error(
        "Could not read projects from the Markdown tables."
      );
    }

    const cats = [
      ...new Set(rows.map(item => item.category))
    ].sort((a, b) => a.localeCompare(b));

    const data = {
      cats,
      rows,
      savedAt: Date.now()
    };

    saveCache(data);

    window.DATA.cats = cats;
    window.DATA.rows = rows;
    window.DATA.loading = false;
    window.DATA.error = null;

    notify("catalog:ready");

    console.log(
      `Loaded ${rows.length} projects in ${cats.length} categories.`
    );

    if (failed.length) {
      console.warn(
        `${failed.length} categories could not be loaded.`
      );
    }
  }

  async function start() {
    const cached = readCache();

    if (cached) {
      window.DATA.cats = cached.cats;
      window.DATA.rows = cached.rows;
      window.DATA.loading = false;

      notify("catalog:ready");

      const fresh =
        Date.now() - cached.savedAt < CACHE_TIME;

      if (fresh) return;
    }

    try {
      await refresh();
    } catch (error) {
      console.error("Catalog loading error:", error);

      if (!cached) {
        window.DATA.loading = false;
        window.DATA.error = error.message;
        notify("catalog:error");
      }
    }
  }

  start();
})();
