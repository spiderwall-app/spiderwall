import useTheme from "@/common/hooks/useTheme";

import {
  Mail,
  Building2,
  ShieldCheck,
  UserCheck,
  Calendar,
  CircleUser,
} from "lucide-react";

import { useParams } from "react-router-dom";

import useAdmin from "./common/useAdmin";

export default function Details() {
  const { id } = useParams();

  const { admin, isLoading } = useAdmin(id as string);

  const { isDark } = useTheme();

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) {
    return null;
  }

  return (
    <div className="space-y-5">
      {/* Header */}

      <div
        className={`

rounded-2xl
border
backdrop-blur-xl
p-5

${cardCls}

`}
      >
        <div className="flex items-center gap-4">
          <div
            className="

w-14
h-14
rounded-2xl
bg-violet-500/10
flex
items-center
justify-center

"
          >
            <CircleUser size={30} className="text-violet-500" />
          </div>

          <div>
            <h1
              className={`

text-lg
font-semibold

${isDark ? "text-slate-100" : "text-slate-900"}

`}
            >
              {admin?.name} {admin?.last_name}
            </h1>

            <p
              className="
text-xs
text-slate-500
mt-1
"
            >
              System Administrator
            </p>
          </div>
        </div>
      </div>

      {/* Information */}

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
font-semibold
mb-5

${isDark ? "text-slate-100" : "text-slate-900"}

`}
        >
          Account Information
        </h2>

        <div
          className="

grid
sm:grid-cols-2
gap-4

"
        >
          <InfoItem
            icon={<Mail size={16} />}
            label="Email"
            value={admin?.email}
          />

          <InfoItem
            icon={<Building2 size={16} />}
            label="Organization"
            value={admin?.org_name || "-"}
          />

          <InfoItem
            icon={<ShieldCheck size={16} />}
            label="Role"
            value={admin?.role || "ADMIN"}
          />

          <InfoItem
            icon={<Calendar size={16} />}
            label="Created At"
            value={
              admin?.created_at
                ? new Date(admin.created_at).toLocaleDateString()
                : "-"
            }
          />
        </div>
      </div>

      {/* Security Status */}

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
font-semibold
mb-5

${isDark ? "text-slate-100" : "text-slate-900"}

`}
        >
          Security Status
        </h2>

        <div
          className="

grid
sm:grid-cols-3
gap-4

"
        >
          <StatusCard
            icon={<UserCheck size={18} />}
            title="Account"
            value={admin?.is_active ? "Active" : "Disabled"}
            success={admin?.is_active}
          />
        </div>
      </div>
    </div>
  );
}

function InfoItem({ icon, label, value }: any) {
  return (
    <div
      className="

flex
items-center
gap-3
rounded-xl
border
p-3

border-slate-200
dark:border-white/10

"
    >
      <div
        className="

text-violet-500

"
      >
        {icon}
      </div>

      <div>
        <p
          className="

text-xs
text-slate-500

"
        >
          {label}
        </p>

        <p
          className="

text-sm
font-medium

"
        >
          {value}
        </p>
      </div>
    </div>
  );
}

function StatusCard({ icon, title, value, success }: any) {
  return (
    <div
      className={`

rounded-xl
border
p-4

${
  success
    ? "border-green-500/20 bg-green-500/5"
    : "border-red-500/20 bg-red-500/5"
}

`}
    >
      <div
        className="

flex
items-center
gap-2
mb-3

"
      >
        {icon}

        <p
          className="

text-xs
text-slate-500

"
        >
          {title}
        </p>
      </div>

      <span
        className={`

text-sm
font-semibold

${success ? "text-green-600" : "text-red-600"}

`}
      >
        {value}
      </span>
    </div>
  );
}
