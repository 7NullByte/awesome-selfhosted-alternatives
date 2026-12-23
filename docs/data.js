
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const API_URL =
    `https://api.github.com/repos/${OWNER}/${REPO}/contents/categories?ref=${BRANCH}`;

  window.DATA = {
    cats: [],
    rows: [],
    loading: true,
    error: null
  };

  function clean(text) {
    return text
      .replace(/<[^>]*>/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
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
      if (!project.label || !project.url) continue;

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
        .replace(new RegExp("^" + project.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*[-–—:]?\\s*", "i"), "")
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

  function categoryName(filename) {
    return filename
      .replace(/\.md$/i, "")
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, char => char.toUpperCase());
  }

  async function loadData() {
    try {
      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const files = await response.json();

      const markdownFiles = files.filter(file =>
        file.type === "file" &&
        file.name.toLowerCase().endsWith(".md") &&
        file.download_url
      );

      const results = await Promise.all(
        markdownFiles.map(async file => {
          const response = await fetch(file.download_url);

          if (!response.ok) return null;

          const markdown = await response.text();
          const category = categoryName(file.name);

          return {
            category,
            rows: parseMarkdown(markdown, category)
          };
        })
      );

      const validResults = results.filter(Boolean);

      DATA.cats = validResults
        .filter(item => item.rows.length)
        .map(item => item.category);

      DATA.rows = validResults.flatMap(item => item.rows);

      DATA.loading = false;

      window.dispatchEvent(new Event("catalog:ready"));
    } catch (error) {
      console.error("Could not load catalog:", error);

      DATA.loading = false;
      DATA.error = error.message;

      window.dispatchEvent(new Event("catalog:error"));
    }
  }

  loadData();
})();
