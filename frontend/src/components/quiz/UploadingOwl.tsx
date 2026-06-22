import { motion } from "framer-motion";

/**
 * Owl wearing spectacles + grad cap, thinking, flying like a rocket.
 * Pure inline SVG so it ships zero assets and scales crisply.
 */
export function UploadingOwl({ label = "Reading your document..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 py-4">
      <motion.div
        animate={{ y: [0, -10, 0], rotate: [-3, 3, -3] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        className="relative"
      >
        {/* rocket flames trailing behind */}
        <motion.div
          className="absolute left-1/2 -bottom-6 -translate-x-1/2"
          animate={{ scaleY: [0.7, 1.2, 0.8], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 0.4, repeat: Infinity }}
        >
          <svg width="50" height="60" viewBox="0 0 50 60" aria-hidden="true">
            <path d="M25 0 C18 20 10 30 14 50 C16 56 22 60 25 60 C28 60 34 56 36 50 C40 30 32 20 25 0 Z" fill="#F97316" />
            <path d="M25 8 C20 22 16 30 18 48 C20 54 23 58 25 58 C27 58 30 54 32 48 C34 30 30 22 25 8 Z" fill="#FACC15" />
            <path d="M25 18 C22 28 20 34 21 46 C22 50 24 54 25 54 C26 54 28 50 29 46 C30 34 28 28 25 18 Z" fill="#FFFFFF" />
          </svg>
        </motion.div>

        <svg viewBox="0 0 140 160" className="size-32 sm:size-36 relative" aria-hidden="true">
          {/* graduation cap */}
          <path d="M30 30 L70 18 L110 30 L70 42 Z" fill="#1F2937" />
          <rect x="62" y="32" width="16" height="10" fill="#1F2937" />
          <circle cx="108" cy="34" r="3" fill="#FACC15" />
          <path d="M108 34 L116 50" stroke="#FACC15" strokeWidth="2" />
          <circle cx="116" cy="50" r="4" fill="#F59E0B" />

          {/* body */}
          <ellipse cx="70" cy="98" rx="40" ry="38" fill="#8B5CF6" />
          <ellipse cx="70" cy="102" rx="26" ry="24" fill="#FDE68A" />

          {/* ear tufts */}
          <path d="M38 64 L32 46 L48 58 Z" fill="#8B5CF6" />
          <path d="M102 64 L108 46 L92 58 Z" fill="#8B5CF6" />

          {/* spectacles */}
          <circle cx="56" cy="80" r="14" fill="#FFFFFF" stroke="#1F2937" strokeWidth="2.5" />
          <circle cx="84" cy="80" r="14" fill="#FFFFFF" stroke="#1F2937" strokeWidth="2.5" />
          <line x1="70" y1="80" x2="70" y2="80" stroke="#1F2937" strokeWidth="3" />
          <path d="M70 80 L72 78" stroke="#1F2937" strokeWidth="2.5" />
          <path d="M70 80 L68 78" stroke="#1F2937" strokeWidth="2.5" />

          {/* eyes (looking up, thinking) */}
          <circle cx="58" cy="76" r="5" fill="#1F2937" />
          <circle cx="86" cy="76" r="5" fill="#1F2937" />
          <circle cx="60" cy="74" r="1.5" fill="#FFFFFF" />
          <circle cx="88" cy="74" r="1.5" fill="#FFFFFF" />

          {/* beak */}
          <path d="M70 92 L64 100 L76 100 Z" fill="#F97316" />

          {/* wings flapping */}
          <motion.path
            d="M30 96 Q22 110 38 118 Z"
            fill="#7C3AED"
            animate={{ rotate: [0, -10, 0] }}
            style={{ transformOrigin: "34px 100px" }}
            transition={{ duration: 0.6, repeat: Infinity }}
          />
          <motion.path
            d="M110 96 Q118 110 102 118 Z"
            fill="#7C3AED"
            animate={{ rotate: [0, 10, 0] }}
            style={{ transformOrigin: "106px 100px" }}
            transition={{ duration: 0.6, repeat: Infinity }}
          />
        </svg>

        {/* thought bubble */}
        <motion.div
          className="absolute -top-4 -right-6"
          animate={{ y: [0, -4, 0], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        >
          <div className="rounded-full bg-card shadow-soft px-3 py-1 text-xs font-bold text-foreground">
            💭 hmm…
          </div>
        </motion.div>
      </motion.div>
      <p className="text-sm font-semibold text-muted-foreground mt-3">{label}</p>
    </div>
  );
}
