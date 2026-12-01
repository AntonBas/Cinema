import React from "react";
import { Button } from "@/components/ui/Button/Button";
import styles from "./ErrorBoundary.module.css";

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className={styles.container} role="alert">
        <h1 className={styles.title}>Something went wrong</h1>
        <p className={styles.message}>
          The page could not be displayed. Reload it or return to the home page.
        </p>
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => window.location.reload()}>
            Reload Page
          </Button>
          <Button
            variant="secondary"
            onClick={() => window.location.assign("/")}
          >
            Home Page
          </Button>
        </div>
      </div>
    );
  }
}
