import { DarkModeToggle, ExtensionToggle } from "@/components";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

const API_KEY_COPY_TOAST_ID = "api-key-copy";

interface MainScreenHeaderProps {
  apiKey?: string | null;
  extensionEnabled: boolean;
  onExtensionToggle: (enabled: boolean) => void;
}

export function MainScreenHeader({
  apiKey,
  extensionEnabled,
  onExtensionToggle,
}: MainScreenHeaderProps) {
  const { t } = useTranslation();
  const [isApiKeyVisible, setIsApiKeyVisible] = useState(false);

  const maskedApiKey = apiKey
    ? `${apiKey.slice(0, 6)}${"•".repeat(Math.min(apiKey.length, 32))}`
    : "";

  const handleApiKeyDoubleClick = async () => {
    if (!apiKey || !isApiKeyVisible) return;

    try {
      if (typeof chrome !== "undefined" && chrome.runtime?.id) {
        const textarea = document.createElement("textarea");
        textarea.value = apiKey;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      } else {
        await navigator.clipboard.writeText(apiKey);
      }

      toast.success(t("api:apiKeyCopied"), {
        id: API_KEY_COPY_TOAST_ID,
      });
    } catch (error) {
      console.error("Failed to copy API key:", error);
      toast.error(t("api:apiKeyCopyFailed"), {
        id: API_KEY_COPY_TOAST_ID,
      });
    }
  };

  return (
    <div className="relative z-10 p-6 pb-0">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <img src="/logo/logo.png" alt="App Logo" className="h-16 w-16" />
          <div>
            <h1 className="bg-linear-to-r from-indigo-600 to-purple-600 bg-clip-text text-xl font-bold text-transparent transition-colors duration-300 dark:from-indigo-400 dark:to-purple-400">
              VibeLex
            </h1>
            <p className="text-sm text-gray-500 transition-colors duration-300 dark:text-slate-400">
              {t("mainScreen:appSubtitle")}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end space-y-3">
          {/* Toggle Switch */}
          <ExtensionToggle
            initialValue={extensionEnabled}
            onChange={onExtensionToggle}
          />

          <DarkModeToggle />
        </div>
      </div>

      {apiKey && (
        <div className="mt-4 flex min-w-0 items-center gap-2 px-1 text-gray-600 transition-colors duration-300 dark:text-slate-300">
          <KeyRound
            aria-hidden="true"
            className="h-4 w-4 shrink-0 text-purple-500"
          />
          <code
            className="min-w-0 flex-1 truncate text-xs"
            title={isApiKeyVisible ? apiKey : ""}
            onDoubleClick={handleApiKeyDoubleClick}
          >
            {isApiKeyVisible ? apiKey : maskedApiKey}
          </code>
          <button
            type="button"
            onClick={() => setIsApiKeyVisible((visible) => !visible)}
            className="shrink-0 cursor-pointer p-0.5 text-gray-500 transition-colors hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:outline-none dark:text-slate-400 dark:hover:text-slate-200"
            aria-label={
              isApiKeyVisible ? t("api:hideApiKey") : t("api:showApiKey")
            }
            aria-pressed={isApiKeyVisible}
            title={isApiKeyVisible ? t("api:hideApiKey") : t("api:showApiKey")}
          >
            {isApiKeyVisible ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
