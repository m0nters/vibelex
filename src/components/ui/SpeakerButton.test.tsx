import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ttsService } from "@/services";
import { SpeakerButton } from "./SpeakerButton";

vi.mock("@/services", () => ({
  ttsService: {
    speak: vi.fn(),
    stop: vi.fn(),
  },
}));

describe("SpeakerButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts speech with the supplied text and language", async () => {
    const user = userEvent.setup();
    render(<SpeakerButton word="hello" ttsCode="en-US" />);

    await user.click(screen.getByRole("button"));

    expect(ttsService.speak).toHaveBeenCalledWith(
      expect.objectContaining({
        text: "hello",
        ttsCode: "en-US",
        isSlow: false,
        onStart: expect.any(Function),
        onEnd: expect.any(Function),
        onError: expect.any(Function),
      }),
    );
    expect(screen.getByRole("button")).toHaveAttribute("title", "common:speak");
  });

  it("reflects speaking callbacks and stops active speech", async () => {
    const user = userEvent.setup();
    render(<SpeakerButton word="hello" ttsCode="en-US" />);

    await user.click(screen.getByRole("button"));
    const firstCall = vi.mocked(ttsService.speak).mock.calls[0][0];
    await act(async () => {
      firstCall.onStart?.(new Event("start") as SpeechSynthesisEvent);
    });

    expect(screen.getByRole("button")).toHaveAttribute("title", "common:stop");
    await user.click(screen.getByRole("button"));
    expect(ttsService.stop).toHaveBeenCalledOnce();
    expect(screen.getByRole("button")).toHaveAttribute("title", "common:speak");
  });

  it("clears playing state after end or error and alternates slow playback", async () => {
    const user = userEvent.setup();
    render(<SpeakerButton word="hello" ttsCode="en-US" />);

    await user.click(screen.getByRole("button"));
    const firstCall = vi.mocked(ttsService.speak).mock.calls[0][0];
    await act(async () => {
      firstCall.onStart?.(new Event("start") as SpeechSynthesisEvent);
      firstCall.onEnd?.(new Event("end") as SpeechSynthesisEvent);
    });

    await user.click(screen.getByRole("button"));
    expect(ttsService.speak).toHaveBeenLastCalledWith(
      expect.objectContaining({ isSlow: true }),
    );
    const secondCall = vi.mocked(ttsService.speak).mock.calls[1][0];
    await act(async () => {
      secondCall.onError?.(new Event("error") as SpeechSynthesisErrorEvent);
    });
    expect(screen.getByRole("button")).toHaveAttribute("title", "common:speak");
  });

  it("stops speech when unmounted", () => {
    const { unmount } = render(
      <SpeakerButton word="hello" ttsCode="en-US" />,
    );

    unmount();
    expect(ttsService.stop).toHaveBeenCalledOnce();
  });
});
