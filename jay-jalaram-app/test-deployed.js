import https from "https";

const checks = [
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/", "HTML"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/assets/main.js", "JS"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/assets/main.css", "CSS"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/favicon.svg", "Favicon"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/api/inventory", "API/inventory"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/api/customers", "API/customers"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/api/orders", "API/orders"],
  ["https://jay-jalaram-7c6pjimvc-anshp2910s-projects.vercel.app/api/dashboard", "API/dashboard"],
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