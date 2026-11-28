import {
  ArrowLeft,
  Globe,
  ShieldAlert,
  Activity,
  Server,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useLog from "./common/useLog";

const stageLabels: Record<string, string> = {
  client_ip: "Client IP",
  request_policy: "Request policy",
  rate_limit: "Rate limit",
  modsecurity_request: "ModSecurity request",
  modsecurity_response: "ModSecurity response",
  risk_score: "Risk score",
  xgboost: "XGBoost",
  domain_rule: "Domain rule",
  under_attack_mode: "Under Attack Mode",
  bot_policy: "Bot policy",
  challenge: "Browser challenge",
  origin: "Origin",
  final: "Final decision",
};

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id, domainId } = useParams();

  const { log, isLoading } = useLog(id as string, domainId);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  if (!log) return null;

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate(-1)}
        className="
flex
items-center
gap-2
text-sm
text-slate-500
"
      >
        <ArrowLeft size={15} />
        Back
      </button>

      <Card
        title="Decision trace"
        icon={<ShieldAlert size={17} />}
        className="border-(--line) bg-(--surface)"
      >
        {log.decision_trace?.length ? (
          <ol className="divide-y divide-(--line)">
            {log.decision_trace.map((step, index) => (
              <li
                key={index}
                className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[1fr_2fr]"
              >
                <span className="text-sm font-semibold">
                  {stageLabels[step.stage] ?? step.stage.replaceAll("_", " ")}
                </span>
                <div className="space-y-1 text-sm text-(--muted)">
                  <p className="font-medium text-(--ink) capitalize">
                    {step.outcome.replaceAll("_", " ")}
                  </p>
                  {step.detail && <p className="break-all">{step.detail}</p>}
                  {step.rule_ids?.length ? (
                    <p>Rule IDs {step.rule_ids.join(", ")}</p>
                  ) : null}
                  {step.model_version !== undefined && (
                    <p>Model v{step.model_version}</p>
                  )}
                  {step.score !== undefined && (
                    <p>
                      Score {step.score} · Challenge at{" "}
                      {step.challenge_threshold} · Block at{" "}
                      {step.block_threshold}
                    </p>
                  )}
                  {step.stage === "final" && <p>HTTP {log.status_code}</p>}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-(--muted)">
            No decision trace was recorded for this request.
          </p>
        )}
      </Card>

      <Card
        title="Request Information"
        icon={<Globe size={17} />}
        className={cardCls}
      >
        <Grid>
          <Item label="IP Address" value={log.ip} />

          <Item label="Domain" value={log.domain?.name} />

          <Item label="Method" value={log.method} />

          <Item label="Path" value={log.url} />

          <Item
            label="Country"
            value={[log.country?.trim(), log.city?.trim()].filter(Boolean).join(", ") || "Unknown"}
          />
        </Grid>
      </Card>

      <Card
        title="Response Information"
        icon={<Server size={17} />}
        className={cardCls}
      >
        <Grid>
          <Item label="Status Code" value={log.status_code} />

          <Item label="Response Time" value={`${log.response_time ?? 0} ms`} />

          <Item label="Request Size" value={`${log.request_size} bytes`} />

          <Item label="Response Size" value={`${log.response_size} bytes`} />

          <Item label="Content Type" value={log.content_type} />
        </Grid>
      </Card>

      <Card
        title="Security Analysis"
        icon={<ShieldAlert size={17} />}
        className={cardCls}
      >
        <Grid>
          <Item
            label="Attack"
            value={
              log.attack ? (
                <span
                  className="
text-red-600
font-semibold
"
                >
                  Detected
                </span>
              ) : (
                <span
                  className="
text-green-600
font-semibold
"
                >
                  Clean
                </span>
              )
            }
          />

          <Item label="Attack Type" value={log.attack_type} />

          <Item label="Risk Score" value={log.risk_score} />

          <Item label="Action" value={log.action} />

          <Item label="Classification" value={log.classification} />
        </Grid>
      </Card>

      <Card
        title="AI / Detection Features"
        icon={<Activity size={17} />}
        className={cardCls}
      >
        <Grid>
          <Item label="SQL Keywords" value={log.sql_keyword_count} />

          <Item label="XSS Keywords" value={log.xss_keyword_count} />

          <Item label="Traversal Count" value={log.traversal_count} />

          <Item label="Special Characters" value={log.special_char_count} />

          <Item label="Encoded Characters" value={log.encoded_char_count} />

          <Item label="Payload Length" value={log.payload_length} />
        </Grid>
      </Card>

    </div>
  );
}

function Card({ title, icon, children, className }: any) {
  return (
    <div
      className={`
rounded-2xl
border
backdrop-blur-xl
p-5
${className}
`}
    >
      <div
        className="
flex
items-center
gap-2
mb-5
"
      >
        {icon}

        <h2
          className="
text-sm
font-semibold
"
        >
          {title}
        </h2>
      </div>

      {children}
    </div>
  );
}

function Grid({ children }: any) {
  return (
    <div
      className="
grid
sm:grid-cols-2
gap-5
"
    >
      {children}
    </div>
  );
}

function Item({ label, value }: any) {
  return (
    <div>
      <p
        className="
text-xs
text-slate-500
mb-1
"
      >
        {label}
      </p>

      <div
        className="
text-sm
font-medium
break-words
"
      >
        {value ?? "-"}
      </div>
    </div>
  );
}
