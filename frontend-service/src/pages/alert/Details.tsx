import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  History,
  ShieldAlert,
  User,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useAlert from "./common/hooks/useAlert";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const { alert, isLoading } = useAlert(id as string);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const severityClass = (value: string) => {
    const map: any = {
      LOW: "bg-green-100 text-green-700",

      MEDIUM: "bg-yellow-100 text-yellow-700",

      HIGH: "bg-orange-100 text-orange-700",

      CRITICAL: "bg-red-100 text-red-700",
    };

    return map[value] ?? "bg-slate-100 text-slate-700";
  };

  const statusClass = (value: string) => {
    const map: any = {
      OPEN: "bg-red-100 text-red-700",

      INVESTIGATING: "bg-blue-100 text-blue-700",

      RESOLVED: "bg-green-100 text-green-700",
    };

    return map[value] ?? "bg-slate-100 text-slate-700";
  };

  if (isLoading) {
    return null;
  }

  if (!alert) {
    return null;
  }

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
        title="Alert Information"
        icon={<AlertTriangle size={17} />}
        className={cardCls}
      >
        <div
          className="
        grid
        sm:grid-cols-2
        gap-6
        "
        >
          <Item label="Title" value={alert.title} />

          <Item label="Attack Type" value={alert.attack_type} />

          <Item
            label="Source IP"
            value={<span className="font-mono">{alert.source_ip}</span>}
          />

          <Item
            label="Severity"
            value={
              <span
                className={`
                px-2
                py-1
                rounded-full
                text-xs
                font-medium
                ${severityClass(alert.severity)}
                `}
              >
                {alert.severity}
              </span>
            }
          />

          <Item
            label="Status"
            value={
              <span
                className={`
                px-2
                py-1
                rounded-full
                text-xs
                font-medium
                ${statusClass(alert.status)}
                `}
              >
                {alert.status}
              </span>
            }
          />

          <Item
            label="Risk Score"
            value={
              <div
                className="
              flex
              items-center
              gap-3
              "
              >
                <div
                  className="
                w-32
                h-2
                rounded-full
                bg-slate-200
                overflow-hidden
                "
                >
                  <div
                    className="
                    h-full
                    bg-red-500
                    "
                    style={{
                      width: `${alert.risk_score}%`,
                    }}
                  />
                </div>

                <span className="font-semibold">{alert.risk_score}</span>
              </div>
            }
          />

          <Item
            label="Domain"
            value={
              typeof alert.domain === "object"
                ? alert.domain?.name
                : (alert.domain ?? "-")
            }
          />

          <Item
            label="Created"
            value={
              alert.created_at
                ? new Date(alert.created_at).toLocaleString()
                : "-"
            }
          />
        </div>
      </Card>

      <Card
        title="Description"
        icon={<ShieldAlert size={17} />}
        className={cardCls}
      >
        <p
          className="
        text-sm
        leading-relaxed
        text-slate-600
        dark:text-slate-300
        "
        >
          {alert.description || "No description provided."}
        </p>
      </Card>

      <Card
        title="Status History"
        icon={<History size={17} />}
        className={cardCls}
      >
        {!alert.history || alert.history.length === 0 ? (
          <p
            className="
          text-sm
          text-slate-500
          "
          >
            No status changes recorded.
          </p>
        ) : (
          <div className="space-y-4">
            {alert.history.map((item: any) => (
              <div
                key={item.id}
                className="
                    flex
                    gap-4
                    "
              >
                <div className="mt-1">
                  <Clock size={16} />
                </div>

                <div>
                  <p
                    className="
                      text-sm
                      font-medium
                      "
                  >
                    {item.old_status}

                    <span
                      className="
                        mx-2
                        text-slate-400
                        "
                    >
                      →
                    </span>

                    {item.new_status}
                  </p>

                  <p
                    className="
                      text-xs
                      text-slate-500
                      mt-1
                      "
                  >
                    Updated:{" "}
                    {item.updated_at
                      ? new Date(item.updated_at).toLocaleString()
                      : "-"}
                  </p>

                  <p
                    className="
                      text-xs
                      text-slate-500
                      flex
                      items-center
                      gap-1
                      mt-1
                      "
                  >
                    <User size={12} />

                    {item.updated_by?.username ?? "System"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function Card({
  title,

  icon,

  children,

  className,
}: any) {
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

function Item({
  label,

  value,
}: any) {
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
      "
      >
        {value ?? "-"}
      </div>
    </div>
  );
}
