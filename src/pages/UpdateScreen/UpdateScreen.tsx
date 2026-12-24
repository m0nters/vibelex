import { Check, Sparkle, X } from "lucide-react";
import { useTranslation } from "react-i18next";

export function UpdateScreen() {
  const { t, i18n } = useTranslation("common", { useSuspense: true });
  const { version } = chrome.runtime.getManifest();
  const title = t("common:updateTitle");

  return (
    <main
      lang={i18n.language}
      className="relative flex min-h-full flex-col items-center justify-center px-5 py-6 text-center"
    >
      <title>{title}</title>
      <button
        type="button"
        aria-label={t("common:close")}
        onClick={() => window.close()}
        className="absolute top-2 right-2 grid size-9 cursor-pointer place-items-center rounded-full text-slate-500 transition-colors hover:bg-indigo-500/10 hover:text-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-indigo-400/15 dark:hover:text-slate-300 dark:focus-visible:outline-indigo-400"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
      <div
        aria-hidden="true"
        className="motion-safe:animate-scale-in relative mb-6 grid size-18 place-items-center rounded-full bg-linear-to-br from-indigo-500 to-purple-600 shadow-lg ring-8 shadow-indigo-500/20 ring-indigo-500/10 dark:ring-indigo-400/15"
      >
        <Check className="size-10 text-white" strokeWidth={3} />
        <Sparkle className="absolute -top-1 -right-6 size-4 fill-purple-400 text-purple-400" />
        <Sparkle className="absolute bottom-1 -left-5 size-3 fill-indigo-400 text-indigo-400" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-300">
        {title}
      </h1>
      <p className="mt-1.5 text-sm text-balance text-slate-600 dark:text-slate-400">
        {t("common:updateVersion", { version })}
      </p>
    </main>
  );
}
