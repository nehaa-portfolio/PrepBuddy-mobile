import { NavLink as RouterNavLink, useLocation } from "react-router-dom";
import { History as HistoryIcon, Home, Medal, Trophy, User } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { hapticSelection } from "@/lib/haptics";

const tabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/history", label: "History", icon: HistoryIcon },
  { to: "/scoreboard", label: "Scores", icon: Trophy },
  { to: "/leaderboard", label: "Class", icon: Medal },
  { to: "/profile", label: "Profile", icon: User },
] as const;

/**
 * Persistent bottom tab navigation, mobile-first.
 * - Visible on phones (< md). Hidden on tablet/desktop where the top header
 *   already provides navigation.
 * - Honors iOS safe-area inset (home indicator).
 * - Hides itself on the /auth route and on the NotFound page.
 */
export function BottomNav() {
  const { pathname } = useLocation();

  // Hide on auth screens / quiz fullscreen states handled at page level via the
  // `data-hide-bottom-nav` attribute on document.body.
  if (pathname.startsWith("/auth")) return null;

  return (
    <nav
      aria-label="Primary"
      data-bottom-nav
      className={cn(
        "md:hidden fixed inset-x-0 bottom-0 z-40",
        "bg-card/95 backdrop-blur-xl border-t border-border",
        "pb-[env(safe-area-inset-bottom)]",
      )}
      style={{ boxShadow: "0 -8px 24px -12px hsl(258 30% 30% / 0.18)" }}
    >
      <ul className="grid grid-cols-5 px-1 pt-1.5">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex">
            <RouterNavLink
              to={to}
              end={to === "/"}
              onClick={() => hapticSelection()}
              className={({ isActive }) =>
                cn(
                  "relative flex-1 flex flex-col items-center justify-center gap-0.5 py-2 px-1",
                  "min-h-[56px] rounded-2xl transition-colors active:scale-[0.96]",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="bottom-nav-active"
                      className="absolute inset-x-3 inset-y-1 rounded-2xl bg-primary/10"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  )}
                  <Icon className={cn("size-5 relative z-10", isActive && "drop-shadow-sm")} />
                  <span
                    className={cn(
                      "text-[10.5px] font-semibold leading-none relative z-10",
                      isActive ? "opacity-100" : "opacity-80",
                    )}
                  >
                    {label}
                  </span>
                </>
              )}
            </RouterNavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
