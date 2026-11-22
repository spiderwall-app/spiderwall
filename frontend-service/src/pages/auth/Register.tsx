import AuthBackground from "@/components/AuthBackground";
import AuthCard from "@/components/AuthCard";
import Checkbox from "@/components/Checkbox";
import LinkButton from "@/components/LinkButton";
import PasswordField from "@/components/PasswordField";
import PrimaryButton from "@/components/PrimaryButton";
import TextField from "@/components/TextField";
import useTheme from "@/common/hooks/useTheme";
import useToast from "@/common/hooks/useToast";
import { ArrowRight, Mail, User, Building, Briefcase } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm, type SubmitHandler } from "react-hook-form";
import type { RegisterFormData } from "@/common/interfaces/register";
import useRegister from "./common/hook/useRegister";

export default function RegisterPage() {
  const { isDark } = useTheme();
  const { addToast } = useToast();
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const { registerUser, isLoading } = useRegister();
  const {
    register,
    formState: { errors },
    handleSubmit,
    watch,
    setValue,
    setError,
  } = useForm<RegisterFormData>();

  const submit: SubmitHandler<RegisterFormData> = (data) => {
    if (step === 0) {
      setStep(1);
      return;
    }

    registerUser(data, {
      onSuccess: () => {
        addToast(
          "success",
          "Account created",
          "Let's secure it with two-factor authentication.",
        );
        navigate("/twofa-enable");
      },
      onError: (error: any) => {
        try {
          const payload = error?.response?.data ?? error?.data ?? error;

          const err =
            typeof payload === "string" ? JSON.parse(payload) : payload;

          const message =
            err?.message ||
            err?.error ||
            error?.message ||
            "Failed to register";

          addToast("error", message, "Please check the form for errors.");

          const validationErrors = err?.validationErrors || err?.errors || null;
          if (validationErrors) {
            Object.entries(validationErrors).forEach(([field, msg]) => {
              setError(field as keyof RegisterFormData, {
                type: "manual",
                message:
                  (msg as any)?.message || (msg as string) || "Invalid value",
              });
            });
          }
          setStep(0);
        } catch (e: any) {
          addToast(
            "error",
            "Failed to register",
            "Please check the form for errors.",
          );
          setStep(0);
        }
      },
    });
  };
  const onInvalidSubmit = (errors: any) => {
    if (step === 1 && !watch("agree")) {
      setError("agree", {
        type: "manual",
        message: "You must agree to continue",
      });
    }
    // setStep(0);
  };
  const agree = watch("agree", false);

  return (
    <AuthBackground>
      <AuthCard>
        <h1
          className={`text-xl! font-semibold text-center ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          style={{ fontFamily: "var(--font-display)" }}
        >
          Create your account
        </h1>
        <p
          className={`text-sm text-center mt-1.5 mb-7 ${isDark ? "text-slate-400" : "text-slate-500"}`}
        >
          Start your workspace in under a minute
        </p>

        <form onSubmit={handleSubmit(submit, onInvalidSubmit)}>
          {step === 0 && (
            <>
              <div className="my-4!">
                <TextField
                  icon={User}
                  label="Full name"
                  {...register("name", { required: true })}
                  placeholder="Jordan "
                />
                {errors.name && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.name.message || "Name is required"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <TextField
                  icon={User}
                  label="Last Name"
                  {...register("last_name", { required: true })}
                  placeholder="Blake"
                />
                {errors.last_name && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.last_name.message || "Last name is required"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <TextField
                  icon={Mail}
                  label="Email address"
                  type="email"
                  {...register("email", {
                    required: true,
                    pattern: {
                      value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                      message: "Enter a valid email address",
                    },
                  })}
                  placeholder="you@company.com"
                />
                {errors.email && (
                  <p className="text-xs text-start text-red-500 mb-1!">
                    {errors.email.message || "Email is required"}
                  </p>
                )}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="my-4!">
                <PasswordField
                  label="Password"
                  {...register("password", { required: true })}
                />
                {errors.password && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.password.message || "Password is required"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <PasswordField
                  label="Confirm password"
                  {...register("confirm_password", {
                    required: true,
                    validate: (value) =>
                      value === watch("password") || "Passwords do not match",
                  })}
                />
                {errors.confirm_password && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.confirm_password.message ||
                      "Passwords do not match"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <TextField
                  icon={Building}
                  label="Company"
                  type="text"
                  {...register("org_name", { required: true })}
                  placeholder="Company Name"
                />
                {errors.org_name && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.org_name.message || "Company is required"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <TextField
                  icon={Briefcase}
                  label="Job title"
                  type="text"
                  {...register("jobs", { required: true })}
                  placeholder="e.g. Product Manager"
                />
                {errors.jobs && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.jobs.message || "Job title is required"}
                  </p>
                )}
              </div>

              <div className="my-4!">
                <Checkbox
                  checked={agree}
                  onChange={() => setValue("agree", !agree)}
                  className="mt-4!"
                >
                  I agree to the Terms of Service and Privacy Policy
                </Checkbox>
                {errors.agree && (
                  <p className="text-xs text-start text-red-500 mt-1!">
                    {errors.agree.message || "You must agree to continue"}
                  </p>
                )}
              </div>
            </>
          )}

          <PrimaryButton
            type={"button"}
            onClick={() => {
              if (step === 0) {
                handleSubmit(() => {
                  setStep(1);
                }, onInvalidSubmit)();
              }
              if (step === 1) {
                handleSubmit(submit, onInvalidSubmit)();
              }
            }}
            loading={isLoading}
          >
            {step === 0 ? "Next" : "Create Account"} <ArrowRight size={15} />
          </PrimaryButton>
        </form>

        <p
          className={`text-center text-sm mt-7! ${isDark ? "text-slate-500" : "text-slate-400"}`}
        >
          Already have an account?{" "}
          <LinkButton onClick={() => navigate("/login")}>Sign in</LinkButton>
        </p>
      </AuthCard>
    </AuthBackground>
  );
}
