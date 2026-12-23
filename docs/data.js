
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const API_URL =
    `https://api.github.com/repos/${OWNER}/${REPO}/contents/categories?ref=${BRANCH}`;

  const CACHE_KEY = "search-alternatives-cache-v2";
  const CACHE_TIME = 12 * 60 * 60 * 1000;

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
      const cached = localStorage.getItem(CACHE_KEY);
      if (!cached) return null;

      const parsed = JSON.parse(cached);

      if (!Array.isArray(parsed.rows) || !Array.isArray(parsed.cats)) {
        return null;
      }

      return parsed;
    } catch {
      return null;
    }
  }

  function saveCache(data) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        cats: data.cats,
        rows: data.rows,
        savedAt: Date.now()
      }));
    } catch (error) {
      console.warn("Cache could not be saved:", error);
    }
  }

  function clean(text) {
    return text
      .replace(/<[^>]*>/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function categoryName(filename) {
    return filename
      .replace(/\.md$/i, "")
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  function parseMarkdown(markdown, category) {
    const rows = [];

    for (const line of markdown.split(/\r?\n/)) {
      const match = line.match(/^\s*[-*+]\s+(.+)$/);
      if (!match) continue;

      const content = match[1];

      const links = [
        ...content.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)
      ].map(link => ({
        label: clean(link[1]),
        url: link[2]
      }));

      if (!links.length) continue;

      const project = links[0];

      const demo = links.find(link =>
        /demo|live|preview|website|homepage/i.test(link.label)
      );

      const source = links.find(link =>
        /source code|github|gitlab|code/i.test(link.label)
      );

      let description = content
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
        .replace(/^\s*[-*+]\s+/, "")
        .replace(/`[^`]+`/g, "")
        .replace(/\([^)]*(?:Demo|Source Code|Website)[^)]*\)/gi, "")
        .replace(/\s+/g, " ")
        .trim();

      description = description
        .replace(
          new RegExp(
            "^" + project.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
            "\\s*[-–—:]?\\s*",
            "i"
          ),
          ""
        )
        .trim();

      const tags = [
        ...content.matchAll(/`([^`]+)`/g)
      ].map(tag => clean(tag[1]));

      rows.push({
        name: project.label,
        url: project.url,
        category,
        description,
        demo: demo?.url || "",
        source: source?.url || "",
        tags
      });
    }

    return rows;
  }

  async function fetchWithTimeout(url, timeout = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      return await fetch(url, {
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchFiles(files) {
    const results = new Array(files.length);
    let nextIndex = 0;

    async function worker() {
      while (nextIndex < files.length) {
        const index = nextIndex++;
        const file = files[index];

        try {
          const response = await fetchWithTimeout(file.download_url);

          if (!response.ok) return;

          const markdown = await response.text();
          const category = categoryName(file.name);

          results[index] = {
            category,
            rows: parseMarkdown(markdown, category)
          };
        } catch (error) {
          console.warn("Could not load:", file.name, error);
          results[index] = null;
        }
      }
    }

    const workerCount = Math.min(12, files.length);

    await Promise.all(
      Array.from({ length: workerCount }, () => worker())
    );

    return results.filter(Boolean);
  }

  async function refreshData() {
    const response = await fetchWithTimeout(API_URL);

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const files = await response.json();

    const markdownFiles = files.filter(file =>
      file.type === "file" &&
      file.name.toLowerCase().endsWith(".md") &&
      file.download_url
    );

    const results = await fetchFiles(markdownFiles);

    if (!results.length) {
      throw new Error("No Markdown files could be loaded.");
    }

    const cats = results
      .filter(item => item.rows.length)
      .map(item => item.category);

    const rows = results.flatMap(item => item.rows);

    if (!rows.length) {
      throw new Error("No projects were found.");
    }

    const newData = {
      cats,
      rows,
      savedAt: Date.now()
    };

    saveCache(newData);

    window.DATA.cats = cats;
    window.DATA.rows = rows;
    window.DATA.loading = false;
    window.DATA.error = null;

    notify("catalog:ready");
  }

  async function start() {
    const cached = readCache();

    if (cached) {
      window.DATA.cats = cached.cats;
      window.DATA.rows = cached.rows;
      window.DATA.loading = false;

      notify("catalog:ready");

      const cacheIsFresh =
        Date.now() - cached.savedAt < CACHE_TIME;

      if (cacheIsFresh) return;
    }

    try {
      await refreshData();
    } catch (error) {
      console.error("Catalog loading failed:", error);

      if (!cached) {
        window.DATA.loading = false;
        window.DATA.error = error.message;
        notify("catalog:error");
      }
    }
  }

  start();
})();
