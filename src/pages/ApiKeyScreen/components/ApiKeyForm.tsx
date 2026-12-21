import { ChevronDown, Info, Lock } from "lucide-react";
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useTranslation } from "react-i18next";
import { ApiKeyGuide } from "./ApiKeyGuide";

interface ApiKeyFormProps {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  apiKey: string;
  error: boolean;
  onApiKeyChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ApiKeyForm({
  scrollContainerRef,
  apiKey,
  error,
  onApiKeyChange,
  onSubmit,
}: ApiKeyFormProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const guideId = useId();
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const guideContentRef = useRef<HTMLDivElement>(null);
  const scrollBeforeGuide = useRef(0);

  const toggleGuide = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    if (isGuideOpen) {
      container.scrollTop = scrollBeforeGuide.current;
    } else {
      scrollBeforeGuide.current = container.scrollTop;
    }
    setIsGuideOpen(!isGuideOpen);
  };

  useLayoutEffect(() => {
    if (isGuideOpen) {
      // The inner content has its full height even as the grid row expands.
      guideContentRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isGuideOpen]);

  return (
    <form onSubmit={onSubmit}>
      <div className="rounded-2xl border-2 border-gray-200 bg-white p-5 shadow-sm transition-colors duration-300 dark:border-slate-700 dark:bg-slate-800">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <label
            htmlFor={inputId}
            className="flex items-center space-x-2 text-sm font-semibold text-gray-700 transition-colors duration-300 dark:text-slate-300"
          >
            <Lock className="h-4 w-4 text-indigo-500" />
            <span>{t("api:geminiApiKey")}</span>
          </label>
          <button
            type="button"
            aria-expanded={isGuideOpen}
            aria-controls={guideId}
            onClick={toggleGuide}
            className="-mr-1 flex cursor-pointer items-center gap-1 rounded-md p-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
          >
            <Info className="size-3.5" />
            {isGuideOpen ? t("api:hideGuide") : t("api:seeGuide")}
            <ChevronDown
              className={`size-3.5 motion-safe:transition-transform motion-safe:duration-300 ${isGuideOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>

        <input
          id={inputId}
          type="password"
          value={apiKey}
          onChange={(e) => onApiKeyChange(e.target.value)}
          placeholder={t("api:enterApiKey")}
          className="w-full rounded-xl border-2 border-gray-200 bg-white p-3 text-sm transition-colors duration-300 placeholder:text-gray-400 hover:border-gray-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 focus:outline-none dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:placeholder:text-slate-400 dark:hover:border-slate-500 dark:focus:ring-indigo-900/50"
        />

        <div
          className={`mt-2 overflow-hidden text-xs text-red-600 transition-colors duration-300 dark:text-red-400 ${error ? "max-h-20" : "max-h-0"}`}
        >
          {t("errors:apiKeyInvalid")}
        </div>

        <button
          type="submit"
          className="mt-2 w-full cursor-pointer rounded-xl bg-linear-to-r from-indigo-500 to-purple-500 py-3 text-sm font-semibold text-white shadow-md transition-colors duration-300 hover:from-indigo-600 hover:to-purple-600 hover:shadow-lg active:scale-95"
        >
          {t("api:saveAndContinue")}
        </button>
      </div>

      <div
        id={guideId}
        aria-hidden={!isGuideOpen}
        inert={!isGuideOpen}
        className={`grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-300 motion-safe:ease-in-out ${isGuideOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
      >
        <div className="min-h-0 overflow-clip">
          <div ref={guideContentRef} className="flow-root scroll-mb-4">
            <ApiKeyGuide />
          </div>
        </div>
      </div>
    </form>
  );
}
