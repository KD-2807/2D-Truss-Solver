"use strict";

const Api = {
  async request(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    return Api.parse(res);
  },
  async parse(res) {
    const contentType = res.headers.get("content-type") || "";
    let data;
    if (contentType.includes("application/json")) {
      try { data = await res.json(); }
      catch (cause) { throw new Error(`Invalid JSON response (HTTP ${res.status})`, { cause }); }
    } else {
      data = await res.text();
    }
    if (!res.ok) {
      const detail = data && typeof data === "object"
        ? data.detail
        : (typeof data === "string" ? data : "");
      const err = new Error(detail || res.statusText || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  async upload(url, blob) {
    return Api.parse(await fetch(url, { method: "POST", body: blob }));
  },
  async download(url, body) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) await Api.parse(res);
    return res.blob();
  },
  get: (url) => Api.request("GET", url),
  post: (url, body) => Api.request("POST", url, body),
  put: (url, body) => Api.request("PUT", url, body),
};
