import AuthBackground from "@/components/AuthBackground";
import AuthCard from "@/components/AuthCard";
import LinkButton from "@/components/LinkButton";
import OtpInput from "@/components/OtpInput";
import PrimaryButton from "@/components/PrimaryButton";
import TextField from "@/components/TextField";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, KeyRound, ShieldCheck } from "lucide-react";
import { useEffect, useState, type SubmitEventHandler } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useTwoFactorVerify from "./common/hook/useTwoFactorVerify";
import type { TwoFactorVerify } from "@/common/interfaces/twofactor-verify";

export default function TwoFactorVerifyPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const email = params.get("email");
  const { twoFactorVerify, isLoading } = useTwoFactorVerify("twofactor-verify");
  const { twoFactorVerify: twoFactorRecovery, isLoading: recoveryLoading } =
    useTwoFactorVerify("twofactor-recovery");

  const submit: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (!useRecovery && code.length < 6) {
      addToast("error", "Enter the full 6-digit code");
      return;
    }
    if (useRecovery && !recoveryCode) {
      addToast("error", "Enter a recovery code");
      return;
    }

    if (useRecovery) {
      const data: TwoFactorVerify = {
        code: recoveryCode,
        email: email as string,
      };

      twoFactorRecovery(data, {
        onSuccess: (data) => {
          if (data.status == true) {
            if (data.user.role === "ADMIN") {
              navigate("/admin-dashboard");
            } else {
              navigate("/");
            }
          }
        },
      });
    } else {
      const data: TwoFactorVerify = {
        code,
        email: email as string,
      };

      twoFactorVerify(data, {
        onSuccess: (data) => {
          if (data.status == true) {
            if (data.user.role === "ADMIN") {
              navigate("/admin-dashboard");
            } else {
              navigate("/");
            }
          }
        },
      });
    }
  };

  useEffect(() => {
    if (!email) {
      navigate("/login");
    }
  }, [email]);

  return (
    <AuthBackground>
      <AuthCard>
        <div
          className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
        >
          <ShieldCheck size={22} className="text-violet-400" />
        </div>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Two-factor authentication
        </h1>
        <p
          className={`text-sm text-center mt-1.5! mb-7! leading-relaxed ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          {useRecovery
            ? "Enter one of your recovery codes to continue."
            : "Enter the 6-digit code from your authenticator app."}
        </p>

        <form onSubmit={submit} className="space-y-6">
          {useRecovery ? (
            <TextField
              icon={KeyRound}
              label="Recovery code"
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value)}
              placeholder="XXXX-XXXX"
              style={{ fontFamily: "var(--font-mono)" }}
            />
          ) : (
            <div className="flex justify-center">
              <OtpInput value={code} onChange={setCode} />
            </div>
          )}
          <PrimaryButton
            type="submit"
            loading={useRecovery ? recoveryLoading : isLoading}
            className="cursor-pointer"
          >
            Verify <ArrowRight size={15} />
          </PrimaryButton>
        </form>

        <p
          className={`text-center text-sm mt-6! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          <LinkButton
            onClick={() => setUseRecovery((v) => !v)}
            className="cursor-pointer"
          >
            {useRecovery
              ? "Use authenticator code instead"
              : "Use a recovery code instead"}
          </LinkButton>
        </p>
        <p
          className={`text-center text-sm mt-2! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          <LinkButton
            onClick={() => navigate("/login")}
            className="cursor-pointer"
          >
            ← Back to sign in
          </LinkButton>
        </p>
      </AuthCard>
    </AuthBackground>
  );
}
