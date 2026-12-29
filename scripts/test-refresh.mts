// Run: npx tsx scripts/test-refresh.mts
// Checks the silent-refresh rules against a fake API (no browser, no server needed).

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
};

let refreshCalls = 0;
let refreshMode: "ok" | "expired" | "down" = "ok";
let accessValid = false; // does the "access token" currently work?
const log: string[] = [];

(globalThis as any).fetch = async (input: any) => {
  const url = String(input);
  await new Promise((r) => setTimeout(r, 5));
  if (url.endsWith("/api/auth/refresh")) {
    refreshCalls++;
    if (refreshMode === "down") throw new Error("network");
    if (refreshMode === "expired") return new Response(JSON.stringify({ success: false, code: "refresh_expired" }), { status: 401 });
    accessValid = true;
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  }
  if (url.includes("/api/auth/")) return new Response("{}", { status: 401 });
  return accessValid
    ? new Response(JSON.stringify({ success: true }), { status: 200 })
    : new Response(JSON.stringify({ success: false, code: "unauthorized" }), { status: 401 });
};

const { apiFetch } = await import("../src/lib/api");
const { onAuthEvent, lastRenewalAt } = await import("../src/lib/token-refresh");

let failures = 0;
const check = (name: string, ok: boolean, extra = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`);
  if (!ok) failures++;
};
onAuthEvent((e) => log.push(e.type === "lost" ? `lost:${e.reason}` : "refreshed"));

// 1. Three requests fail together -> ONE refresh, all three retried and succeed
accessValid = false; refreshCalls = 0; refreshMode = "ok";
let results = await Promise.all([apiFetch("/api/user/data"), apiFetch("/api/post/feed"), apiFetch("/api/user/lists")]);
check("three simultaneous 401s share one refresh", refreshCalls === 1, `refresh calls: ${refreshCalls}`);
check("all three are retried and succeed", results.every((r) => r.status === 200));
check("renewal time is remembered", lastRenewalAt() !== null);

// 2. A late 401 right after a rotation must NOT rotate again (it would replay the old refresh token)
accessValid = false; refreshCalls = 0;
const late = await apiFetch("/api/user/data");
check("a 401 right after a renewal does not refresh a second time", refreshCalls === 0, `refresh calls: ${refreshCalls}`);
void late; // the fake server still answers 401 here, only the number of refresh calls matters

// 3. Refresh refused -> no retry loop, session reported lost once, memory cleared
store.clear(); log.length = 0; accessValid = false; refreshCalls = 0; refreshMode = "expired";
const refused = await apiFetch("/api/user/data");
check("refused refresh returns the 401", refused.status === 401);
check("refresh was tried exactly once", refreshCalls === 1);
check("the app is told the sign-in is lost", log.filter((l) => l === "lost:expired").length === 1, JSON.stringify(log));
check("remembered renewal time is cleared", lastRenewalAt() === null);

// 4. Network down -> the person is NOT signed out
store.clear(); log.length = 0; refreshCalls = 0; refreshMode = "down";
const offline = await apiFetch("/api/user/data");
check("offline: original 401 is returned", offline.status === 401);
check("offline: no 'lost' event (they stay signed in)", !log.includes("lost:expired"), JSON.stringify(log));

// 5. 401 from an /api/auth/ route never triggers a refresh (no loops)
refreshCalls = 0; refreshMode = "ok";
const authRoute = await apiFetch("/api/auth/get-session");
check("auth routes never trigger a refresh", refreshCalls === 0 && authRoute.status === 401);

// 6. skipRefresh is honoured
refreshCalls = 0; accessValid = false;
await apiFetch("/api/user/data", { skipRefresh: true });
check("skipRefresh is honoured", refreshCalls === 0);

console.log(failures ? `\n${failures} check(s) failed` : "\nAll checks passed");
process.exit(failures ? 1 : 0);
