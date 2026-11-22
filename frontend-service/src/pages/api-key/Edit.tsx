import { useEffect } from "react";
import { Check, KeyRound } from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";

import useTheme from "@/common/hooks/useTheme";

import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import useAPIKey from "./common/useAPIKey";
import useUpdateAPIKey from "./common/useUpdateAPIKey";
import type { APIKey } from "@/common/interfaces/ApiKey";

export default function Edit() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const {
    apiKey,

    isLoading,
  } = useAPIKey(id as string);

  const { register, handleSubmit, setValue, watch, reset, setError } =
    useForm<APIKey>();

  const {
    updateAPIKey,

    isLoading: updateLoading,
  } = useUpdateAPIKey(id as string, setError);

  useEffect(() => {
    if (apiKey) {
      reset({
        name: apiKey.name,

        expires_date: apiKey.expires_date ?? null,

        active: apiKey.active,
      });
    }
  }, [apiKey]);

  const active = watch("active");

  const submit = (data: APIKey) => {
    updateAPIKey(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  return (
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
font-semibold
mb-8
pb-2
border-b

${isDark ? "text-slate-100 border-white/10" : "text-slate-900 border-slate-200"}

`}
      >
        Edit API Key
      </h2>

      <form onSubmit={handleSubmit(submit)}>
        <div
          className="
grid
sm:grid-cols-2
gap-4
"
        >
          <div>
            <TextField
              label="Name"
              type="text"
              placeholder="API Key Name"
              {...register("name")}
            />
          </div>

          <div>
            <TextField
              label="Expiration Date"
              type="date"
              {...register("expires_date")}
            />
          </div>

          <div>
            <Toggle
              label="Status"
              description="Enable or disable this API key"
              checked={active}
              onChange={(value) => {
                setValue("active", value);
              }}
            />
          </div>
        </div>

        <div
          className={`
mt-6
rounded-xl
border
p-4

${isDark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-50"}

`}
        >
          <div
            className="
flex
items-center
gap-2
text-sm
font-medium
mb-2
"
          >
            <KeyRound size={15} />
            API Key
          </div>

          <p
            className="
text-xs
text-slate-500
"
          >
            The API key cannot be modified. If you need a new key, create
            another API key.
          </p>
        </div>

        <div
          className="
flex
gap-2
mt-6
"
        >
          <PrimaryButton
            type="submit"
            loading={updateLoading}
            className="
px-8!
"
          >
            <Check size={15} />
            Save
          </PrimaryButton>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className={`
px-5
py-2.5
rounded-xl
text-sm
border

${
  isDark
    ? "bg-white/5 border-white/10 text-slate-300"
    : "bg-white border-slate-200 text-slate-600"
}

`}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
