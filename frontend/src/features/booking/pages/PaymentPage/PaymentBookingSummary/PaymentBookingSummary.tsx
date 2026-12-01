import React from "react";
import { Badge } from "@/components/ui/Badge/Badge";
import type { BookingResponse } from "@/features/booking/types/booking";
import { formatFullDateTime, formatPrice } from "@/utils/formatters";
import styles from "../PaymentPage.module.css";

interface PaymentBookingSummaryProps {
  booking: BookingResponse;
}

export const PaymentBookingSummary: React.FC<PaymentBookingSummaryProps> = ({
  booking,
}) => (
  <div className={styles.summaryCard}>
    <div className={styles.summaryHeader}>
      <h3 className={styles.summaryTitle}>Booking Summary</h3>
    </div>
    <div className={styles.summaryBody}>
      <div className={styles.movieInfo}>
        <h3 className={styles.movieTitle}>{booking.movieTitle}</h3>
        <p className={styles.movieDetails}>
          {booking.hallName} • {formatFullDateTime(booking.sessionTime)}
        </p>
        <Badge variant="primary" className={styles.badge}>
          {booking.bookingNumber}
        </Badge>
      </div>
      <div className={styles.divider}></div>
      <div className={styles.seatsList}>
        <h4 className={styles.seatsTitle}>Selected Seats</h4>
        {booking.seatReservations.map((seat, index) => (
          <div key={index} className={styles.seatItem}>
            <span className={styles.seatLabel}>
              Row {seat.row}, Seat {seat.seatNumber}
            </span>
            <div>
              <span className={styles.seatType}>{seat.ticketTypeName}</span>
              <span className={styles.seatLabel}>
                {" "}
                • {formatPrice(seat.seatPrice)}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.divider}></div>
      {booking.bonusPointsUsed > 0 && (
        <>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Total price:</span>
            <span className={styles.detailValue}>
              {formatPrice(booking.totalPrice)}
            </span>
          </div>
          <div className={styles.detailRow}>
            <span className={styles.detailLabel}>Bonus points used:</span>
            <span className={styles.detailValue}>
              {booking.bonusPointsUsed} points
            </span>
          </div>
        </>
      )}
      <div className={styles.totalRow}>
        <span>Final amount:</span>
        <span>{formatPrice(booking.finalPrice)}</span>
      </div>
    </div>
  </div>
);
