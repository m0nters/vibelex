import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import { MainScreen } from "./MainScreen";

const changeLanguage = vi.hoisted(() => vi.fn());
const checkPrivilegePage = vi.hoisted(() => vi.fn());
vi.mock("@/config", () => ({ changeLanguage }));
vi.mock("@/utils", () => ({ checkPrivilegePage }));

const renderScreen = (onDeleteApiKey = vi.fn()) =>
  render(
    <MemoryRouter>
      <MainScreen onDeleteApiKey={onDeleteApiKey} />
    </MemoryRouter>,
  );

describe("MainScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chromeMock.storage.sync.get.mockResolvedValue({
      sourceLangCode: "en",
      translatedLangCode: "fr",
      extensionEnabled: false,
    });
    chromeMock.storage.sync.set.mockResolvedValue(undefined);
    chromeMock.storage.local.set.mockResolvedValue(undefined);
    chromeMock.tabs.query.mockResolvedValue([{ id: 9 }]);
    chromeMock.tabs.sendMessage.mockResolvedValue(undefined);
    checkPrivilegePage.mockResolvedValue(true);
  });

  it("loads saved settings, shows the disabled state, and warns on restricted pages", async () => {
    renderScreen();

    await waitFor(() => {
      expect(
        screen.getByText("mainScreen:extensionDisabled"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("errors:privilegePageDescription"),
      ).toBeInTheDocument();
    });

    expect(chrome.storage.sync.get).toHaveBeenCalledWith([
      "translatedLangCode",
      "sourceLangCode",
      "extensionEnabled",
    ]);
    expect(checkPrivilegePage).toHaveBeenCalledWith(9);
  }, 15_000);

  it("persists an extension toggle and broadcasts it to tabs", async () => {
    const user = userEvent.setup();
    renderScreen();

    await screen.findByText("mainScreen:extensionDisabled");
    const toggle = await screen.findByRole("button", {
      name: "common:enableExtension",
    });
    await user.click(toggle);

    await waitFor(() =>
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        extensionEnabled: true,
      }),
    );
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(9, {
      type: "EXTENSION_TOGGLE",
      enabled: true,
    });
  }, 15_000);

  it("changes the app language and confirms API-key deletion", async () => {
    const user = userEvent.setup();
    const onDeleteApiKey = vi.fn();
    renderScreen(onDeleteApiKey);

    const appLanguageTrigger = (
      await screen.findAllByRole("button", {
        name: "English",
      })
    ).find((button) => !button.hasAttribute("tabindex"))!;
    await user.click(appLanguageTrigger);
    await user.click(
      screen
        .getAllByRole("button")
        .find((button) => button.textContent === "Tiếng Việt")!,
    );

    await waitFor(() => expect(changeLanguage).toHaveBeenCalledWith("vi"));

    await user.click(screen.getByRole("button", { name: "api:deleteApiKey" }));
    expect(screen.getByText("api:deleteApiKeyConfirm")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "api:confirmDelete" }));
    expect(onDeleteApiKey).toHaveBeenCalledTimes(1);
  }, 15_000);

  it("saves source and target language changes while enabled", async () => {
    const user = userEvent.setup();
    chromeMock.storage.sync.get.mockResolvedValue({
      sourceLangCode: "auto",
      translatedLangCode: "vi",
      extensionEnabled: true,
    });
    chromeMock.tabs.query.mockResolvedValue([]);
    checkPrivilegePage.mockResolvedValue(false);
    renderScreen();

    await screen.findByText("mainScreen:translate");

    const sourceTrigger = screen
      .getAllByRole("button")
      .find((button) => button.textContent?.includes("mainScreen:autoDetect"));
    expect(sourceTrigger).toBeInstanceOf(HTMLButtonElement);
    await user.click(sourceTrigger!);
    await user.type(
      screen.getAllByRole("textbox").find((input) => input.tabIndex === 0)!,
      "French",
    );
    await user.click(
      Array.from(sourceTrigger!.parentElement!.querySelectorAll("button")).find(
        (button) => button.textContent?.includes("languages:fr"),
      )!,
    );

    await waitFor(() =>
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        sourceLangCode: "fr",
      }),
    );

    const targetTrigger = screen
      .getByText("mainScreen:to")
      .parentElement?.querySelector("button");
    expect(targetTrigger).toBeInstanceOf(HTMLButtonElement);
    expect(targetTrigger).toHaveTextContent("languages:vi");
    await user.click(targetTrigger!);
    await user.type(
      screen.getAllByRole("textbox").find((input) => input.tabIndex === 0)!,
      "German",
    );
    await user.click(
      Array.from(targetTrigger!.parentElement!.querySelectorAll("button")).find(
        (button) => button.textContent?.includes("languages:de"),
      )!,
    );

    await waitFor(() =>
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        translatedLangCode: "de",
      }),
    );
    expect(screen.getAllByText("mainScreen:saved")).toHaveLength(2);
    expect(checkPrivilegePage).not.toHaveBeenCalled();
  }, 15_000);

  it("keeps rendering when settings or privilege checks fail", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    chromeMock.storage.sync.get.mockRejectedValueOnce(
      new Error("settings failed"),
    );
    chromeMock.tabs.query.mockRejectedValueOnce(new Error("tabs failed"));

    renderScreen();

    await waitFor(() =>
      expect(screen.getByText("mainScreen:translate")).toBeInTheDocument(),
    );
    expect(errorSpy).toHaveBeenCalledWith(
      "Failed to load settings from storage:",
      expect.any(Error),
    );
    expect(errorSpy).toHaveBeenCalledWith(
      "Failed to check privilege page:",
      expect.any(Error),
    );
    errorSpy.mockRestore();
  }, 15_000);
});
