import https from "https";

const checks = [
  ["https://jayjalaram.dpdns.org/", "HTML"],
  ["https://jayjalaram.dpdns.org/assets/main.js", "JS"],
  ["https://jayjalaram.dpdns.org/assets/main.css", "CSS"],
  ["https://jayjalaram.dpdns.org/api/inventory", "API"],
];

async function check(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve({url, status: res.statusCode, size: data.length}));
    }).on("error", e => resolve({url, status: "ERROR", error: e.message, size: 0}));
  });
}

const results = await Promise.all(checks.map(async ([u, n]) => ({name: n, ...await check(u)})));
console.table(results.map(r => ({Resource: r.name, Status: r.status, Size: r.size})));