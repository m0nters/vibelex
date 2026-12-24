import i18n from "@/config/i18n";
import { UpdateScreen } from "@/pages/UpdateScreen/UpdateScreen";
import { createRoot } from "react-dom/client";

async function showUpdate() {
  try {
    const { appLangCode } = await chrome.storage.sync.get<{
      appLangCode?: string;
    }>(["appLangCode"]);
    if (appLangCode && appLangCode !== i18n.language) {
      await i18n.changeLanguage(appLangCode);
    }
  } catch {
    // Keep the default language if the saved preference is unavailable.
  }

  createRoot(document.getElementById("root")!).render(<UpdateScreen />);
}

void showUpdate();
