import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertCircle, RotateCcw, Home, Sparkles } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  resetOnLocationChange?: boolean;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Rihla ErrorBoundary caught an unexpected error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isArabic = typeof document !== "undefined" && document.documentElement.lang === "ar";

      return (
        <div
          className="min-h-[60vh] flex items-center justify-center p-6 bg-[#f8faf9]"
          dir={isArabic ? "rtl" : "ltr"}
        >
          <div className="w-full max-w-lg bg-white rounded-3xl p-8 lg:p-10 shadow-card border border-slate-100 text-center animate-in fade-in zoom-in-95 duration-200">
            {/* Friendly Mascot / Icon */}
            <div className="relative w-20 h-20 mx-auto mb-6">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-400 to-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <Sparkles className="w-10 h-10 text-white animate-pulse" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary-500 border-2 border-white flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-white" />
              </div>
            </div>

            {/* Child-friendly Headline */}
            <h2 className="text-2xl font-extrabold text-slate-800 mb-2">
              {isArabic ? "عفواً! واجه رحلة عقبة صغيرة" : "Oops! Rihla hit a tiny bump"}
            </h2>
            <p className="text-slate-500 text-sm mb-6 max-w-sm mx-auto leading-relaxed">
              {isArabic
                ? "لا تقلق أبداً، بياناتك ودروسك بأمان! اضغط على الزر أدناه لنعود للمسار الصحيح."
                : "Don't worry, your progress and lessons are safe! Tap below to get back on track."}
            </p>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-6">
              <button
                type="button"
                onClick={this.handleReset}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-sm shadow-soft transition"
              >
                <RotateCcw className="w-4 h-4" />
                {isArabic ? "المحاولة مجدداً" : "Try Again"}
              </button>

              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition"
              >
                <Home className="w-4 h-4" />
                {isArabic ? "الرئيسية" : "Home"}
              </button>
            </div>

            {/* Sanitized diagnostic details for parents/debugging */}
            {this.state.error && (
              <details className="text-start mt-6 pt-4 border-t border-slate-100 group">
                <summary className="text-xs text-slate-400 cursor-pointer select-none hover:text-slate-600 font-medium">
                  {isArabic ? "معلومات تقنية لولي الأمر" : "Technical info for parent"}
                </summary>
                <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200/60 font-mono text-xs text-slate-600 break-all">
                  <p className="font-semibold text-amber-700 mb-1">{this.state.error.name}: {this.state.error.message}</p>
                </div>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
