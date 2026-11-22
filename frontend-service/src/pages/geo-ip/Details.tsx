import { ArrowLeft, Globe, Network, Server, Clock, MapPin } from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useGeoIP from "./common/useGeoIP";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const { geoIp, isLoading } = useGeoIP(id as string);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) {
    return null;
  }

  if (!geoIp) {
    return <p className="dashboard-surface p-5 text-sm text-(--muted)">No geolocation record is available for this IP address.</p>;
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
        title="Geo IP Information"
        icon={<Globe size={17} />}
        className={cardCls}
      >
        <div
          className="
        grid
        sm:grid-cols-2
        gap-6
        "
        >
          <Item
            label="IP Address"
            value={<span className="font-mono">{geoIp.ip_address}</span>}
          />

          <Item label="Country" value={geoIp.country} />

          <Item label="City" value={geoIp.city} />

          <Item label="ASN" value={geoIp.asn || "-"} />

          <Item label="ISP" value={geoIp.isp || "-"} />
        </div>
      </Card>

      <Card
        title="Network Information"
        icon={<Network size={17} />}
        className={cardCls}
      >
        <div
          className="
        grid
        sm:grid-cols-2
        gap-6
        "
        >
          <Item label="Provider" value={geoIp.isp || "-"} />

          <Item label="Autonomous System" value={geoIp.asn || "-"} />
        </div>
      </Card>

      <Card
        title="Record Timeline"
        icon={<Clock size={17} />}
        className={cardCls}
      >
        <div
          className="
        grid
        sm:grid-cols-2
        gap-6
        "
        >
          <Item
            label="Created At"
            value={
              geoIp.created_at
                ? new Date(geoIp.created_at).toLocaleString()
                : "-"
            }
          />

          <Item
            label="Last Updated"
            value={
              geoIp.updated_at
                ? new Date(geoIp.updated_at).toLocaleString()
                : "-"
            }
          />
        </div>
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
