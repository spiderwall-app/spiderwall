import useTheme from "@/common/hooks/useTheme";
import TextField from "@/components/TextField";
import Toggle from "@/components/Toggle";
import PrimaryButton from "@/components/PrimaryButton";

import { Check } from "lucide-react";
import { useForm } from "react-hook-form";
import { useEffect } from "react";
import { useParams } from "react-router-dom";

import useRuleGroup from "../common/hooks/rule-group/useRuleGroup";
import useUpdateRuleGroup from "../common/hooks/rule-group/useUpdateRuleGroup";
import type { RuleGroup } from "@/common/interfaces/rule-group";
import Textarea from "@/components/Textarea";
import { validationPatterns } from "@/common/utils/validation";

export default function Edit() {
  const { isDark } = useTheme();

  const { id } = useParams();

  const { ruleGroup, isLoading: loadingGroup } = useRuleGroup(id as string);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<RuleGroup>({
    defaultValues: {
      name: "",
      description: "",
      enabled: true,
    },
  });

  const { updateRuleGroup, isLoading } = useUpdateRuleGroup(
    id as string,
    setError,
  );

  useEffect(() => {
    if (ruleGroup) {
      reset({
        name: ruleGroup.name,

        description: ruleGroup.description,

        enabled: ruleGroup.enabled,
      });
    }
  }, [ruleGroup, reset]);

  const submitForm = (data: RuleGroup) => {
    updateRuleGroup(data);
  };

  const is_active = watch("enabled", true);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (loadingGroup) {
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
            Edit Rule Group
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
                checked={is_active}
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
              Update
            </PrimaryButton>

            <button
              type="button"
              onClick={() => history.back()}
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
