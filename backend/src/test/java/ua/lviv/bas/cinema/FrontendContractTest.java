package ua.lviv.bas.cinema;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import java.io.IOException;
import java.lang.reflect.RecordComponent;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import ua.lviv.bas.cinema.audit.dto.AuditLogResponse;
import ua.lviv.bas.cinema.bonus.dto.BonusBalanceResponse;
import ua.lviv.bas.cinema.bonus.dto.BonusTransactionResponse;
import ua.lviv.bas.cinema.bonus.rules.dto.BonusRulesResponse;
import ua.lviv.bas.cinema.booking.admin.dto.AdminBookingDetailsResponse;
import ua.lviv.bas.cinema.booking.admin.dto.AdminBookingListResponse;
import ua.lviv.bas.cinema.booking.dto.BookingResponse;
import ua.lviv.bas.cinema.booking.reservation.dto.SeatReservationResponse;
import ua.lviv.bas.cinema.cinema.dto.SessionAdminResponse;
import ua.lviv.bas.cinema.cinema.dto.SessionMovieInfoResponse;
import ua.lviv.bas.cinema.cinema.dto.SessionResponse;
import ua.lviv.bas.cinema.cinema.dto.SessionScheduleResponse;
import ua.lviv.bas.cinema.cinema.hall.dto.CinemaHallListResponse;
import ua.lviv.bas.cinema.cinema.hall.dto.CinemaHallResponse;
import ua.lviv.bas.cinema.cinema.hall.dto.HallLayoutResponse;
import ua.lviv.bas.cinema.cinema.hall.dto.SeatResponse;
import ua.lviv.bas.cinema.movie.dto.MovieAdminResponse;
import ua.lviv.bas.cinema.movie.dto.MovieCardResponse;
import ua.lviv.bas.cinema.movie.dto.MovieDetailResponse;
import ua.lviv.bas.cinema.movie.dto.MovieSessionSearchResponse;
import ua.lviv.bas.cinema.movie.genre.dto.GenreListResponse;
import ua.lviv.bas.cinema.movie.genre.dto.GenreResponse;
import ua.lviv.bas.cinema.movie.person.dto.PersonListResponse;
import ua.lviv.bas.cinema.movie.person.dto.PersonResponse;
import ua.lviv.bas.cinema.payment.dto.PaymentResponse;
import ua.lviv.bas.cinema.payment.gateway.dto.PaymentLiqPayDataResponse;
import ua.lviv.bas.cinema.promotion.dto.PromotionListResponse;
import ua.lviv.bas.cinema.promotion.dto.PromotionResponse;
import ua.lviv.bas.cinema.refund.admin.dto.AdminRefundListResponse;
import ua.lviv.bas.cinema.refund.dto.RefundPreviewResponse;
import ua.lviv.bas.cinema.refund.dto.RefundResponse;
import ua.lviv.bas.cinema.refund.item.dto.RefundItemResponse;
import ua.lviv.bas.cinema.ticket.dto.TicketCashierResponse;
import ua.lviv.bas.cinema.ticket.dto.TicketResponse;
import ua.lviv.bas.cinema.ticket.type.dto.TicketTypeResponse;
import ua.lviv.bas.cinema.user.admin.dto.AdminUserListResponse;
import ua.lviv.bas.cinema.user.auth.dto.AuthResponse;
import ua.lviv.bas.cinema.user.auth.dto.ResendVerificationResponse;
import ua.lviv.bas.cinema.user.dto.UserProfileResponse;
import ua.lviv.bas.cinema.user.dto.UserResponse;

class FrontendContractTest {

    private static final Path SOURCES = Path.of("..", "frontend", "src");
    private static final Pattern FIELD = Pattern.compile("(?m)^  (\\w+)\\??:");

