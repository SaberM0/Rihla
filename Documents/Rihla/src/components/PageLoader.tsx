import { Loader2, Sparkles } from "lucide-react";

interface PageLoaderProps {
  message?: string;
}

export default function PageLoader({ message }: PageLoaderProps) {
  return (
    <div className="w-full min-h-[50vh] flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
      {/* Animated Brand Card */}
      <div className="relative mb-6">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-500/20 animate-bounce">
          <Sparkles className="w-8 h-8 text-white" />
        </div>
        <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-accent-400 border-2 border-white flex items-center justify-center">
          <Loader2 className="w-3.5 h-3.5 text-white animate-spin" />
        </div>
      </div>

      {/* Loading Skeleton Simulation */}
      <div className="w-full max-w-md space-y-3 mb-4">
        <div className="h-4 bg-slate-200/80 rounded-full w-3/4 mx-auto animate-pulse" />
        <div className="h-3 bg-slate-100 rounded-full w-1/2 mx-auto animate-pulse" />
      </div>

      <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
        <span>{message || "جاري التحميل... / Loading..."}</span>
      </div>
    </div>
  );
}
