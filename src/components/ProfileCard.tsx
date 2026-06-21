import React from "react";
import { motion } from "motion/react";
import { User, Mail, Calendar, Phone, MapPin, AlignLeft, ShieldCheck, Clock, Sparkles } from "lucide-react";
import { UserProfile } from "../types.ts";

interface ProfileCardProps {
  profile: UserProfile;
}

export default function ProfileCard({ profile }: ProfileCardProps) {
  
  const formatDate = (isoStr?: string) => {
    if (!isoStr) return "Just now";
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.25 }}
      className="bg-white border border-[#E2E8F0] text-[#333333] rounded-2xl p-6 shadow-[0_10px_30px_rgb(0,0,0,0.03)] relative overflow-hidden"
      id="id-smartcard-visualizer"
    >
      {/* Absolute glow balls */}
      <div className="absolute -right-12 -bottom-12 w-40 h-40 rounded-full bg-teal-500/5 blur-2xl pointer-events-none"></div>
      <div className="absolute -left-12 -top-12 w-32 h-32 rounded-full bg-indigo-500/5 blur-xl pointer-events-none"></div>

      <div className="relative flex flex-col justify-between gap-6 h-full">
        {/* Card Header decoration */}
        <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-4">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-teal-550/10 bg-teal-50 rounded-lg text-teal-600">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-mono text-[9px] uppercase tracking-widest text-[#777777] block leading-none">
                Device Mapped
              </span>
              <span className="font-sans font-semibold text-xs tracking-tight text-[#444444]">
                SQL Profile Instance
              </span>
            </div>
          </div>
          <span className="bg-teal-50 text-teal-700 font-mono text-[10px] px-2.5 py-0.5 rounded-full border border-teal-100 flex items-center gap-1.5 uppercase font-medium tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse"></span>
            Synced Active
          </span>
        </div>

        {/* Credentials Rows */}
        <div className="space-y-4">
          {/* Main User Identity Frame */}
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-gradient-to-tr from-teal-500/10 via-[#4A90E2]/10 to-[#A78BFA]/10 border border-teal-100 rounded-full flex items-center justify-center text-teal-600 font-sans text-xl font-bold uppercase select-none shrink-0 cursor-default shadow-inner">
              {profile.name.substring(0, 2)}
            </div>
            <div className="min-w-0">
              <span className="font-mono text-[9px] text-[#777777] uppercase tracking-widest block leading-3 mb-1">
                Name Schema
              </span>
              <h2 className="font-sans font-bold text-xl text-[#333333] truncate leading-snug" title={profile.name}>
                {profile.name}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-b border-[#F1F5F9] py-4 my-2 text-xs">
            {/* Age segment */}
            <div className="col-span-1">
              <span className="text-[10px] font-mono text-[#777777] uppercase tracking-wider block mb-1">
                Age
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-[#444444]">
                <Calendar className="w-3.5 h-3.5 text-teal-500/60 shrink-0" />
                <span>{profile.age} yrs old</span>
              </div>
            </div>

            {/* Email segment */}
            <div className="col-span-1 min-w-0">
              <span className="text-[10px] font-mono text-[#777777] uppercase tracking-wider block mb-1">
                Email Match
              </span>
              <div className="flex items-center gap-1.5 font-semibold text-[#444444] min-w-0">
                <Mail className="w-3.5 h-3.5 text-teal-500/60 shrink-0" />
                <span className="truncate" title={profile.email}>{profile.email}</span>
              </div>
            </div>

            {/* Optional Phone segment */}
            {profile.phone && (
              <div className="col-span-1 min-w-0">
                <span className="text-[10px] font-mono text-[#777777] uppercase tracking-wider block mb-1">
                  Contact Line
                </span>
                <div className="flex items-center gap-1.5 font-semibold text-[#444444] min-w-0">
                  <Phone className="w-3.5 h-3.5 text-teal-500/60 shrink-0" />
                  <span className="truncate" title={profile.phone}>{profile.phone}</span>
                </div>
              </div>
            )}

            {/* Optional Address segment */}
            {profile.address && (
              <div className="col-span-1 min-w-0">
                <span className="text-[10px] font-mono text-[#777777] uppercase tracking-wider block mb-1">
                  Physical Address
                </span>
                <div className="flex items-center gap-1.5 font-semibold text-[#444444] min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-teal-500/60 shrink-0" />
                  <span className="truncate" title={profile.address}>{profile.address}</span>
                </div>
              </div>
            )}
          </div>

          {/* Optional Bio */}
          {profile.bio && (
            <div className="bg-slate-50 border border-[#E2E8F0] rounded-xl p-3 text-xs leading-relaxed text-[#444444]">
              <span className="text-[9px] font-mono text-[#777777] uppercase tracking-wider block mb-1.5">
                Biography / Hook
              </span>
              <div className="flex gap-2">
                <AlignLeft className="w-3.5 h-3.5 text-teal-500/60 mt-0.5 shrink-0" />
                <p className="italic text-[#444444] block break-words whitespace-pre-line">{profile.bio}</p>
              </div>
            </div>
          )}
        </div>

        {/* Credentials Footer timestamps */}
        <div className="flex flex-col gap-1 text-[10px] text-[#777777] font-mono border-t border-[#F1F5F9] pb-0 pt-4">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <span>Added to DB: {formatDate(profile.created_at)}</span>
          </div>
          {profile.updated_at && profile.updated_at !== profile.created_at && (
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-500 shrink-0" />
              <span>Synced modification: {formatDate(profile.updated_at)}</span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
