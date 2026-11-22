import AuthCard from "@/components/AuthCard";
import LinkButton from "@/components/LinkButton";
import PasswordField from "@/components/PasswordField";
import PrimaryButton from "@/components/PrimaryButton";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useEffect, useState, type SubmitEventHandler } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthBackground from "@/components/AuthBackground";
import useResetPassword from "./common/hook/useResetPassword";

export default function ResetPasswordPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const navigate = useNavigate();
  const { resetPassword, isLoading } = useResetPassword();
  const [params] = useSearchParams();
  const [errors, setErrors] = useState<any>({
    password: "",
    confirm_password: "",
  });
  const token = params.get("token");

  const submit: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    if (!password || password !== confirm || password.length < 8) {
      addToast(
        "error",
        "Passwords don't match",
        "Please make sure both fields are identical and the password is at least 8 characters long.",
      );
      return;
    }

    const data = {
      password,
      confirm_password: confirm,
      token: token as string,
    };

    resetPassword(data, {
      onSuccess: (message) => {
        setDone(true);
        addToast("success", "Password reset successful", message);
      },
      onError: (error: any) => {
        const message =
          JSON.parse(error?.message)?.message ||
          "There was a problem resetting your password. Please try again.";
        const validationErrors = JSON.parse(error?.message)?.validationErrors;
        addToast("error", "Failed to reset password", message);

        if (validationErrors) {
          setErrors(validationErrors);
        }
      },
    });
  };

  useEffect(() => {
    if (!token) {
      addToast(
        "error",
        "Invalid token",
        "The password reset link is invalid or has expired.",
      );
      navigate("/forgot-password");
    }
  }, [token, addToast, navigate]);

  if (done) {
    return (
      <AuthBackground>
        <AuthCard>
          <div
            className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto mb-5 ${isDark ? "border-emerald-500/20 bg-emerald-500/10" : "border-emerald-200 bg-emerald-50"}`}
          >
            <CheckCircle2 size={22} className="text-emerald-500" />
          </div>
          <h1
            className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
            style={{ fontFamily: "var(--font-display)" }}
          >
            Password updated
          </h1>
          <p
            className={`text-sm text-center mt-2 ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Your password has been reset successfully. You can now sign in with
            your new password.
          </p>
          <div className="mt-7">
            <PrimaryButton type="button" onClick={() => navigate("/login")}>
              Continue to sign in <ArrowRight size={15} />
            </PrimaryButton>
          </div>
        </AuthCard>
      </AuthBackground>
    );
  }

  return (
    <AuthBackground>
      <AuthCard>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Set a new password
        </h1>
        <p
          className={`text-sm text-center mt-1.5! mb-7 ${isDark ? "text-slate-400!" : "text-slate-500!"}`}
        >
          Choose a strong password you haven't used before
        </p>
        <form onSubmit={submit} className="space-y-4!">
          <PasswordField
            label="New password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            showStrength
          />
          {errors.password && (
            <p className="text-sm text-red-500 mt-1">{errors.password}</p>
          )}
          <PasswordField
            label="Confirm new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />

          {errors.confirm_password && (
            <p className="text-sm text-red-500 mt-1">
              {errors.confirm_password}
            </p>
          )}
          <PrimaryButton type="submit" loading={isLoading}>
            Reset password <ArrowRight size={15} />
          </PrimaryButton>
        </form>
        <p
          className={`text-center text-sm mt-7! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          <LinkButton onClick={() => navigate("/login")}>
            ← Back to sign in
          </LinkButton>
        </p>
      </AuthCard>
    </AuthBackground>
  );
}
