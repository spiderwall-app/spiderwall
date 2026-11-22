import { ThemeContext } from "@/common/context/ThemeContext";
import { useContext } from "react";

const useTheme = () => useContext(ThemeContext);

export default useTheme;
