import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import Select from "@/components/Select";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import useCreateRateLimit from "../common/hooks/rate-limit/useCreateRateLimit";
import type { RateLimit } from "@/common/interfaces/rateLimit";
import { validationPatterns } from "@/common/utils/validation";

export default function Create() {
  const { isDark } = useTheme();

  const navigate = useNavigate();
  const { domainId } = useParams();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<RateLimit>({
    defaultValues: {
      domain: domainId,
      route: "*",
      time: 1,
      request: 100,
      time_unit: "MINUTE",
      enabled: true,
    },
  });
  const { createRateLimit, isLoading } = useCreateRateLimit(setError);
  const enabled = watch("enabled", true);

  const timeUnit = watch("time_unit");

  const handleReset = () => {
    reset({
      domain: domainId,
      route: "*",
      time: 1,
      request: 100,
      time_unit: "MINUTE",
      enabled: true,
    });
  };

  const submitForm = (data: RateLimit) => {
    createRateLimit(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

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
              pb-1.5!
              mb-8!
              font-semibold
              ${isDark ? "text-slate-100!" : "text-slate-900!"}
            `}
          >
            Add Rate Limit
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Route */}
            <div>
              <TextField
                type="text"
                placeholder="Example: /api/login"
                label={
                  <>
                    Route
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("route", {
                  required: "Route is required",
                })}
              />

              {errors.route && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.route.message}
                </p>
              )}
            </div>

            {/* Time */}
            <div>
              <TextField
                type="number"
                placeholder="Example: 1"
                label={
                  <>
                    Time
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("time", {
                  required: "Time is required",
                  valueAsNumber: true,
                  min: {
                    value: 1,
                    message: "Time must be at least 1",
                  },
                })}
              />

              {errors.time && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.time.message}
                </p>
              )}
            </div>

            {/* Time Unit */}
            <div>
              <label
                className={`text-xs text-start! font-medium mb-1.5 block ${isDark ? "text-slate-400!" : "text-slate-500!"}`}
              >
                Time Unit
              </label>
              <Select
                value={timeUnit}
                onChange={(value) => {
                  setValue("time_unit", value);
                }}
                searchable={false}
                options={[
                  {
                    value: "SECOND",
                    label: "Second",
                  },
                  {
                    value: "MINUTE",
                    label: "Minute",
                  },
                  {
                    value: "HOUR",
                    label: "Hour",
                  },
                  {
                    value: "DAY",
                    label: "Day",
                  },
                ]}
              />
            </div>

            {/* Request Limit */}
            <div>
              <TextField
                type="number"
                placeholder="Example: 100"
                label={
                  <>
                    Request Limit
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("request", {
                  required: "Request limit is required",
                  valueAsNumber: true,

                  min: {
                    value: 1,
                    message: "Request limit must be at least 1",
                  },
                  pattern: {
                    value: validationPatterns.numericOnly,
                    message: "Please provide a number",
                  },
                })}
              />

              {errors.request && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.request.message}
                </p>
              )}
            </div>

            {/* Status */}
            <div>
              <Toggle
                label="Status"
                description="Enable this rate limit"
                checked={enabled}
                onChange={(value) => {
                  setValue("enabled", value);
                }}
              />
            </div>
          </div>

          {/* Information */}
          <div
            className={`
              mt-5
              rounded-xl
              border
              p-3
              text-xs
              ${
                isDark
                  ? "border-white/10 bg-white/[0.03] text-slate-400"
                  : "border-slate-200 bg-slate-900/[0.02] text-slate-500"
              }
            `}
          >
            Example: setting <strong>100 requests</strong> per{" "}
            <strong>1 minute</strong> allows a client to make up to 100 requests
            within a 60-second window.
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2 mt-5!">
            <PrimaryButton
              type="submit"
              loading={isLoading}
              // disabled={!domain || domainsLoading}
              className="w-fit! px-8! cursor-pointer min-w-37.5"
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

            <button
              type="button"
              onClick={() => navigate(-1)}
              className={`
                px-4
                py-2.5
                rounded-xl
                text-sm
                font-medium
                transition-colors
                cursor-pointer
                ${
                  isDark
                    ? "text-slate-400 hover:text-slate-200"
                    : "text-slate-500 hover:text-slate-700"
                }
              `}
            >
              Cancel
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
