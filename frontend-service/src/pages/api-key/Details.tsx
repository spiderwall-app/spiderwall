import {
  ArrowLeft,
  CheckCircle,
  Clock,
  KeyRound,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useAPIKey from "./common/useAPIKey";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const { apiKey, isLoading } = useAPIKey(id as string);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  const maskKey = (key: string) => {
    if (!key) return "-";

    return (
      key.substring(0, 10) + "****************" + key.substring(key.length - 5)
    );
  };

  const isValid = () => {
    if (!apiKey) return false;

    if (!apiKey.active) return false;

    if (apiKey.expires_date && new Date(apiKey.expires_date) < new Date())
      return false;

    return true;
  };

  if (isLoading) return null;

  if (!apiKey) return null;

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
        title="API Key Information"
        icon={<KeyRound size={17} />}
        className={cardCls}
      >
        <Grid>
          <Item label="Name" value={apiKey.name} />

          <Item
            label="Key"
            value={
              <span
                className="
font-mono
text-xs
"
              >
                {maskKey(apiKey.key)}
              </span>
            }
          />

          <Item
            label="Status"
            value={
              apiKey.active ? (
                <span
                  className="
flex
items-center
gap-1
text-green-600
"
                >
                  <CheckCircle size={14} />
                  Active
                </span>
              ) : (
                <span
                  className="
flex
items-center
gap-1
text-red-600
"
                >
                  <XCircle size={14} />
                  Disabled
                </span>
              )
            }
          />

          <Item
            label="Expiration"
            value={
              apiKey.expires_date
                ? new Date(apiKey.expires_date).toLocaleDateString()
                : "Never"
            }
          />
        </Grid>
      </Card>

      <Card
        title="Validation"
        icon={<ShieldAlert size={17} />}
        className={cardCls}
      >
        <div
          className="
          flex
          items-center!
          gap-2
          text-sm
          "
        >
          {isValid() ? (
            <>
              <CheckCircle size={16} className="text-green-600" />

              <span className="text-green-600">API Key is valid</span>
            </>
          ) : (
            <>
              <XCircle size={16} className="text-red-600" />

              <span className="text-red-600">API Key is invalid</span>
            </>
          )}
        </div>
      </Card>

      <Card title="Metadata" icon={<Clock size={17} />} className={cardCls}>
        <Grid>
          <Item
            label="Created At"
            value={new Date(apiKey.created_at).toLocaleString()}
          />

          <Item label="User" value={apiKey.user ?? "Current User"} />
        </Grid>
      </Card>

      <Card
        title="Security Notes"
        icon={<User size={17} />}
        className={cardCls}
      >
        <ul
          className="
          text-sm
          text-slate-500
          space-y-2
          list-disc
          pl-5
          text-start!
          "
        >
          <li>Never share your API key publicly.</li>

          <li>Create a new key if this one is compromised.</li>

          <li>Disabled keys cannot authenticate requests.</li>
        </ul>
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
