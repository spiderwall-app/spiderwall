import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "react-query";
import { Provider } from "react-redux";
import { store } from "@/store/store";
import "./index.css";
import App from "./App.tsx";

const querClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
    },
  },
});
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={querClient}>
    <Provider store={store}>
      <StrictMode>
        <App />
      </StrictMode>
    </Provider>
  </QueryClientProvider>,
);
