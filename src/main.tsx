import App from "@/App.tsx";
import "@/config/"; // Initialize i18n
import { createRoot } from "react-dom/client";

// keepalive-for-react cached views are incompatible with StrictMode remounts.
createRoot(document.getElementById("root")!).render(<App />);
