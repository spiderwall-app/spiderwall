import {
  ArrowLeft,
  Bell,
  CheckCircle,
  Clock,
  Mail,
  Send,
  Webhook,
  AlertCircle,
  XCircle,
} from "lucide-react";

import { useNavigate, useParams } from "react-router-dom";

import useTheme from "@/common/hooks/useTheme";
import useNotification from "./common/hooks/useNotification";

export default function Details() {
  const { isDark } = useTheme();

  const navigate = useNavigate();

  const { id } = useParams();

  const { notification, isLoading } = useNotification(id as string);

  const cardCls = isDark
    ? "border-white/10 bg-white/[0.03]"
    : "border-slate-200 bg-white/70";

  if (isLoading) return null;

  if (!notification) return null;

  const typeClass = (type: string) => {
    const map: any = {
      INFO: "bg-blue-100 text-blue-700",

      WARNING: "bg-yellow-100 text-yellow-700",

      SUCCESS: "bg-green-100 text-green-700",

      ERROR: "bg-red-100 text-red-700",
    };

    return map[type] ?? "bg-slate-100 text-slate-700";
  };

  const channelIcon = (channel: string) => {
    switch (channel) {
      case "EMAIL":
        return <Mail size={15} />;

      case "WEBHOOK":
        return <Webhook size={15} />;

      case "TELEGRAM":
        return <Send size={15} />;

      default:
        return <Bell size={15} />;
    }
  };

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

      <Card title="Notification" icon={<Bell size={17} />} className={cardCls}>
        <div
          className="
space-y-5
"
        >
          <div>
            <p
              className="
text-xs
text-slate-500
mb-1
"
            >
              Title
            </p>

            <h3
              className="
font-semibold
text-base
"
            >
              {notification.title}
            </h3>
          </div>

          <div>
            <p
              className="
text-xs
text-slate-500
mb-2
"
            >
              Type
            </p>

            <span
              className={`
px-2
py-1
rounded-full
text-xs
font-medium
${typeClass(notification.notification_type)}
`}
            >
              {notification.notification_type}
            </span>
          </div>

          <div>
            <p
              className="
text-xs
text-slate-500
mb-1
"
            >
              Message
            </p>

            <p
              className="
text-sm
leading-relaxed
"
            >
              {notification.message || "-"}
            </p>
          </div>

          <div
            className="
grid
sm:grid-cols-2
gap-5
"
          >
            <Item
              label="Status"
              value={notification.is_read ? "Read" : "Unread"}
            />

            <Item
              label="Created"
              value={new Date(notification.created_at).toLocaleString()}
            />
          </div>
        </div>
      </Card>

      <Card title="Delivery" icon={<Send size={17} />} className={cardCls}>
        {notification.deliveries?.length === 0 ? (
          <p
            className="
            text-sm
            text-slate-500
            "
          >
            No delivery records.
          </p>
        ) : (
          <div
            className="
              space-y-3
              "
          >
            {notification.deliveries?.map((delivery: any) => (
              <div
                key={delivery.id}
                className={`
                  rounded-xl
                  border
                  p-4
                  flex
                  items-center
                  justify-between

                  ${isDark ? "border-white/10" : "border-slate-200"}

                  `}
              >
                <div
                  className="
                      flex
                      items-center
                      gap-3
                      "
                >
                  <div
                    className="
                    p-2
                    rounded-lg
                    bg-slate-100
                    "
                  >
                    {channelIcon(delivery.channel)}
                  </div>

                  <div>
                    <p
                      className="
                        text-sm
                        font-medium
                        "
                    >
                      {delivery.channel}
                    </p>

                    <p
                      className="
                      text-xs
                      text-slate-500
                      "
                    >
                      {delivery.delivered_at
                        ? new Date(delivery.delivered_at).toLocaleString()
                        : "Not delivered"}
                    </p>
                  </div>
                </div>

                <div>
                  {delivery.delivered ? (
                    <div
                      className="
                        flex
                        items-center
                        gap-1
                        text-green-600
                        text-xs
                        "
                    >
                      <CheckCircle size={14} />
                      Delivered
                    </div>
                  ) : delivery.error ? (
                    <div
                      className="
                      flex
                      items-center
                      gap-1
                      text-red-600
                      text-xs
                      "
                    >
                      <XCircle size={14} />
                      Failed
                    </div>
                  ) : (
                    <div
                      className="
                      flex
                      items-center
                      gap-1
                      text-yellow-600
                      text-xs
                      "
                    >
                      <Clock size={14} />
                      Pending
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {notification.deliveries?.some((d: any) => d.error) && (
        <Card
          title="Delivery Errors"
          icon={<AlertCircle size={17} />}
          className={cardCls}
        >
          <div
            className="
              space-y-2
              "
          >
            {notification.deliveries
              .filter((d: any) => d.error)
              .map((d: any) => (
                <div
                  key={d.id}
                  className="
                  rounded-lg
                  bg-red-50
                  text-red-700
                  p-3
                  text-sm
                  "
                >
                  <strong>{d.channel}:</strong> {d.error}
                </div>
              ))}
          </div>
        </Card>
      )}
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

      <p
        className="
text-sm
font-medium
"
      >
        {value ?? "-"}
      </p>
    </div>
  );
}
