import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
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
    chromeMock.storage.sync.set.mockResolvedValue(undefined);
    chromeMock.tabs.query.mockResolvedValue([{ id: 7 }, {}, { id: 0 }]);
    chromeMock.tabs.sendMessage.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reveals and scrolls to the guide without submitting or clearing the key", async () => {
    const user = userEvent.setup();
    const onApiKeySubmit = vi.fn();
    renderScreen(onApiKeySubmit);

    const input = screen.getByLabelText("api:geminiApiKey");
    const toggle = screen.getByRole("button", { name: "api:seeGuide" });
    const guide = document.getElementById(
      toggle.getAttribute("aria-controls")!,
    );
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(guide).toHaveAttribute("inert");
    expect(
      screen.queryByRole("heading", { name: "api:howToGetApiKey" }),
    ).not.toBeInTheDocument();

    await user.type(input, "draft-key");
    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(guide).not.toHaveAttribute("inert");
    expect(guide).toContainElement(
      screen.getByRole("heading", { name: "api:howToGetApiKey" }),
    );
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ block: "nearest" }),
    );

    await user.click(screen.getByRole("button", { name: "api:hideGuide" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(guide).toHaveAttribute("inert");
    expect(guide).toHaveAttribute("aria-hidden", "true");
    expect(input).toHaveValue("draft-key");
    expect(chrome.storage.sync.set).not.toHaveBeenCalled();
    expect(onApiKeySubmit).not.toHaveBeenCalled();
  });

  it("keeps the guide open on outside clicks and Escape until the toggle is activated", async () => {
    const user = userEvent.setup();
    renderScreen();

    const toggle = screen.getByRole("button", { name: "api:seeGuide" });
    toggle.focus();
    await user.keyboard("{Enter}");
    await user.click(screen.getByText("api:apiKeyStep1"));

    const input = screen.getByLabelText("api:geminiApiKey");
    await user.type(input, "draft-key");
    await user.keyboard("{Escape}");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(input).toHaveFocus();

    await user.click(screen.getByText("mainScreen:appLanguage"));
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("button", { name: "api:hideGuide" }));
    expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  it("restores the popup scroll position captured before each expansion", async () => {
    const user = userEvent.setup();
    const { container } = renderScreen();
    const popup = container.firstElementChild!;
    const toggle = screen.getByRole("button", { name: "api:seeGuide" });

    for (const originalTop of [47, 0]) {
      popup.scrollTop = originalTop;
      await user.click(toggle);
      popup.scrollTop = 135;
      await user.click(toggle);
      expect(popup.scrollTop).toBe(originalTop);
    }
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
    chromeMock.storage.sync.set.mockRejectedValueOnce(
      new Error("storage failed"),
    );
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
