import { Component, type ErrorInfo, type ReactNode } from "react";
import { type Messages, useI18n } from "../../i18n";
import { webLogger } from "../../logger";
import {
  chipBaseClassName,
  panelFrameClassName,
  primaryActionButtonClassName,
} from "../../styles/classNames";

type ErrorBoundaryProps = {
  children: ReactNode;
  messages: Messages;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

class ErrorBoundaryInner extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    webLogger.error("app_render_error", {
      error,
      componentStack: errorInfo.componentStack,
    });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { messages } = this.props;

    return (
      <main className="flex min-h-screen justify-center overflow-x-hidden bg-[#FFF8E8] p-3 text-[#111111] font-['DM_Sans'] sm:p-4 md:p-8">
        <section
          className={`flex w-full max-w-[900px] flex-col justify-center p-6 ${panelFrameClassName}`}
        >
          <p className={`mb-3 w-fit bg-[#FF6B6B] ${chipBaseClassName}`}>
            {messages.errorBoundary.label}
          </p>
          <h1 className="font-['Space_Grotesk'] text-3xl font-black tracking-tight">
            {messages.errorBoundary.title}
          </h1>
          <p className="mt-3 max-w-2xl font-bold text-[#6B665C]">
            {messages.errorBoundary.description}
          </p>
          <button
            type="button"
            className={`mt-6 w-fit px-5 py-3 ${primaryActionButtonClassName}`}
            onClick={() => this.setState({ hasError: false })}
          >
            {messages.errorBoundary.retry}
          </button>
        </section>
      </main>
    );
  }
}

export const ErrorBoundary = ({ children }: { children: ReactNode }) => {
  const { messages } = useI18n();

  return <ErrorBoundaryInner messages={messages}>{children}</ErrorBoundaryInner>;
};
