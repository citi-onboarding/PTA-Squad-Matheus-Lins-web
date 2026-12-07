import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

type MotionModule = {
  MOTION_STORAGE_KEY: string;
  useMotionPreference: () => {
    motion: boolean;
    setMotion: (on: boolean) => void;
  };
};

// Loaded through a glob so a missing module fails on an assertion (Red).
const modules = import.meta.glob<MotionModule>("../motion-preference.ts");

async function load(): Promise<MotionModule> {
  const entry = modules["../motion-preference.ts"];
  expect(entry, "the motion preference module must exist").toBeDefined();
  return entry!();
}

/** The system reduced-motion preference, through `matchMedia`. */
function systemReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reduce : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.classList.remove("rm");
});

describe("MR2-06 motion preference and the Movimento switch", () => {
  it("is off by default when the system asks for reduced motion, with html.rm", async () => {
    systemReducedMotion(true);
    const { useMotionPreference } = await load();

    const { result } = renderHook(() => useMotionPreference());

    expect(result.current.motion).toBe(false);
    expect(document.documentElement).toHaveClass("rm");
  });

  it("is on by default when the system does not ask for reduced motion", async () => {
    systemReducedMotion(false);
    const { useMotionPreference } = await load();

    const { result } = renderHook(() => useMotionPreference());

    expect(result.current.motion).toBe(true);
    expect(document.documentElement).not.toHaveClass("rm");
  });

  it("lets the switch turn motion on over the system's reduced motion", async () => {
    systemReducedMotion(true);
    const { useMotionPreference, MOTION_STORAGE_KEY } = await load();
    const { result } = renderHook(() => useMotionPreference());

    act(() => result.current.setMotion(true));

    expect(result.current.motion).toBe(true);
    expect(document.documentElement).not.toHaveClass("rm");
    expect(localStorage.getItem(MOTION_STORAGE_KEY)).toBe("on");
  });

  it("remembers the switch's choice after a reload", async () => {
    systemReducedMotion(true);
    const { useMotionPreference, MOTION_STORAGE_KEY } = await load();
    const first = renderHook(() => useMotionPreference());

    act(() => first.result.current.setMotion(false));
    act(() => first.result.current.setMotion(true));

    expect(first.result.current.motion).toBe(true);
    expect(document.documentElement).not.toHaveClass("rm");
    expect(localStorage.getItem(MOTION_STORAGE_KEY)).toBe("on");
    first.unmount();

    // A reload: a new render reads the stored choice, not the system.
    const second = renderHook(() => useMotionPreference());
    expect(second.result.current.motion).toBe(true);
  });

  it("turns motion off through the switch when the system allows motion", async () => {
    systemReducedMotion(false);
    const { useMotionPreference, MOTION_STORAGE_KEY } = await load();
    const { result } = renderHook(() => useMotionPreference());

    act(() => result.current.setMotion(false));

    expect(result.current.motion).toBe(false);
    expect(document.documentElement).toHaveClass("rm");
    expect(localStorage.getItem(MOTION_STORAGE_KEY)).toBe("off");
  });
});
