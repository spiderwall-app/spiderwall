import { useState } from "react";
import { Check, Copy, KeyRound } from "lucide-react";

import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";

import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import useCreateAPIKey from "./common/useCreateAPIKey";

import type { APIKey } from "@/common/interfaces/ApiKey";
import toast from "react-hot-toast";
import { validationPatterns } from "@/common/utils/validation";

export default function Create() {
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
    setError,
  } = useForm<APIKey>({
    defaultValues: {
      name: "",
      expires_date: null,
      active: true,
    },
  });

  const { createApiKey, isLoading } = useCreateAPIKey(setError);

  /**
   * The real API key is kept only temporarily.
   *
   * It is NOT automatically copied to the clipboard.
   */
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);

  const active = watch("active");

  /**
   * Create API key
   */
  const submit = (data: APIKey) => {
    createApiKey(data, {
      onSuccess: (data: APIKey) => {
        /**
         * Backend response:
         *
         * {
         *   success: true,
         *   data: {
         *      id: 1,
         *      name: "...",
         *      key: "REAL_API_KEY"
         *   }
         * }
         */

        setCreatedKey(data.key);

        setCopied(false);

        /**
         * Clear the form after successful creation.
         */
        toast.success(data.message);
        reset({
          name: "",
          expires_date: null,
          active: true,
        });
      },
    });
  };

  /**
   * Copy the API key ONLY when the user
   * explicitly clicks the Copy button.
   */
  const copyKey = async () => {
    if (!createdKey) return;

    try {
      await navigator.clipboard.writeText(createdKey);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy API key:", error);
    }
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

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
      {/* -------------------------------------------------- */}
      {/* Header */}
      {/* -------------------------------------------------- */}

      <h2
        className={`
          text-sm!
          text-start
          font-semibold
          mb-8
          border-b
          pb-2

          ${
            isDark
              ? "text-slate-100 border-white/10"
              : "text-slate-900 border-slate-200"
          }
        `}
      >
        Create API Key
      </h2>

      {/* -------------------------------------------------- */}
      {/* Generated API Key */}
      {/* -------------------------------------------------- */}

      {createdKey && (
        <div
          className={`
            mb-6
            rounded-xl
            border
            p-4

            ${
              isDark
                ? "border-green-500/20 bg-green-500/5"
                : "border-green-300 bg-green-50"
            }
          `}
        >
          {/* Header */}
          <div className="flex items-center gap-2 mb-3">
            <div
              className={`
                flex
                items-center
                justify-center
                w-8
                h-8
                rounded-lg

                ${
                  isDark
                    ? "bg-green-500/10 text-green-400"
                    : "bg-green-100 text-green-600"
                }
              `}
            >
              <KeyRound size={16} />
            </div>

            <div>
              <p
                className={`
                  text-sm
                  font-semibold

                  ${isDark ? "text-green-300" : "text-green-800"}
                `}
              >
                API Key Created
              </p>

              <p
                className={`
                  text-xs
                  mt-0.5

                  ${isDark ? "text-slate-400" : "text-green-700"}
                `}
              >
                Copy this key now. You will not be able to see it again.
              </p>
            </div>
          </div>

          {/* Key + Copy */}
          <div
            className={`
              flex
              items-center
              gap-2
              rounded-lg
              border
              p-2

              ${
                isDark
                  ? "border-white/10 bg-black/20"
                  : "border-green-200 bg-white"
              }
            `}
          >
            <code
              className={`
                flex-1
                min-w-0
                px-2
                text-xs
                font-mono
                break-all

                ${isDark ? "text-slate-200" : "text-slate-700"}
              `}
            >
              {createdKey}
            </code>

            <button
              type="button"
              onClick={copyKey}
              className={`
                shrink-0
                flex
                items-center
                gap-1.5
                px-3
                py-2
                rounded-lg
                text-xs
                font-medium
                transition-colors

                ${
                  copied
                    ? isDark
                      ? "bg-green-500/10 text-green-400"
                      : "bg-green-100 text-green-700"
                    : isDark
                      ? "bg-white/5 text-slate-300 hover:bg-white/10"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }
              `}
            >
              {copied ? (
                <>
                  <Check size={14} />
                  Copied
                </>
              ) : (
                <>
                  <Copy size={14} />
                  Copy
                </>
              )}
            </button>
          </div>

          {/* Security message */}
          <p
            className={`
              text-[11px]
              mt-3

              ${isDark ? "text-slate-500" : "text-slate-500"}
            `}
          >
            Keep this key private. Anyone who has this key may be able to
            authenticate with your API.
          </p>
        </div>
      )}

      {/* -------------------------------------------------- */}
      {/* Form */}
      {/* -------------------------------------------------- */}

      <form onSubmit={handleSubmit(submit)}>
        <div className="grid sm:grid-cols-2 gap-4">
          {/* Name */}
          <div>
            <TextField
              type="text"
              placeholder="Mobile Application"
              label={
                <>
                  Name
                  <span className="text-red-600">*</span>
                </>
              }
              {...register("name", {
                required: "Name is required",
                // pattern: {
                //   value: validationPatterns.charactersOnly,
                //   message: "Please enter a valid  name.",
                // },
              })}
            />

            {errors.name && (
              <p className="text-red-600 text-start text-sm! my-2!">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Expiration Date */}
          <div>
            <TextField
              type="date"
              min={new Date().toISOString().split("T")[0]}
              label="Expiration Date"
              {...register("expires_date")}
            />
          </div>

          {/* Status */}
          <div>
            <Toggle
              label="Status"
              description="Enable this API key"
              checked={active}
              onChange={(value) => {
                setValue("active", value);
              }}
            />
          </div>
        </div>

        {/* ------------------------------------------------ */}
        {/* Actions */}
        {/* ------------------------------------------------ */}

        <div className="flex items-center gap-2 mt-5!">
          <PrimaryButton
            type="submit"
            className="w-fit! px-8! cursor-pointer min-w-37.5"
            loading={isLoading}
          >
            <Check size={15} />
            Create
          </PrimaryButton>

          <button
            type="button"
            onClick={() => navigate(-1)}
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
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
