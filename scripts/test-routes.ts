import "dotenv/config";
import { NextRequest } from "next/server";
import { POST as sendOtpRoute } from "../src/app/api/auth/otp/send/route";
import { POST as verifyOtpRoute } from "../src/app/api/auth/otp/verify/route";
import { POST as notifyGuestRoute } from "../src/app/api/guests/[id]/notify/route";
import { GET as getSentMessagesRoute } from "../src/app/api/invitations/[id]/sent-messages/route";
import { prisma } from "../src/lib/db";
import { generateSlugPath, extractGuestIdFromSlug } from "../src/lib/slug";
import { hashOtpCode, validateMozambicanPhone } from "../src/lib/sms";
import { sendOtp, notifyGuest, SMS_TEMPLATES } from "../src/lib/otp";

if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = "file:./dev.db";
}

const TEST_PHONE = "842217064";

function makeReq(url: string, body: object) {
  return new NextRequest(url, { method: "POST", body: JSON.stringify(body) });
}

async function cleanup() {
  await prisma.otpVerification.deleteMany({ where: { phone: TEST_PHONE } }).catch(() => {});
}

// ---------------------------------------------------------------------------
async function testTemplates() {
  console.log("\n=== #10 SMS_TEMPLATES ===");

  const otpMsg = SMS_TEMPLATES.otp("123456");
  console.log("OTP template:", otpMsg);
  console.assert(otpMsg.includes("123456"), "FAIL: OTP template missing code");
  console.assert(otpMsg.includes("5 minutos"), "FAIL: OTP template missing expiry");

  const inviteMsg = SMS_TEMPLATES.guestInvite("https://vitana.rsvp/invite/abc", "Maria");
  console.log("Guest invite template:", inviteMsg);
  console.assert(inviteMsg.includes("Maria"), "FAIL: invite template missing name");
  console.assert(inviteMsg.includes("vitana.rsvp"), "FAIL: invite template missing URL");

  const reminderMsg = SMS_TEMPLATES.rsvpReminder("https://vitana.rsvp/invite/abc");
  console.log("RSVP reminder (no name):", reminderMsg);
  console.assert(reminderMsg.includes("Olá,"), "FAIL: reminder missing generic greeting");

  console.log("✅  SMS_TEMPLATES OK");
}

// ---------------------------------------------------------------------------
async function testSendOtpHelper() {
  console.log("\n=== #9 sendOtp() helper — first call ===");
  await cleanup();

  const result1 = await sendOtp(TEST_PHONE);
  console.log("Result:", result1);
  console.assert(result1.success, "FAIL: first sendOtp should succeed");

  const record = await prisma.otpVerification.findUnique({ where: { phone: TEST_PHONE } });
  console.assert(record !== null, "FAIL: DB record should exist");
  console.assert(record!.attempts === 0, "FAIL: attempts should be 0");

  console.log("\n=== #9 sendOtp() helper — cooldown enforced ===");
  const result2 = await sendOtp(TEST_PHONE);
  console.log("Cooldown result:", result2);
  console.assert(!result2.success, "FAIL: second sendOtp should fail (cooldown)");
  console.assert("waitSeconds" in result2 && (result2 as any).waitSeconds > 0, "FAIL: waitSeconds missing");

  console.log("✅  sendOtp() helper OK");
}

// ---------------------------------------------------------------------------
async function testNotifyGuest() {
  console.log("\n=== #11 notifyGuest() ===");

  const result = await notifyGuest({
    phone: TEST_PHONE,
    guestName: "João Silva",
    inviteUrl: "https://vitana.rsvp/invite/test123",
  });
  console.log("notifyGuest result:", result);
  console.assert(result.success, "FAIL: notifyGuest should succeed in bypass mode");

  const resultReminder = await notifyGuest({
    phone: TEST_PHONE,
    guestName: "Ana Costa",
    inviteUrl: "https://vitana.rsvp/invite/test123",
    template: "rsvpReminder",
  });
  console.log("notifyGuest (rsvpReminder) result:", resultReminder);
  console.assert(resultReminder.success, "FAIL: notifyGuest reminder should succeed");

  const badResult = await notifyGuest({
    phone: "99999999",
    guestName: "Invalid",
    inviteUrl: "https://vitana.rsvp/invite/test",
  });
  console.log("notifyGuest (invalid phone) result:", badResult);
  console.assert(!badResult.success, "FAIL: invalid phone should fail gracefully");

  console.log("✅  notifyGuest() OK");
}

