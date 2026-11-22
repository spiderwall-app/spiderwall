import AuthBackground from "@/components/AuthBackground";
import AuthCard from "@/components/AuthCard";
import LinkButton from "@/components/LinkButton";
import OtpInput from "@/components/OtpInput";
import PrimaryButton from "@/components/PrimaryButton";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, Mail } from "lucide-react";
import { useEffect, useState, type SubmitEventHandler } from "react";
import { useNavigate } from "react-router-dom";

export default function EmailCodeVerifyPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(45);
  const navigate = useNavigate();

  useEffect(() => {
    if (seconds <= 0) return;
    const id = setInterval(() => setSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [seconds]);

  const resend = () => {
    if (seconds > 0) return;
    setSeconds(45);
    addToast("info", "Code resent", "Check your inbox for a new code.");
  };

  const submit: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (code.length < 6) {
      addToast("error", "Enter the full 6-digit code");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      addToast("success", "Signed in", "Welcome back to Spiderwall.");
      navigate("/login");
    }, 900);
  };

  const mm = String(Math.floor(seconds / 60)).padStart(1, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <AuthBackground>
      <AuthCard>
        <div
          className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-5 ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
        >
          <Mail size={22} className="text-violet-400" />
        </div>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Check your email
        </h1>
        <p
          className={`text-sm text-center mt-1.5 mb-7 leading-relaxed ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          We sent a 6-digit code to{" "}
          <span
            className={
              isDark
                ? "text-slate-200 font-medium"
                : "text-slate-700 font-medium"
            }
          >
            j***@company.com
          </span>
        </p>

        <form onSubmit={submit} className="space-y-6!">
          <div className="flex justify-center">
            <OtpInput value={code} onChange={setCode} />
          </div>
          <PrimaryButton type="submit" loading={loading}>
            Verify & sign in <ArrowRight size={15} />
          </PrimaryButton>
        </form>

        <p
          className={`text-center text-sm mt-6! ${isDark ? "text-slate-500!" : "text-slate-400!"}`}
        >
          {seconds > 0 ? (
            <>
              Resend code in{" "}
              <span style={{ fontFamily: "var(--font-mono)" }}>
                {mm}:{ss}
              </span>
            </>
          ) : (
            <LinkButton onClick={resend} className="cursor-pointer">
              Resend code
            </LinkButton>
          )}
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
