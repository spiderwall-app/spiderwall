import { isAxiosError } from "axios";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { useParams } from "react-router-dom";
import PrimaryButton from "@/components/PrimaryButton";
import { endpoint } from "@/common/utils/helpers";
import { request } from "@/common/utils/request";

const fields = {
  path: {
    label: "Request path",
    operators: [
      ["equals", "Equals"],
      ["starts_with", "Is within path"],
    ],
    example: "/admin",
  },
  ip: {
    label: "Client IP",
    operators: [["in", "Is in"]],
    example: "203.0.113.0/24",
  },
  method: {
    label: "HTTP method",
    operators: [["equals", "Equals"]],
    example: "POST",
  },
} as const;
type Field = keyof typeof fields;
type Condition = { field: Field; operator: string; value: string };
type Rule = {
  name: string;
  enabled: boolean;
  action: "block" | "challenge" | "continue";
  groups: Condition[][];
};
type RuleSet = { rules: Rule[]; revision: string };
const condition = (field: Field = "path"): Condition => ({
  field,
  operator: fields[field].operators[0][0],
  value: "",
});
const credentialed = { withCredentials: true };

function message(error: unknown) {
  if (isAxiosError(error) && typeof error.response?.data?.message === "string")
    return error.response.data.message;
  return "Could not complete the request.";
}

