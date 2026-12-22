import { chromeMock } from "@/test/chromeMock";
import { checkPrivilegePage } from "./checkPrivilegePage";

describe("checkPrivilegePage", () => {
  it("returns false when script execution is allowed", async () => {
    chromeMock.scripting.executeScript.mockResolvedValueOnce([]);

    await expect(checkPrivilegePage(42)).resolves.toBe(false);
    expect(chrome.scripting.executeScript).toHaveBeenCalledWith({
      target: { tabId: 42 },
      func: expect.any(Function),
    });
  });

  it("returns true when Chrome rejects script execution", async () => {
    chromeMock.scripting.executeScript.mockRejectedValueOnce(
      new Error("restricted page"),
    );

    await expect(checkPrivilegePage(42)).resolves.toBe(true);
  });
});
