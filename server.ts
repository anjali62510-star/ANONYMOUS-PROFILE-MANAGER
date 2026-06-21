import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { dbInstance } from "./src/server/db.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON and URL-encoded body parser
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Request logs for tracking operations
  app.use((req, res, next) => {
    console.log(`[HTTP] ${req.method} ${req.url}`);
    next();
  });

  // REST API: POST /device -> create / verify device ID
  app.post(["/device", "/api/device"], (req, res) => {
    try {
      let { deviceId } = req.body;
      if (!deviceId || typeof deviceId !== "string" || !dbInstance.isValidUUID(deviceId)) {
        deviceId = crypto.randomUUID();
      }
      
      const device = dbInstance.verifyDevice(deviceId);
      return res.json({
        success: true,
        device_id: device.device_id,
        created_at: device.created_at,
      });
    } catch (error) {
      console.error("[API] Failed to verify device ID:", error);
      return res.status(500).json({ error: "Failed to verify or generate device identity" });
    }
  });

  // REST API: GET /profiles/:deviceId -> get all profiles under a device_id
  app.get(["/profiles/:deviceId", "/api/profiles/:deviceId"], (req, res) => {
    const { deviceId } = req.params;
    if (!deviceId || !dbInstance.isValidUUID(deviceId)) {
      return res.status(400).json({ error: "Invalid device ID format" });
    }

    try {
      const profiles = dbInstance.getProfilesByDevice(deviceId);
      return res.json({ success: true, profiles });
    } catch (error) {
      console.error(`[API] Error reading profiles for device ${deviceId}:`, error);
      return res.status(500).json({ error: "Failed to read device profiles" });
    }
  });

  // REST API: GET /profile/:profileId -> get a single profile
  app.get(["/profile/:profileId", "/api/profile/:profileId"], (req, res) => {
    const { profileId } = req.params;
    if (!profileId || !dbInstance.isValidUUID(profileId)) {
      return res.status(400).json({ error: "Invalid profile ID format" });
    }

    try {
      const profile = dbInstance.getProfile(profileId);
      if (!profile) {
        return res.status(404).json({ error: "Profile not found" });
      }
      return res.json({ success: true, profile });
    } catch (error) {
      console.error(`[API] Error reading profile ${profileId}:`, error);
      return res.status(500).json({ error: "Failed to fetch profile details" });
    }
  });

  // Helper validation function
  const validateProfileFields = (body: any) => {
    const { name, age, email, phone, address, bio } = body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      return "Name is required and cannot be blank.";
    }
    if (name.trim().length > 64) {
      return "Name cannot exceed 64 characters.";
    }

    const ageNum = parseInt(age, 10);
    if (isNaN(ageNum) || ageNum < 1 || ageNum > 150) {
      return "Age must be a valid option between 1 and 150.";
    }

    const emailStr = String(email || "").trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailStr || !emailRegex.test(emailStr)) {
      return "A correct, valid email address is required.";
    }

    const phoneStr = phone ? String(phone).trim() : "";
    if (phoneStr.length > 0) {
      if (!/^\d+$/.test(phoneStr)) {
        return "Phone number must contain digits only. No alphabets, spaces, symbols, or country codes allowed.";
      }
      if (phoneStr.length !== 10) {
        return "Phone number must be exactly 10 digits long.";
      }
    }
    if (address && String(address).trim().length > 250) {
      return "Address cannot exceed 250 characters.";
    }
    if (bio && String(bio).trim().length > 500) {
      return "Biography cannot exceed 500 characters.";
    }

    return null;
  };

  // REST API: POST /profile -> create new profile under device ID
  app.post(["/profile", "/api/profile"], (req, res) => {
    const { device_id, name, age, email, phone, address, bio } = req.body;

    if (!device_id || !dbInstance.isValidUUID(device_id)) {
      return res.status(400).json({ error: "A valid Device ID (UUID) is required." });
    }

    const validationError = validateProfileFields(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    try {
      // Prevent duplicate email only within the same Device identity profiles list! (as requested)
      const existingProfiles = dbInstance.getProfilesByDevice(device_id);
      const emailLower = String(email).trim().toLowerCase();
      const hasDuplicateEmail = existingProfiles.some((p) => p.email === emailLower);
      
      if (hasDuplicateEmail) {
        return res.status(400).json({
          error: `Another profile on this device is already using the email address: ${emailLower}`
        });
      }

      const profileId = crypto.randomUUID();
      const newProfile = dbInstance.createProfile(profileId, device_id, {
        name,
        age: parseInt(age, 10),
        email,
        phone,
        address,
        bio,
      });

      return res.status(201).json({
        success: true,
        message: "Profile registered successfully!",
        profile: newProfile,
      });
    } catch (error) {
      console.error("[API] Error creating profile:", error);
      return res.status(500).json({ error: "Failed to persist profile details." });
    }
  });

  // REST API: PUT /profile/:profileId -> update profile
  app.put(["/profile/:profileId", "/api/profile/:profileId"], (req, res) => {
    const { profileId } = req.params;
    const { name, age, email, phone, address, bio } = req.body;

    if (!profileId || !dbInstance.isValidUUID(profileId)) {
      return res.status(400).json({ error: "Invalid profile ID format." });
    }

    const validationError = validateProfileFields(req.body);
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    try {
      const existingProfile = dbInstance.getProfile(profileId);
      if (!existingProfile) {
        return res.status(404).json({ error: "Profile not found to update." });
      }

      // If they changed the email, let's verify it doesn't conflict with other profiles on the same device
      const emailLower = String(email).trim().toLowerCase();
      if (existingProfile.email !== emailLower) {
        const deviceProfiles = dbInstance.getProfilesByDevice(existingProfile.device_id);
        const hasConflict = deviceProfiles.some((p) => p.profile_id !== profileId && p.email === emailLower);
        if (hasConflict) {
          return res.status(400).json({
            error: `Another profile on this device is already registered with the email address: ${emailLower}`
          });
        }
      }

      const updatedProfile = dbInstance.updateProfile(profileId, {
        name,
        age: parseInt(age, 10),
        email,
        phone,
        address,
        bio,
      });

      return res.json({
        success: true,
        message: "Profile updated successfully!",
        profile: updatedProfile,
      });
    } catch (error) {
      console.error(`[API] Error updating profile ${profileId}:`, error);
      return res.status(500).json({ error: "Failed to update profile details." });
    }
  });

  // REST API: DELETE /profile/:profileId -> delete profile
  app.delete(["/profile/:profileId", "/api/profile/:profileId"], (req, res) => {
    const { profileId } = req.params;
    if (!profileId || !dbInstance.isValidUUID(profileId)) {
      return res.status(400).json({ error: "Invalid profile ID format." });
    }

    try {
      const deleted = dbInstance.deleteProfile(profileId);
      if (!deleted) {
        return res.status(404).json({ error: "Profile to delete was not found." });
      }

      return res.json({
        success: true,
        message: "Profile was deleted successfully!"
      });
    } catch (error) {
      console.error(`[API] Error deleting profile ${profileId}:`, error);
      return res.status(500).json({ error: "Failed to delete profile from database." });
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // Vite development or production hosting middleware
  if (process.env.NODE_ENV !== "production") {
    console.log("[DevServer] Mounting Vite dev middleware");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("[ProdServer] Serving production static files");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Success] Server running on http://0.0.0.0:${PORT}`);
    console.log(`[EnvMode] Running in ${process.env.NODE_ENV || "development"} mode`);
  });
}

startServer().catch((err) => {
  console.error("[Fatal] Failed to start user profiles server:", err);
});
