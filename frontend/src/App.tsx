import { BrowserRouter as Router } from "react-router-dom";
import { Suspense } from "react";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner/LoadingSpinner";
import { AppRoutes } from "@/routes/AppRoutes";
import { AuthProvider } from "@/context/AuthProvider";
import { NotificationProvider } from "@/context/NotificationProvider";
import { NotificationContainer } from "@/components/ui/NotificationContainer/NotificationContainer";
import { ErrorBoundary } from "@/components/layout/ErrorBoundary/ErrorBoundary";
import { ScrollToTop } from "@/components/layout/ScrollToTop/ScrollToTop";
import "@/components/ui/shared/styles/reset.css";
import "./App.css";

function App() {
  return (
    <ErrorBoundary>
      <Router>
        <ScrollToTop />
        <NotificationProvider>
          <AuthProvider>
            <NotificationContainer />
            <Suspense fallback={<LoadingSpinner />}>
              <AppRoutes />
            </Suspense>
          </AuthProvider>
        </NotificationProvider>
      </Router>
    </ErrorBoundary>
  );
}

export default App;
