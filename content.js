console.log("🚀 TikTok ER Content Script Loaded");

/* =========================
   Inject page-context script (SAFE)
========================= */
(function injectPageScript() {
  const parent = document.head || document.documentElement;
  if (!parent) {
    setTimeout(injectPageScript, 50);
    return;
  }
  const s = document.createElement("script");
  s.src = chrome.runtime.getURL("inject.js");
  parent.appendChild(s);
  s.remove();
})();

/* =========================
   Utils
========================= */
const STORE = "__TT_ER_STORE__";

const calcER = (l, c, s, v) =>
  v > 0 ? ((l + c + s) / v * 100) : 0;

const getStore = () => {
  try {
    return JSON.parse(localStorage.getItem(STORE) || "{}");
  } catch {
    return {};
  }
};

const setStore = (data) => {
  localStorage.setItem(STORE, JSON.stringify(data));
};

/* =========================
   Listen message from inject.js
========================= */
window.addEventListener("message", (e) => {
  if (e.source !== window) return;
  if (!e.data || e.data.source !== "TT_ER_INTERCEPT") return;
  parseAPI(e.data.payload);
});

/* =========================
   Parse API response
========================= */
function parseAPI(json) {
  if (!json) return;

  const save = (item) => {
    if (!item?.id || !item.stats) return;

    const store = getStore();
    store[item.id] = {
      like: item.stats.diggCount ?? 0,
      comment: item.stats.commentCount ?? 0,
      share: item.stats.shareCount ?? 0,
      view: item.stats.playCount ?? 0
    };
    setStore(store);
  };

  if (json.itemInfo?.itemStruct) save(json.itemInfo.itemStruct);
  if (Array.isArray(json.itemList)) json.itemList.forEach(save);
  if (Array.isArray(json.data))
    json.data.forEach(x => x?.itemStruct && save(x.itemStruct));
}

/* =========================
   Render ER
========================= */
function render() {
  const store = getStore();

  /* ===== Video page ER (kanan atas) ===== */
  const pageMatch = location.pathname.match(/\/(video|photo)\/(\d+)/);
  if (pageMatch && store[pageMatch[2]] && document.body) {
    let badge = document.querySelector(".er-badge");
    if (!badge) {
      badge = document.createElement("div");
      badge.className = "er-badge";
      document.body.appendChild(badge);
    }
    const d = store[pageMatch[2]];
    badge.textContent =
      `ER ${calcER(d.like, d.comment, d.share, d.view).toFixed(2)}%`;
  }

  /* ===== Grid ER (VIDEO + FOTO / CAROUSEL) ===== */
  document.querySelectorAll('a[href]').forEach(a => {
    const match = a.href.match(/\/(video|photo)\/(\d+)/);
    if (!match) return;

    const id = match[2];
    if (!store[id]) return;
    if (a.querySelector(".er-grid")) return;

    const d = store[id];
    const er = calcER(d.like, d.comment, d.share, d.view);

    const g = document.createElement("div");
    g.className = "er-grid";
    g.textContent = `ER ${er.toFixed(2)}%`;

    a.style.position = "relative";
    a.appendChild(g);
  });
}

/* =========================
   SAFE OBSERVER (ANTI ERROR)
========================= */
function startObserver() {
  if (!(document.body instanceof Node)) {
    setTimeout(startObserver, 50);
    return;
  }

  const observer = new MutationObserver(() => {
    try {
      render();
    } catch {}
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  render();
}

startObserver();
