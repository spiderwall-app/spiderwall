import AuthCard from "@/components/AuthCard";
import LinkButton from "@/components/LinkButton";
import PrimaryButton from "@/components/PrimaryButton";
import TextField from "@/components/TextField";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, Mail } from "lucide-react";
import { useState, type SubmitEventHandler } from "react";
import { useNavigate } from "react-router-dom";
import AuthBackground from "@/components/AuthBackground";
import useSendResetEmail from "./common/hook/useSendResetEmail";

export default function ForgotPasswordPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const navigate = useNavigate();
  const { sendResetEmail, isLoading } = useSendResetEmail();
  const submit: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!email || !emailRegex.test(email)) {
      addToast(
        "error",
        "Enter a valid email",
        "We need a valid email to send a reset link.",
      );
      return;
    }

    sendResetEmail(email);
  };

  if (sent) {
    return (
      <AuthBackground>
        <AuthCard>
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-5! ${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-900/[0.02]"}`}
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
            className={`text-sm text-center mt-2! leading-relaxed ${isDark ? "text-slate-400!" : "text-slate-500!"}`}
          >
            We've sent a password reset link to{" "}
            <span
              className={
                isDark
                  ? "text-slate-200 font-medium!"
                  : "text-slate-700 font-medium!"
              }
            >
              {email}
            </span>
            . The link expires in 30 minutes.
          </p>
          <div className="mt-7! space-y-2.5">
            <PrimaryButton onClick={() => navigate("reset")} type="button">
              Continue to reset password
            </PrimaryButton>
            <button
              onClick={() => addToast("info", "Reset link resent")}
              className={`w-full py-2.5 rounded-xl text-sm font-medium border transition-colors ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Resend email
            </button>
          </div>
          <p
            className={`text-center text-sm! mt-6! ${isDark ? "text-slate-500" : "text-slate-400"}`}
          >
            <LinkButton onClick={() => navigate("/login")}>
              ← Back to sign in
            </LinkButton>
          </p>
        </AuthCard>
      </AuthBackground>
    );
  }

  return (
    <AuthBackground>
      <AuthCard>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100" : "text-slate-900"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Reset your password
        </h1>
        <p
          className={`text-sm! text-center mt-1.5! mb-7! ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          Enter your email and we'll send you a link to reset it
        </p>
        <form onSubmit={submit} className="space-y-4">
          <TextField
            icon={Mail}
            label="Email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
          <PrimaryButton type="submit" loading={isLoading}>
            Send reset link <ArrowRight size={15} />
          </PrimaryButton>
        </form>
        <p
          className={`text-center text-sm! mt-7! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          <LinkButton onClick={() => navigate("/login")}>
            ← Back to sign in
          </LinkButton>
        </p>
      </AuthCard>
    </AuthBackground>
  );
}