    static Stream<Arguments> contracts() {
        return Stream.of(
                arguments(AdminBookingDetailsResponse.class, "features/booking/types/booking.ts"),
                arguments(AdminBookingListResponse.class, "features/booking/types/booking.ts"),
                arguments(AdminRefundListResponse.class, "features/refund/types/refund.ts"),
                arguments(AdminUserListResponse.class, "features/user/types/user.ts"),
                arguments(AuditLogResponse.class, "features/audit/types/audit.ts"),
                arguments(AuthResponse.class, "features/auth/types/auth.ts"),
                arguments(BonusBalanceResponse.class, "features/bonus/types/bonus.ts"),
                arguments(BonusRulesResponse.class, "features/bonus/types/bonus.ts"),
                arguments(BonusTransactionResponse.class, "features/bonus/types/bonus.ts"),
                arguments(BookingResponse.class, "features/booking/types/booking.ts"),
                arguments(CinemaHallListResponse.class, "features/cinema/types/cinemaHall.ts"),
                arguments(CinemaHallResponse.class, "features/cinema/types/cinemaHall.ts"),
                arguments(GenreListResponse.class, "features/movie/types/genre.ts"),
                arguments(GenreResponse.class, "features/movie/types/genre.ts"),
                arguments(HallLayoutResponse.class, "features/cinema/types/cinemaHall.ts"),
                arguments(MovieAdminResponse.class, "features/movie/types/movie.ts"),
                arguments(MovieCardResponse.class, "features/movie/types/movie.ts"),
                arguments(MovieDetailResponse.class, "features/movie/types/movie.ts"),
                arguments(MovieSessionSearchResponse.class, "features/movie/types/movie.ts"),
                arguments(PaymentLiqPayDataResponse.class, "features/payment/types/payment.ts"),
                arguments(PaymentResponse.class, "features/payment/types/payment.ts"),
                arguments(PersonListResponse.class, "features/movie/types/person.ts"),
                arguments(PersonResponse.class, "features/movie/types/person.ts"),
                arguments(PromotionListResponse.class, "features/promotion/types/promotion.ts"),
                arguments(PromotionResponse.class, "features/promotion/types/promotion.ts"),
                arguments(RefundItemResponse.class, "features/refund/types/refund.ts"),
                arguments(RefundPreviewResponse.class, "features/refund/types/refund.ts"),
                arguments(RefundResponse.class, "features/refund/types/refund.ts"),
                arguments(ResendVerificationResponse.class, "features/auth/types/auth.ts"),
                arguments(SeatReservationResponse.class, "features/booking/types/seatReservation.ts"),
                arguments(SeatResponse.class, "features/cinema/types/seat.ts"),
                arguments(SessionAdminResponse.class, "features/cinema/types/session.ts"),
                arguments(SessionMovieInfoResponse.class, "features/cinema/types/session.ts"),
                arguments(SessionResponse.class, "features/cinema/types/session.ts"),
                arguments(SessionScheduleResponse.class, "features/cinema/types/session.ts"),
                arguments(TicketCashierResponse.class, "features/ticket/types/ticket.ts"),
                arguments(TicketResponse.class, "features/ticket/types/ticket.ts"),
                arguments(TicketTypeResponse.class, "features/ticket/types/ticketType.ts"),
                arguments(UserProfileResponse.class, "features/user/types/user.ts"),
                arguments(UserResponse.class, "features/user/types/user.ts"));
    }

    @ParameterizedTest(name = "{0} matches {1}")
    @MethodSource("contracts")
    void frontendTypeHasTheFieldsTheBackendSends(Class<? extends Record> response, String file) throws IOException {
        String source = Files.readString(SOURCES.resolve(file));
        Matcher declaration = Pattern
                .compile("(?s)interface " + response.getSimpleName() + "\\b[^{]*\\{(.*?)\\n\\}")
                .matcher(source);
        assertThat(declaration.find()).as("interface %s in %s", response.getSimpleName(), file).isTrue();

        assertThat(FIELD.matcher(declaration.group(1)).results().map(result -> result.group(1)))
                .containsExactlyInAnyOrderElementsOf(Arrays.stream(response.getRecordComponents())
                        .map(RecordComponent::getName)
                        .toList());
    }
}
