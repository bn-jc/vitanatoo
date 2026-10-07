import { useState, type FormEvent } from "react";
import { sendResetOtp, resetPassword } from "@/lib/users";

export type ResetStep = "phone" | "otp" | "password";
export const RESET_STEPS: ResetStep[] = ["phone", "otp", "password"];

/**
 * Resetting a forgotten password, in three steps: the phone number (a code is
 * emailed to the owner), the 6-digit code, then the new password, which also
 * logs them in. `onSignedIn` runs once the session is set.
 */
export function usePasswordReset({ phone, onSignedIn }: { phone: string; onSignedIn: () => void }) {
  const [step, setStep] = useState<ResetStep>("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  // The server's wait before another code can be sent, when it told us one.
  const [initialWait, setInitialWait] = useState(60);
  const [maskedEmail, setMaskedEmail] = useState("");

  const sendCode = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await sendResetOtp(phone);
      if (res.error) {
        setError(res.error);
        if (res.waitSeconds) setInitialWait(res.waitSeconds);
        setLoading(false);
        return;
      }
      if (res.maskedEmail) setMaskedEmail(res.maskedEmail);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  // The code is only checked by the server with the new password, in confirm().
  const verifyCode = (e: FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError("Introduza os 6 dígitos do código.");
      return;
    }
    setError(null);
    setStep("password");
  };

  const confirm = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.trim().length < 6) {
      setError("A nova palavra-passe deve ter pelo menos 6 caracteres.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await resetPassword(phone, otp, newPassword);
      if (res.error) {
        setError(res.error);
        // Too many wrong codes: start over with a fresh one.
        if (res.lockedMinutes) {
          setStep("phone");
          setOtp("");
        }
        setLoading(false);
        return;
      }
      if (res.user) {
        onSignedIn();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocorreu um erro de rede.");
    }
    setLoading(false);
  };

  /** Resolves to how long to wait before the next resend, when the server says. */
  const resend = async (): Promise<number | null> => {
    setError(null);
    const res = await sendResetOtp(phone);
    if (res.maskedEmail) setMaskedEmail(res.maskedEmail);
    if (res.waitSeconds) return res.waitSeconds;
    if (res.error) setError(res.error);
    return null;
  };

  /** Back from the code to the phone number step. */
  const changeNumber = () => {
    setStep("phone");
    setError(null);
    setOtp("");
    setMaskedEmail("");
  };

  return {
    step,
    loading,
    error,
    otp,
    setOtp,
    newPassword,
    setNewPassword,
    initialWait,
    maskedEmail,
    sendCode,
    verifyCode,
    confirm,
    resend,
    changeNumber,
  };
}
