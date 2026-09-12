import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { validateMozambicanPhone, formatPhoneNumber, sendSMS, hashOtpCode, verifyOtpCode } from "./sms";

// The pure phone-formatting/validation functions were covered in Wave 1;
// sendSMS (fetch/env-dependent) and the bcrypt-based OTP hash helpers
// (slow, real bcrypt) are Wave 2.

describe("validateMozambicanPhone", () => {
  it.each(["82", "83", "84", "85", "86", "87"])(
    "accepts a valid 9-digit number with network prefix %s",
    (prefix) => {
      const result = validateMozambicanPhone(`${prefix}1234567`);
      expect(result).toEqual({ valid: true, cleanPhone: `${prefix}1234567` });
    }
  );

  it("strips non-digit formatting", () => {
    expect(validateMozambicanPhone("84 123-4567")).toEqual({ valid: true, cleanPhone: "841234567" });
  });

  it("strips the 258 country code when the full number is 12 digits", () => {
    expect(validateMozambicanPhone("258841234567")).toEqual({ valid: true, cleanPhone: "841234567" });
  });

  it("does not strip 258 if it would leave the wrong digit count", () => {
    // Only an exact 12-digit "258 + 9 digits" is treated as country-coded —
    // a shorter/garbled string starting with 258 is left as-is and fails.
    const result = validateMozambicanPhone("2588412");
    expect(result.valid).toBe(false);
  });

  it("rejects an unknown network prefix", () => {
    const result = validateMozambicanPhone("811234567");
    expect(result.valid).toBe(false);
    if (!result.valid) expect(result.error).toContain("Telemóvel inválido");
  });

  it("rejects a number with too few or too many digits", () => {
    expect(validateMozambicanPhone("8412345").valid).toBe(false);
    expect(validateMozambicanPhone("841234567890").valid).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(validateMozambicanPhone("").valid).toBe(false);
  });
});

describe("formatPhoneNumber", () => {
  it("prefixes a valid local number with the 258 country code", () => {
    expect(formatPhoneNumber("841234567")).toBe("258841234567");
  });

  it("normalizes a formatted valid number the same way", () => {
    expect(formatPhoneNumber("+258 84 123 4567")).toBe("258841234567");
  });

  it("falls back to digit-stripping for an unrecognized/invalid number", () => {
    expect(formatPhoneNumber("not-a-phone-123")).toBe("123");
  });
});

describe("hashOtpCode / verifyOtpCode", () => {
  it("round-trips: a hash verifies against its own plaintext", async () => {
    const hash = await hashOtpCode("123456");
    expect(await verifyOtpCode("123456", hash)).toBe(true);
  });

  it("rejects the wrong code against a hash", async () => {
    const hash = await hashOtpCode("123456");
    expect(await verifyOtpCode("000000", hash)).toBe(false);
  });
});

function mockAfricasTalkingResponse(body: unknown, ok = true, status = 200) {
  return { ok, status, json: async () => body } as Response;
}

describe("sendSMS", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("mock-bypasses (no fetch call) when credentials are not configured", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const result = await sendSMS({ recipient: "841234567", message: "hi" });

    expect(result).toEqual({ success: true });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("uses the sandbox endpoint when username is 'sandbox'", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "sandbox");
    const fetchSpy = vi.fn().mockResolvedValue(
      mockAfricasTalkingResponse({ SMSMessageData: { Message: "ok", Recipients: [{ number: "+258841234567", status: "Success", statusCode: 100 }] } })
    );
    vi.stubGlobal("fetch", fetchSpy);

    await sendSMS({ recipient: "841234567", message: "hi" });

    expect(fetchSpy).toHaveBeenCalledWith("https://api.sandbox.africastalking.com/version1/messaging", expect.anything());
  });

  it("uses the production endpoint for any non-'sandbox' username", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    const fetchSpy = vi.fn().mockResolvedValue(
      mockAfricasTalkingResponse({ SMSMessageData: { Message: "ok", Recipients: [{ number: "+258841234567", status: "Success", statusCode: 100 }] } })
    );
    vi.stubGlobal("fetch", fetchSpy);

    await sendSMS({ recipient: "841234567", message: "hi" });

    expect(fetchSpy).toHaveBeenCalledWith("https://api.africastalking.com/version1/messaging", expect.anything());
  });

  it("includes 'from' in the request body only when a sender id is configured", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    vi.stubEnv("AFRICASTALKING_SENDER_ID", "Vitana");
    const fetchSpy = vi.fn().mockResolvedValue(
      mockAfricasTalkingResponse({ SMSMessageData: { Message: "ok", Recipients: [{ number: "+258841234567", status: "Success", statusCode: 100 }] } })
    );
    vi.stubGlobal("fetch", fetchSpy);

    await sendSMS({ recipient: "841234567", message: "hi" });

    const body = fetchSpy.mock.calls[0][1].body as string;
    expect(new URLSearchParams(body).get("from")).toBe("Vitana");
  });

  it("succeeds when status is 'Success', regardless of the numeric statusCode (pins the fixed statusCode-100-vs-101 bug)", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      mockAfricasTalkingResponse({ SMSMessageData: { Message: "Sent to 1/1", Recipients: [{ number: "+258841234567", status: "Success", statusCode: 100, messageId: "ATXid_1" }] } })
    ));

    const result = await sendSMS({ recipient: "841234567", message: "hi" });
    expect(result).toEqual({ success: true, messageId: "ATXid_1", apiStatus: "Success" });
  });

  it("fails when the HTTP response is ok but the recipient status isn't 'Success'", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      mockAfricasTalkingResponse({ SMSMessageData: { Message: "Failed", Recipients: [{ number: "+258841234567", status: "InvalidPhoneNumber", statusCode: 400 }] } })
    ));

    const result = await sendSMS({ recipient: "841234567", message: "hi" });
    expect(result).toEqual({ success: false, apiStatus: "InvalidPhoneNumber" });
  });

  it("fails when the HTTP response itself is not ok", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(mockAfricasTalkingResponse({}, false, 500)));

    const result = await sendSMS({ recipient: "841234567", message: "hi" });
    expect(result.success).toBe(false);
  });

  it("fails gracefully (no throw) when fetch itself rejects", async () => {
    vi.stubEnv("AFRICASTALKING_API_KEY", "key");
    vi.stubEnv("AFRICASTALKING_USERNAME", "vitana");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));

    await expect(sendSMS({ recipient: "841234567", message: "hi" })).resolves.toEqual({ success: false });
  });
});
