import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShieldAlert,
  Activity,
  Globe,
  Clock,
  Ban,
  CheckCircle,
} from "lucide-react";

import useTheme from "@/common/hooks/useTheme";
import useIPReputation from "./common/hooks/useIPReputation";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id, domainId } = useParams();

  const { ipReputation, isLoading } = useIPReputation(id as string, domainId);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  if (!ipReputation) return null;

  const risk = getRisk(ipReputation.reputation_score);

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

      {/* IP Information */}

      <Card
        title="IP Information"
        icon={<Globe size={18} />}
        className={cardCls}
      >
        <Grid>
          <Item label="IP Address" value={ipReputation.ip_address} />
          <Link className="text-sm font-medium text-(--accent) underline"
            to={`${domainId ? `/domains/${domainId}` : ""}/geo-ips/${encodeURIComponent(ipReputation.ip_address)}`}>
            View recorded geolocation
          </Link>

          <Item
            label="First Seen"
            value={formatDate(ipReputation.first_seen)}
          />

          <Item label="Last Seen" value={formatDate(ipReputation.last_seen)} />
        </Grid>
      </Card>

      {/* Reputation */}

      <Card
        title="Reputation Analysis"
        icon={<ShieldAlert size={18} />}
        className={cardCls}
      >
        <Grid>
          <Item
            label="Reputation Score"
            value={
              <span
                className={`
px-2
py-1
rounded-full
text-xs
${risk.className}
`}
              >
                {ipReputation.reputation_score}
                &nbsp;
                {risk.label}
              </span>
            }
          />

          <Item label="Trust Score" value={`${ipReputation.trust_score}%`} />

          <Item
            label="Blacklist Status"
            value={
              ipReputation.is_blacklisted ? (
                <span
                  className="
flex
items-center
gap-1
text-red-600
"
                >
                  <Ban size={14} />
                  Blacklisted
                </span>
              ) : (
                <span
                  className="
flex
items-center
gap-1
text-green-600
"
                >
                  <CheckCircle size={14} />
                  Safe
                </span>
              )
            }
          />
        </Grid>
      </Card>

      {/* Statistics */}

      <Card
        title="Traffic Statistics"
        icon={<Activity size={18} />}
        className={cardCls}
      >
        <Grid>
          <Item
            label="Total Requests"
            value={formatNumber(ipReputation.total_request)}
          />

          <Item
            label="Attack Count"
            value={formatNumber(ipReputation.attack_count)}
          />

          <Item
            label="Challenge Count"
            value={formatNumber(ipReputation.challenge_count)}
          />

          <Item
            label="Blocked Count"
            value={formatNumber(ipReputation.blocked_count)}
          />
        </Grid>
      </Card>

      {/* System */}

      <Card
        title="System Information"
        icon={<Clock size={18} />}
        className={cardCls}
      >
        <Grid>
          <Item
            label="Created At"
            value={formatDate(ipReputation.created_at)}
          />

          <Item
            label="Updated At"
            value={formatDate(ipReputation.updated_at)}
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

function getRisk(score: number) {
  if (score >= 80)
    return {
      label: "High",

      className: "bg-red-100 text-red-700",
    };

  if (score >= 50)
    return {
      label: "Medium",

      className: "bg-yellow-100 text-yellow-700",
    };

  return {
    label: "Low",

    className: "bg-green-100 text-green-700",
  };
}

function formatNumber(value: number) {
  return value?.toLocaleString() ?? "0";
}

function formatDate(value: string) {
  if (!value) return "-";

  return new Date(value).toLocaleString();
}
