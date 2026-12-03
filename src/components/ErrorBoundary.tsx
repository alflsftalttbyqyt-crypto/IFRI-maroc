import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Language } from '../types/housing';

interface ErrorBoundaryProps {
  lang: Language;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  isPermissionError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    isPermissionError: false,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const msg = error?.message || '';
    const isPermissionError =
      msg.includes('Missing or insufficient permissions') ||
      msg.includes('permission-denied') ||
      msg.includes('"operationType"');
    return {
      hasError: true,
      isPermissionError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('IFRI ErrorBoundary caught:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const isAr = this.props.lang === 'ar';
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div
          role="alert"
          className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center space-y-4 shadow-sm"
        >
          <div className="w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6 text-rose-700" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
            {isAr ? 'حدث خطأ غير متوقع' : 'Une erreur inattendue est survenue'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {this.state.isPermissionError
              ? isAr
                ? 'تعذر إتمام العملية بسبب صلاحيات الوصول أو انتهاء الجلسة. يرجى إعادة المحاولة أو تحديث الصفحة.'
                : 'Opération refusée en raison des autorisations d’accès ou d’une session expirée. Veuillez réessayer.'
              : isAr
              ? 'نعتذر عن هذا الخلل المؤقت. يرجى تحديث الصفحة للمتابعة.'
              : 'Nous nous excusons pour cette interruption. Veuillez actualiser la page.'}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, isPermissionError: false });
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>{isAr ? 'إعادة تحميل الصفحة' : 'Recharger la page'}</span>
          </button>
        </div>
      </div>
    );
  }
}
