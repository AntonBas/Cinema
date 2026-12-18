import React, { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { PublicRoute } from "./PublicRoute";
import { AdminRoute } from "./AdminRoute";
import { AdminIndexRedirect } from "./AdminIndexRedirect";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner/LoadingSpinner";

import { LoginPage } from "@/features/auth/pages/LoginPage/LoginPage";
import { OAuth2Redirect } from "@/features/auth/components/OAuth2Redirect/OAuth2Redirect";

import { HomePage } from "@/pages/home/HomePage";
import { NotFoundPage } from "@/pages/NotFoundPage/NotFoundPage";

import { MoviesLayout } from "@/features/movie/pages/MoviesLayout/MoviesLayout";
import { CurrentMoviesPage } from "@/features/movie/pages/CurrentMoviesPage/CurrentMoviesPage";

const RegisterPage = lazy(() =>
  import("@/features/auth/pages/RegisterPage/RegisterPage").then((m) => ({
    default: m.RegisterPage,
  })),
);
const ForgotPasswordPage = lazy(() =>
  import("@/features/auth/pages/ForgotPasswordPage/ForgotPasswordPage").then(
    (m) => ({ default: m.ForgotPasswordPage }),
  ),
);
const ResetPasswordPage = lazy(() =>
  import("@/features/auth/pages/ResetPasswordPage/ResetPasswordPage").then(
    (m) => ({ default: m.ResetPasswordPage }),
  ),
);
const EmailVerificationPage = lazy(() =>
  import("@/features/auth/pages/EmailVerificationPage/EmailVerificationPage").then(
    (m) => ({ default: m.EmailVerificationPage }),
  ),
);
const CheckEmailPage = lazy(() =>
  import("@/features/auth/pages/CheckEmailPage/CheckEmailPage").then((m) => ({
    default: m.CheckEmailPage,
  })),
);
const ConfirmEmailChangePage = lazy(() =>
  import("@/features/auth/pages/ConfirmEmailChangePage/ConfirmEmailChangePage").then(
    (m) => ({ default: m.ConfirmEmailChangePage }),
  ),
);
const ProfilePage = lazy(() =>
  import("@/features/user/pages/ProfilePage/ProfilePage").then((m) => ({
    default: m.ProfilePage,
  })),
);
const SecurityPage = lazy(() =>
  import("@/features/user/pages/SecurityPage/SecurityPage").then((m) => ({
    default: m.SecurityPage,
  })),
);
const BonusPage = lazy(() =>
  import("@/features/bonus/pages/BonusPage/BonusPage").then((m) => ({
    default: m.BonusPage,
  })),
);
const TicketsPage = lazy(() =>
  import("@/features/ticket/pages/TicketsPage/TicketsPage").then((m) => ({
    default: m.TicketsPage,
  })),
);
const RefundPolicyPage = lazy(() =>
  import("@/features/refund/pages/RefundPolicyPage/RefundPolicyPage").then(
    (m) => ({ default: m.RefundPolicyPage }),
  ),
);
const PrivacyPolicyPage = lazy(() =>
  import("@/pages/PrivacyPolicyPage/PrivacyPolicyPage").then((m) => ({
    default: m.PrivacyPolicyPage,
  })),
);
const UpcomingMoviesPage = lazy(() =>
  import("@/features/movie/pages/UpcomingMoviesPage/UpcomingMoviesPage").then(
    (m) => ({ default: m.UpcomingMoviesPage }),
  ),
);
const MovieDetailPage = lazy(() =>
  import("@/features/movie/pages/MovieDetailPage/MovieDetailPage").then(
    (m) => ({ default: m.MovieDetailPage }),
  ),
);
const SessionsPage = lazy(() =>
  import("@/features/cinema/pages/SessionsPage").then((m) => ({
    default: m.SessionsPage,
  })),
);
const BookingPage = lazy(() =>
  import("@/features/booking/pages/BookingPage/BookingPage").then((m) => ({
    default: m.BookingPage,
  })),
);
const BookingSummaryPage = lazy(() =>
  import("@/features/booking/pages/BookingSummaryPage/BookingSummaryPage").then(
    (m) => ({ default: m.BookingSummaryPage }),
  ),
);
const PaymentPage = lazy(() =>
  import("@/features/booking/pages/PaymentPage/PaymentPage").then((m) => ({
    default: m.PaymentPage,
  })),
);
const SuccessPage = lazy(() =>
  import("@/features/booking/pages/SuccessPage/SuccessPage").then((m) => ({
    default: m.SuccessPage,
  })),
);

const AdminLayout = lazy(() =>
  import("@/components/admin/AdminLayout/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  })),
);
const SectionMovies = lazy(() =>
  import("@/features/movie/admin/SectionMovies/SectionMovies").then((m) => ({
    default: m.SectionMovies,
  })),
);
const SectionHalls = lazy(() =>
  import("@/features/cinema/admin/SectionHalls/SectionHalls").then((m) => ({
    default: m.SectionHalls,
  })),
);
const SectionSchedule = lazy(() =>
  import("@/features/cinema/admin/SectionSchedule/SectionSchedule").then(
    (m) => ({
      default: m.SectionSchedule,
    }),
  ),
);
const SectionUsers = lazy(() =>
  import("@/features/user/admin/SectionUsers/SectionUsers").then((m) => ({
    default: m.SectionUsers,
  })),
);
const SectionBonus = lazy(() =>
  import("@/features/bonus/admin/SectionBonus/SectionBonus").then((m) => ({
    default: m.SectionBonus,
  })),
);
const SectionPromotion = lazy(() =>
  import("@/features/promotion/admin/SectionPromotion/SectionPromotion").then(
    (m) => ({
      default: m.SectionPromotion,
    }),
  ),
);
const SectionTicketType = lazy(() =>
  import("@/features/ticket/admin/SectionTicketType/SectionTicketType").then(
    (m) => ({ default: m.SectionTicketType }),
  ),
);
const SectionBookings = lazy(() =>
  import("@/features/booking/admin/SectionBookings/SectionBookings").then(
    (m) => ({
      default: m.SectionBookings,
    }),
  ),
);
const SectionRefunds = lazy(() =>
  import("@/features/refund/admin/SectionRefunds/SectionRefunds").then((m) => ({
    default: m.SectionRefunds,
  })),
);
const SectionAuditLogs = lazy(() =>
  import("@/features/audit/admin/SectionAuditLogs/SectionAuditLogs").then(
    (m) => ({
      default: m.SectionAuditLogs,
    }),
  ),
);

const CashierScanPage = lazy(() =>
  import("@/features/ticket/pages/CashierScanPage").then((m) => ({
    default: m.CashierScanPage,
  })),
);

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      <Route
        path="/register"
        element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        }
      />

      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />

      <Route
        path="/reset-password/:token"
        element={
          <PublicRoute>
            <ResetPasswordPage />
          </PublicRoute>
        }
      />

      <Route
        path="/check-email"
        element={
          <PublicRoute>
            <CheckEmailPage />
          </PublicRoute>
        }
      />
      <Route path="/verify-email/:token" element={<EmailVerificationPage />} />
      <Route
        path="/confirm-email-change/:token"
        element={<ConfirmEmailChangePage />}
      />
      <Route path="/oauth2/redirect" element={<OAuth2Redirect />} />

      <Route path="/" element={<HomePage />} />

      <Route path="/movies" element={<MoviesLayout />}>
        <Route path="current" element={<CurrentMoviesPage />} />
        <Route path="upcoming" element={<UpcomingMoviesPage />} />
        <Route index element={<Navigate to="current" replace />} />
      </Route>
      <Route path="/movies/:slug" element={<MovieDetailPage />} />

      <Route path="/schedule" element={<SessionsPage />} />

      <Route path="/refund-policy" element={<RefundPolicyPage />} />
      <Route path="/privacy" element={<PrivacyPolicyPage />} />

      <Route
        path="/account"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/account/security"
        element={
          <ProtectedRoute>
            <SecurityPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/account/bonuses"
        element={
          <ProtectedRoute>
            <BonusPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/account/tickets"
        element={
          <ProtectedRoute>
            <TicketsPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/booking/:sessionId"
        element={
          <ProtectedRoute>
            <BookingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/booking/summary/:bookingId"
        element={
          <ProtectedRoute>
            <BookingSummaryPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/booking/payment/:bookingId"
        element={
          <ProtectedRoute>
            <PaymentPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/booking/success"
        element={
          <ProtectedRoute>
            <SuccessPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/cashier/scan/:uniqueCode"
        element={
          <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CASHIER"]}>
            <Suspense fallback={<LoadingSpinner />}>
              <CashierScanPage />
            </Suspense>
          </AdminRoute>
        }
      />

      <Route
        path="/admin/*"
        element={
          <AdminRoute>
            <Suspense fallback={<LoadingSpinner />}>
              <AdminLayout />
            </Suspense>
          </AdminRoute>
        }
      >
        <Route index element={<AdminIndexRedirect />} />
        <Route
          path="movies"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CONTENT_MANAGER"]}>
              <SectionMovies />
            </AdminRoute>
          }
        />
        <Route
          path="halls"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CONTENT_MANAGER"]}>
              <SectionHalls />
            </AdminRoute>
          }
        />
        <Route
          path="schedule"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CONTENT_MANAGER"]}>
              <SectionSchedule />
            </AdminRoute>
          }
        />
        <Route
          path="users"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CASHIER"]}>
              <SectionUsers />
            </AdminRoute>
          }
        />
        <Route
          path="bookings"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CASHIER"]}>
              <SectionBookings />
            </AdminRoute>
          }
        />
        <Route
          path="refunds"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CASHIER"]}>
              <SectionRefunds />
            </AdminRoute>
          }
        />
        <Route
          path="bonus"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN"]}>
              <SectionBonus />
            </AdminRoute>
          }
        />
        <Route
          path="promotion"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN", "ROLE_CONTENT_MANAGER"]}>
              <SectionPromotion />
            </AdminRoute>
          }
        />
        <Route
          path="ticket-type"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN"]}>
              <SectionTicketType />
            </AdminRoute>
          }
        />
        <Route
          path="audit-logs"
          element={
            <AdminRoute allowedRoles={["ROLE_ADMIN"]}>
              <SectionAuditLogs />
            </AdminRoute>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
