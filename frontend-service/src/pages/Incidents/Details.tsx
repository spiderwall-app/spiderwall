import {
  ArrowLeft,
  AlertTriangle,
  Globe,
  ShieldAlert,
  Clock,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useIncident from "./common/useIncident";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id, domainId } = useParams();

  const { incident, isLoading } = useIncident(id as string, domainId);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  if (!incident) return null;

  const severity = getSeverity(incident.severity);

  const status = getStatus(incident.status);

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
        className={cardCls}
        title="Incident Overview"
        icon={<AlertTriangle size={18} />}
      >
        <Grid>
          <Item label="Title" value={incident.title} />

          <Item
            label="Severity"
            value={
              <span
                className={`
                px-2
                py-1
                rounded-full
                text-xs
                ${severity.className}
                `}
              >
                {severity.label}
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
              ${status.className}
              `}
              >
                {status.label}
              </span>
            }
          />

          <Item label="Source IP" value={incident.source_ip} />
        </Grid>
      </Card>

      <Card
        className={cardCls}
        title="Description"
        icon={<ShieldAlert size={18} />}
      >
        <p
          className="
          text-sm
          leading-relaxed
          text-slate-500
          "
        >
          {incident.description || "No description available."}
        </p>
      </Card>

      <Card
        className={cardCls}
        title="Domain Information"
        icon={<Globe size={18} />}
      >
        <Grid>
          <Item label="Domain" value={incident.domain?.name ?? "-"} />

          <Item label="Domain ID" value={incident.domain?.id ?? "-"} />
        </Grid>
      </Card>

      <Card className={cardCls} title="Timeline" icon={<Clock size={18} />}>
        <Grid>
          <Item label="Detected At" value={formatDate(incident.created_at)} />

          <Item
            label="Resolved At"
            value={
              incident.resolved_at
                ? formatDate(incident.resolved_at)
                : "Not resolved"
            }
          />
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
        "
      >
        {value ?? "-"}
      </div>
    </div>
  );
}

function getSeverity(value: string) {
  switch (value) {
    case "CRITICAL":
      return {
        label: "Critical",

        className: "bg-red-100 text-red-700",
      };

    case "HIGH":
      return {
        label: "High",

        className: "bg-orange-100 text-orange-700",
      };

    case "MEDIUM":
      return {
        label: "Medium",

        className: "bg-yellow-100 text-yellow-700",
      };

    default:
      return {
        label: "Low",

        className: "bg-green-100 text-green-700",
      };
  }
}

function getStatus(value: string) {
  switch (value) {
    case "OPEN":
      return {
        label: "Open",

        className: "bg-red-100 text-red-700",
      };

    case "INVESTIGATING":
      return {
        label: "Investigating",

        className: "bg-blue-100 text-blue-700",
      };

    default:
      return {
        label: "Resolved",

        className: "bg-green-100 text-green-700",
      };
  }
}

function formatDate(value: string) {
  if (!value) return "-";

  return new Date(value).toLocaleString();
}
