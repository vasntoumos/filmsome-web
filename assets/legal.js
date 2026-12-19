(function () {
  const pageUrl = new URL(location.href);
  const explicit = pageUrl.searchParams.get("lang");
  const preferred = (navigator.language || "en").toLowerCase().startsWith("fr") ? "fr" : "en";
  const initial = explicit === "fr" || explicit === "en" ? explicit : preferred;
  const localizedHash = (hash, lang) => hash.replace(/^#(?:en|fr)-/, `#${lang}-`);

  function setLanguage(lang, updateUrl) {
    document.documentElement.lang = lang;
    const heading = document.querySelector(`main [data-lang="${lang}"] h1`);
    if (heading) document.title = `${heading.textContent} — film.some`;
    document.querySelectorAll("[data-lang]").forEach(element => {
      element.hidden = element.dataset.lang !== lang;
    });
    document.querySelectorAll("[data-choose-lang]").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.chooseLang === lang));
    });
    document.querySelectorAll("[data-internal-legal]").forEach(link => {
      const url = new URL(link.getAttribute("href"), location.origin);
      url.searchParams.set("lang", lang);
      url.hash = localizedHash(url.hash, lang);
      link.href = url.pathname + url.search + url.hash;
    });

    const current = new URL(location.href);
    const targetHash = localizedHash(current.hash, lang);
    const anchorChanged = current.hash !== targetHash && Boolean(document.getElementById(targetHash.slice(1)));
    if (updateUrl || anchorChanged) {
      current.searchParams.set("lang", lang);
      if (anchorChanged) current.hash = targetHash;
      history.replaceState(null, "", current);
    }
    if ((updateUrl || anchorChanged) && current.hash) {
      document.getElementById(current.hash.slice(1))?.scrollIntoView();
    }
  }

  document.querySelectorAll("[data-choose-lang]").forEach(button => {
    button.addEventListener("click", () => setLanguage(button.dataset.chooseLang, true));
  });
  setLanguage(initial, false);
})();
