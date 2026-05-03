import { type BootstrapSuccessResponse, bootstrapResponseSchema } from "@bunpulse/shared";
import { webConfig } from "../config";

export const getApiBaseUrl = () => webConfig.apiBaseUrl;

export const getWebSocketUrl = (apiBaseUrl?: string) => {
  const configuredUrl = webConfig.webSocketUrl;
  if (!apiBaseUrl && configuredUrl) {
    return configuredUrl;
  }

  const resolvedApiBaseUrl = apiBaseUrl ?? getApiBaseUrl();
  const url = new URL(resolvedApiBaseUrl);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = "/ws";
  url.search = "";
  url.hash = "";
  return url.toString();
};

export const parseMarketBootstrapResponse = (responseJson: unknown): BootstrapSuccessResponse => {
  const parsedResponse = bootstrapResponseSchema.safeParse(responseJson);

  if (!parsedResponse.success) {
    throw new Error("Invalid market bootstrap response");
  }

  if (!parsedResponse.data.success) {
    throw new Error(parsedResponse.data.error.message);
  }

  return parsedResponse.data;
};

export const fetchMarketBootstrap = async (
  apiBaseUrl = getApiBaseUrl(),
): Promise<BootstrapSuccessResponse> => {
  const response = await fetch(`${apiBaseUrl}/api/v1/market/bootstrap`);

  if (!response.ok) {
    throw new Error("Failed to load market bootstrap");
  }

  const responseJson: unknown = await response.json();
  return parseMarketBootstrapResponse(responseJson);
};
