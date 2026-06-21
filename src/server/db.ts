import fs from "fs";
import path from "path";

// Relation model declarations matching MySQL tables
export interface DeviceRow {
  device_id: string; // Primary Key (UUID)
  created_at: string; // TIMESTAMP
}

export interface ProfileRow {
  profile_id: string; // Primary Key (UUID)
  device_id: string; // Foreign Key
  name: string; // VARCHAR
  age: number; // INT
  email: string; // VARCHAR
  phone: string; // VARCHAR, optional
  address: string; // TEXT, optional
  bio: string; // TEXT, optional
  created_at: string; // TIMESTAMP
  updated_at: string; // TIMESTAMP
}

export interface DatabaseSchema {
  devices: DeviceRow[];
  profiles: ProfileRow[];
}

class UserProfileDatabase {
  private filePath: string;
  private schema: DatabaseSchema = { devices: [], profiles: [] };

  constructor() {
    this.filePath = path.join(process.cwd(), "profiles-relational-db.json");
    this.loadDatabase();
  }

  /**
   * Loads the database from disk into memory.
   */
  private loadDatabase() {
    try {
      if (fs.existsSync(this.filePath)) {
        const rawData = fs.readFileSync(this.filePath, "utf-8");
        this.schema = JSON.parse(rawData);
        if (!this.schema.devices) this.schema.devices = [];
        if (!this.schema.profiles) this.schema.profiles = [];
      } else {
        this.saveDatabase();
        console.log(`[Database] Initialized empty multi-profile database at ${this.filePath}`);
      }
    } catch (error) {
      console.error("[Database] Error loading relational database. Setting default schema.", error);
      this.schema = { devices: [], profiles: [] };
    }
  }

  /**
   * Persists database state to disk schema mapping.
   */
  private saveDatabase() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.schema, null, 2), "utf-8");
    } catch (error) {
      console.error("[Database] Error writing database to disk:", error);
    }
  }

  /**
   * Registers/verifies a device session with unique UUID.
   */
  public verifyDevice(deviceId: string): DeviceRow {
    this.loadDatabase();
    
    let device = this.schema.devices.find((d) => d.device_id === deviceId);
    if (!device) {
      device = {
        device_id: deviceId,
        created_at: new Date().toISOString(),
      };
      this.schema.devices.push(device);
      this.saveDatabase();
      console.log(`[Database] Registered new unique Device Session: ${deviceId}`);
    }
    return device;
  }

  /**
   * Retrieves all profiles linked with a special Device UUID.
   */
  public getProfilesByDevice(deviceId: string): ProfileRow[] {
    this.loadDatabase();
    return this.schema.profiles.filter((p) => p.device_id === deviceId);
  }

  /**
   * Retrieves a single profile by standard UUID primary key.
   */
  public getProfile(profileId: string): ProfileRow | null {
    this.loadDatabase();
    const profile = this.schema.profiles.find((p) => p.profile_id === profileId);
    return profile || null;
  }

  /**
   * Creates a new profile row item in the table linked to a device.
   */
  public createProfile(
    profileId: string,
    deviceId: string,
    fields: {
      name: string;
      age: number;
      email: string;
      phone?: string;
      address?: string;
      bio?: string;
    }
  ): ProfileRow {
    this.loadDatabase();
    
    const timestamp = new Date().toISOString();
    const newProfile: ProfileRow = {
      profile_id: profileId,
      device_id: deviceId,
      name: fields.name.trim(),
      age: Number(fields.age),
      email: fields.email.trim().toLowerCase(),
      phone: (fields.phone || "").trim(),
      address: (fields.address || "").trim(),
      bio: (fields.bio || "").trim(),
      created_at: timestamp,
      updated_at: timestamp,
    };

    this.schema.profiles.push(newProfile);
    this.saveDatabase();
    console.log(`[Database] Created Profile ${profileId} under Device ID ${deviceId}`);
    return newProfile;
  }

  /**
   * Updates an existing profile row schema content.
   */
  public updateProfile(
    profileId: string,
    fields: {
      name: string;
      age: number;
      email: string;
      phone?: string;
      address?: string;
      bio?: string;
    }
  ): ProfileRow | null {
    this.loadDatabase();

    const index = this.schema.profiles.findIndex((p) => p.profile_id === profileId);
    if (index === -1) return null;

    const existing = this.schema.profiles[index];
    const timestamp = new Date().toISOString();

    const updatedProfile: ProfileRow = {
      ...existing,
      name: fields.name.trim(),
      age: Number(fields.age),
      email: fields.email.trim().toLowerCase(),
      phone: (fields.phone || "").trim(),
      address: (fields.address || "").trim(),
      bio: (fields.bio || "").trim(),
      updated_at: timestamp,
    };

    this.schema.profiles[index] = updatedProfile;
    this.saveDatabase();
    console.log(`[Database] Updated Profile ${profileId}`);
    return updatedProfile;
  }

  /**
   * Deletes a profile from the profiles list.
   */
  public deleteProfile(profileId: string): boolean {
    this.loadDatabase();
    const initialCount = this.schema.profiles.length;
    this.schema.profiles = this.schema.profiles.filter((p) => p.profile_id !== profileId);
    
    if (this.schema.profiles.length < initialCount) {
      this.saveDatabase();
      console.log(`[Database] Deleted Profile ${profileId}`);
      return true;
    }
    return false;
  }

  /**
   * Soft checking of id formatting.
   */
  public isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }
}

export const dbInstance = new UserProfileDatabase();
