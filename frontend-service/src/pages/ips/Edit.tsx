import { useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Check } from "lucide-react";

import useTheme from "@/common/hooks/useTheme";

import TextField from "@/components/TextField";
import Select from "@/components/Select";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import { useIPAddress } from "./common/useIPAddress";
import { useUpdateIPAddress } from "./common/useUpdateIPAddress";
import type { IPAddress } from "@/common/interfaces/ips";
import { validationPatterns } from "@/common/utils/validation";

export default function Edit() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id = "", domainId = "" } = useParams();

  const { ipAddress, isLoading: loadingData } = useIPAddress(parseInt(id!));

  const {
    register,

    handleSubmit,

    reset,
    setError,
    setValue,

    watch,

    formState: { errors },
  } = useForm<IPAddress>();

  const { updateIPAddress, isLoading } = useUpdateIPAddress(
    parseInt(id!),
    setError,
    parseInt(domainId),
  );

  useEffect(() => {
    if (ipAddress) {
      reset({
        ip_address: ipAddress.ip_address,

        action: ipAddress.action,

        blocked: ipAddress.blocked,
      });
    }
  }, [ipAddress, reset]);

  const action = watch("action", "DENY");

  const blocked = watch("blocked", false);

  const submit = (data: IPAddress) => {
    data.domain = domainId;

    updateIPAddress(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (loadingData) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit(submit)}>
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
border-b
border-b-blue-200
pb-1.5!
mb-8!
font-semibold

${isDark ? "text-slate-100" : "text-slate-900"}

`}
        >
          Edit IP Access Rule
        </h2>

        <div
          className="
grid
sm:grid-cols-2
gap-4
"
        >
          {/* IP Address */}

          <div>
            <TextField
              type="text"
              label={
                <>
                  IP Address
                  <span className="text-red-600">*</span>
                </>
              }
              placeholder="192.168.1.10"
              {...register(
                "ip_address",

                {
                  required: "IP address is required",
                  pattern: {
                    value: validationPatterns.IPV4_PATTERN,
                    message: "Please enter a valid IP adress",
                  },
                },
              )}
            />

            {errors.ip_address && (
              <p
                className="
text-red-600
text-sm
mt-2
"
              >
                {errors.ip_address.message}
              </p>
            )}
          </div>

          {/* Action */}
          <label
            htmlFor=""
            className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
          >
            Action
          </label>

          <Select
            value={action}
            onChange={(v) => setValue("action", v as any)}
            searchable={false}
            options={[
              {
                value: "ALLOW",
                label: "Allow",
              },

              {
                value: "DENY",
                label: "Deny",
              },
            ]}
          />

          {/* Block */}

          <Toggle
            label="Blocked"
            description="Enable or disable blocking"
            checked={blocked}
            onChange={(value) => setValue("blocked", value)}
          />
        </div>

        <div
          className="
flex
gap-2
mt-5
"
        >
          <PrimaryButton type="submit" loading={isLoading} className="px-8!">
            <Check size={15} />
            Update
          </PrimaryButton>

          <button
            type="button"
            onClick={() => navigate("/ip-access")}
            className={`
px-4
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
      </div>
    </form>
  );
}
