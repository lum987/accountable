import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_KEY, applyTheme, readTheme, saveTheme, useTheme } from "./theme";

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe("readTheme", () => {
  it("is light when nothing is saved", () => {
    expect(readTheme()).toBe("light");
  });

  it("reads a saved dark mode", () => {
    window.localStorage.setItem(THEME_KEY, "dark");
    expect(readTheme()).toBe("dark");
  });

  it("falls back to light for a value it doesn't know", () => {
    window.localStorage.setItem(THEME_KEY, "sepia");
    expect(readTheme()).toBe("light");
  });

  it("is light when storage can't be read", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Blocked", "SecurityError");
    });
    expect(readTheme()).toBe("light");
  });
});

describe("saveTheme", () => {
  it("saves the choice", () => {
    saveTheme("dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");
  });

  it("doesn't throw when storage is full or blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(() => saveTheme("dark")).not.toThrow();
  });
});

describe("applyTheme", () => {
  it("sets data-theme on the page", () => {
    applyTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});

describe("useTheme", () => {
  it("starts from the saved mode", () => {
    window.localStorage.setItem(THEME_KEY, "dark");
    const { result } = renderHook(() => useTheme());
    expect(result.current[0]).toBe("dark");
  });

  it("switches, applies and saves the new mode each time it's toggled", () => {
    const { result } = renderHook(() => useTheme());

    act(() => result.current[1]());
    expect(result.current[0]).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("dark");

    act(() => result.current[1]());
    expect(result.current[0]).toBe("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(window.localStorage.getItem(THEME_KEY)).toBe("light");
  });
});
