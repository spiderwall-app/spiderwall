import useTheme from "@/common/hooks/useTheme";
import type { Domain } from "@/common/interfaces/domain";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import useCreateDomain from "./common/hooks/useCreateDomain";
import PrimaryButton from "@/components/PrimaryButton";
import { validationPatterns, validateHTTPOrigin } from "@/common/utils/validation";

type Props = {};

export default function Create({}: Props) {
  const { isDark } = useTheme();
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
    setError,
  } = useForm<Domain>({ defaultValues: { is_active: true } });

  const { createDomain, isLoading } = useCreateDomain(setError);

  const handleReset = () => {
    reset({
      name: "",
      origin: "",
      is_active: true,
    });
  };
  const submitForm = (data: Domain) => {
    createDomain(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const is_active = watch("is_active", true);

  return (
    <div className="w-full flex justify-center">
      <form
        onSubmit={handleSubmit(submitForm)}
        className="space-y-6 w-full  lg:w-7/10"
      >
        <div className={`rounded-2xl border backdrop-blur-xl p-5 ${cardCls}`}>
          <h2
            className={`text-sm text-start border-b  border-b-rose-200 pb-1.5! mb-8!  font-semibold  ${isDark ? "text-slate-100!" : "text-slate-900!"}`}
          >
            Add a protected domain
          </h2>
          <p className="mb-4 text-sm text-(--muted)">Use the address Spiderwall can reach. For a Docker service, enter its service name and port, such as http://vulnerable-site:4000.</p>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="">
              <TextField
                type="text"
                placeholder="app.example.com"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("name", {
                  required: "Name field is required",
                  pattern: {
                    value: validationPatterns.domain,
                    message: "Please enter a valid domain name.",
                  },
                })}
              />

              {errors.name && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.name?.message}
                </p>
              )}
            </div>

            <div className="">
              <TextField
                type="text"
                placeholder="http://vulnerable-site:4000"
                label={
                  <>
                    Origin URL
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("origin", {
                  required: "Origin field is required",
                  validate: validateHTTPOrigin,
                })}
              />

              {errors.origin && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors?.origin?.message}
                </p>
              )}
            </div>

            <div className="">
              <Toggle
                label="Status"
                description=""
                checked={is_active}
                onChange={async (v) => {
                  if (v === false) {
                    setValue("is_active", false);
                    return;
                  } else {
                    setValue("is_active", true);
                  }
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 mt-5!">
            <PrimaryButton
              type="submit"
              className="w-fit! px-8! cursor-pointer min-w-37.5"
              loading={isLoading}
            >
              <Check size={15} /> Save
            </PrimaryButton>
            <button
              type="button"
              onClick={handleReset}
              className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                isDark
                  ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              Discard
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
