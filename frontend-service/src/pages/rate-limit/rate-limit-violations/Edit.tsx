import useTheme from "@/common/hooks/useTheme";
import type { Domain } from "@/common/interfaces/domain";

import TextField from "@/components/TextField";
import Select from "@/components/Select";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import useDomains from "@/pages/domain/common/hooks/useDomains";

import useRateLimitViolation from "../common/hooks/rate-limit-violations/useRateLimitViolation";
import useUpdateRateLimitViolation from "../common/hooks/rate-limit-violations/useUpdateRateLimitViolation";
import type { RateLimitViolation } from "@/common/interfaces/rate-limit-violation";

export default function Edit() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  /*
   * Violation
   */

  const { violation, isLoading: violationLoading } = useRateLimitViolation(
    id as string,
  );

  /*
   * Domains
   */

  const { domains: rawDomains, isLoading: domainsLoading } = useDomains();

  const domains = rawDomains as Domain[] | undefined;

  /*
   * Update
   */

  /*
   * Form
   */

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    watch,
    formState: { errors },
  } = useForm<RateLimitViolation>({
    defaultValues: {
      domain: "",
      ip_address: "",
      route: "*",
      request_count: 0,
    },
  });

  const { updateViolations, isLoading: updateLoading } =
    useUpdateRateLimitViolation(id as string, setError);

  /*
   * Populate form
   */

  useEffect(() => {
    if (!violation) {
      return;
    }

    reset({
      //   domain: violation.domain?.id ?? violation.domain ?? "",

      ip_address: violation.ip_address ?? "",

      route: violation.route ?? "*",

      request_count: violation.request_count ?? 0,
    });
  }, [violation, reset]);

  /*
   * Watched domain
   */

  const domain = watch("domain");

  /*
   * Submit
   */

  const submitForm = (data: RateLimitViolation) => {
    updateViolations(data);
  };

  /*
   * Reset
   */

  const handleReset = () => {
    if (!violation) {
      return;
    }

    reset({
      //   domain: violation.domain?.id ?? violation.domain ?? "",

      ip_address: violation.ip_address ?? "",

      route: violation.route ?? "*",

      request_count: violation.request_count ?? 0,
    });
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (violationLoading || domainsLoading) {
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
            Edit Rate Limit Violation
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Domain */}

            {/* IP Address */}

            <div>
              <TextField
                type="text"
                placeholder="Example: 192.168.1.10"
                label="IP Address"
                {...register("ip_address", {
                  pattern: {
                    value: /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|$)){4}$/,
                    message: "Enter a valid IPv4 address",
                  },
                })}
              />

              {errors.ip_address && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.ip_address.message}
                </p>
              )}
            </div>

            {/* Route */}

            <div>
              <TextField
                type="text"
                placeholder="Example: /api/login"
                label="Route"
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

            {/* Request Count */}

            <div>
              <TextField
                type="number"
                placeholder="Example: 150"
                label={
                  <>
                    Request Count
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("request_count", {
                  required: "Request count is required",

                  valueAsNumber: true,

                  min: {
                    value: 0,
                    message: "Request count cannot be negative",
                  },
                })}
              />

              {errors.request_count && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.request_count.message}
                </p>
              )}
            </div>
          </div>

          {/* Timestamp */}

          {violation?.created_at && (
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
              Created at:{" "}
              <span className="font-medium">
                {new Date(violation.created_at).toLocaleString()}
              </span>
            </div>
          )}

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
