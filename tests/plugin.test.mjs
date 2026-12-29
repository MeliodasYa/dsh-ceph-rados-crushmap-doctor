import assert from "node:assert/strict";
import test from "node:test";
import { apply as applyPlugin } from "../index.mjs";
import { generate } from "../server/generator.mjs";
import { scanText } from "../server/scanner.mjs";

test("scanner catches all 5 Ceph RADOS/CRUSH flaws and ignores comments/clean config", () => {
  const dirty = [
    "[global]",
    "osd_pool_default_size = 2",
    "osd_pool_default_min_size = 1",
    "osd_crush_chooseleaf_type = 0",
    "auth_cluster_required = none",
    "mon_allow_pool_delete = true",
    "osd_max_scrubs = 0",
  ].join("\n");
  assert.equal(new Set(scanText(dirty, "ceph.conf").map((f) => f.ruleId)).size, 5);
  const commented = dirty.split("\n").map((l) => "# " + l).join("\n");
  assert.equal(scanText(commented, "ceph.conf").length, 0);
  assert.equal(scanText(generate().code, "ceph.conf").length, 0);
});

test("generator validates strict Ceph params and emits clean config", () => {
  assert.equal(generate({ input: "badtoken" }).ok, false);
  assert.equal(generate({ input: "unknownKey=1" }).ok, false);
  assert.equal(generate({ input: "minSize=1" }).ok, false);
  assert.equal(generate({ input: "failureDomain=osd" }).ok, false);
  const res = generate({ input: "clusterName=ceph-prod publicNetwork=10.30.0.0/24 clusterNetwork=10.40.0.0/24 poolSize=3 minSize=2 failureDomain=rack" });
  assert.equal(res.ok, true);
  assert.equal(res.code.includes("auth_cluster_required = cephx"), true);
  assert.equal(res.code.includes("step chooseleaf firstn 0 type rack"), true);
  assert.equal(scanText(res.code, "ceph.conf").length, 0);
});

test("Cordis plugin owner gate works", async () => {
  const routes = []; const tools = new Map();
  applyPlugin({ inject: (deps, fn) => {
    if (deps.includes("tools")) fn({ tools: { register: (t) => tools.set(t.name, t) } });
    if (deps.includes("webServer")) fn({ connection: { ownerId: "u1" }, webServer: { register: (r) => routes.push(r) } });
  }});
  let status = 0; const resMock = { headersSent: false, writeHead: (s) => { status = s; }, end: () => {} };
  await routes[0].handler({ method: "GET", url: "/dsh-ceph-rados-crushmap-doctor/api/state", headers: {} }, resMock, { principal: { kind: "guest" } });
  assert.equal(status, 403);
  await routes[0].handler({ method: "GET", url: "/dsh-ceph-rados-crushmap-doctor/api/state", headers: {} }, resMock, { principal: { kind: "owner" } });
  assert.equal(status, 200);
  assert.equal(tools.size, 2);
});
