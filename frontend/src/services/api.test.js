import { AxiosError } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";
import api, { resolveApiBaseUrl } from "./api";

const defaultAdapter = api.defaults.adapter;

describe("API error handling", () => {
  afterEach(() => {
    api.defaults.adapter = defaultAdapter;
    vi.restoreAllMocks();
  });

  it("uses configured production API URLs and rejects missing production configuration", () => {
    expect(resolveApiBaseUrl("https://api.example.com/", undefined)).toBe("https://api.example.com");
    expect(() => resolveApiBaseUrl("", undefined)).toThrow("VITE_API_URL must be configured");
  });

  it("uses the local backend fallback only during development", () => {
    expect(resolveApiBaseUrl("", "http://127.0.0.1:8000")).toBe("http://127.0.0.1:8000");
  });

  it("converts FastAPI validation details to a readable message", async () => {
    api.defaults.adapter = async (config) => {
      throw new AxiosError(
        "Request failed",
        AxiosError.ERR_BAD_REQUEST,
        config,
        null,
        {
          status: 422,
          data: { detail: [{ loc: ["body", "password"], msg: "Password is too short." }] },
          headers: {},
          config,
        },
      );
    };

    await expect(api.post("/auth/register", {})).rejects.toMatchObject({
      message: "password: Password is too short.",
    });
  });

  it("clears the token and emits an unauthorized event on 401", async () => {
    const unauthorized = vi.fn();
    window.addEventListener("librachat:unauthorized", unauthorized);
    localStorage.setItem("librachat_token", "expired-token");
    api.defaults.adapter = async (config) => {
      throw new AxiosError(
        "Unauthorized",
        AxiosError.ERR_BAD_REQUEST,
        config,
        null,
        { status: 401, data: { detail: "Invalid token." }, headers: {}, config },
      );
    };

    await expect(api.get("/auth/me")).rejects.toBeDefined();
    expect(localStorage.getItem("librachat_token")).toBeNull();
    expect(unauthorized).toHaveBeenCalledOnce();
    window.removeEventListener("librachat:unauthorized", unauthorized);
  });
});
