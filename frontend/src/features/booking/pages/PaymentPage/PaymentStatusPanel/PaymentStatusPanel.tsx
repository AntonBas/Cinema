import React from "react";
import {
  Loader2,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Ticket,
  Home,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge/Badge";
import { Button } from "@/components/ui/Button/Button";
import type { usePaymentFlow } from "@/features/booking/hooks/usePaymentFlow";
import { PaymentStatusDisplay } from "@/features/payment/types/payment";
import styles from "../PaymentPage.module.css";

type PaymentStatusPanelProps = ReturnType<typeof usePaymentFlow> & {
  onBack: () => void;
  onViewTickets: () => void;
  onGoHome: () => void;
};

export const PaymentStatusPanel: React.FC<PaymentStatusPanelProps> = ({
  step,
  errorMessage,
  currentPayment,
  paymentTimeLeft,
  isAwaitingConfirmation,
  isRefundedPayment,
  handlePay,
  handleRetry,
  onBack,
  onViewTickets,
  onGoHome,
}) => (
  <div className={styles.paymentCard}>
    <div className={styles.paymentHeader}>
      <h3 className={styles.paymentTitle}>Payment Details</h3>
      <p className={styles.paymentDescription}>
        {step === "ready" && "Select payment method and proceed"}
        {step === "paying" &&
          (isAwaitingConfirmation
            ? "Waiting for payment confirmation"
            : "Redirecting to payment page")}
        {step === "success" && "Payment completed successfully"}
        {step === "failed" && "Payment processing failed"}
        {step === "processing" && "Setting up your payment"}
      </p>
    </div>
    <div className={styles.paymentBody}>
      {(step === "init" || step === "processing") && (
        <div className={styles.loadingContainer}>
          <Loader2 className={styles.loadingSpinner} size={48} />
          <h3 className={styles.statusTitle}>Preparing Payment</h3>
          <p className={styles.statusMessage}>
            Please wait while we set up your payment
          </p>
        </div>
      )}
      {step === "ready" && (
        <div className={styles.statusContainer}>
          <CreditCard className={styles.infoIcon} size={64} />
          <h3 className={styles.statusTitle}>Ready to Pay</h3>
          <p className={styles.statusMessage}>
            Pay by card on the secure LiqPay page
          </p>
          <div className={styles.actions}>
            <Button
              onClick={onBack}
              variant="secondary"
              className={styles.secondaryButton}
            >
              <ArrowLeft size={20} />
              Back
            </Button>
            <Button
              onClick={handlePay}
              variant="primary"
              className={styles.primaryButton}
            >
              <CreditCard size={20} />
              Pay with Card
            </Button>
          </div>
        </div>
      )}
      {step === "paying" && (
        <div className={styles.statusContainer}>
          <Loader2 className={styles.loadingSpinner} size={64} />
          <h3 className={styles.statusTitle}>
            {isAwaitingConfirmation
              ? "Payment Processing"
              : "Redirecting to Payment"}
          </h3>
          <p className={styles.statusMessage}>
            {isAwaitingConfirmation
              ? "Your bank is confirming the payment, this page will update automatically"
              : "You will be redirected to the payment page"}
          </p>
          {paymentTimeLeft && (
            <p className={styles.statusMessage}>Time left: {paymentTimeLeft}</p>
          )}
          <div className={styles.alertContainer}>
            <AlertCircle size={16} />
            <p>
              {isAwaitingConfirmation
                ? "Please do not pay again while the payment is processing"
                : "Please complete the payment on the next page"}
            </p>
          </div>
        </div>
      )}
      {step === "success" && (
        <div className={styles.statusContainer}>
          <CheckCircle2 className={styles.successIcon} size={64} />
          <h3 className={styles.statusTitle}>Payment Successful!</h3>
          <p className={styles.statusMessage}>
            Your tickets have been successfully paid and booked
          </p>
          {currentPayment?.senderCardMask && (
            <div className={styles.paymentNumber}>
              Card: {currentPayment.senderCardMask}
            </div>
          )}
          {currentPayment?.status && (
            <Badge variant="success" className={styles.badge}>
              <CheckCircle2 size={12} />
              {PaymentStatusDisplay[currentPayment.status]}
            </Badge>
          )}
          <div className={styles.actions}>
            <Button
              onClick={onViewTickets}
              variant="primary"
              className={styles.primaryButton}
            >
              <Ticket size={20} />
              View My Tickets
            </Button>
            <Button
              onClick={onGoHome}
              variant="secondary"
              className={styles.secondaryButton}
            >
              <Home size={20} />
              Home Page
            </Button>
          </div>
        </div>
      )}
      {step === "failed" && (
        <div className={styles.statusContainer}>
          <AlertCircle className={styles.errorIcon} size={64} />
          <h3 className={styles.statusTitle}>
            {isRefundedPayment ? "Payment Refunded" : "Payment Failed"}
          </h3>
          <p className={styles.statusMessage}>
            {errorMessage || "There was an issue processing your payment"}
          </p>
          {currentPayment?.status && (
            <Badge variant="error" className={styles.badge}>
              <AlertCircle size={12} />
              {PaymentStatusDisplay[currentPayment.status]}
            </Badge>
          )}
          <div className={styles.actions}>
            <Button
              onClick={onBack}
              variant="secondary"
              className={styles.secondaryButton}
            >
              <ArrowLeft size={20} />
              Back to Summary
            </Button>
            {!isRefundedPayment && (
              <Button
                onClick={handleRetry}
                variant="primary"
                className={styles.primaryButton}
              >
                <RefreshCw size={20} />
                Try Again
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  </div>
);
