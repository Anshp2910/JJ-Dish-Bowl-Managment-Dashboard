import https from "https";

const checks = [
  ["https://jay-jalaram-dashboard-9l2zvtfo7-anshp2910s-projects.vercel.app/api/inventory", "Inventory"],
  ["https://jay-jalaram-dashboard-9l2zvtfo7-anshp2910s-projects.vercel.app/api/customers", "Customers"],
  ["https://jay-jalaram-dashboard-9l2zvtfo7-anshp2910s-projects.vercel.app/api/orders", "Orders"],
  ["https://jay-jalaram-dashboard-9l2zvtfo7-anshp2910s-projects.vercel.app/api/dashboard", "Dashboard"],
];

async function check(url) {
  return new Promise((resolve) => {
    https.get(url, (res) => {
      let data = "";
      res.on("data", chunk => data += chunk);
      res.on("end", () => resolve({url, status: res.statusCode, data}));
    }).on("error", e => resolve({url, status: "ERROR", error: e.message, data: ""}));
  });
}

const results = await Promise.all(checks.map(check));
for (const r of results) {
  console.log(r.url, r.status, r.data.substring(0, 200));
  console.log("---");
}