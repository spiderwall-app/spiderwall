import AuthCard from "@/components/AuthCard";
import Checkbox from "@/components/Checkbox";
import OtpInput from "@/components/OtpInput";
import PrimaryButton from "@/components/PrimaryButton";
import RecoveryCodes from "@/components/RecoveryCodes";
import Stepper from "@/components/Stepper";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import QRCode from "react-qr-code";
import { ArrowLeft, ArrowRight, Check, Copy, ShieldCheck } from "lucide-react";
import { useState, type SubmitEventHandler } from "react";
import useTwoFactorConfirm from "../hooks/useTwoFactorConfirm";
import { useQueryClient } from "react-query";

interface Props {
  url: string;
  secret: string;
}

export default function TwoFactorEnablePage({ url, secret }: Props) {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [step, setStep] = useState(0);
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState<Array<string>>([]);
  const [saved, setSaved] = useState(false);
  const { twoFactorVerify, isLoading } = useTwoFactorConfirm();
  const queryClient = useQueryClient();

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret.replace(/\s/g, ""));
      addToast("success", "Secret key copied");
    } catch {
      addToast("info", "Copy the key manually");
    }
  };

  const verifyCode: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (code.length < 6) {
      addToast("error", "Enter the full 6-digit code");
      return;
    }

    twoFactorVerify(code, {
      onSuccess: (data) => {
        if (data?.recovery_codes) {
          const codes = JSON.parse(data?.recovery_codes);
          setRecovery(codes);
        }
        addToast("success", "Code verified");
        setStep(2);
      },
    });
  };

  return (
    <AuthCard width="w-full">
      <div className="flex items-center gap-2.5 justify-center mb-6">
        <ShieldCheck size={18} className="text-violet-400" />
        <h1
          className={`text-lg! font-semibold! ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Secure your account
        </h1>
      </div>

      <Stepper steps={["Scan QR", "Verify", "Save codes"]} current={step} />

      {step === 0 && (
        <div>
          <p
            className={`text-sm! mb-5! text-center! ${isDark ? "text-slate-400!" : "text-slate-500!"}`}
          >
            Scan this QR code with Google Authenticator, 1Password, or any TOTP
            app.
          </p>
          <div className="flex justify-center mb-5">
            <div className="p-3 rounded-2xl bg-white shadow-lg">
              <QRCode value={url} />
            </div>
          </div>
          <div
            className={`rounded-xl border p-3 flex items-center justify-between gap-3 mb-6 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
          >
            <span
              className={`text-sm truncate ${isDark ? "text-slate-300" : "text-slate-600"}`}
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {secret}
            </span>
            <button
              onClick={copySecret}
              className="text-violet-400 hover:text-violet-300 shrink-0"
            >
              <Copy size={15} />
            </button>
          </div>
          <PrimaryButton onClick={() => setStep(1)} type="button">
            I've scanned the code <ArrowRight size={15} />
          </PrimaryButton>
        </div>
      )}

      {step === 1 && (
        <form onSubmit={verifyCode}>
          <p
            className={`text-sm mb-5 text-center ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Enter the 6-digit code shown in your authenticator app.
          </p>
          <div className="flex justify-center mb-6">
            <OtpInput value={code} onChange={setCode} />
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setStep(0)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div className="flex-1">
              <PrimaryButton type="submit" loading={isLoading}>
                Verify & continue
              </PrimaryButton>
            </div>
          </div>
        </form>
      )}

      {step === 2 && (
        <div>
          <p
            className={`text-sm mb-4 text-center ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Save these recovery codes somewhere safe. Each code can be used once
            if you lose access to your authenticator app.
          </p>
          <RecoveryCodes codes={recovery} />
          <div className="mt-5">
            <Checkbox checked={saved} onChange={setSaved}>
              I've saved my recovery codes in a safe place
            </Checkbox>
          </div>
          <div className="mt-5">
            <PrimaryButton
              disabled={!saved}
              type="button"
              onClick={() => {
                queryClient.invalidateQueries(["profile"]);
                addToast("success", "Two-factor authentication enabled");
              }}
            >
              Finish setup <Check size={15} />
            </PrimaryButton>
          </div>
        </div>
      )}
    </AuthCard>
  );
}