// ---------------------------------------------------------------------------
async function testRouteEndToEnd() {
  console.log("\n=== Route end-to-end (post-refactor sanity check) ===");
  await cleanup();

  const r1 = await sendOtpRoute(makeReq("http://localhost/api/auth/otp/send", { phone: TEST_PHONE }));
  console.assert(r1.status === 200, `FAIL: send route status ${r1.status}`);
  await r1.json(); // consume body

  const record = await prisma.otpVerification.findUnique({ where: { phone: TEST_PHONE } });
  const knownHash = await hashOtpCode("654321");
  await prisma.otpVerification.update({
    where: { phone: TEST_PHONE },
    data: { code: knownHash, attempts: 0, lockedUntil: null },
  });

  const r2 = await verifyOtpRoute(makeReq("http://localhost/api/auth/otp/verify", { phone: TEST_PHONE, code: "654321" }));
  console.log("Verify status:", r2.status, "| Body:", await r2.json());
  console.assert(r2.status === 200, `FAIL: verify route status ${r2.status}`);

  const recordAfter = await prisma.otpVerification.findUnique({ where: { phone: TEST_PHONE } });
  console.assert(recordAfter === null, "FAIL: record should be deleted after verify");

  console.log("✅  Routes end-to-end OK");
}

// ---------------------------------------------------------------------------
async function testGuestNotifyRoute() {
  console.log("\n=== Testing Guest SMS Notification Route ===");

  // Create temporary test records
  const user = await prisma.user.create({
    data: {
      phone: "849999999",
      name: "Noivo Teste",
      role: "USER"
    }
  });

  const invitation = await prisma.invitation.create({
    data: {
      id: "test-notify-invite-id",
      title: "Casamento Teste",
      brideName: "Bride",
      groomName: "Groom",
      isPaid: false,
      userId: user.id
    }
  });

  const guest1 = await prisma.guest.create({
    data: {
      id: "test-guest-1-id",
      name: "Ana Costa",
      phone: "842217064",
      invitationId: invitation.id,
      createdAt: new Date(Date.now() - 10000) // Older guest
    }
  });

  const guest2 = await prisma.guest.create({
    data: {
      id: "test-guest-2-id",
      name: "João Silva",
      phone: "842217064",
      invitationId: invitation.id,
      createdAt: new Date() // Newer guest
    }
  });

  const makeNotifyReq = (body: object = {}) => {
    return new NextRequest("http://localhost/api/guests/notify", {
      method: "POST",
      body: JSON.stringify(body)
    });
  };

  try {
    // 1. Unauthenticated Request
    delete process.env.VITANA_TEST_SESSION;
    const res1 = await notifyGuestRoute(makeNotifyReq(), { params: Promise.resolve({ id: guest1.id }) });
    console.log("Unauthenticated status:", res1.status);
    console.assert(res1.status === 401, "FAIL: Unauthenticated request should be 401");

    // 2. Wrong User Request
    process.env.VITANA_TEST_SESSION = JSON.stringify({
      user: { id: "wrong-user-id", phone: "848888888", name: "Outro", role: "USER" }
    });
    const res2 = await notifyGuestRoute(makeNotifyReq(), { params: Promise.resolve({ id: guest1.id }) });
    console.log("Wrong user status:", res2.status);
    console.assert(res2.status === 401, "FAIL: Wrong user should be 401");

    // 3. Authenticated - Trial Mode - Test Guest (Should succeed)
    process.env.VITANA_TEST_SESSION = JSON.stringify({
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role }
    });
    const res3 = await notifyGuestRoute(makeNotifyReq({ template: "invite" }), { params: Promise.resolve({ id: guest1.id }) });
    console.log("Trial test guest status:", res3.status, await res3.json());
    console.assert(res3.status === 200, "FAIL: Trial test guest should be allowed (200)");

    // 4. Authenticated - Trial Mode - Non-Test Guest (Should be blocked)
    const res4 = await notifyGuestRoute(makeNotifyReq({ template: "invite" }), { params: Promise.resolve({ id: guest2.id }) });
    console.log("Trial non-test guest status:", res4.status, await res4.json());
    console.assert(res4.status === 403, "FAIL: Trial non-test guest should be blocked (403)");

    // 5. Authenticated - Paid Mode - Non-Test Guest (Should succeed)
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { isPaid: true }
    });
    const res5 = await notifyGuestRoute(makeNotifyReq({ template: "invite" }), { params: Promise.resolve({ id: guest2.id }) });
    console.log("Paid non-test guest status:", res5.status, await res5.json());
    console.assert(res5.status === 200, "FAIL: Paid non-test guest should be allowed (200)");

  } finally {
    // Cleanup test records
    await prisma.guest.deleteMany({ where: { invitationId: invitation.id } }).catch(() => {});
    await prisma.invitation.delete({ where: { id: invitation.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
    delete process.env.VITANA_TEST_SESSION;
  }

  console.log("✅  Guest Notification Route tests passed!");
}

// ---------------------------------------------------------------------------
async function testSentMessagesAndLogsRoute() {
  console.log("\n=== Testing Sent Messages and Logs Route ===");

  // Create temporary test records
  const user = await prisma.user.create({
    data: {
      phone: "847777777",
      name: "Noivo Logs Teste",
      role: "USER"
    }
  });

  const invitation = await prisma.invitation.create({
    data: {
      id: "test-logs-invite-id",
      title: "Casamento Logs Teste",
      brideName: "Bride Logs",
      groomName: "Groom Logs",
      isPaid: false,
      userId: user.id
    }
  });

  const guest = await prisma.guest.create({
    data: {
      id: "test-logs-guest-id",
      name: "Carlos Teste",
      phone: "842217064",
      invitationId: invitation.id
    }
  });

  const makeNotifyReq = (body: object = {}) => {
    return new NextRequest("http://localhost/api/guests/notify", {
      method: "POST",
      body: JSON.stringify(body)
    });
  };

  const makeGetLogsReq = () => {
    return new NextRequest(`http://localhost/api/invitations/${invitation.id}/sent-messages`, {
      method: "GET"
    });
  };

  try {
    // 1. WhatsApp Notification and Database Logging
    process.env.VITANA_TEST_SESSION = JSON.stringify({
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role }
    });

    const resNotify = await notifyGuestRoute(
      makeNotifyReq({ channel: "WHATSAPP", message: "Olá Carlos! Vê o teu convite em: http://link" }),
      { params: Promise.resolve({ id: guest.id }) }
    );
    console.log("WhatsApp logging status:", resNotify.status);
    console.assert(resNotify.status === 200, "FAIL: WhatsApp logging should succeed");

    // Verify database entry
    const dbLogs = await prisma.sentMessage.findMany({
      where: { invitationId: invitation.id }
    });
    console.log("DB logs count:", dbLogs.length);
    console.assert(dbLogs.length === 1, "FAIL: Log entry should be created in the database");
    console.assert(dbLogs[0].channel === "WHATSAPP", "FAIL: Log channel should be WHATSAPP");
    console.assert(dbLogs[0].message.includes("Olá Carlos"), "FAIL: Log message mismatch");
    console.assert(dbLogs[0].status === "SENT", "FAIL: Log status should be SENT");

    // 2. Fetch Sent Messages Logs (GET endpoint)
    const resLogs = await getSentMessagesRoute(makeGetLogsReq(), { params: Promise.resolve({ id: invitation.id }) });
    console.log("GET logs status:", resLogs.status);
    console.assert(resLogs.status === 200, "FAIL: GET logs should return 200");
    const logsData = await resLogs.json();
    console.assert(Array.isArray(logsData), "FAIL: GET logs response should be an array");
    console.assert(logsData.length === 1, "FAIL: GET logs should return 1 record");
    console.assert(logsData[0].guest.name === "Carlos Teste", "FAIL: Included guest name should be 'Carlos Teste'");

    // 3. Unauthenticated GET Request
    delete process.env.VITANA_TEST_SESSION;
    const resUnauth = await getSentMessagesRoute(makeGetLogsReq(), { params: Promise.resolve({ id: invitation.id }) });
    console.log("Unauthenticated GET status:", resUnauth.status);
    console.assert(resUnauth.status === 401, "FAIL: Unauthenticated GET logs should be 401");

    // 4. Unauthorized User GET Request
    process.env.VITANA_TEST_SESSION = JSON.stringify({
      user: { id: "wrong-user-id-logs", phone: "848888888", name: "Outro Logs", role: "USER" }
    });
    const resUnauthorized = await getSentMessagesRoute(makeGetLogsReq(), { params: Promise.resolve({ id: invitation.id }) });
    console.log("Unauthorized GET status:", resUnauthorized.status);
    console.assert(resUnauthorized.status === 401, "FAIL: Unauthorized GET logs should be 401");

    // 5. GET logs for a non-existent invitation
    process.env.VITANA_TEST_SESSION = JSON.stringify({
      user: { id: user.id, phone: user.phone, name: user.name, role: user.role }
    });
    const resNotFound = await getSentMessagesRoute(
      new NextRequest("http://localhost/api/invitations/non-existent-id/sent-messages"),
      { params: Promise.resolve({ id: "non-existent-id" }) }
    );
    console.log("Non-existent invitation GET status:", resNotFound.status);
    console.assert(resNotFound.status === 404, "FAIL: Non-existent invitation GET logs should be 404");

  } finally {
    // Cleanup test records
    await prisma.sentMessage.deleteMany({ where: { invitationId: invitation.id } }).catch(() => {});
    await prisma.guest.delete({ where: { id: guest.id } }).catch(() => {});
    await prisma.invitation.delete({ where: { id: invitation.id } }).catch(() => {});
    await prisma.user.delete({ where: { id: user.id } }).catch(() => {});
    delete process.env.VITANA_TEST_SESSION;
  }

  console.log("✅  Sent Messages and Logs Route tests passed!");
}

// ---------------------------------------------------------------------------
async function testSlugHelpers() {
  console.log("\n=== Testing Slug Helpers ===");
  const path = generateSlugPath("Ana Costa", "João Silva", "Carlos Alberto", "test-id-123");
  console.log("Generated path:", path);
  console.assert(path === "/convite/joao_e_ana_test-id-/convidam/carlos_alberto_test-id-", "FAIL: generateSlugPath mismatch");

  const guestId = extractGuestIdFromSlug("carlos_alberto_test-id-");
  console.log("Extracted guest ID:", guestId);
  console.assert(guestId === "test-id-", "FAIL: extractGuestIdFromSlug mismatch");
  console.log("✅  Slug Helpers OK");
}

// ---------------------------------------------------------------------------
async function run() {
  await testSlugHelpers();
  await testTemplates();
  await testSendOtpHelper();
  await testNotifyGuest();
  await testRouteEndToEnd();
  await testGuestNotifyRoute();
  await testSentMessagesAndLogsRoute();
  await cleanup();
  console.log("\n✅  All DX + Reliability tests passed!\n");
}

run().catch(err => {
  console.error("\n❌  Test failed:", err);
  process.exit(1);
});
