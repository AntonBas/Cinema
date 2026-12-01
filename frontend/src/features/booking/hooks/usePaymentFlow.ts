import { useCallback, useEffect, useRef, useState } from "react";
import { usePayment } from "@/features/payment/hooks/usePayment";
import type { PaymentResponse } from "@/features/payment/types/payment";
import {
  FINAL_PAYMENT_STATUSES,
  LATE_PAYMENT_REFUND_STATUSES,
  REFUNDED_PAYMENT_STATUSES,
} from "@/features/payment/types/payment";
import { formatTimeLeft } from "@/utils/dateUtils";

type PaymentStep =
  "init" | "processing" | "ready" | "paying" | "success" | "failed";

export const usePaymentFlow = (
  bookingId: string | undefined,
  hasBooking: boolean,
) => {
  const { create, getById, getLiqPayData, retry } = usePayment();

  const [step, setStep] = useState<PaymentStep>("init");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentPayment, setCurrentPayment] = useState<PaymentResponse | null>(
    null,
  );
  const [paymentTimeLeft, setPaymentTimeLeft] = useState<string>("");

  const isCreatingRef = useRef(false);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(
    null,
  );

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);

  const startPolling = useCallback(
    (paymentId: number) => {
      stopPolling();
      const interval = setInterval(async () => {
        try {
          const payment = await getById(paymentId, {
            showErrorNotification: false,
          });
          if (payment) {
            setCurrentPayment(payment);
            if (FINAL_PAYMENT_STATUSES.includes(payment.status)) {
              stopPolling();
            }
            if (payment.expiresAt) {
              setPaymentTimeLeft(formatTimeLeft(payment.expiresAt));
            }
          }
        } catch {
          return;
        }
      }, 3000);
      pollingIntervalRef.current = interval;
    },
    [getById, stopPolling],
  );

  const initPayment = useCallback(async () => {
    if (!bookingId || isCreatingRef.current) return;

    isCreatingRef.current = true;
    setStep("processing");
    setErrorMessage(null);

    try {
      const payment = await create({ bookingId });
      if (payment?.id) {
        setCurrentPayment(payment);
        startPolling(payment.id);
        if (payment.status === "PROCESSING") return;
        const liqPayData = await getLiqPayData(payment.id);
        setStep(liqPayData?.paymentUrl ? "ready" : "failed");
        if (!liqPayData?.paymentUrl)
          setErrorMessage("Failed to initialize payment gateway");
      } else {
        setStep("failed");
        setErrorMessage("Failed to create payment");
      }
    } catch (error) {
      setStep("failed");
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to create payment",
      );
    } finally {
      isCreatingRef.current = false;
    }
  }, [bookingId, create, getLiqPayData, startPolling]);

  useEffect(() => {
    if (bookingId && hasBooking && step === "init") initPayment();
  }, [bookingId, hasBooking, step, initPayment]);

  useEffect(() => stopPolling, [stopPolling]);

  useEffect(() => {
    if (!currentPayment) return;
    if (currentPayment.status === "SUCCESS") {
      setStep("success");
      stopPolling();
    } else if (LATE_PAYMENT_REFUND_STATUSES.includes(currentPayment.status)) {
      setStep("failed");
      setErrorMessage(
        "Your payment arrived after the booking had expired. The full amount is being refunded to your card.",
      );
      stopPolling();
    } else if (REFUNDED_PAYMENT_STATUSES.includes(currentPayment.status)) {
      setStep("failed");
      setErrorMessage("This payment has been refunded to your card.");
      stopPolling();
    } else if (
      ["FAILED", "CANCELLED", "EXPIRED"].includes(currentPayment.status)
    ) {
      setStep("failed");
      setErrorMessage(currentPayment.errorDescription || "Payment failed");
      stopPolling();
    } else if (currentPayment.status === "PROCESSING" && step !== "paying")
      setStep("paying");
  }, [currentPayment, step, stopPolling]);

  const isAwaitingConfirmation = currentPayment?.status === "PROCESSING";

  const isRefundedPayment =
    !!currentPayment &&
    [...LATE_PAYMENT_REFUND_STATUSES, ...REFUNDED_PAYMENT_STATUSES].includes(
      currentPayment.status,
    );

  const handlePay = async () => {
    if (!currentPayment?.id) return;
    setStep("paying");
    try {
      const liqPayData = await getLiqPayData(currentPayment.id);
      if (liqPayData?.paymentUrl) {
        window.location.href = liqPayData.paymentUrl;
        return;
      }
      setErrorMessage("Payment data not available");
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Payment data not available",
      );
    }
    setStep("failed");
  };

  const handleRetry = async () => {
    stopPolling();
    if (currentPayment?.status !== "FAILED") {
      await initPayment();
      return;
    }

    try {
      setStep("processing");
      const retriedPayment = await retry(currentPayment.id);
      if (!retriedPayment?.id) {
        setStep("failed");
        setErrorMessage("Failed to retry payment");
        return;
      }
      setCurrentPayment(retriedPayment);
      startPolling(retriedPayment.id);
      const liqPayData = await getLiqPayData(retriedPayment.id);
      setStep(liqPayData?.paymentUrl ? "ready" : "failed");
      if (!liqPayData?.paymentUrl)
        setErrorMessage("Failed to initialize payment gateway");
    } catch (error) {
      setStep("failed");
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to retry payment",
      );
    }
  };

  return {
    step,
    errorMessage,
    currentPayment,
    paymentTimeLeft,
    isAwaitingConfirmation,
    isRefundedPayment,
    handlePay,
    handleRetry,
  };
};
