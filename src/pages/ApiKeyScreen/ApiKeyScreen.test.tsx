import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ApiKeyScreen } from "./ApiKeyScreen";

const changeLanguage = vi.hoisted(() => vi.fn());
vi.mock("@/config", () => ({ changeLanguage }));

const renderScreen = (onApiKeySubmit = vi.fn()) =>
  render(
    <MemoryRouter>
      <ApiKeyScreen onApiKeySubmit={onApiKeySubmit} />
    </MemoryRouter>,
  );

describe("ApiKeyScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chrome.storage.sync.set.mockResolvedValue(undefined);
    chrome.tabs.query.mockResolvedValue([{ id: 7 }, {}, { id: 0 }]);
    chrome.tabs.sendMessage.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("submits an API key without format validation", async () => {
    const user = userEvent.setup();
    const onApiKeySubmit = vi.fn();
    renderScreen(onApiKeySubmit);

    const input = screen.getByPlaceholderText("api:enterApiKey");
    const apiKey = "provider-key-format-that-may-change";
    await user.type(input, apiKey);
    await user.click(
      screen.getByRole("button", { name: "api:saveAndContinue" }),
    );

    await waitFor(() => {
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        geminiApiKey: apiKey,
        extensionEnabled: true,
      });
      expect(onApiKeySubmit).toHaveBeenCalledWith(apiKey);
    });
  });

  it("trims the entered API key before saving and submitting", async () => {
    const user = userEvent.setup();
    const onApiKeySubmit = vi.fn();
    renderScreen(onApiKeySubmit);

    const enteredKey = "  provider-key-with-surrounding-whitespace  ";
    const trimmedKey = enteredKey.trim();
    await user.type(screen.getByPlaceholderText("api:enterApiKey"), enteredKey);
    await user.click(
      screen.getByRole("button", { name: "api:saveAndContinue" }),
    );

    await waitFor(() => {
      expect(chrome.storage.sync.set).toHaveBeenCalledWith({
        geminiApiKey: trimmedKey,
        extensionEnabled: true,
      });
      expect(onApiKeySubmit).toHaveBeenCalledWith(trimmedKey);
    });
    expect(chrome.tabs.query).toHaveBeenCalledWith({});
    expect(chrome.tabs.sendMessage).toHaveBeenCalledWith(7, {
      type: "EXTENSION_TOGGLE",
      enabled: true,
    });
  });

  it("still continues when Chrome storage cannot save the key", async () => {
    const user = userEvent.setup();
    const onApiKeySubmit = vi.fn();
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    chrome.storage.sync.set.mockRejectedValueOnce(new Error("storage failed"));
    renderScreen(onApiKeySubmit);

    const apiKey = "provider-key-storage-failure";
    await user.type(screen.getByPlaceholderText("api:enterApiKey"), apiKey);
    await user.click(
      screen.getByRole("button", { name: "api:saveAndContinue" }),
    );

    await waitFor(() => expect(onApiKeySubmit).toHaveBeenCalledWith(apiKey));
    expect(errorSpy).toHaveBeenCalledWith(
      "Failed to save API key to storage:",
      expect.any(Error),
    );
  });

  it("changes the application language and shows the saved indicator", async () => {
    const user = userEvent.setup();
    renderScreen();

    const dropdown = screen
      .getAllByRole("button", { name: "English" })
      .find((button) => !button.hasAttribute("tabindex"))!;
    await user.click(dropdown);
    await user.click(
      screen
        .getAllByRole("button")
        .find((button) => button.textContent === "Tiếng Việt")!,
    );

    await waitFor(() => {
      expect(changeLanguage).toHaveBeenCalledWith("vi");
      expect(screen.getByText("mainScreen:saved")).toBeInTheDocument();
    });
  });
});
