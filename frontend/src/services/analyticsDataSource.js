import { HOSPITAL_CLIENT_ID } from "./hospitalClient";

const analyticsApiBase = import.meta.env.VITE_ANALYTICS_API_BASE_URL?.trim().replace(/\/+$/, "");

export async function loadAnalyticsResource(resource, sampleData) {
  if (analyticsApiBase) {
    const response = await fetch(`${analyticsApiBase}/analytics/${resource}`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    if (!response.ok) {
      throw new Error(`Analytics request failed for ${resource} (${response.status}).`);
    }
    const payload = await response.json();
    if (payload?.dataSource === "SAMPLE DATA") {
      throw new Error(`The analytics API returned sample data for ${resource}; refusing to mix it with live data.`);
    }
    if (payload?.clientId && payload.clientId !== HOSPITAL_CLIENT_ID) {
      throw new Error(`The analytics API returned data for a different hospital client (${resource}).`);
    }
    return { ...payload, dataSource: "LIVE DATA" };
  }

  if (HOSPITAL_CLIENT_ID !== "demo" || sampleData?.clientId !== HOSPITAL_CLIENT_ID) {
    throw new Error("Analytics are unavailable for this hospital. Configure a tenant-authorized analytics API.");
  }
  if (sampleData.dataSource !== "SAMPLE DATA") {
    throw new Error(`The local analytics fixture for ${resource} is not labeled as sample data.`);
  }
  return sampleData;
}
