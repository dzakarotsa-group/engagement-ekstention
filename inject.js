(function () {
  console.log("🔥 TikTok ER Inject (Page Context) Loaded");

  function handle(json) {
    window.postMessage({
      source: "TT_ER_INTERCEPT",
      payload: json
    }, "*");
  }

  /* FETCH */
  const _fetch = window.fetch;
  window.fetch = async (...args) => {
    const res = await _fetch(...args);
    try {
      const url = args[0]?.url || args[0];
      if (typeof url === "string" && url.includes("/api/")) {
        res.clone().json().then(handle).catch(() => {});
      }
    } catch (e) {}
    return res;
  };

  /* XHR */
  const open = XMLHttpRequest.prototype.open;
  const send = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (m, u) {
    this._tt_url = u;
    return open.apply(this, arguments);
  };

  XMLHttpRequest.prototype.send = function () {
    this.addEventListener("load", () => {
      try {
        if (this._tt_url && this._tt_url.includes("/api/")) {
          handle(JSON.parse(this.responseText));
        }
      } catch (e) {}
    });
    return send.apply(this, arguments);
  };
})();
