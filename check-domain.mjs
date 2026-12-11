import https from "https";

const checks = [
  ["https://jayjalara.dpdns.org/", "Custom Domain HTML"],
  ["https://jayjalaram-dashboard.vercel.app/", "Vercel URL"],
];

async function check(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve({url, status: res.statusCode, headers: res.headers, hasHtml: data.includes("<!DOCTYPE"), hasReact: data.includes("id=\"__next\"") || data.includes("id=\\\"root\\\"")}));
    }).on("error", e => resolve({url, status: "ERROR", error: e.message, hasHtml: false, hasReact: false, headers: {}}));
  });
}

const results = await Promise.all(checks.map(check));
for (const r of results) {
  console.log(r.url, r.status, r.hasHtml ? "✅ HTML" : "❌ No HTML", r.hasReact ? "✅ React" : "❌ No React");
  console.log("Content-Type:", r.headers["content-type"]);
  console.log("---");
}