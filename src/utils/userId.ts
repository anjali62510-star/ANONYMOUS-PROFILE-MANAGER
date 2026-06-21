const LOCAL_STORAGE_DEVICE_KEY = "anonymous_device_uuid";

/**
 * Gets the current stored Device ID from localStorage.
 */
export function getStoredDeviceId(): string | null {
  try {
    return localStorage.getItem(LOCAL_STORAGE_DEVICE_KEY);
  } catch (error) {
    console.warn("localStorage is not accessible, using temporary session storage", error);
    return null;
  }
}

/**
 * Persists a Device ID in localStorage.
 */
export function setStoredDeviceId(deviceId: string): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_DEVICE_KEY, deviceId);
  } catch (error) {
    console.warn("Could not write Device ID to localStorage", error);
  }
}

/**
 * Clears the Device ID to simulate a fresh visitor.
 */
export function clearStoredDeviceId(): void {
  try {
    localStorage.removeItem(LOCAL_STORAGE_DEVICE_KEY);
  } catch (err) {
    console.warn("Could not clear Device ID", err);
  }
}

/**
 * Generates a local fallback client-side UUID in case the API goes offline.
 */
export function generateClientUUID(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Establishes device identity with the backend.
 */
export async function establishDeviceIdentity(): Promise<string> {
  const existing = getStoredDeviceId();
  
  try {
    const response = await fetch("/api/device", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ deviceId: existing }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.device_id) {
        setStoredDeviceId(data.device_id);
        return data.device_id;
      }
    }
  } catch (error) {
    console.warn("[Identity] Failover: generating standard UUID v4 on client-side", error);
  }

  // Fallback to existing or a fallback Client UUID if API is down
  if (existing) return existing;
  const localUuid = generateClientUUID();
  setStoredDeviceId(localUuid);
  return localUuid;
}