export default function DomainRules() {
  const { domainId } = useParams();
  const url = endpoint(`api/v1/domains/${domainId}/security-rules`);
  const key = ["domain-security-rules", domainId];
  const cache = useQueryClient();
  const [draft, setDraft] = useState<RuleSet>();
  const saved = useQuery(
    key,
    async () => {
      const response = await request("GET", url, undefined, credentialed);
      return response.data.data as RuleSet;
    },
    { retry: false },
  );
  const model = draft ?? saved.data;
  const save = useMutation(
    async (next: RuleSet) => {
      const response = await request("PUT", url, next, credentialed);
      return response.data.data as RuleSet;
    },
    {
      onSuccess(next) {
        cache.setQueryData(key, next);
        setDraft(undefined);
      },
    },
  );

  function update(items: Rule[]) {
    if (!model) return;
    save.reset();
    setDraft({ revision: model.revision, rules: items });
  }
  function edit(index: number, change: (rule: Rule) => Rule) {
    if (model)
      update(model.rules.map((rule, i) => (i === index ? change(rule) : rule)));
  }
  function move(index: number, offset: number) {
    if (!model) return;
    const items = [...model.rules];
    const target = index + offset;
    [items[index], items[target]] = [items[target], items[index]];
    update(items);
  }
  function changeCondition(
    rule: number,
    group: number,
    index: number,
    next: Condition,
  ) {
    edit(rule, (value) => ({
      ...value,
      groups: value.groups.map((items, g) =>
        g === group
          ? items.map((entry, i) => (i === index ? next : entry))
          : items,
      ),
    }));
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Security rules
        </h1>
        <p className="mt-2 text-sm text-(--muted)">
          Match a request path, client IP, or HTTP method. Rules run from top to
          bottom and the first match wins within this list.
        </p>
      </div>
      {saved.isLoading && <p role="status">Loading security rules…</p>}
      {saved.isError && (
        <div>
          <p role="alert">{message(saved.error)}</p>
          <button className="secondary-action" onClick={() => saved.refetch()}>
            Retry
          </button>
        </div>
      )}
      {model && (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft) save.mutate(draft);
          }}
        >
          <fieldset className="space-y-4" disabled={save.isLoading}>
            {model.rules.length === 0 && (
              <p className="dashboard-surface p-5 text-sm text-(--muted)">
                No custom rules for this domain.
              </p>
            )}
            {model.rules.map((rule, r) => (
              <fieldset key={r} className="dashboard-surface space-y-4 p-5">
                <legend className="px-2 text-sm font-semibold">
                  Rule {r + 1}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="dashboard-field">
                    Rule name
                    <input
                      required
                      maxLength={80}
                      value={rule.name}
                      onChange={(e) =>
                        edit(r, (item) => ({ ...item, name: e.target.value }))
                      }
                    />
                  </label>
                  <label className="dashboard-field">
                    Action
                    <select
                      value={rule.action}
                      onChange={(e) =>
                        edit(r, (item) => ({
                          ...item,
                          action: e.target.value as Rule["action"],
                        }))
                      }
                    >
                      <option value="block">Block</option>
                      <option value="challenge">Challenge</option>
                      <option value="continue">
                        Continue with standard protection
                      </option>
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="mr-2 flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={rule.enabled}
                      onChange={(e) =>
                        edit(r, (item) => ({
                          ...item,
                          enabled: e.target.checked,
                        }))
                      }
                    />{" "}
                    Enabled
                  </label>
                  <button
                    type="button"
                    className="secondary-action"
                    disabled={r === 0}
                    onClick={() => move(r, -1)}
                  >
                    Move up
                  </button>
                  <button
                    type="button"
                    className="secondary-action"
                    disabled={r === model.rules.length - 1}
                    onClick={() => move(r, 1)}
                  >
                    Move down
                  </button>
                  <button
                    type="button"
                    className="secondary-action"
                    onClick={() =>
                      update(model.rules.filter((_, i) => i !== r))
                    }
                  >
                    Remove rule
                  </button>
                </div>
                {rule.groups.map((group, g) => (
                  <fieldset
                    className="rounded-xl border border-(--line) p-3"
                    key={g}
                  >
                    <legend className="px-2 text-xs font-semibold">
                      {g === 0 ? "When all match" : "Or when all match"}
                    </legend>
                    {group.map((entry, c) => (
                      <div
                        key={c}
                        className="mb-3 grid gap-2 sm:grid-cols-[1fr_1fr_1.6fr_auto] sm:items-end"
                      >
                        <label className="dashboard-field">
                          {c === 0 ? "Field" : "AND field"}
                          <select
                            value={entry.field}
                            onChange={(e) =>
                              changeCondition(
                                r,
                                g,
                                c,
                                condition(e.target.value as Field),
                              )
                            }
                          >
                            {Object.entries(fields).map(([key, field]) => (
                              <option key={key} value={key}>
                                {field.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="dashboard-field">
                          Operator
                          <select
                            value={entry.operator}
                            onChange={(e) =>
                              changeCondition(r, g, c, {
                                ...entry,
                                operator: e.target.value,
                              })
                            }
                          >
                            {fields[entry.field].operators.map(
                              ([value, label]) => (
                                <option key={value} value={value}>
                                  {label}
                                </option>
                              ),
                            )}
                          </select>
                        </label>
                        <label className="dashboard-field">
                          Value
                          <input
                            required
                            maxLength={512}
                            placeholder={fields[entry.field].example}
                            value={entry.value}
                            onChange={(e) =>
                              changeCondition(r, g, c, {
                                ...entry,
                                value: e.target.value,
                              })
                            }
                          />
                        </label>
                        <button
                          type="button"
                          className="secondary-action"
                          disabled={group.length === 1}
                          onClick={() =>
                            edit(r, (item) => ({
                              ...item,
                              groups: item.groups.map((list, i) =>
                                i === g
                                  ? list.filter((_, index) => index !== c)
                                  : list,
                              ),
                            }))
                          }
                        >
                          Remove condition
                        </button>
                      </div>
                    ))}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="secondary-action"
                        disabled={group.length >= 8}
                        onClick={() =>
                          edit(r, (item) => ({
                            ...item,
                            groups: item.groups.map((list, i) =>
                              i === g ? [...list, condition()] : list,
                            ),
                          }))
                        }
                      >
                        Add AND condition
                      </button>
                      <button
                        type="button"
                        className="secondary-action"
                        disabled={rule.groups.length === 1}
                        onClick={() =>
                          edit(r, (item) => ({
                            ...item,
                            groups: item.groups.filter((_, i) => i !== g),
                          }))
                        }
                      >
                        Remove group
                      </button>
                    </div>
                  </fieldset>
                ))}
                <button
                  type="button"
                  className="secondary-action"
                  disabled={rule.groups.length >= 8}
                  onClick={() =>
                    edit(r, (item) => ({
                      ...item,
                      groups: [...item.groups, [condition()]],
                    }))
                  }
                >
                  Add OR group
                </button>
              </fieldset>
            ))}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="secondary-action"
                disabled={model.rules.length >= 50}
                onClick={() =>
                  update([
                    ...model.rules,
                    {
                      name: "",
                      enabled: true,
                      action: "block",
                      groups: [[condition()]],
                    },
                  ])
                }
              >
                Add rule
              </button>
              <PrimaryButton
                type="submit"
                className="w-auto! px-4"
                loading={save.isLoading}
                disabled={!draft}
              >
                Save rules
              </PrimaryButton>
              {draft && (
                <button
                  type="button"
                  className="secondary-action"
                  onClick={() => {
                    setDraft(undefined);
                    save.reset();
                    void saved.refetch();
                  }}
                >
                  Discard changes
                </button>
              )}
            </div>
          </fieldset>
          {save.isError && (
            <p role="alert" className="dashboard-error">
              {message(save.error)}
            </p>
          )}
          {save.isSuccess && (
            <p role="status" className="text-sm">
              Security rules saved.
            </p>
          )}
        </form>
      )}
    </section>
  );
}
