import useTheme from "@/common/hooks/useTheme";

import TextField from "@/components/TextField";
import Select from "@/components/Select";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";
import { useForm } from "react-hook-form";

import { useCreateIPAddress } from "./common/useCreateIPAddress";
import type { CreateIPAddressPayload } from "@/common/interfaces/IPAdress";
import { useParams } from "react-router-dom";
import { validationPatterns } from "@/common/utils/validation";

export default function Create() {
  const { isDark } = useTheme();
  const { domainId = "" } = useParams();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<CreateIPAddressPayload>({
    defaultValues: {
      action: "DENY",
      blocked: false,
    },
  });

  const { createIPAddress, isLoading } = useCreateIPAddress(
    parseInt(domainId),
    setError,
  );

  const action = watch("action", "DENY");

  const blocked = watch("blocked", false);

  const submit = (data: CreateIPAddressPayload) => {
    data.domain = domainId;
    createIPAddress(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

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
          Add IP Access Rule
        </h2>

        <div className="grid sm:grid-cols-2 gap-4">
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
              {...register("ip_address", {
                required: "IP address required",
                pattern: {
                  value: validationPatterns.IPV4_PATTERN,
                  message: "Please enter a valid IP adress",
                },
              })}
            />

            {errors.ip_address && (
              <p className="text-red-600 text-sm">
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
            onChange={(v) => setValue("action", v)}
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

          {/* Blocked */}

          <Toggle
            label="Blocked"
            description="Enable or disable blocking"
            checked={blocked}
            onChange={(v) => setValue("blocked", v)}
          />
        </div>

        <div className="flex gap-2 mt-5">
          <PrimaryButton type="submit" loading={isLoading} className="px-8!">
            <Check size={15} />
            Save
          </PrimaryButton>
        </div>
      </div>
    </form>
  );
}
