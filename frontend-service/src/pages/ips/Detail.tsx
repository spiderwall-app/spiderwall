import { useParams, useNavigate } from "react-router-dom";
import useTheme from "@/common/hooks/useTheme";

import { Shield, Globe, Clock, User, Activity, ArrowLeft } from "lucide-react";

import useIPAddress from "./common/hooks/useIPAddress";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const { ipAddress, isLoading } = useIPAddress(id);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) {
    return null;
  }

  if (!ipAddress) {
    return null;
  }

  return (
    <div className="space-y-5">
      <button
        onClick={() => navigate(-1)}
        className={`
flex
items-center
gap-2
text-sm
mb-3

${isDark ? "text-slate-300" : "text-slate-600"}

`}
      >
        <ArrowLeft size={15} />
        Back
      </button>

      {/* Main Information */}

      <div
        className={`
rounded-2xl
border
backdrop-blur-xl
p-5

${cardCls}

`}
      >
        <div
          className="
flex
items-center
gap-2
mb-6
"
        >
          <Shield size={18} />

          <h2
            className="
font-semibold
text-sm
"
          >
            IP Access Rule
          </h2>
        </div>

        <div
          className="
grid
sm:grid-cols-2
gap-5
"
        >
          <InfoItem label="IP Address" value={ipAddress.ip_address} />

          <InfoItem label="Domain" value={ipAddress.domain.name} />

          <InfoItem
            label="Action"
            value={
              <span
                className={`

px-2
py-1
rounded-full
text-xs
font-medium


${
  ipAddress.action === "DENY"
    ? "bg-red-100 text-red-700"
    : "bg-green-100 text-green-700"
}

`}
              >
                {ipAddress.action}
              </span>
            }
          />

          <InfoItem
            label="Status"
            value={
              ipAddress.blocked ? (
                <span
                  className="
text-red-600
"
                >
                  Blocked
                </span>
              ) : (
                <span
                  className="
text-green-600
"
                >
                  Active
                </span>
              )
            }
          />
        </div>
      </div>

      {/* Activity */}

      <div
        className={`
rounded-2xl
border
backdrop-blur-xl
p-5

${cardCls}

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
          <Activity size={18} />

          <h2 className="text-sm font-semibold">Security Activity</h2>
        </div>

        <div
          className="
grid
sm:grid-cols-3
gap-4
"
        >
          <StatCard title="Blocked Requests" value="0" />

          <StatCard title="Last Trigger" value="Never" />

          <StatCard title="Threat Score" value="Unknown" />
        </div>

        <p
          className="
text-xs
text-slate-500
mt-4
"
        >
          Statistics will appear after WAF requests match this rule.
        </p>
      </div>

      {/* Audit */}

      <div
        className={`
rounded-2xl
border
backdrop-blur-xl
p-5

${cardCls}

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
          <User size={18} />

          <h2
            className="
text-sm
font-semibold
"
          >
            Audit Information
          </h2>
        </div>

        <div
          className="
grid
sm:grid-cols-2
gap-5
"
        >
          <InfoItem
            label="Created At"
            value={formatDate(ipAddress.created_at)}
          />

          <InfoItem
            label="Updated At"
            value={formatDate(ipAddress.updated_at)}
          />

          <InfoItem
            label="Created By"
            value={ipAddress.created_by?.username || "-"}
          />

          <InfoItem
            label="Updated By"
            value={ipAddress.updated_by?.username || "-"}
          />
        </div>
      </div>
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: any }) {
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
        {value}
      </div>
    </div>
  );
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div
      className="
rounded-xl
border
p-4
"
    >
      <p
        className="
text-xs
text-slate-500
"
      >
        {title}
      </p>

      <p
        className="
text-lg
font-semibold
mt-1
"
      >
        {value}
      </p>
    </div>
  );
}

function formatDate(date?: string) {
  if (!date) return "-";

  return new Date(date).toLocaleString();
}
