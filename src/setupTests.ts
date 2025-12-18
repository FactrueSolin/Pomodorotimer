import "@testing-library/jest-dom";
import { vi } from "vitest";

// Mock Tauri APIs used in the app so that hooks/components can run in tests
vi.mock("@tauri-apps/api/core", () => {
  return {
    invoke: vi.fn(),
  };
});

vi.mock("@tauri-apps/api/event", () => {
  return {
    listen: vi.fn(async () => {
      return () => {};
    }),
  };
});
