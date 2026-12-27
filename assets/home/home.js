(() => {
  "use strict";

  const toggle = document.querySelector("#toggle");
  const nav = document.querySelector("#primary");
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    if (toggle.getAttribute("aria-expanded") === "true") closeMenus();
    else toggle.setAttribute("aria-expanded", "true");
  });

  function closeMenus() {
    nav.querySelectorAll("details[open]").forEach(menu => menu.open = false);
    toggle.setAttribute("aria-expanded", "false");
  }

  document.addEventListener("click", event => {
    if (!toggle.contains(event.target) && (!nav.contains(event.target) || event.target.closest("a"))) {
      closeMenus();
    }
  });
  document.addEventListener("focusin", event => {
    if (!nav.contains(event.target) && event.target !== toggle) closeMenus();
  });
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const menu = nav.querySelector("details[open]");
    if (menu) {
      menu.open = false;
      menu.querySelector("summary").focus();
    } else if (toggle.getAttribute("aria-expanded") === "true") {
      closeMenus();
      toggle.focus();
    }
  });

  function markPath() {
    for (const link of document.querySelectorAll(".paths a")) {
      if (link.hash === location.hash) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }
  window.addEventListener("hashchange", markPath);
  markPath();

  // Keep the entire shelf in the document, including each related guide.
  const rail = document.querySelector(".rail");
  const prev = document.querySelector("#prev");
  const next = document.querySelector("#next");
  const filters = document.querySelectorAll(".filters button");
  document.querySelector(".controls").hidden = false;

  function updateSteps() {
    prev.disabled = rail.scrollLeft < 1;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
  }
  function step(direction) {
    const cards = rail.querySelectorAll("article:not([hidden])");
    if (cards.length > 1) rail.scrollBy({ left: direction * (cards[1].offsetLeft - cards[0].offsetLeft) });
  }
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  rail.addEventListener("scroll", updateSteps, { passive: true });
  window.addEventListener("resize", updateSteps);
  filters.forEach(button => button.addEventListener("click", () => {
    const group = button.dataset.group;
    filters.forEach(filter => filter.setAttribute("aria-pressed", filter === button));
    for (const card of rail.children) {
      card.hidden = group !== "all" && group !== card.dataset.group;
    }
    rail.scrollTo({ left: 0, behavior: "instant" });
    requestAnimationFrame(updateSteps);
  }));

  const dialog = document.querySelector("dialog");
  const field = dialog.querySelector("input");
  const heading = dialog.querySelector("h2");
  const status = document.querySelector("#status");
  const results = document.querySelector("#results");
  const find = document.querySelector("#find");
  const saved = document.querySelector("#saved");
  const library = new Map();
  const storageKey = "relationship.sbs:bookmarks";
  let bookmarks = new Set();
  let persistent = true;
  try {
    bookmarks = new Set(JSON.parse(localStorage.getItem(storageKey) || "[]"));
  } catch {
    persistent = false;
  }

  function display(items, message) {
    status.textContent = message;
    results.replaceChildren();
    for (const [url, title] of items) {
      const row = document.createElement("a");
      const type = document.createElement("small");
      type.textContent = url.startsWith("/tests/") ? "Test" : url.startsWith("/tools/") ? "Tool" : "Article";
      row.href = url;
      row.append(type, title);
      if (field.hidden) {
        const entry = document.createElement("div");
        const remove = document.createElement("button");
        remove.setAttribute("aria-label", "Remove " + title);
        remove.textContent = "×";
        remove.addEventListener("click", () => {
          library.get(url).button.click();
          showSaved();
          (results.querySelector("button") || dialog.querySelector("button")).focus();
        });
        entry.append(row, remove);
        results.append(entry);
      } else {
        results.append(row);
      }
    }
    results.scrollTop = 0;
  }
  function showSaved() {
    const items = [...library].filter(([url]) => bookmarks.has(url)).map(([url, item]) => [url, item.title]);
    display(items, items.length
      ? "These links are saved in this browser."
      : "Use the bookmark beside a featured test or article to save it on this device.");
    if (!persistent) status.textContent += " Storage is unavailable. Changes last only on this page.";
  }

  for (const button of document.querySelectorAll(".save")) {
    const link = button.closest("article").querySelector("h3 a");
    const url = link.pathname;
    library.set(url, { title: link.textContent, button });
    button.hidden = false;
    button.setAttribute("aria-label", "Save " + link.textContent);
    button.setAttribute("aria-pressed", bookmarks.has(url));
    button.addEventListener("click", () => {
      if (bookmarks.has(url)) bookmarks.delete(url);
      else bookmarks.add(url);
      button.setAttribute("aria-pressed", bookmarks.has(url));
      try {
        localStorage.setItem(storageKey, JSON.stringify([...bookmarks]));
        persistent = true;
      } catch {
        persistent = false;
      }
    });
  }
  find.hidden = saved.hidden = false;
  saved.addEventListener("click", () => {
    field.hidden = true;
    heading.textContent = "Saved";
    showSaved();
    dialog.showModal();
  });

  // Request the existing directories only when someone uses search.
  function loadIndex(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }

  const catalog = new Map([...library].map(([url, item]) => [url, item.title]));
  for (const tool of nav.querySelectorAll('a[href^="/tools/"]')) {
    catalog.set(tool.pathname, tool.textContent);
  }
  let loading;
  let directoryStatus = "Loading the full library…";
  function search() {
    if (field.hidden) return;
    const query = field.value.toLowerCase().trim();
    if (!query) {
      display([...catalog].slice(0, 6), "Featured tests");
      return;
    }
    const terms = query.split(/\s+/);
    const matches = [...catalog].filter(([url, title]) => {
      const text = (title + (url.startsWith("/tests/") ? " free quiz test " : " ") + url.replaceAll("-", " ")).toLowerCase();
      return terms.every(term => text.includes(term));
    });
    display(matches, directoryStatus || (matches.length
      ? matches.length + (matches.length === 1 ? " result" : " results")
      : "No results. Try a shorter phrase like “anxiety” or “dating”."));
  }
  field.addEventListener("input", search);
  field.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  find.addEventListener("click", () => {
    heading.textContent = "Search";
    field.hidden = false;
    field.value = "";
    dialog.showModal();
    field.focus();
    search();
    loading ??= Promise.allSettled([
      loadIndex("/assets/tests-index.js"),
      loadIndex("/assets/blog-data.js")
    ]).then(() => {
      for (const test of window.TEST_INDEX || []) catalog.set("/tests/" + test.slug + "/", test.title);
      for (const post of window.BLOG_POSTS || []) catalog.set("/blog/" + post.slug + "/", post.title);
      directoryStatus = window.TEST_INDEX && window.BLOG_POSTS ? "" : "Some results are unavailable offline.";
      search();
    });
  });
})();
