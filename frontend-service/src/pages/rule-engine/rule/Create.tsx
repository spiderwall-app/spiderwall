import useTheme from "@/common/hooks/useTheme";

import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import Select from "@/components/Select";
import PrimaryButton from "@/components/PrimaryButton";
import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import useCreateRule from "../common/hooks/rule/useCreateRule";
import type { Rule } from "@/common/interfaces/rule";
import useRuleGroups from "../common/hooks/rule-group/useRuleGroups";
import type { RuleGroup } from "@/common/interfaces/rule-group";
import { validationPatterns } from "@/common/utils/validation";

export default function Create() {
  const { isDark } = useTheme();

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
      enabled: true,

      action: "Block",

      score: 50,
    },
  });

  const { createRule, isLoading } = useCreateRule(setError);
  const { ruleGroups } = useRuleGroups();

  const submitForm = (data: Rule) => {
    createRule(data);
  };

  const handleReset = () => {
    reset({
      group: "",

      name: "",

      pattern: "",

      enabled: true,

      score: 50,

      action: "Block",
    });
  };

  const enabled = watch("enabled", true);
  const action = watch("action");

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
            Add Rule
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <TextField
                type="text"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                placeholder="Enter rule name"
                {...register("name", {
                  required: "Name is required",
                  pattern: {
                    value: validationPatterns.charactersOnly,
                    message: "Please enter charecter",
                  },
                })}
              />

              {errors.name && (
                <p
                  className="
text-red-600
text-start
text-sm!
my-2!
"
                >
                  {errors.name.message}
                </p>
              )}
            </div>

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
                <p
                  className="
text-red-600
text-start
text-sm!
my-2!
"
                >
                  {errors.score.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor=""
                className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
              >
                Action
              </label>
              <Select
                value={action}
                onChange={(value) => setValue("action", value)}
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

          <div className="mt-4">
            <TextField
              type="textarea"
              label="Pattern"
              placeholder="Example: union select"
              {...register("pattern", {
                required: "Pattern is required",
              })}
            />

            {errors.pattern && (
              <p
                className="
text-red-600
text-start
text-sm!
my-2!
"
              >
                {errors.pattern.message}
              </p>
            )}
          </div>

          <div className="mt-4">
            <label
              htmlFor=""
              className={`text-xs text-start font-medium mb-1.5 block ${isDark ? "text-slate-400" : "text-slate-500"}`}
            >
              Rule Group
            </label>
            <Select
              value={watch("group")}
              onChange={(value) => setValue("group", value)}
              options={
                ruleGroups &&
                ruleGroups?.map((g: RuleGroup) => ({
                  value: g.id,
                  label: g.name,
                }))
              }
            />
          </div>

          <div
            className="
flex
items-center
gap-2
mt-5!
"
          >
            <PrimaryButton
              type="submit"
              loading={isLoading}
              className="
w-fit!
px-8!
cursor-pointer
min-w-37.5
"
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


${
  isDark
    ? "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
}

`}
            >
              Discard
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
