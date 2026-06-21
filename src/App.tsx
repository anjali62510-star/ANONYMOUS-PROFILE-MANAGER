import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  Sparkles,
  Loader2,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  RefreshCw,
  Search,
  ArrowUpDown,
  Trash2,
  Edit2,
  UserPlus,
  Eye,
  Plus,
  User,
  Info
} from "lucide-react";
import { UserProfile } from "./types.ts";
import { establishDeviceIdentity, clearStoredDeviceId } from "./utils/userId.ts";
import IdentityDisplay from "./components/IdentityDisplay.tsx";
import ProfileForm from "./components/ProfileForm.tsx";
import ProfileCard from "./components/ProfileCard.tsx";

export default function App() {
  // Identities
  const [deviceId, setDeviceId] = useState<string>("");
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState<UserProfile | null>(null);

  // Filters & Sorting state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "a-z" | "z-a">("newest");

  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isProfilesLoading, setIsProfilesLoading] = useState(false);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  // Form tab visibility (for smaller screens) - shows form or database details view
  const [showCreateOrEditForm, setShowCreateOrEditForm] = useState<boolean>(false);

  // Notification Toast state
  const [notification, setNotification] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  const triggerToast = (message: string, type: "success" | "error" = "success") => {
    setNotification({ message, type });
  };

  // Safe notification timeouts
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Loads the complete profiles database list from server API
  const fetchDeviceProfiles = async (targetDeviceId: string, autoSelectNewest = false) => {
    setIsProfilesLoading(true);
    try {
      const res = await fetch(`/api/profiles/${targetDeviceId}`);
      if (res.ok) {
        const bodyData = await res.json();
        const profilesList: UserProfile[] = bodyData.profiles || [];
        setProfiles(profilesList);

        // Auto selection management
        if (profilesList.length > 0) {
          if (autoSelectNewest) {
            // Find the profile featuring the latest timestamp
            const sortedByCreated = [...profilesList].sort(
              (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );
            setSelectedProfileId(sortedByCreated[0].profile_id);
          } else if (!selectedProfileId || !profilesList.some(p => p.profile_id === selectedProfileId)) {
            setSelectedProfileId(profilesList[0].profile_id);
          }
        } else {
          setSelectedProfileId(null);
        }
      } else {
        triggerToast("Failed to sync profile directory from server", "error");
      }
    } catch (err) {
      console.error("[App] Loading profiles list failed:", err);
      triggerToast("Network link failed. Could not sync with MySQL database.", "error");
    } finally {
      setIsProfilesLoading(false);
    }
  };

  // Initialize the session on startup
  const bootstrapSession = async (resetDevice = false) => {
    setIsLoadingSession(true);
    if (resetDevice) {
      clearStoredDeviceId();
      setSelectedProfileId(null);
      setEditingProfile(null);
      setShowCreateOrEditForm(false);
    }

    try {
      const activeDeviceId = await establishDeviceIdentity();
      setDeviceId(activeDeviceId);
      await fetchDeviceProfiles(activeDeviceId, true);
    } catch (err) {
      console.error("[App] Failed to establish Device Identity:", err);
      triggerToast("Error linking Device ID system.", "error");
    } finally {
      setIsLoadingSession(false);
    }
  };

  useEffect(() => {
    bootstrapSession();
  }, []);

  // Save profile callback: works for both CREATING and UPDATING
  const handleSaveProfile = async (fields: Omit<UserProfile, "profile_id" | "device_id" | "created_at" | "updated_at">): Promise<boolean> => {
    setIsSubmittingForm(true);
    
    try {
      if (editingProfile) {
        // UPDATE MODE (PUT request)
        const updatedEndpoint = `/api/profile/${editingProfile.profile_id}`;
        const response = await fetch(updatedEndpoint, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(fields),
        });

        const bodyData = await response.json();
        if (!response.ok) {
          triggerToast(bodyData.error || "Could not update profile fields.", "error");
          return false;
        }

        triggerToast(bodyData.message || "Profile credentials updated successfully.");
        setEditingProfile(null); // Clear editing mode
        setShowCreateOrEditForm(false);
        // Refresh profiles directory
        await fetchDeviceProfiles(deviceId);
        setSelectedProfileId(bodyData.profile.profile_id);
        return true;
      } else {
        // CREATE MODE (POST request)
        const response = await fetch("/api/profile", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            device_id: deviceId,
            ...fields,
          }),
        });

        const bodyData = await response.json();
        if (!response.ok) {
          triggerToast(bodyData.error || "Required inputs could not be submitted.", "error");
          return false;
        }

        triggerToast(bodyData.message || "Unique profile credential recorded successfully.");
        setShowCreateOrEditForm(false);
        // Refresh and select the newly created profile
        await fetchDeviceProfiles(deviceId, true);
        return true;
      }
    } catch (err) {
      console.error("[App] Saving profile failed:", err);
      triggerToast("Connection error while writing to MySQL db.", "error");
      return false;
    } finally {
      setIsSubmittingForm(false);
    }
  };

  // Delete profile operation
  const handleDeleteProfile = async (profileId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this anonymous credential row?")) {
      return;
    }

    try {
      const response = await fetch(`/api/profile/${profileId}`, {
        method: "DELETE",
      });

      const bodyData = await response.json();
      if (!response.ok) {
        triggerToast(bodyData.error || "Failed to remove the target profile.", "error");
        return;
      }

      triggerToast(bodyData.message || "Profile was removed successfully.");
      
      // Clear states if deleted item was selected/edited
      if (selectedProfileId === profileId) {
        setSelectedProfileId(null);
      }
      if (editingProfile?.profile_id === profileId) {
        setEditingProfile(null);
      }

      // Sync updated data
      await fetchDeviceProfiles(deviceId);
    } catch (err) {
      console.error("[App] Deleting profile failed:", err);
      triggerToast("Db communications error.", "error");
    }
  };

  // Start editing mode for selected profile
  const handleTriggerEdit = (profile: UserProfile) => {
    setEditingProfile(profile);
    setShowCreateOrEditForm(true);
  };

  // Cancels active editing action
  const handleCancelEditing = () => {
    setEditingProfile(null);
    setShowCreateOrEditForm(false);
  };

  // Starts brand-new item creation
  const handleTriggerCreate = () => {
    setEditingProfile(null);
    setShowCreateOrEditForm(true);
  };

  // Quick refresh mechanism
  const handleManualSyncReload = async () => {
    if (!deviceId) return;
    triggerToast("Refetching profiles from relational database...");
    await fetchDeviceProfiles(deviceId);
  };

  // Simulated browser identity wipe-out
  const handleSimulatedWipe = async () => {
    if (
      window.confirm(
        "Warning: This will clear the Device Identity cookie from localStorage, simulating a completely new browser visiting this site as a stranger."
      )
    ) {
      await bootstrapSession(true);
    }
  };

  // Selected Profile element
  const activeProfile = profiles.find((p) => p.profile_id === selectedProfileId) || null;

  // Real-time filtering & sorting logic
  const filteredProfiles = profiles.filter((p) => {
    const rawSearch = searchQuery.trim().toLowerCase();
    if (!rawSearch) return true;
    return (
      (p.name || "").toLowerCase().includes(rawSearch) ||
      (p.email || "").toLowerCase().includes(rawSearch) ||
      (p.bio || "").toLowerCase().includes(rawSearch)
    );
  });

  const sortedProfiles = [...filteredProfiles].sort((a, b) => {
    if (sortBy === "a-z") {
      return a.name.localeCompare(b.name);
    }
    if (sortBy === "z-a") {
      return b.name.localeCompare(a.name);
    }
    if (sortBy === "oldest") {
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    }
    // "newest" first
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#333333] font-sans flex flex-col selection:bg-teal-100 selection:text-teal-900 transition-colors duration-150" id="main-application-frame">
      
      {/* Global Floating Toast indicators */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -45, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border shadow-lg font-sans text-xs font-semibold select-none transition-colors ${
              notification.type === "success"
                ? "bg-emerald-50 border-emerald-250 text-emerald-800"
                : "bg-rose-50 border-rose-255 border-rose-200 text-rose-800"
            }`}
            id="global-toast-notification"
          >
            {notification.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
            )}
            <span>{notification.message}</span>
            <button
              onClick={() => setNotification(null)}
              className="ml-2 text-[#777777] hover:text-[#333333] cursor-pointer"
            >
              ×
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading core layout overlay */}
      {isLoadingSession ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16" id="session-spinner">
          <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
          <p className="text-xs text-[#777777] font-mono tracking-wider animate-pulse">
            Syncing Device Schema Mapping...
          </p>
        </div>
      ) : (
          <div className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 md:py-10 flex flex-col gap-6" id="applet-dashboard">
            
            {/* Navigation Header bar containing title and toggle buttons */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 dark:border-zinc-800 pb-5" id="identity-portal-banner">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="p-1.5 bg-neutral-950 dark:bg-zinc-100 text-white dark:text-neutral-900 rounded-lg">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h1 className="font-sans font-bold text-xl tracking-tight text-neutral-900 dark:text-zinc-100 leading-none">
                    Multi-Identity Portal
                  </h1>
                </div>                <p className="text-xs text-neutral-500">
                  Passwordless sandbox allowing a browser/device to store, filter and manage multiple anonymous user accounts independently.
                </p>
              </div>

              {/* Utility Panel actions */}
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                {/* Sync reload button */}
                <button
                  onClick={handleManualSyncReload}
                  disabled={isProfilesLoading}
                  className="flex items-center justify-center gap-1.5 text-xs text-[#555555] hover:text-[#333333] bg-white hover:bg-neutral-50 border border-[#E2E8F0] hover:border-teal-200 rounded-xl px-3.5 py-2 transition cursor-pointer font-medium shadow-sm"
                  title="Force re-fetch profile mappings from relational server DB"
                  id="header-database-sync-btn"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProfilesLoading ? "animate-spin" : ""}`} />
                  <span>Sync Server DB</span>
                </button>
              </div>
            </header>

            {/* Simulated hardware device mapping state block */}
            <IdentityDisplay
              deviceId={deviceId}
              onReset={handleSimulatedWipe}
              isLoading={isLoadingSession}
              profilesCount={profiles.length}
            />

            {/* Dashboard grid structure setup */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mt-1">
              
              {/* LEFT SIDEBAR: Index of Profiles with Filter search (4 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] transition-colors" id="directory-sidebar-box">
                  
                  {/* Sidebar Title row */}
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h2 className="font-sans font-bold text-xs text-[#555555] uppercase tracking-wider">
                      Credentials Directory
                    </h2>

                    <button
                      onClick={handleTriggerCreate}
                      className="flex items-center gap-1 text-[11px] font-bold bg-teal-500 hover:bg-teal-600 text-white px-2.5 py-1.5 rounded-lg shadow-sm transition cursor-pointer select-none"
                      title="Create a new profile mapping"
                      id="sidebar-add-new-trigger"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Profile
                    </button>
                  </div>

                  {/* Search box element */}
                  <div className="relative mb-3">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 select-none pointer-events-none">
                      <Search className="w-4 h-4 text-teal-500/70" />
                    </div>
                    <input
                      type="text"
                      className="w-full bg-slate-50/50 border border-[#E2E8F0] text-xs font-sans pl-9 pr-3 py-2.5 rounded-xl outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-200 text-[#333333]"
                      placeholder="Search profiles by name, email, bio..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      id="profile-search-input"
                    />
                  </div>

                  {/* Sort controller row */}
                  <div className="flex items-center justify-between text-xs text-[#666666] border-b border-neutral-100 pb-3 mb-3 shrink-0">
                    <div className="flex items-center gap-1">
                      <ArrowUpDown className="w-3.5 h-3.5 text-teal-500/60" />
                      <span>Order mappings</span>
                    </div>

                    <select
                      className="bg-transparent text-[#333333] font-semibold outline-none text-right cursor-pointer"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      id="profile-sorting-selector"
                    >
                      <option value="newest">Newest Created</option>
                      <option value="oldest">Oldest Created</option>
                      <option value="a-z">Alphabetical (A - Z)</option>
                      <option value="z-a">Alphabetical (Z - A)</option>
                    </select>
                  </div>

                  {/* List output */}
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1 customize-scrollbar" id="device-profiles-scrollable-list">
                    {isProfilesLoading && profiles.length === 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 text-neutral-400 animate-spin" />
                        <span className="text-xs text-neutral-400">Updating roster...</span>
                      </div>                    ) : sortedProfiles.length === 0 ? (
                      <div className="py-10 text-center flex flex-col items-center justify-center gap-2 bg-slate-50 border border-[#E2E8F0] rounded-xl" id="no-filtered-profiles-fallback">
                        <User className="w-7 h-7 text-neutral-300" />
                        <p className="text-xs text-neutral-500 max-w-[200px] leading-relaxed">
                          {profiles.length === 0 
                            ? "No profiles live under this device ID yet. Click any button to create one!" 
                            : "No profiles match your active search terms."
                          }
                        </p>
                      </div>
                    ) : (
                      sortedProfiles.map((p) => {
                        const isSelected = p.profile_id === selectedProfileId;
                        return (
                          <div
                            key={p.profile_id}
                            onClick={() => {
                              setSelectedProfileId(p.profile_id);
                              // Auto show details, quit edit form visibility
                              setShowCreateOrEditForm(false);
                            }}
                            className={`group relative rounded-xl p-3 border transition-all duration-150 cursor-pointer flex items-center justify-between select-none ${
                              isSelected
                                ? "bg-gradient-to-r from-teal-500 to-[#4A90E2] border-transparent text-white shadow-sm"
                                : "bg-white border-[#E2E8F0] hover:bg-slate-50 text-[#333333]"
                            }`}
                            id={`profile-item-${p.profile_id.substring(0, 8)}`}
                          >
                            <div className="min-w-0 pr-2">
                              <h4 className="font-sans font-bold text-sm tracking-tight truncate leading-tight">
                                {p.name}
                              </h4>
                              <p className={`text-[10px] truncate leading-normal transition-colors font-mono ${
                                isSelected ? "text-teal-50" : "text-[#777777]"
                              }`}>
                                {p.email}
                              </p>
                            </div>

                            {/* Options on hover or active */}
                            <div className="flex items-center gap-1.5 shrink-0 ml-1">
                              {/* Edit Action */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleTriggerEdit(p);
                                }}
                                className={`p-1.5 rounded-md transition cursor-pointer ${
                                  isSelected 
                                    ? "hover:bg-white/20 text-white" 
                                    : "hover:bg-neutral-100 text-[#555555] hover:text-[#333333]"
                                }`}
                                title="Edit this profile details"
                                id={`edit-trigger-${p.profile_id.substring(0, 8)}`}
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              {/* Delete Action */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteProfile(p.profile_id);
                                }}
                                className={`p-1.5 rounded-md transition cursor-pointer ${
                                  isSelected 
                                    ? "hover:bg-rose-600/45 text-white" 
                                    : "hover:bg-rose-50 text-rose-500 hover:text-rose-700"
                                }`}
                                title="Delete this profile credential"
                                id={`delete-trigger-${p.profile_id.substring(0, 8)}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                </div>
              </div>

              {/* RIGHT PORTFOLIO: Selected Details or Creative Forms Panel (8 cols) */}
              <div className="lg:col-span-7 flex flex-col gap-4">
                
                {/* Visual state headers mapping form show vs display select */}
                <div className="flex items-center gap-2 text-xs font-semibold px-1 text-neutral-500">
                  <button
                    onClick={() => setShowCreateOrEditForm(false)}
                    disabled={!activeProfile}
                    className={`flex items-center gap-1.5 pb-1 border-b-2 px-1 transition duration-150 cursor-pointer ${
                      !showCreateOrEditForm 
                        ? "border-teal-500 text-teal-600 font-bold" 
                        : "border-transparent text-neutral-400 hover:text-neutral-700 disabled:opacity-40"
                    }`}
                    id="tab-detail-view-btn"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Selected Profile Smartcard</span>
                  </button>

                  <button
                    onClick={() => {
                      setEditingProfile(null);
                      setShowCreateOrEditForm(true);
                    }}
                    className={`flex items-center gap-1.5 pb-1 border-b-2 px-1 transition duration-150 cursor-pointer ${
                      showCreateOrEditForm && !editingProfile
                        ? "border-teal-500 text-teal-600 font-bold" 
                        : "border-transparent text-neutral-400 hover:text-neutral-700"
                    }`}
                    id="tab-register-view-btn"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Register New Profile</span>
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  {showCreateOrEditForm ? (
                    <motion.div
                      key="form-view"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                    >
                      <ProfileForm
                        deviceId={deviceId}
                        editingProfile={editingProfile}
                        onSave={handleSaveProfile}
                        onCancelEdit={handleCancelEditing}
                        isSubmitting={isSubmittingForm}
                      />
                    </motion.div>
                  ) : activeProfile ? (
                    <motion.div
                      key="details-view"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.2 }}
                      className="flex flex-col gap-4"
                    >
                      {/* Interactive Display card */}
                      <ProfileCard profile={activeProfile} />

                      {/* Floating actions under details to trigger modification */}
                      <div className="flex items-center justify-end gap-3.5 text-xs text-[#666666]">
                        <span>Need to modify credentials?</span>
                        <button
                          onClick={() => handleTriggerEdit(activeProfile)}
                          className="flex items-center gap-1.5 font-bold text-[#333333] bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2 transition hover:bg-neutral-50 cursor-pointer shadow-sm"
                          id="details-edit-btn"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-teal-600" />
                          <span>Edit Details</span>
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="no-profile-selected-state"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="bg-white border border-[#E2E8F0] border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center gap-4 min-h-[350px] select-none transition-colors shadow-[0_8px_30px_rgb(0,0,0,0.015)]"
                      id="card-empty-placeholder-panel"
                    >
                      <div className="p-4 bg-teal-50 border border-teal-100 rounded-2xl text-teal-500 shadow-sm animate-pulse">
                        <Plus className="w-8 h-8 text-teal-500" />
                      </div>
                      <div>
                        <h3 className="font-sans font-bold text-sm text-[#444444] mb-1">
                          No Active Profile Selected
                        </h3>
                        <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed mt-2">
                          Please select an active identity from the sidebar list, or click &ldquo;Register New Profile&rdquo; to add another account to this device.
                        </p>
                      </div>

                      <button
                        onClick={handleTriggerCreate}
                        className="flex items-center justify-center gap-1.5 text-xs font-bold bg-[#333333] hover:opacity-95 text-white px-5 py-2.5 rounded-xl block transition cursor-pointer shadow-sm select-none"
                        id="empty-view-add-new-trigger"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Register First Profile</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>

            </div>

            {/* Structured Schema Info Footer Blueprint segment */}
            <footer className="mt-8 pt-6 border-t border-[#E2E8F0]" id="relational-architecture-diagram">
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between transition-colors shadow-[0_8px_30px_rgb(0,0,0,0.01)]">
                <div className="flex items-start sm:items-center gap-3">
                  <div className="p-2 bg-[#F7F9FC] border border-[#E2E8F0] rounded-lg text-teal-600 shrink-0 select-none">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-sans text-xs font-bold text-[#444444] leading-none mb-1.5">
                      MySQL Multi-Relation Database Blueprint
                    </h4>
                    <p className="text-[10px] text-[#777777] font-mono break-all leading-relaxed max-w-xl">
                      <strong>devices:</strong> device_id (UUID PK), created_at <br />
                      <strong>profiles:</strong> profile_id (UUID PK), device_id (FK), name (VARCHAR), age (INT), email (VARCHAR), phone, address, bio, timestamps
                    </p>
                  </div>
                </div>
                <div className="text-[10px] text-[#777777] font-sans leading-relaxed text-left sm:text-right font-medium max-w-xs select-none">
                  Simulating production-ready relational schemas inside the Express container backend. Safe and sound with perfect atomic indexing.
                </div>
              </div>
            </footer>

          </div>
        )}
    </div>
  );
}
