import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createInstance } from "i18next";
import { I18nextProvider } from "react-i18next";
import { vi } from "vitest";
import { chromeMock } from "@/test/chromeMock";
import common from "../../../public/locales/en/common.json";
import popupHtml from "../../../updated.html?raw";
import { UpdateScreen } from "./UpdateScreen";

// Exercise interpolation with the packaged locale instead of the key-only mock.
vi.unmock("react-i18next");

describe("UpdateScreen", () => {
  const i18n = createInstance();

  beforeAll(async () => {
    await i18n.init({ lng: "en", resources: { en: { common } } });
  });

  afterEach(() => {
    chromeMock.runtime.getManifest.mockReset();
    vi.restoreAllMocks();
  });

  it("reserves the toolbar popup size before the screen loads", () => {
    const popup = new DOMParser().parseFromString(popupHtml, "text/html");
    expect(popup.documentElement.style.width).toBe("25rem");
    expect(popup.documentElement.style.height).toBe("15rem");
    expect(popup.body.style.margin).toBe("0px");
  });

  it("displays the installed version with a single icon-only close button", async () => {
    const user = userEvent.setup();
    const close = vi.spyOn(window, "close").mockImplementation(() => {});
    chromeMock.runtime.getManifest.mockReturnValue({ version: "2.10.3.4" });
    render(
      <I18nextProvider i18n={i18n}>
        <UpdateScreen />
      </I18nextProvider>,
    );

    expect(
      screen.getByRole("heading", { name: common.updateTitle }),
    ).toBeVisible();
    expect(screen.getByText(/2\.10\.3\.4/)).toBeVisible();
    const button = screen.getByRole("button");
    expect(button).toHaveAccessibleName(common.close);
    expect(button).not.toHaveTextContent(common.close);
    expect(button.querySelector('svg[aria-hidden="true"]')).toBeInTheDocument();
    await user.click(button);
    expect(close).toHaveBeenCalledOnce();
  });
});
