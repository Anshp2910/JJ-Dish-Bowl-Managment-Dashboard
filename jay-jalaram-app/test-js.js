const https = require("https");
https.get("https://jay-jalaram-3bmdfy1xk-anshp2910s-projects.vercel.app/assets/main-BFvAX-8N.js", (res) => {
  let data = "";
  res.on("data", chunk => data += chunk);
  res.on("end", () => {
    const content = data;
    console.log("Status:", res.statusCode);
    console.log("Size:", data.length);
    console.log("Has syntax errors:", content.includes("SyntaxError"));
    console.log("Has import issues:", content.includes("Cannot resolve"));
    console.log("Module count:", (content.match(/from/g)||[]).length);
    console.log("Has ClerkProvider:", content.includes("ClerkProvider"));
    console.log("Has App import:", content.includes("App"));
    console.log("Has createRoot:", content.includes("createRoot"));
    console.log("Minification looks ok:", !content.includes("Cannot resolve"));
  });
}).on("error", e => {
  console.log("Error:", e.message);
});