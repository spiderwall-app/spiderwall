import useTheme from "@/common/hooks/useTheme";
import PrimaryButton from "@/components/PrimaryButton";
import { useNavigate } from "react-router-dom";

type Props = {};

export default function NotFOund({}: Props) {
  const { isDark } = useTheme();
  const navigate = useNavigate();
  return (
    <div
      className="min-h-screen flex flex-col justify-center"
      style={{
        background: isDark
          ? "radial-gradient(circle at 15% 10%, rgba(124,92,252,0.18), transparent 45%), radial-gradient(circle at 85% 85%, rgba(34,211,238,0.14), transparent 40%), #05070d"
          : "radial-gradient(circle at 15% 10%, rgba(124,92,252,0.10), transparent 45%), radial-gradient(circle at 85% 85%, rgba(34,211,238,0.08), transparent 40%), #f8fafc",
      }}
    >
      <p className={`text-4xl ${isDark ? "text-white!" : "text-inherit"}`}>
        404
      </p>
      <p className={`text-4xl ${isDark ? "text-white!" : "text-inherit"}`}>
        Page Not Found
      </p>

      <PrimaryButton
        type="button"
        onClick={() => navigate(-1)}
        className="w-fit! px-4 py-2 mx-auto mt-6"
      >
        Back To Home
      </PrimaryButton>
    </div>
  );
}
