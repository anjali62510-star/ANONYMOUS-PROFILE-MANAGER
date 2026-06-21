import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { User, Mail, Calendar, Phone, MapPin, AlignLeft, Save, Loader2, Sparkles, XCircle } from "lucide-react";
import { UserProfile, ValidationErrors } from "../types.ts";

interface ProfileFormProps {
  deviceId: string;
  editingProfile: UserProfile | null;
  onSave: (fields: Omit<UserProfile, "profile_id" | "device_id" | "created_at" | "updated_at">) => Promise<boolean>;
  onCancelEdit: () => void;
  isSubmitting: boolean;
}

export default function ProfileForm({
  deviceId,
  editingProfile,
  onSave,
  onCancelEdit,
  isSubmitting,
}: ProfileFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    email: "",
    phone: "",
    address: "",
    bio: "",
  });

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  // Reset/sync form when starting an edit session or adding a brand new profile
  useEffect(() => {
    if (editingProfile) {
      setFormData({
        name: editingProfile.name,
        age: String(editingProfile.age),
        email: editingProfile.email,
        phone: editingProfile.phone || "",
        address: editingProfile.address || "",
        bio: editingProfile.bio || "",
      });
    } else {
      setFormData({
        name: "",
        age: "",
        email: "",
        phone: "",
        address: "",
        bio: "",
      });
    }
    setErrors({});
    setTouched({});
  }, [editingProfile]);

  const validateField = (field: string, value: string): string => {
    if (field === "name") {
      if (!value || value.trim().length === 0) return "Name is required.";
      if (value.trim().length > 64) return "Name maximum limit is 64 characters.";
    }

    if (field === "age") {
      if (!value) return "Age is required.";
      const parsedAge = parseInt(value, 15);
      if (isNaN(parsedAge) || parsedAge < 1 || parsedAge > 150) {
        return "Age must be between 1 and 150.";
      }
    }

    if (field === "email") {
      if (!value || value.trim().length === 0) return "Email address is required.";
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value.trim())) return "Provide a format like name@domain.com";
    }

    if (field === "phone") {
      const trimmed = value.trim();
      if (trimmed.length > 0) {
        if (!/^\d+$/.test(trimmed)) {
          return "Phone number must contain digits only. No alphabets, spaces, symbols, or country codes allowed.";
        }
        if (trimmed.length !== 10) {
          return "Phone number must be exactly 10 digits long.";
        }
      }
    }

    if (field === "address") {
      if (value.trim().length > 250) return "Address can be max 250 characters.";
    }

    if (field === "bio") {
      if (value.trim().length > 500) return "Bio description must be under 500 characters.";
    }

    return "";
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    
    let sanitizedValue = value;
    if (name === "age" || name === "phone") {
      // Numbers only inside numeric & phone fields (digits only)
      sanitizedValue = value.replace(/\D/g, "");
    }

    setFormData((prev) => ({ ...prev, [name]: sanitizedValue }));

    if (touched[name]) {
      const errorMsg = validateField(name, sanitizedValue);
      setErrors((prev) => ({ ...prev, [name]: errorMsg || undefined }));
    }
  };

  const handleBlur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const errorMsg = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: errorMsg || undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const formErrors: ValidationErrors = {};
    const fields = ["name", "age", "email", "phone", "address", "bio"] as const;
    let hasErrors = false;

    fields.forEach((field) => {
      const msg = validateField(field, formData[field]);
      if (msg) {
        formErrors[field] = msg;
        hasErrors = true;
      }
    });

    setErrors(formErrors);
    setTouched({
      name: true,
      age: true,
      email: true,
      phone: true,
      address: true,
      bio: true,
    });

    if (hasErrors) {
      return;
    }

    const success = await onSave({
      name: formData.name.trim(),
      age: parseInt(formData.age, 10),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      bio: formData.bio.trim(),
    });

    if (success && !editingProfile) {
      // Clear form on fresh profile creation
      setFormData({
        name: "",
        age: "",
        email: "",
        phone: "",
        address: "",
        bio: "",
      });
      setTouched({});
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.03)] transition-colors"
      id="profile-form-box"
    >
      <div className="flex items-start justify-between gap-2 mb-5">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-gradient-to-tr from-teal-50 to-emerald-50 rounded-xl text-teal-600">
            <Sparkles className="w-5 h-5 text-teal-500" />
          </div>
          <div>
            <h2 className="font-sans font-bold text-lg text-[#333333] leading-tight">
              {editingProfile ? "Modify User Profile" : "Register New Profile"}
            </h2>
            <p className="text-xs text-[#777777]">
              {editingProfile 
                ? `Updating credentials for ID: ${editingProfile.profile_id.substring(0, 8)}...` 
                : "Add another unique identity credentials mapping on this device."
              }
            </p>
          </div>
        </div>

        {editingProfile && (
          <button
            onClick={onCancelEdit}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg text-[#666666] hover:text-[#333333] hover:bg-neutral-100 transition cursor-pointer"
            id="cancel-edit-btn"
          >
            Cancel Edit
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" id="profiles-interactive-form">
        
        {/* Row 1: Name & Age */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="sm:col-span-3 flex flex-col gap-1.5">
            <label htmlFor="name" className="text-xs font-semibold text-[#444444] flex justify-between select-none">
              <span>Name *</span>
              <span className="text-[#888888] font-normal">
                {formData.name.length}/64
              </span>
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 select-none pointer-events-none">
                <User className="w-4 h-4 text-teal-500/70" />
              </div>
              <input
                type="text"
                name="name"
                id="name"
                required
                value={formData.name}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. Rachel Adams"
                disabled={isSubmitting}
                maxLength={64}
                className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-4 py-2.5 rounded-xl transition duration-150 text-[#333333] ${
                  errors.name
                    ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                    : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
                }`}
              />
            </div>
            {errors.name && (
              <span className="text-[11px] text-red-500 font-medium pl-1" id="name-err">
                {errors.name}
              </span>
            )}
          </div>

          <div className="sm:col-span-1 flex flex-col gap-1.5">
            <label htmlFor="age" className="text-xs font-semibold text-[#444444] select-none">
              Age *
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 select-none pointer-events-none">
                <Calendar className="w-4 h-4 text-teal-500/70" />
              </div>
              <input
                type="text"
                name="age"
                id="age"
                required
                value={formData.age}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="28"
                disabled={isSubmitting}
                className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-3 py-2.5 rounded-xl transition duration-150 text-[#333333] ${
                  errors.age
                    ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                    : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
                }`}
              />
            </div>
            {errors.age && (
              <span className="text-[11px] text-red-500 font-medium pl-1" id="age-err">
                {errors.age}
              </span>
            )}
          </div>
        </div>

        {/* Row 2: Email & Phone */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-xs font-semibold text-[#444444] select-none">
              Email Address *
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 select-none pointer-events-none">
                <Mail className="w-4 h-4 text-teal-500/70" />
              </div>
              <input
                type="text"
                name="email"
                id="email"
                required
                value={formData.email}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="rachel@example.com"
                disabled={isSubmitting}
                className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-4 py-2.5 rounded-xl transition duration-150 text-[#333333] ${
                  errors.email
                    ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                    : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
                }`}
              />
            </div>
            {errors.email && (
              <span className="text-[11px] text-red-500 font-medium pl-1" id="email-err">
                {errors.email}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="phone" className="text-xs font-semibold text-[#444444] flex justify-between select-none">
              <span>Phone</span>
              <span className="text-[10px] text-[#888888] font-normal">Optional</span>
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 select-none pointer-events-none">
                <Phone className="w-4 h-4 text-teal-500/70" />
              </div>
              <input
                type="text"
                name="phone"
                id="phone"
                value={formData.phone}
                onChange={handleChange}
                onBlur={handleBlur}
                placeholder="e.g. 5550192834"
                disabled={isSubmitting}
                maxLength={10}
                className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-4 py-2.5 rounded-xl transition duration-150 text-[#333333] ${
                  errors.phone
                    ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                    : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
                }`}
              />
            </div>
            {errors.phone && (
              <span className="text-[11px] text-red-500 font-medium pl-1" id="phone-err">
                {errors.phone}
              </span>
            )}
          </div>
        </div>

        {/* Row 3: Address */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="address" className="text-xs font-semibold text-[#444444] flex justify-between select-none">
            <span>Physical Address</span>
            <span className="text-[10px] text-[#888888] font-normal">Optional</span>
          </label>
          <div className="relative">
            <div className="absolute left-3 top-3.5 text-neutral-400 select-none pointer-events-none">
              <MapPin className="w-4 h-4 text-teal-500/70" />
            </div>
            <textarea
              name="address"
              id="address"
              value={formData.address}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="742 Evergreen Terrace, Springfield, OR"
              disabled={isSubmitting}
              rows={2}
              maxLength={250}
              className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-4 py-2.5 rounded-xl transition-all duration-150 text-[#333333] resize-none ${
                errors.address
                  ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                  : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
              }`}
            />
          </div>
          {errors.address && (
            <span className="text-[11px] text-red-500 font-medium pl-1" id="address-err">
              {errors.address}
            </span>
          )}
        </div>

        {/* Row 4: Bio */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bio" className="text-xs font-semibold text-[#444444] flex justify-between select-none">
            <span>Biography / Creative Hook</span>
            <span className="text-[10px] text-[#888888] font-normal">
              {formData.bio.length}/500 chars
            </span>
          </label>
          <div className="relative">
            <div className="absolute left-3 top-3 text-neutral-400 select-none pointer-events-none">
              <AlignLeft className="w-4 h-4 text-teal-500/70" />
            </div>
            <textarea
              name="bio"
              id="bio"
              value={formData.bio}
              onChange={handleChange}
              onBlur={handleBlur}
              placeholder="Tell a little about this unique profile entity. E.g., Lead UX Designer by day, amateur barista on weekends..."
              disabled={isSubmitting}
              rows={3}
              maxLength={500}
              className={`w-full bg-slate-50/50 border outline-none text-sm font-sans pl-10 pr-4 py-2.5 rounded-xl transition-all duration-150 text-[#333333] resize-y min-h-[80px] ${
                errors.bio
                  ? "border-red-400 focus:ring-1 focus:ring-red-400 focus:border-red-400"
                  : "border-[#E2E8F0] hover:border-teal-200 focus:border-teal-400 focus:ring-1 focus:ring-teal-200"
              }`}
            />
          </div>
          {errors.bio && (
            <span className="text-[11px] text-red-500 font-medium pl-1" id="bio-err">
              {errors.bio}
            </span>
          )}
        </div>

        {/* Submit triggers */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-teal-500 via-[#4A90E2] to-[#A78BFA] text-white hover:opacity-95 disabled:opacity-40 font-sans text-sm font-semibold py-3.5 rounded-xl transition-all duration-150 shadow-sm cursor-pointer select-none active:scale-[0.99]"
          id="action-profile-submit-btn"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving Secure Row...</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{editingProfile ? "Apply Profile Updates" : "Add Profile Credential"}</span>
            </>
          )}
        </button>

      </form>
    </motion.div>
  );
}
