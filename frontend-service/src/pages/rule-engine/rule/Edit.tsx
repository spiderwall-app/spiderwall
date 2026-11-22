import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import Select from "@/components/Select";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";

import useRule from "../common/hooks/rule/useRule";
import useUpdateRule from "../common/hooks/rule/useUpdateRule";
import useRuleGroups from "../common/hooks/rule-group/useRuleGroups";
import type { Rule } from "@/common/interfaces/rule";
import type { RuleGroup } from "@/common/interfaces/rule-group";
import { validationPatterns } from "@/common/utils/validation";

export default function Edit() {
  const { isDark } = useTheme();

  const { id } = useParams();

  const navigate = useNavigate();

  const { rule, isLoading: isRuleLoading } = useRule(id as string);

  const { ruleGroups, isLoading: isGroupsLoading } = useRuleGroups();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<Rule>({
    defaultValues: {
      group: "",
      name: "",
      pattern: "",
      enabled: true,
      score: 50,
      action: "Block",
    },
  });

  const { updateRule, isLoading: isUpdating } = useUpdateRule(
    id as string,
    setError,
  );
  /**
   * Populate form when rule is loaded
   */
  useEffect(() => {
    if (rule) {
      reset({
        // group: rule.group?.id ?? rule.group ?? "",
        name: rule.name ?? "",
        pattern: rule.pattern ?? "",
        enabled: Boolean(rule.enabled),
        score: rule.score ?? 50,
        action: rule.action ?? "Block",
      });
    }
  }, [rule, reset]);

  const enabled = watch("enabled", true);

  const action = watch("action");

  const group = watch("group");

  const submitForm = (data: Rule) => {
    updateRule(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isRuleLoading || isGroupsLoading) {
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
            Edit Rule
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Name */}
            <div>
              <TextField
                type="text"
                placeholder="Enter rule name"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("name", {
                  required: "Name is required",
                  pattern: {
                    value: validationPatterns.charactersOnly,
                    message: "Please enter charecter",
                  },
                })}
              />

              {errors.name && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Rule Group */}
            <div>
              <label
                htmlFor=""
                className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                Rule Group
              </label>
              <Select
                value={group}
                onChange={(value) => {
                  setValue("group", value);
                }}
                options={
                  ruleGroups?.map((group: RuleGroup) => ({
                    value: group.id,
                    label: group.name,
                  })) ?? []
                }
              />
            </div>

            {/* Score */}
            <div>
              <TextField
                type="number"
                label="Score"
                placeholder="0 - 100"
                {...register("score", {
                  required: "Score is required",
                  valueAsNumber: true,
                  min: {
                    value: 0,
                    message: "Minimum score is 0",
                  },
                  max: {
                    value: 100,
                    message: "Maximum score is 100",
                  },
                })}
              />

              {errors.score && (
                <p className="text-red-600 text-start text-sm! my-2!">
                  {errors.score.message}
                </p>
              )}
            </div>

            {/* Action */}
            <div>
              <label
                htmlFor=""
                className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                Action
              </label>
              <Select
                value={action}
                onChange={(value) => {
                  setValue("action", value);
                }}
                options={[
                  {
                    value: "Block",
                    label: "Block",
                  },
                  {
                    value: "Challenge",
                    label: "Challenge",
                  },
                  {
                    value: "Allow",
                    label: "Allow",
                  },
                ]}
              />
            </div>

            {/* Enabled */}
            <div>
              <Toggle
                label="Enabled"
                description="Enable this firewall rule"
                checked={enabled}
                onChange={(value) => {
                  setValue("enabled", value);
                }}
              />
            </div>
          </div>

          {/* Pattern */}
          <div className="mt-4">
            <TextField
              type="textarea"
              label="Pattern"
              placeholder="Example: union\s+select"
              {...register("pattern", {
                required: "Pattern is required",
              })}
            />

            {errors.pattern && (
              <p className="text-red-600 text-start text-sm! my-2!">
                {errors.pattern.message}
              </p>
            )}
          </div>

          {/* Buttons */}
          <div className="flex items-center gap-2 mt-5!">
            <PrimaryButton
              type="submit"
              loading={isUpdating}
              className="w-fit! px-8! cursor-pointer min-w-37.5"
            >
              <Check size={15} />
              Update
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
        </div>
      </form>
    </div>
  );
}
