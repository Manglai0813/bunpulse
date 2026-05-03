import type { ApiErrorCode } from "./types";

export const buildApiSuccessResponse = <TData>(data: TData) => ({
  success: true as const,
  data,
});

export const buildApiErrorResponse = (code: ApiErrorCode, message: string) => ({
  success: false as const,
  error: {
    code,
    message,
  },
});
