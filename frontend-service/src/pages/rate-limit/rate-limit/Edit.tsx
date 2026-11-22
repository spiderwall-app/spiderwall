import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import Select from "@/components/Select";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import useRateLimit from "../common/hooks/rate-limit/useRateLimit";
import useUpdateRateLimit from "../common/hooks/rate-limit/useUpdateRateLimit";
import type { RateLimit } from "@/common/interfaces/rateLimit";

export default function Edit() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id = "", domainId = "" } = useParams();

  /*
   * Rate limit
   */

  const { rateLimit, isLoading: rateLimitLoading } = useRateLimit(id as string);

  /*
   * Domains
   */

  /*
   * Update mutation
   */

  /*
   * Form
   */

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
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

  const { updateRateLimit, isLoading: updateLoading } = useUpdateRateLimit(
    id as string,
    setError,
  );

  /*
   * Populate form
   */

  useEffect(() => {
    if (!rateLimit) {
      return;
    }

    reset({
      domain: domainId,

      route: rateLimit.route ?? "*",

      time: rateLimit.time ?? 1,

      request: rateLimit.request ?? 100,

      time_unit: rateLimit.time_unit ?? "MINUTE",

      enabled: Boolean(rateLimit.enabled),
    });
  }, [rateLimit, reset]);

  /*
   * Watched values
   */

  const domain = watch("domain");

  const enabled = watch("enabled", true);

  const timeUnit = watch("time_unit", "MINUTE");

  /*
   * Submit
   */

  const submitForm = (data: RateLimit) => {
    updateRateLimit({
      ...data,
      domain: domainId,
    });
  };

  /*
   * Reset
   */

  const handleReset = () => {
    if (!rateLimit) {
      return;
    }

    reset({
      domain: rateLimit.domain?.id ?? rateLimit.domain ?? "",

      route: rateLimit.route ?? "*",

      time: rateLimit.time ?? 1,

      request: rateLimit.request ?? 100,

      time_unit: rateLimit.time_unit ?? "MINUTE",

      enabled: Boolean(rateLimit.enabled),
    });
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  /*
   * Loading
   */

  if (rateLimitLoading) {
    return null;
  }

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
          {/* Header */}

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
            Edit Rate Limit
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Domain */}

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

            {/* Request */}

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
                })}
              />

              {errors.request && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.request.message}
                </p>
              )}
            </div>

            {/* Enabled */}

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
            The calculated seconds value is managed automatically by the server
            based on the selected time and time unit.
          </div>

          {/* Buttons */}

          <div className="flex items-center gap-2 mt-5!">
            <PrimaryButton
              type="submit"
              loading={updateLoading}
              disabled={!domain}
              className="w-fit! px-8! cursor-pointer min-w-37.5"
            >
              <Check size={15} />
              Update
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
              Reset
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
