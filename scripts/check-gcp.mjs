const arg = process.argv.find((a) => a.startsWith("--url="));
const baseUrl = (arg ? arg.slice("--url=".length) : `http://127.0.0.1:${process.env.PORT || 8080}`).replace(/\/+$/, "");

const labels = {
  places: "Places API (New)",
  streetView: "Street View Static API",
  gemini: "Vertex AI / Gemini",
};

const icon = (status) => {
  if (status === "ok") return "[OK]";
  if (status === "not_configured") return "[NOT CONFIGURED]";
  return "[ERROR]";
};

console.log(`Checking GCP live integration at ${baseUrl}/api/gcp-check ...`);

try {
  const res = await fetch(`${baseUrl}/api/gcp-check`, { signal: AbortSignal.timeout(25000) });
  if (!res.ok) {
    console.error(`Request failed with HTTP ${res.status}`);
    process.exit(1);
  }
  const data = await res.json();
  console.log(`Region: ${data.region} | Model: ${data.model}`);
  console.log("");

  for (const key of ["places", "streetView", "gemini"]) {
    const c = data.checks?.[key] || { status: "error", error: "missing check" };
    const extra = [];
    if (c.mode) extra.push(`mode=${c.mode}`);
    if (c.sampleName) extra.push(`sample="${c.sampleName}"`);
    if (c.apiStatus) extra.push(`apiStatus=${c.apiStatus}`);
    if (c.reply) extra.push(`reply="${c.reply}"`);
    if (c.error) extra.push(`error="${c.error}"`);
    console.log(`${icon(c.status)} ${labels[key]}${extra.length ? " — " + extra.join(", ") : ""}`);
    if (c.hint && c.status !== "ok") {
      console.log(`    hint: ${c.hint}`);
    }
  }

  console.log("");
  if (data.allLive) {
    console.log("ALL GCP SERVICES ARE LIVE.");
  } else {
    console.log("Some services are not live yet (app remains safe in Demo/Fallback mode).");
    console.log("Fastest fix: run `npm.cmd run pack:deploy`, upload zip to Cloud Shell, and run `bash scripts/cloudshell-setup.sh`.");
  }
} catch (err) {
  console.error(`Could not reach ${baseUrl}/api/gcp-check: ${err.message}`);
  console.error("Make sure the server is running (`npm.cmd start`) or pass --url=https://your-cloud-run-url");
  process.exit(1);
}
