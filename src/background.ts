const THANK_YOU_URL = chrome.runtime.getURL("thank-you.html");
const UNINSTALL_SURVEY_URL = "https://forms.gle/EfpEMy8NdidrdVg36";

// Chrome compares up to four numeric parts, treating omitted parts as zero.
function isUpgrade(previousVersion: string, version: string) {
  const previous = previousVersion.split(".").map(Number);
  const current = version.split(".").map(Number);
  for (let i = 0; i < 4; i++) {
    const difference = (current[i] ?? 0) - (previous[i] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return false;
}

async function openUpdatePopup() {
  if (!chrome.action.openPopup) return;

  const popup = await chrome.action.getPopup({});
  await chrome.action.setPopup({ popup: "updated.html" });
  try {
    await chrome.action.openPopup();
  } finally {
    // Once Chrome has opened the document, this only affects future clicks.
    // A failed restore should retry the restore, never reopen the notice.
    const restore = () => chrome.action.setPopup({ popup });
    await restore()
      .catch(restore)
      .catch((error) => {
        console.warn("Could not restore the VibeLex toolbar popup", error);
      });
  }
}

// Chrome needs an active browser window to show a toolbar popup. During
// startup, allow one retry on the next completed tab load.
function retryOnTabLoad() {
  const stop = () => chrome.tabs.onUpdated.removeListener(onUpdated);
  const timeout = setTimeout(stop, 15_000);

  function onUpdated(_tabId: number, change: chrome.tabs.OnUpdatedInfo) {
    if (change.status !== "complete") return;
    clearTimeout(timeout);
    stop();
    void openUpdatePopup().catch(() => {});
  }

  chrome.tabs.onUpdated.addListener(onUpdated);
}

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    // Extension was installed for the first time
    console.log("First time installation detected");

    // Open thank you page in a new tab
    chrome.tabs.create({
      url: THANK_YOU_URL,
      active: true,
    });

    // Set the uninstall URL for future feedback
    chrome.runtime.setUninstallURL(UNINSTALL_SURVEY_URL);
  } else if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
    // Reloading an unpacked extension also fires UPDATE.
    const { previousVersion } = details;
    if (
      previousVersion &&
      isUpgrade(previousVersion, chrome.runtime.getManifest().version)
    ) {
      void openUpdatePopup().catch(retryOnTabLoad);
    }
  }
});

export {};
