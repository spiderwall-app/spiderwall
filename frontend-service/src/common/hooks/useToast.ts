import { ToastContext } from "@/common/context/ToastContext";
import { useContext } from "react";

const useToast = () => useContext(ToastContext);

export default useToast;
