import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  Globe,
  User,
  CheckCircle,
  XCircle,
  Fingerprint,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useChallengeSession from "./common/hooks/useChallengeSession";

export default function Details() {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const { id, domainId } = useParams();
  const { challengeSession, isLoading } = useChallengeSession(id as string, domainId);
  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  if (!challengeSession) return null;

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
        title="Challenge Session"
        icon={<ShieldCheck size={18} />}
      >
        <Grid>
          <Item
            label="Token"
            value={
              <span
                className="
                font-mono
                text-xs
                break-all
                "
              >
                {challengeSession.token}
              </span>
            }
          />

          <Item label="IP Address" value={challengeSession.ip_address} />

          <Item label="Domain" value={challengeSession.domain?.name ?? "-"} />

          <Item
            label="Status"
            value={
              challengeSession.passed ? (
                <span
                  className="
                  flex
                  items-center
                  gap-1
                  text-green-600
                "
                >
                  <CheckCircle size={15} />
                  Passed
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
                  <XCircle size={15} />
                  Failed
                </span>
              )
            }
          />
        </Grid>
      </Card>

      <Card
        className={cardCls}
        title="Time Information"
        icon={<Clock size={18} />}
      >
        <Grid>
          <Item
            label="Created At"
            value={formatDate(challengeSession.created_at)}
          />

          <Item
            label="Expires At"
            value={formatDate(challengeSession.expires_at)}
          />
        </Grid>
      </Card>

      <Card
        className={cardCls}
        title="Challenge Attempts"
        icon={<Fingerprint size={18} />}
      >
        <div className="space-y-3">
          {challengeSession.attempts?.length === 0 ? (
            <p
              className="
              text-sm
              text-slate-500
              "
            >
              No attempts found.
            </p>
          ) : (
            challengeSession.attempts.map((attempt: any, index: number) => (
              <div
                key={attempt.id}
                className={`
                  rounded-xl
                  border
                  p-4

                  ${isDark ? "border-white/10 bg-white/[0.02]" : "border-slate-200 bg-slate-50"}

                  `}
              >
                <div
                  className="
                    flex
                    items-center
                    justify-between
                    mb-3
                    "
                >
                  <div
                    className="
                    flex
                    items-center
                    gap-2
                    text-sm
                    font-medium
                    "
                  >
                    <User size={15} />
                    Attempt #{index + 1}
                  </div>

                  {attempt.success ? (
                    <span
                      className="
                      px-2
                      py-1
                      rounded-full
                      text-xs
                      bg-green-100
                      text-green-700
                      "
                    >
                      Success
                    </span>
                  ) : (
                    <span
                      className="
                      px-2
                      py-1
                      rounded-full
                      text-xs
                      bg-red-100
                      text-red-700
                      "
                    >
                      Failed
                    </span>
                  )}
                </div>

                <div
                  className="
                  grid
                  sm:grid-cols-2
                  gap-4
                  "
                >
                  <Item
                    label="User Agent"
                    value={
                      <span
                        className="
                          text-xs
                          break-all
                          "
                      >
                        {attempt.user_agent}
                      </span>
                    }
                  />

                  <Item
                    label="Created"
                    value={formatDate(attempt.created_at)}
                  />
                </div>
              </div>
            ))
          )}
        </div>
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
sm:grid-2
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

function formatDate(value: string) {
  if (!value) return "-";

  return new Date(value).toLocaleString();
}
