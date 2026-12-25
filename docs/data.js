(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const BASE_URL =
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/categories/`;

  const FILES = window.FILES || {};

  window.DATA = {
    cats: [],
    rows: [],
    loading: true,
    error: null
  };

  function clean(value) {
    return value
      .replace(/<[^>]*>/g, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
  }

  function splitCells(line) {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split(/(?<!\\)\|/)
      .map(cell => cell.trim().replace(/\\\|/g, "|"));
  }

  function parseRows(markdown, category) {
    const projects = [];

    for (const line of markdown.split(/\r?\n/)) {
      if (!line.trim().startsWith("|")) continue;

      const cells = splitCells(line);

      if (cells.length < 4) continue;
      if (!/^\d+\.?$/.test(cells[0])) continue;

      const link = cells[1].match(
        /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/
      );

      if (!link) continue;

      const description = cells.slice(3).join(" | ");

      const extraLinks = [
        ...description.matchAll(
          /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g
        )
      ];

      projects.push({
        name: clean(link[1]),
        url: link[2],
        category,
        alternativeTo: clean(cells[2]),
        description: clean(
          description.replace(
            /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
            "$1"
          )
        ),
        tags: [
          ...description.matchAll(/`([^`]+)`/g)
        ].map(match => clean(match[1])),
        demo: extraLinks.find(x =>
          /demo|live|preview/i.test(x[1])
        )?.[2] || "",
        source: extraLinks.find(x =>
          /source code|github|gitlab/i.test(x[1])
        )?.[2] || ""
      });
    }

    return projects;
  }

  async function fetchCategory(filename) {
    const response = await fetch(BASE_URL + filename);
    if (!response.ok) throw new Error(`${filename}: HTTP ${response.status}`);
    return parseRows(await response.text(), FILES[filename]);
  }

  async function start() {
    const counts = window.COUNTS || {};
    const wanted = new URLSearchParams(location.search).get("c");
    // wybrana kategoria i dev-essentials najpierw, potem od najmniejszych
    const rank = file =>
      FILES[file] === wanted ? -2 :
      file === "dev-essentials.md" ? -1 : counts[file] || 0;
    const queue = Object.keys(FILES).sort((a, b) => rank(a) - rank(b));
    const total = queue.length;
    let done = 0;
    let failed = 0;

    // kliknięta kategoria idzie na początek kolejki
    window.addEventListener("catalog:prioritize", event => {
      const i = queue.findIndex(file => FILES[file] === event.detail);
      if (i > 0) queue.unshift(...queue.splice(i, 1));
    });

    async function worker() {
      while (queue.length) {
        const file = queue.shift();
        let rows = [];
        try {
          rows = await fetchCategory(file);
        } catch (error) {
          failed++;
          console.error("Catalog loading failed:", error);
        }
        done++;
        window.DATA.loading = done < total;
        if (failed === total) window.DATA.error = "No projects were found.";
        window.dispatchEvent(new CustomEvent("catalog:chunk", {
          detail: { rows, done, total, failed }
        }));
      }
    }

    await Promise.all(Array.from({ length: 6 }, worker));
  }

  // po wczytaniu script.js, żeby nie zgubić żadnej paczki
  window.addEventListener("DOMContentLoaded", start);
})();
