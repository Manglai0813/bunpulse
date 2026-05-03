import { type SystemStatusSuccessResponse, systemStatusResponseSchema } from "@bunpulse/shared";
import { getApiBaseUrl } from "./bootstrap";

export const parseSystemStatusResponse = (responseJson: unknown): SystemStatusSuccessResponse => {
  const parsedResponse = systemStatusResponseSchema.safeParse(responseJson);

  if (!parsedResponse.success) {
    throw new Error("Invalid system status response");
  }

  if (!parsedResponse.data.success) {
    throw new Error(parsedResponse.data.error.message);
  }

  return parsedResponse.data;
};

export const fetchSystemStatus = async (
  apiBaseUrl = getApiBaseUrl(),
): Promise<SystemStatusSuccessResponse> => {
  const response = await fetch(`${apiBaseUrl}/api/v1/system/status`);

  if (!response.ok) {
    throw new Error("Failed to load system status");
  }

  const responseJson: unknown = await response.json();
  return parseSystemStatusResponse(responseJson);
};
