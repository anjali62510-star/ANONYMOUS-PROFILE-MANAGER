import React, { useState } from "react";
import { motion } from "motion/react";
import { Copy, Check, Sparkles, Smartphone, LogOut } from "lucide-react";

interface IdentityDisplayProps {
  deviceId: string;
  onReset: () => Promise<void>;
  isLoading: boolean;
  profilesCount: number;
}

export default function IdentityDisplay({
  deviceId,
  onReset,
  isLoading,
  profilesCount,
}: IdentityDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn("Clipboard access denied", err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.02)] relative overflow-hidden transition-colors"
      id="device-identity-component"
    >
      {/* Decorative top gradient accent mapping */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-teal-400 via-[#4A90E2] to-[#A78BFA]"></div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            <h3 className="font-sans font-semibold text-xs text-[#666666] uppercase tracking-wider">
              No-Login Device identity
            </h3>
            <span className="bg-teal-50 text-teal-700 text-[10px] font-semibold px-2 py-0.5 rounded flex items-center gap-1 border border-teal-100">
              <Sparkles className="w-3 h-3" />
              {profilesCount} Profile{profilesCount !== 1 ? "s" : ""} Linked
            </span>
          </div>

          <p className="text-[#555555] text-sm max-w-2xl leading-relaxed">
            Your browser acts as your permanent mini-account system using a secure background Device UUID. Create and manage as many internal profiles as you need independently.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start md:self-center shrink-0">
          <button
            onClick={onReset}
            disabled={isLoading}
            className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-white hover:bg-rose-600 disabled:opacity-50 px-3 py-2 rounded-xl transition duration-150 border border-rose-200 hover:border-rose-600 cursor-pointer font-medium"
            title="Wipe current local storage session to simulate visiting as a guest on a different device."
            id="simulate-device-reset-btn"
          >
            <LogOut className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Visit as new device
          </button>
        </div>
      </div>

      {/* UUID Badge Segment */}
      <div className="mt-4 bg-slate-50/70 border border-[#E2E8F0] rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between transition-colors">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 bg-white border border-[#E2E8F0] rounded-lg text-teal-600 shadow-sm">
            <Smartphone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] text-[#777777] font-mono uppercase tracking-wider leading-none mb-1">
              Active Browser Device Key
            </div>
            <div className="font-mono text-xs sm:text-sm font-semibold text-[#333333] break-all">
              {deviceId || "Assigning Unique Key..."}
            </div>
          </div>
        </div>

        <button
          onClick={handleCopy}
          className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-all duration-150 shrink-0 select-none ${
            copied
              ? "bg-teal-50 border-teal-300 text-teal-700"
              : "bg-white border-[#E2E8F0] text-[#555555] hover:bg-neutral-50"
          }`}
          id="copy-device-id-btn"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Copied Link</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy Device Key</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
