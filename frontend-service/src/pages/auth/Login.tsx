import AuthBackground from "@/components/AuthBackground";
import AuthCard from "@/components/AuthCard";
import Checkbox from "@/components/Checkbox";
import LinkButton from "@/components/LinkButton";
import PasswordField from "@/components/PasswordField";
import PrimaryButton from "@/components/PrimaryButton";
import TextField from "@/components/TextField";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, Mail } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLogin } from "./common/hook/useLogin";
import { useForm, type SubmitHandler } from "react-hook-form";
import type { LoginForm } from "@/common/interfaces/auth";
import { useAuthenticated } from "@/common/hooks/useAuthenticated";

export default function LoginPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [remember, setRemember] = useState(true);
  const navigate = useNavigate();
  const { login, isLoading } = useLogin();

  const { authenticated, user } = useAuthenticated();

  const {
    handleSubmit,
    register,
    setError,
    formState: { errors },
    watch,
  } = useForm<LoginForm>();
  const onSubmit: SubmitHandler<LoginForm> = (data) => {
    if (!data?.email || !data?.password) {
      addToast(
        "error",
        "Missing information",
        "Enter your email and password to continue.",
      );
      return;
    }

    login({
      data,
      setError,
    });
  };

  const pasw = watch("password");

  if (authenticated) {
    if (user.role === "ADMIN") {
      return navigate("/admin-dashboard");
    }
    navigate("/");
  }
  return (
    <AuthBackground>
      <AuthCard>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Welcome back
        </h1>
        <p
          className={`text-sm text-center mt-1.5 mb-7 ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          Sign in to your WAF account
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <TextField
            icon={Mail}
            label="Email address"
            type="email"
            placeholder="you@company.com"
            {...register("email", { required: "The email field is required" })}
          />
          {errors.email && (
            <p className="text-red-600 text-start text-sm! mb-2!">
              {errors?.email?.message}
            </p>
          )}
          <PasswordField
            {...register("password", {
              required: "The password field is required",
              min: 8,
            })}
            value={pasw}
          />
          {errors.password && (
            <p className="text-red-600 text-start text-sm! mb-2!">
              {errors?.password?.message}
            </p>
          )}

          <div className="flex items-center justify-between">
            <Checkbox checked={remember} onChange={setRemember}>
              Remember me
            </Checkbox>
            <LinkButton
              type="button"
              onClick={() => navigate("/forgot-password")}
              className="text-xs cursor-pointer"
            >
              Forgot password?
            </LinkButton>
          </div>

          <PrimaryButton
            type="submit"
            loading={isLoading}
            className="cursor-pointer"
          >
            Sign in <ArrowRight size={15} />
          </PrimaryButton>
        </form>

        <p
          className={`text-center text-sm mt-7! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          Don't have an account?{" "}
          <LinkButton
            onClick={() => navigate("/register")}
            className="cursor-pointer"
          >
            Sign up
          </LinkButton>
        </p>
      </AuthCard>
    </AuthBackground>
  );
}
