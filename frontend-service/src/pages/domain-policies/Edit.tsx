import { useEffect, useState } from "react";
import { useMutation } from "react-query";
import { isAxiosError } from "axios";
import ConfirmDialog from "@/components/ConfirmDialog";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";
import { useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Check } from "lucide-react";

import useTheme from "@/common/hooks/useTheme";

import Toggle from "@/components/Toggle";
import TextField from "@/components/TextField";
import PrimaryButton from "@/components/PrimaryButton";

import useDomainPolicy from "./common/useDomainPolicy";
import useUpdatePolicy from "./common/useUpdatePolicy";
import type { DomainPolicy } from "@/common/interfaces/Policy";

function commaSeparated(value: string | string[]) {
  return typeof value === "string"
    ? value.split(",").map((item) => item.trim().toUpperCase()).filter(Boolean)
    : value;
}

export default function Edit() {
  const { isDark } = useTheme();

  const { domainId } = useParams<{ domainId: string }>();

  const [confirmCacheReset, setConfirmCacheReset] = useState(false);
  const resetCache = useMutation(async () => {
    const response = await request(
      "POST", endpoint(`api/v1/domain-policies/${domainId}/reset-cache`), {},
      { withCredentials: true },
    );
    return response.data.data.removed as number;
  });

  const { policy, isLoading: policyLoading } = useDomainPolicy(
    domainId as string,
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<DomainPolicy>({
    defaultValues: {
      sql_protection: true,
      xss_protection: true,
      ai_protection: true,

      rate_limit_enabled: true,
      request_per_minute: 100,
      challange_threshold: 50,
      block_threshold: 75,
      allowed_methods: ["GET", "POST", "PUT", "DELETE"],
      max_body_size: 10 * 1024 * 1024,
      max_url_length: 2048,

      csrf_protection: true,
      file_upload_protection: true,
      bad_bot_protection: true,
      under_attack_mode: false,

      geo_blocking: false,

      country_whitelist: [],
      country_blacklist: [],
    },
  });

  const { updatePolicy, isLoading } = useUpdatePolicy(
    domainId as string,
    setError,
  );

  useEffect(() => {
    if (!policy) return;

    reset({
      sql_protection: policy.sql_protection,
      xss_protection: policy.xss_protection,
      ai_protection: policy.ai_protection,

      rate_limit_enabled: policy.rate_limit_enabled,
      request_per_minute: policy.request_per_minute,

      challange_threshold: policy.challange_threshold,
      block_threshold: policy.block_threshold,
      allowed_methods: policy.allowed_methods ?? [],
      max_body_size: policy.max_body_size,
      max_url_length: policy.max_url_length,

      csrf_protection: policy.csrf_protection,
      file_upload_protection: policy.file_upload_protection,
      bad_bot_protection: policy.bad_bot_protection,
      under_attack_mode: policy.under_attack_mode ?? false,

      geo_blocking: policy.geo_blocking,

      country_whitelist: policy.country_whitelist ?? [],
      country_blacklist: policy.country_blacklist ?? [],
    });
  }, [policy, reset]);

  const submit = (data: DomainPolicy) => {
    updatePolicy(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (policyLoading) {
    return null;
  }

  return (
    <>
    <form onSubmit={handleSubmit(submit)}>
      <div
        className={`
          rounded-2xl
          border
          backdrop-blur-xl
          p-5
          space-y-8
          ${cardCls}
        `}
      >
        {/* Header */}

        <div>
          <h2
            className={`
              text-sm
              font-semibold
              border-b
              pb-2
              ${
                isDark
                  ? "text-slate-100 border-b-white/10"
                  : "text-slate-900 border-b-blue-200"
              }
            `}
          >
            Domain Security Policy
          </h2>

          <p
            className={`
              text-xs mt-2
              ${isDark ? "text-slate-400" : "text-slate-500"}
            `}
          >
            Configure security protection and request policies for this domain.
          </p>
        </div>

        {/* Attack Protection */}

        <section>
          <h3 className="text-sm font-semibold mb-4">Attack Protection</h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <Toggle
              label="SQL Protection"
              description="Detect SQL injection attacks"
              checked={watch("sql_protection")}
              onChange={(value) =>
                setValue("sql_protection", value, {
                  shouldDirty: true,
                })
              }
            />

            <Toggle
              label="XSS Protection"
              description="Detect cross-site scripting"
              checked={watch("xss_protection")}
              onChange={(value) =>
                setValue("xss_protection", value, {
                  shouldDirty: true,
                })
              }
            />

            <Toggle
              label="AI Protection"
              description="Enable AI threat detection"
              checked={watch("ai_protection")}
              onChange={(value) =>
                setValue("ai_protection", value, {
                  shouldDirty: true,
                })
              }
            />

            <Toggle
              label="CSRF Protection"
              description="Protect unsafe requests"
              checked={watch("csrf_protection")}
              onChange={(value) =>
                setValue("csrf_protection", value, {
                  shouldDirty: true,
                })
              }
            />

            <Toggle
              label="File Upload Protection"
              description="Scan uploaded files"
              checked={watch("file_upload_protection")}
              onChange={(value) =>
                setValue("file_upload_protection", value, {
                  shouldDirty: true,
                })
              }
            />

            <Toggle
              label="Bad Bot Protection"
              description="Block malicious bots"
              checked={watch("bad_bot_protection")}
              onChange={(value) =>
                setValue("bad_bot_protection", value, {
                  shouldDirty: true,
                })
              }
            />
          </div>
        </section>

        <section className={`rounded-2xl border p-4 ${watch("under_attack_mode") ? "border-red-500/40 bg-red-500/10" : "border-(--line)"}`}>
          <Toggle
            label="Under Attack Mode"
            description="Run an automatic browser check for visitors without a valid pass, even when their risk score is low. Use temporarily during unusual traffic."
            checked={watch("under_attack_mode")}
            onChange={(value) => setValue("under_attack_mode", value, { shouldDirty: true })}
          />
        </section>

        {/* Rate Limit */}

        <section>
          <h3 className="text-sm font-semibold mb-4">Rate Limit</h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <Toggle
              label="Enable Rate Limit"
              description="Limit requests per minute"
              checked={watch("rate_limit_enabled")}
              onChange={(value) =>
                setValue("rate_limit_enabled", value, {
                  shouldDirty: true,
                })
              }
            />

            <TextField
              type="number"
              label="Requests Per Minute"
              {...register("request_per_minute", {
                valueAsNumber: true,
                min: {
                  value: 1,
                  message: "Must be at least 1",
                },
              })}
            />

            {errors.request_per_minute && (
              <p className="text-red-600 my-2!">
                {" "}
                errors.request_per_minute?.message
              </p>
            )}
          </div>
        </section>

        {/* Detection Threshold */}

        <section>
          <h3 className="text-sm font-semibold mb-4">Detection Threshold</h3>

          <div className="grid sm:grid-cols-2 gap-4">
            <TextField
              type="number"
              label="Challenge Threshold"
              {...register("challange_threshold", {
                valueAsNumber: true,
                min: 0,
                max: 100,
              })}
            />
            <TextField
              type="number"
              label="Block Threshold"
              {...register("block_threshold", {
                valueAsNumber: true,
                min: {
                  value: 0,
                  message: "Minimum value is 0",
                },
                max: {
                  value: 100,
                  message: "Maximum value is 100",
                },
              })}
            />

            {errors.block_threshold && (
              <p className="text-red-600 my-2!">
                {" "}
                errors.block_threshold?.message
              </p>
            )}
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold mb-4">Request Limits</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextField
              label="Allowed HTTP Methods"
              placeholder="GET, POST, PUT, DELETE, OPTIONS"
              {...register("allowed_methods", { setValueAs: commaSeparated })}
            />
            <TextField
              type="number"
              label="Maximum Body Size (bytes)"
              {...register("max_body_size", {
                valueAsNumber: true,
                min: 0,
                max: 16 * 1024 * 1024,
              })}
            />
            <TextField
              type="number"
              label="Maximum URL Length (bytes)"
              {...register("max_url_length", {
                valueAsNumber: true,
                min: 1,
                max: 65536,
              })}
            />
          </div>
        </section>

        {/* Geo Protection */}

        <section>
          <h3 className="text-sm font-semibold mb-4">Geo Protection</h3>
          <a href="https://db-ip.com" className="mb-3 inline-block text-xs underline">IP Geolocation by DB-IP</a>

          <Toggle
            label="Geo Blocking"
            description="Allow or block countries"
            checked={watch("geo_blocking")}
            onChange={(value) =>
              setValue("geo_blocking", value, {
                shouldDirty: true,
              })
            }
          />
        </section>

        {/* Country Configuration */}

        {watch("geo_blocking") && (
          <section>
            <h3 className="text-sm font-semibold mb-4">
              Country Configuration
            </h3>

            <div className="grid sm:grid-cols-2 gap-4">
              <TextField
                label="Country Whitelist"
                placeholder="US, CA, DE"
                {...register("country_whitelist", { setValueAs: commaSeparated })}
              />

              <TextField
                label="Country Blacklist"
                placeholder="CN, RU, KP"
                {...register("country_blacklist", { setValueAs: commaSeparated })}
              />
            </div>
          </section>
        )}

        {/* Actions */}

        <div className="flex justify-end pt-4 border-t border-slate-200/10">
          <PrimaryButton type="submit" loading={isLoading} className="px-8!">
            <Check size={15} />
            Save Policy
          </PrimaryButton>
        </div>
      </div>
    </form>
    <section className="dashboard-surface p-5 space-y-3">
      <h2 className="text-base font-semibold">Domain cache</h2>
      <p className="text-sm text-(--muted)">Clear active challenges, browser passes, request counters, and temporary IP blocks for this domain.</p>
      <button type="button" className="secondary-action" disabled={!domainId || resetCache.isLoading}
        onClick={() => { resetCache.reset(); setConfirmCacheReset(true); }}>
        {resetCache.isLoading ? "Clearing…" : "Clear domain cache"}
      </button>
      {resetCache.isSuccess && <p role="status" className="text-sm">
        Cleared {resetCache.data} Redis {resetCache.data === 1 ? "entry" : "entries"}.
      </p>}
      {resetCache.isError && <p role="alert" className="dashboard-error">
        {isAxiosError(resetCache.error) && typeof resetCache.error.response?.data?.message === "string"
          ? resetCache.error.response.data.message : "Could not clear the domain cache. Try again."}
      </p>}
    </section>
    <ConfirmDialog
      open={confirmCacheReset}
      onClose={() => setConfirmCacheReset(false)}
      onConfirm={() => resetCache.mutate()}
      title="Clear this domain’s cache?"
      message="Visitors may need to verify again. Temporary blocks and rate counters will reset."
      confirmLabel="Clear cache"
    />
    </>
  );
}
