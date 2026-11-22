import { createContext, useContext } from "react";

const AuthContext = createContext({
  isAuth: false,
});

export default function AuthContextProvider({ children }) {
  return <AuthContext.Provider>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const authContext = useContext(AuthContext);

  if (!authContext) throw Error("You use the context from out of its scope.");

  const { isAuth } = authContext;

  return { isAuth };
}
