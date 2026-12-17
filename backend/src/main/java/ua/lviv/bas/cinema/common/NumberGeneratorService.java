package ua.lviv.bas.cinema.common;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.UUID;

@Service
public class NumberGeneratorService {

    public static String generateBookingNumberStatic(Long bookingId, Instant createdDate) {
        if (bookingId == null) {
            throw new IllegalStateException("Booking ID is required");
        }
        if (createdDate == null) {
            throw new IllegalStateException("Booking createdDate is required");
        }
        var year = createdDate.atZone(CinemaTime.ZONE).getYear();
        return String.format("BK-%d-%05d", year, bookingId);
    }

    public String generateBookingNumber(Long bookingId, Instant createdDate) {
        return generateBookingNumberStatic(bookingId, createdDate);
    }

    public String generateTicketCode() {
        var uuid = UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        return "TKT-" + uuid;
    }

    public String generateLiqpayOrderId() {
        return "ORD_" + UUID.randomUUID().toString().substring(0, 16).toUpperCase() + "_"
                + System.currentTimeMillis() % 10000;
    }

    public String generateRefundNumber(Long refundId, Instant createdDate) {
        return generateRefundNumberStatic(refundId, createdDate);
    }

    public static String generateRefundNumberStatic(Long refundId, Instant createdDate) {
        if (refundId == null) {
            throw new IllegalStateException("Refund ID is required");
        }
        var createdAt = createdDate != null ? createdDate : Instant.now();
        return String.format("RF-%04d-%06d", createdAt.atZone(CinemaTime.ZONE).getYear(), refundId);
    }
}
