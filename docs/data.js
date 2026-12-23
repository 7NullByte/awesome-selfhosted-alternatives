
(() => {
  const OWNER = "7NullByte";
  const REPO = "awesome-selfhosted-alternatives";
  const BRANCH = "main";

  const BASE_URL =
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/categories/`;

  const FILES = {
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
    "utilities.md": "Utilities and other apps",
    "mods-discord.md": "Discord mods, plugins and themes",
    "mods-spotify.md": "Spotify and Spicetify add-ons",
    "mods-steam.md": "Steam and Steam Deck add-ons",
    "mods-browser.md": "Browser userscripts and themes",
    "mods-editors-1.md": "Code editor plugins and themes (part 1)",
    "mods-editors-2.md": "Code editor plugins and themes (part 2)",
    "mods-editors-3.md": "Code editor plugins and themes (part 3)",
    "mods-notes-1.md": "Note app plugins and themes (part 1)",
    "mods-notes-2.md": "Note app plugins and themes (part 2)",
    "mods-notes-3.md": "Note app plugins and themes (part 3)",
    "mods-notes-4.md": "Note app plugins and themes (part 4)",
    "mods-notes-5.md": "Note app plugins and themes (part 5)",
    "mods-notes-6.md": "Note app plugins and themes (part 6)",
    "mods-notes-7.md": "Note app plugins and themes (part 7)",
    "mods-home-assistant-1.md": "Home Assistant add-ons (part 1)",
    "mods-home-assistant-2.md": "Home Assistant add-ons (part 2)",
    "mods-home-assistant-3.md": "Home Assistant add-ons (part 3)",
    "mods-launchers.md": "Launcher plugins",
    "mods-apps.md": "Other app mods and plugins"
  };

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

  async function fetchCategory(filename, category) {
    const response = await fetch(BASE_URL + filename);

    if (!response.ok) {
      throw new Error(`${filename}: HTTP ${response.status}`);
    }

    return parseRows(await response.text(), category);
  }

  async function refreshData() {
    const results = await Promise.allSettled(
      Object.entries(FILES).map(([file, category]) =>
        fetchCategory(file, category)
      )
    );

    const rows = results
      .filter(result => result.status === "fulfilled")
      .flatMap(result => result.value);

    console.log("Category results:", results);
    console.log("Projects found:", rows.length);

    if (!rows.length) {
      throw new Error("No projects were found.");
    }

    window.DATA.rows = rows;
    window.DATA.cats = [
      ...new Set(rows.map(project => project.category))
    ].sort();

    window.DATA.loading = false;
    window.DATA.error = null;

    window.dispatchEvent(new Event("catalog:ready"));
  }

  async function start() {
    try {
      await refreshData();
    } catch (error) {
      console.error("Catalog loading failed:", error);

      window.DATA.loading = false;
      window.DATA.error = error.message;

      window.dispatchEvent(new Event("catalog:error"));
    }
  }

  start();
})();
