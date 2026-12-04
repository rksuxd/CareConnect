const test = require("node:test");
const assert = require("node:assert/strict");
const { app } = require("../server");

let server;
let baseUrl;

async function req(path, { method = "GET", token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
}

async function loginAs(email, password) {
  const res = await req("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(res.status, 200);
  assert.ok(res.data.token);
  return res.data.token;
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("health endpoint responds with running message", async () => {
  const res = await req("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.data.message, "CareConnect API is running");
});

test("member can update profile and change password", async () => {
  const donorToken = await loginAs("donor@careconnect.test", "Password123!");

  const patchRes = await req("/api/auth/me", {
    method: "PATCH",
    token: donorToken,
    body: { full_name: "Maria S. Updated", phone: "0917 555 8888" },
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.data.user.full_name, "Maria S. Updated");
  assert.equal(patchRes.data.user.phone, "0917 555 8888");

  const badPw = await req("/api/auth/change-password", {
    method: "POST",
    token: donorToken,
    body: { current_password: "WrongPassword!", new_password: "NewPassword123!" },
  });
  assert.equal(badPw.status, 401);

  const changePw = await req("/api/auth/change-password", {
    method: "POST",
    token: donorToken,
    body: { current_password: "Password123!", new_password: "NewPassword123!" },
  });
  assert.equal(changePw.status, 200);

  const relogin = await req("/api/auth/login", {
    method: "POST",
    body: { email: "donor@careconnect.test", password: "NewPassword123!" },
  });
  assert.equal(relogin.status, 200);

  // Restore original password for subsequent tests
  await req("/api/auth/change-password", {
    method: "POST",
    token: relogin.data.token,
    body: { current_password: "NewPassword123!", new_password: "Password123!" },
  });
});

test("admin can manage categories and create needs with image_url", async () => {
  const adminToken = await loginAs("admin@careconnect.test", "Admin123!");

  const createdCat = await req("/api/categories", {
    method: "POST",
    token: adminToken,
    body: { name: "Medical Kits" },
  });
  assert.equal(createdCat.status, 201);
  assert.equal(createdCat.data.slug, "medical-kits");

  const updatedCat = await req(`/api/categories/${createdCat.data.id}`, {
    method: "PUT",
    token: adminToken,
    body: { name: "First Aid & Medical", slug: "first-aid" },
  });
  assert.equal(updatedCat.status, 200);

  const badNeed = await req("/api/needs", {
    method: "POST",
    token: adminToken,
    body: { item_name: "Bandages", quantity_needed: 10, image_url: "ftp://invalid.url/pic.png" },
  });
  assert.equal(badNeed.status, 400);

  const goodNeed = await req("/api/needs", {
    method: "POST",
    token: adminToken,
    body: {
      item_name: "First Aid Bandages",
      quantity_needed: 25,
      unit: "box",
      priority: "High",
      category_id: createdCat.data.id,
      image_url: "https://example.org/bandages.jpg",
    },
  });
  assert.equal(goodNeed.status, 201);

  const fetched = await req(`/api/needs/${goodNeed.data.id}`);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.data.image_url, "https://example.org/bandages.jpg");

  const deletedCat = await req(`/api/categories/${createdCat.data.id}`, {
    method: "DELETE",
    token: adminToken,
  });
  assert.equal(deletedCat.status, 200);
});

test("pledge transaction enforces remaining quantity and updates inventory lifecycle", async () => {
  const donorToken = await loginAs("donor@careconnect.test", "Password123!");
  const adminToken = await loginAs("admin@careconnect.test", "Admin123!");

  // Create a dedicated need with quantity 10
  const needRes = await req("/api/needs", {
    method: "POST",
    token: adminToken,
    body: { item_name: "Flashlights", quantity_needed: 10, unit: "pcs", priority: "Urgent" },
  });
  assert.equal(needRes.status, 201);
  const needId = needRes.data.id;

  // Pledging more than needed should fail
  const overPledge = await req("/api/pledges", {
    method: "POST",
    token: donorToken,
    body: { items: [{ need_id: needId, quantity: 11 }], delivery_method: "Drop-off" },
  });
  assert.equal(overPledge.status, 400);

  // Valid pledge for 6
  const pledgeRes = await req("/api/pledges", {
    method: "POST",
    token: donorToken,
    body: { items: [{ need_id: needId, quantity: 6 }], delivery_method: "Drop-off" },
  });
  assert.equal(pledgeRes.status, 201);
  const pledgeId = pledgeRes.data.id;

  // Approve -> Receive (5 arrived) -> Distribute
  assert.equal((await req(`/api/pledges/admin/${pledgeId}/status`, { method: "PATCH", token: adminToken, body: { status: "Approved" } })).status, 200);

  const detail = await req(`/api/pledges/${pledgeId}`, { token: adminToken });
  const pledgeItemId = detail.data.items[0].id;

  assert.equal(
    (await req(`/api/pledges/admin/${pledgeId}/status`, {
      method: "PATCH",
      token: adminToken,
      body: { status: "Received", received: [{ item_id: pledgeItemId, quantity_received: 5 }] },
    })).status,
    200
  );

  const invAfterReceive = await req("/api/inventory", { token: adminToken });
  const flashlightStock = invAfterReceive.data.find((i) => i.need_id === needId);
  assert.equal(flashlightStock.quantity_on_hand, 5);

  assert.equal(
    (await req(`/api/pledges/admin/${pledgeId}/status`, {
      method: "PATCH",
      token: adminToken,
      body: { status: "Distributed", note: "Sent to evacuation center" },
    })).status,
    200
  );

  const invAfterDistribute = await req("/api/inventory", { token: adminToken });
  const distributedStock = invAfterDistribute.data.find((i) => i.need_id === needId);
  assert.equal(distributedStock.quantity_on_hand, 0);
});

test("new member can register and log in immediately without email verification", async () => {
  const regRes = await req("/api/auth/register", {
    method: "POST",
    body: {
      full_name: "New Donor",
      email: "newdonor@careconnect.test",
      password: "Password123!",
      phone: "0917 111 2222",
    },
  });
  assert.equal(regRes.status, 201);
  assert.ok(regRes.data.token);
  assert.equal(regRes.data.user.email, "newdonor@careconnect.test");

  const loginRes = await req("/api/auth/login", {
    method: "POST",
    body: { email: "newdonor@careconnect.test", password: "Password123!" },
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.data.token);
});

test("admin user management protects self-demotion", async () => {
  const adminToken = await loginAs("admin@careconnect.test", "Admin123!");
  const usersRes = await req("/api/admin/users", { token: adminToken });
  assert.equal(usersRes.status, 200);
  const me = usersRes.data.find((u) => u.email === "admin@careconnect.test");
  const donor = usersRes.data.find((u) => u.email === "donor@careconnect.test");
  assert.ok(me && donor);

  const selfDemote = await req(`/api/admin/users/${me.id}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "member" },
  });
  assert.equal(selfDemote.status, 400);

  const promoteDonor = await req(`/api/admin/users/${donor.id}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "admin" },
  });
  assert.equal(promoteDonor.status, 200);

  const demoteDonor = await req(`/api/admin/users/${donor.id}/role`, {
    method: "PATCH",
    token: adminToken,
    body: { role: "member" },
  });
  assert.equal(demoteDonor.status, 200);
});

test("only approved volunteers can sign up for shifts", async () => {
  const donorToken = await loginAs("donor@careconnect.test", "Password123!");
  const volunteerToken = await loginAs("volunteer@careconnect.test", "Password123!");

  const shiftsRes = await req("/api/shifts");
  assert.equal(shiftsRes.status, 200);
  const openShift = shiftsRes.data.find((s) => s.title.includes("afternoon")) || shiftsRes.data[0];
  assert.ok(openShift);

  const denied = await req(`/api/shifts/${openShift.id}/signup`, { method: "POST", token: donorToken });
  assert.equal(denied.status, 403);

  const allowed = await req(`/api/shifts/${openShift.id}/signup`, { method: "POST", token: volunteerToken });
  assert.equal(allowed.status, 201);

  const cancel = await req(`/api/shifts/${openShift.id}/signup`, { method: "DELETE", token: volunteerToken });
  assert.equal(cancel.status, 200);
});
