import { describe, expect, test } from "bun:test";
import {
  buildApiErrorResponse,
  buildApiSuccessResponse,
} from "../../packages/shared/src/responses";

describe("buildApiSuccessResponse", () => {
  test("成功応答の共通形を作る", () => {
    expect(
      buildApiSuccessResponse({
        service: "bunpulse-api",
      }),
    ).toEqual({
      success: true,
      data: {
        service: "bunpulse-api",
      },
    });
  });
});

describe("buildApiErrorResponse", () => {
  test("失敗応答の共通形を作る", () => {
    expect(buildApiErrorResponse("INTERNAL_ERROR", "boom")).toEqual({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "boom",
      },
    });
  });
});
