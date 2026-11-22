import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";
import { useForm } from "react-hook-form";

import type { RuleGroup } from "@/common/interfaces/rule-group";
import useCreateRuleGroup from "../common/hooks/rule-group/useCreateRuleGroup";
import Textarea from "@/components/Textarea";
import { validationPatterns } from "@/common/utils/validation";

type Props = {};

export default function Create({}: Props) {
  const { isDark } = useTheme();

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
    watch,
    setError,
  } = useForm<RuleGroup>({
    defaultValues: {
      enabled: true,
    },
  });

  const { createRuleGroup, isLoading } = useCreateRuleGroup(setError);

  const handleReset = () => {
    reset({
      name: "",
      description: "",
      enabled: true,
    });
  };

  const submitForm = (data: RuleGroup) => {
    createRuleGroup(data);
  };

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const enabled = watch("enabled", true);

  return (
    <div className="w-full">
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
            Add Rule Group
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <TextField
                type="text"
                placeholder="Enter rule group name"
                label={
                  <>
                    Name
                    <span className="text-red-600">*</span>
                  </>
                }
                {...register("name", {
                  required: "Name field is required",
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
              <Toggle
                label="Status"
                description="Enable or disable this rule group"
                checked={enabled}
                onChange={(value) => {
                  setValue("enabled", value);
                }}
              />
            </div>
          </div>

          <div className="mt-4">
            <Textarea
              row={10}
              type="textarea"
              placeholder="Enter description"
              label="Description"
              {...register("description")}
            />

            {errors.description && (
              <p
                className="
                    text-red-600
                    text-start
                    text-sm!
                    my-2!
                    "
              >
                {errors.description.message}
              </p>
            )}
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
              className="
                w-fit!
                px-8!
                cursor-pointer
                min-w-37.5
                "
              loading={isLoading}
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
          </div>
        </div>
      </form>
    </div>
  );
}
