import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Home, MessageCircle, BookOpen, FileText, Settings, LogOut } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/hooks/useI18n";

interface SidebarProps {
  onSignOut: () => void;
}

export default function Sidebar({ onSignOut }: SidebarProps) {
  const { profile } = useAuth();
  const { t, lang } = useI18n();
  const location = useLocation();

  const navItems = [
    { to: "/", icon: Home, label: t("home") },
    { to: "/ask", icon: MessageCircle, label: t("askAi") },
    { to: "/quizzes", icon: BookOpen, label: t("myQuizzes") },
    { to: "/library", icon: FileText, label: t("pdfLibrary") },
    { to: "/settings", icon: Settings, label: t("settings") },
  ];

  return (
    <aside className="w-64 lg:w-72 bg-white border-e border-slate-100 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="رحلة"
            className="w-12 h-12 object-contain rounded-xl drop-shadow-sm"
          />
          <div>
            <h1 className="text-xl font-extrabold text-slate-800">رحلة</h1>
            <p className="text-slate-400 text-xs">Rihla AI Tutor</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-sm transition relative ${
                active ? "text-primary-700 bg-primary-50" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
              }`}
            >
              {active && (
                <motion.div layoutId="navIndicator" className="absolute inset-0 rounded-xl bg-primary-50 -z-10" transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 mb-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-400 to-accent-500 flex items-center justify-center text-white font-bold text-sm">
            {(profile?.display_name || "R").slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-slate-700 text-sm truncate">{profile?.display_name || "طالب"}</p>
            <p className="text-slate-400 text-xs">{lang === "ar" ? `الصف ${profile?.grade_level ?? "?"}` : `Grade ${profile?.grade_level ?? "?"}`}</p>
          </div>
        </div>
        <button onClick={onSignOut} className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-600 transition text-sm font-semibold">
          <LogOut className="w-4 h-4" /> {t("signOut")}
        </button>
      </div>
    </aside>
  );
}
