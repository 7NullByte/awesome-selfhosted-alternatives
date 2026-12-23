
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";
  const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/categories?ref=${BRANCH}`;

  const DATA = {
    cats: [],
    rows: [],
    loading: true,
    error: null
  };

  window.DATA = DATA;

  function clean(text) {
    return text
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]*>/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .trim();
  }

  function parseMarkdown(markdown, category) {
    const rows = [];
    const lines = markdown.split(/\r?\n/);

    for (const line of lines) {
      const match = line.match(/^\s*[-*+]\s+(.+)$/);

      if (!match) continue;

      const content = match[1].trim();
      const links = [...content.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)];

      if (!links.length) continue;

      const project = links[0];
      const name = clean(project[1]);
      const url = project[2];

      if (!name || !url || name.length > 120) continue;

      let description = content
        .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
        .replace(/^\s*[-*+]\s*/, "")
        .trim();

      description = description
        .replace(/^[-–—:]\s*/, "")
        .replace(/\s+/g, " ");

      const demo = links.find(x => /demo|live|preview/i.test(x[1]));
      const source = links.find(x => /source code|github|gitlab|code/i.test(x[1]));

      const tags = [...content.matchAll(/`([^`]+)`/g)]
        .map(x => x[1])
        .filter(x => x.length < 60);

      rows.push({
        name,
        url,
        description,
        category,
        demo: demo ? demo[2] : null,
        source: source ? source[2] : null,
        tags
      });
    }

    return rows;
  }

  async function load() {
    try {
      const response = await fetch(API, {
        headers: {
          Accept: "application/vnd.github+json"
        }
      });

      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const files = await response.json();

      if (!Array.isArray(files)) {
        throw new Error("Invalid GitHub directory response");
      }

      const markdownFiles = files.filter(file =>
        file.type === "file" &&
        /\.md$/i.test(file.name)
      );

      const results = await Promise.all(
        markdownFiles.map(async file => {
          const rawResponse = await fetch(file.download_url);

          if (!rawResponse.ok) {
            throw new Error(`Cannot load ${file.name}`);
          }

          const markdown = await rawResponse.text();
          const category = file.name
            .replace(/\.md$/i, "")
            .replace(/[-_]/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());

          return {
            category,
            rows: parseMarkdown(markdown, category)
          };
        })
      );

      DATA.cats = results.map(x => x.category);
      DATA.rows = results.flatMap(x => x.rows);
      DATA.loading = false;

      window.dispatchEvent(new CustomEvent("catalog:ready"));

    } catch (error) {
      DATA.loading = false;
      DATA.error = error.message;

      window.dispatchEvent(new CustomEvent("catalog:error"));

      console.error("Catalog loading failed:", error);
    }
  }

  load();
})();
