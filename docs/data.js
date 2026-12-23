
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const TREE_URL =
    `https://api.github.com/repos/${OWNER}/${REPO}/git/trees/${BRANCH}?recursive=1`;

  const RAW_URL =
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/`;

  const CACHE_KEY = "search-alternatives-cache-v3";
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
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY));

      if (
        cached &&
        Array.isArray(cached.cats) &&
        Array.isArray(cached.rows) &&
        cached.rows.length > 0
      ) {
        return cached;
      }
    } catch {}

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
      console.warn("Cache unavailable:", error);
    }
  }

  async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Request failed: ${response.status} (${url})`);
    }

    return response.json();
  }

  function clean(text) {
    return text
      .replace(/<[^>]*>/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/~~(.*?)~~/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
  }

  function getCategory(path) {
    const parts = path.split("/");
    const categoryIndex = parts.indexOf("categories");

    if (categoryIndex === -1) return "Other";

    const categoryPart = parts[categoryIndex + 1];

    if (!categoryPart) return "Other";

    const name = categoryPart.endsWith(".md")
      ? categoryPart.replace(/\.md$/i, "")
      : categoryPart;

    return name
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  function parseMarkdown(markdown, category) {
    const rows = [];
    const seen = new Set();

    for (const originalLine of markdown.split(/\r?\n/)) {
      const line = originalLine.trim();

      if (!line || line.startsWith("#")) continue;

      const links = [
        ...line.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)
      ].map(match => ({
        label: clean(match[1]),
        url: match[2].replace(/&amp;/g, "&")
      }));

      if (!links.length) continue;

      const excluded = /^(demo|live demo|preview|source code|github|gitlab|website|homepage|documentation|docs|clients?)$/i;

      const project = links.find(link => !excluded.test(link.label));

      if (!project || !project.label || !project.url) continue;

      if (seen.has(project.url)) continue;

      let description = line
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
        .replace(/`([^`]+)`/g, "")
        .replace(/\*\*(.*?)\*\*/g, "$1")
        .replace(/\*(.*?)\*/g, "$1")
        .replace(/\s+/g, " ")
        .trim();

      description = description
        .replace(project.label, "")
        .replace(/^[\s:–—-]+/, "")
        .replace(/\s+/g, " ")
        .trim();

      const demo = links.find(link =>
        /^(demo|live demo|preview)$/i.test(link.label)
      );

      const source = links.find(link =>
        /^(source code|github|gitlab)$/i.test(link.label)
      );

      const tags = [
        ...line.matchAll(/`([^`]+)`/g)
      ].map(match => clean(match[1]));

      rows.push({
        name: project.label,
        url: project.url,
        category,
        description,
        demo: demo?.url || "",
        source: source?.url || "",
        tags
      });

      seen.add(project.url);
    }

    return rows;
  }

  async function fetchMarkdownFiles(files) {
    const results = [];
    let index = 0;

    async function worker() {
      while (index < files.length) {
        const file = files[index++];

        try {
          const url = RAW_URL + file.path
            .split("/")
            .map(encodeURIComponent)
            .join("/");

          const response = await fetch(url);

          if (!response.ok) {
            console.warn("Could not fetch:", file.path);
            continue;
          }

          const markdown = await response.text();
          const category = getCategory(file.path);
          const rows = parseMarkdown(markdown, category);

          if (rows.length) {
            results.push(...rows);
          }
        } catch (error) {
          console.warn("Markdown error:", file.path, error);
        }
      }
    }

    const workers = Math.min(12, files.length);

    await Promise.all(
      Array.from({ length: workers }, () => worker())
    );

    return results;
  }

  async function refresh() {
    const tree = await fetchJSON(TREE_URL);

    if (!Array.isArray(tree.tree)) {
      throw new Error("GitHub returned an invalid file tree.");
    }

    if (tree.truncated) {
      console.warn("GitHub file tree was truncated.");
    }

    const files = tree.tree.filter(file =>
      file.type === "blob" &&
      file.path.startsWith("categories/") &&
      file.path.toLowerCase().endsWith(".md")
    );

    if (!files.length) {
      throw new Error("No Markdown files found in categories/.");
    }

    const rows = await fetchMarkdownFiles(files);

    if (!rows.length) {
      throw new Error(
        "Markdown files were found, but no project links were recognized."
      );
    }

    const cats = [...new Set(rows.map(item => item.category))]
      .sort((a, b) => a.localeCompare(b));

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

    console.log(`Loaded ${rows.length} projects in ${cats.length} categories.`);
  }

  async function start() {
    const cached = readCache();

    if (cached) {
      window.DATA.cats = cached.cats;
      window.DATA.rows = cached.rows;
      window.DATA.loading = false;

      notify("catalog:ready");

      if (Date.now() - cached.savedAt < CACHE_TIME) {
        return;
      }
    }

    try {
      await refresh();
    } catch (error) {
      console.error("Catalog error:", error);

      if (!cached) {
        window.DATA.loading = false;
        window.DATA.error = error.message;
        notify("catalog:error");
      }
    }
  }

  start();
})();
