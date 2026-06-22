import { motion } from "framer-motion";

interface MascotProps {
  message?: string;
  className?: string;
}

/**
 * Friendly cartoon owl mascot for younger learners (below class 7).
 * Pure inline SVG so it stays crisp at any size and ships zero assets.
 */
export function Mascot({ message = "Hi friend! Let's have fun learning together!", className }: MascotProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex items-center gap-4 rounded-3xl bg-gradient-mint p-4 sm:p-5 shadow-card ${className ?? ""}`}
    >
      <motion.div
        animate={{ y: [0, -6, 0], rotate: [-2, 2, -2] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
        className="shrink-0"
      >
        <svg viewBox="0 0 120 120" className="size-20 sm:size-24" aria-hidden="true">
          {/* body */}
          <ellipse cx="60" cy="78" rx="36" ry="34" fill="#8B5CF6" />
          <ellipse cx="60" cy="82" rx="24" ry="22" fill="#FDE68A" />
          {/* ear tufts */}
          <path d="M30 46 L24 28 L40 40 Z" fill="#8B5CF6" />
          <path d="M90 46 L96 28 L80 40 Z" fill="#8B5CF6" />
          {/* eyes */}
          <circle cx="46" cy="58" r="14" fill="#FFFFFF" />
          <circle cx="74" cy="58" r="14" fill="#FFFFFF" />
          <circle cx="48" cy="60" r="6" fill="#1F2937" />
          <circle cx="76" cy="60" r="6" fill="#1F2937" />
          <circle cx="50" cy="58" r="2" fill="#FFFFFF" />
          <circle cx="78" cy="58" r="2" fill="#FFFFFF" />
          {/* beak */}
          <path d="M60 70 L54 78 L66 78 Z" fill="#F97316" />
          {/* feet */}
          <path d="M48 110 L44 116 M52 110 L52 116 M56 110 L60 116" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          <path d="M64 116 L68 110 M68 116 L68 110 M72 116 L72 110" stroke="#F97316" strokeWidth="3" strokeLinecap="round" />
          {/* wing */}
          <path d="M28 78 Q24 92 38 96 Z" fill="#7C3AED" />
          <path d="M92 78 Q96 92 82 96 Z" fill="#7C3AED" />
        </svg>
      </motion.div>
      <div className="flex-1">
        <div className="inline-block rounded-2xl bg-card px-4 py-2 shadow-card relative">
          <span className="absolute -left-2 top-1/2 -translate-y-1/2 size-3 rotate-45 bg-card" />
          <p className="text-sm sm:text-base font-bold text-foreground">{message}</p>
        </div>
      </div>
    </motion.div>
  );
}
