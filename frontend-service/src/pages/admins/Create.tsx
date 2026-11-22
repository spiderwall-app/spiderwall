import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";

import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import useCreateAdmin from "./common/useCreateAdmin";
import PasswordField from "@/components/PasswordField";
import { validationPatterns } from "@/common/utils/validation";

export default function Create() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
    setError,
  } = useForm();

  const { createAdmin, isLoading } = useCreateAdmin(setError);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const is_active = watch("is_active", true);

  const pass = watch("password");

  const handleReset = () => {
    reset({
      name: "",
      last_name: "",
      email: "",
      password: "",
      org_name: "",
      is_active: true,
      is_verified: false,
      two_factor_enabled: false,
    });
  };

  const submitForm = (data: any) => {
    createAdmin(data);
  };

  return (
    <div>
      <form onSubmit={handleSubmit(submitForm)}>
        <div
          className={`
rounded-2xl
border
backdrop-blur-xl
p-5

${cardCls}

`}
        >
          <h2
            className={`

text-sm
text-start
border-b
border-b-blue-200
pb-1.5
mb-8

font-semibold

${isDark ? "text-slate-100" : "text-slate-900"}

`}
          >
            Create Administrator
          </h2>

          <div
            className="
grid
sm:grid-cols-2
gap-4
"
          >
            <div>
              <TextField
                type="text"
                placeholder="Enter admin name"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("name", {
                  required: "Name field is required",
                  pattern: {
                    value: validationPatterns.charactersOnly,
                    message: "Please enter charecter",
                  },
                })}
              />

              {errors.name && (
                <p
                  className="
text-red-600
text-start
text-sm
my-2
"
                >
                  {errors.name.message as string}
                </p>
              )}
            </div>

            <div>
              <TextField
                type="text"
                placeholder="Enter last name"
                label={
                  <>
                    Last Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("last_name", {
                  required: "Last name field is required",
                  pattern: {
                    value: validationPatterns.charactersOnly,
                    message: "Please enter charecter",
                  },
                })}
              />

              {errors.last_name && (
                <p
                  className="
text-red-600
text-start
text-sm
my-2
"
                >
                  {errors.last_name.message as string}
                </p>
              )}
            </div>

            <div>
              <TextField
                type="email"
                placeholder="Enter email"
                label={
                  <>
                    Email
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("email", {
                  required: "Email field is required",
                  pattern: {
                    value: validationPatterns.emailOnly,
                    message: "Please enter charecter",
                  },
                })}
              />

              {errors.email && (
                <p
                  className="
text-red-600
text-start
text-sm
my-2
"
                >
                  {errors.email.message as string}
                </p>
              )}
            </div>

            <div>
              <PasswordField
                label={
                  <>
                    Password
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("password", {
                  required: "password field is required.",
                  minLength: {
                    value: 8,
                    message: "The password should be grather than 8 charecter.",
                  },
                })}
                value={pass}
                showStrength={true}
              />

              {errors.password && (
                <p
                  className="
text-red-600
text-start
text-sm
my-2
"
                >
                  {errors.password.message as string}
                </p>
              )}
            </div>

            <div>
              <TextField
                type="text"
                placeholder="Enter organization"
                label="Organization"
                {...register("org_name", {
                  pattern: {
                    value: validationPatterns.charactersOnly,
                    message: "Please enter charecter",
                  },
                })}
              />
            </div>

            <div>
              <Toggle
                label="Account Status"
                description="Enable or disable admin access"
                checked={is_active}
                onChange={(v) => {
                  setValue("is_active", v);
                }}
              />
            </div>
          </div>

          <div
            className="
flex
items-center
gap-2
mt-5
"
          >
            <PrimaryButton
              type="submit"
              loading={isLoading}
              className="
w-fit!
px-8
cursor-pointer
min-w-37.5
"
            >
              <Check size={15} />
              Save
            </PrimaryButton>

            <button
              type="button"
              onClick={handleReset}
              className={`

px-4
py-2.5
rounded-xl
text-sm
font-medium
border
transition-colors
cursor-pointer


${
  isDark
    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
}

`}
            >
              Discard
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
