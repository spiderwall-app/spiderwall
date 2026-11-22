import { Loader2 } from "lucide-react";

function Loader({ size = 16, className = "" }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export default Loader;
