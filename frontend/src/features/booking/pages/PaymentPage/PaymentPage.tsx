import React, { useEffect, useState } from "react";
import {
  useParams,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import { useBooking } from "@/features/booking/hooks/useBooking";
import { usePaymentFlow } from "@/features/booking/hooks/usePaymentFlow";
import { LoadingSpinner } from "@/components/ui/LoadingSpinner/LoadingSpinner";
import type { BookingResponse } from "@/features/booking/types/booking";
import { ProgressStepper } from "@/features/booking/components/ProgressStepper/ProgressStepper";
import { BOOKING_STEPS } from "@/features/booking/components/ProgressStepper/bookingSteps";
import { Layout } from "@/components/layout/Layout/Layout";
import { PageContainer } from "@/components/ui/PageContainer/PageContainer";
import { PageHeader } from "@/components/ui/PageHeader/PageHeader";
import { PaymentStatusPanel } from "./PaymentStatusPanel/PaymentStatusPanel";
import { PaymentBookingSummary } from "./PaymentBookingSummary/PaymentBookingSummary";
import styles from "./PaymentPage.module.css";

export const PaymentPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const stateBooking = location.state?.booking as BookingResponse | undefined;
  const { booking: loadedBooking, getById: getBookingById } = useBooking();
  const [bookingLoadFailed, setBookingLoadFailed] = useState(false);

  useEffect(() => {
    if (stateBooking || !bookingId) return;
    getBookingById(bookingId)
      .then((result) => !result && setBookingLoadFailed(true))
      .catch(() => setBookingLoadFailed(true));
  }, [stateBooking, bookingId, getBookingById]);

  const booking = stateBooking ?? loadedBooking;
  const paymentFlow = usePaymentFlow(bookingId, !!booking);

  if (
    bookingLoadFailed ||
    (booking && booking.status !== "PENDING" && paymentFlow.step === "init")
  )
    return (
      <Navigate
        to={bookingId ? `/booking/summary/${bookingId}` : "/"}
        replace
      />
    );

  if (!booking)
    return (
      <Layout>
        <LoadingSpinner text="Loading booking..." />
      </Layout>
    );

  return (
    <Layout>
      <PageContainer>
        <ProgressStepper
          steps={BOOKING_STEPS}
          currentStep={3}
          className={styles.stepper}
        />
        <PageHeader
          align="center"
          divider
          title="Payment"
          subtitle="Complete your booking by making a secure payment"
        />
        <div className={styles.content}>
          <PaymentStatusPanel
            {...paymentFlow}
            onBack={() => navigate(`/booking/summary/${bookingId}`)}
            onViewTickets={() => navigate("/account/tickets")}
            onGoHome={() => navigate("/")}
          />
          <PaymentBookingSummary booking={booking} />
        </div>
      </PageContainer>
    </Layout>
  );
};
