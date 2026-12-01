package ua.lviv.bas.cinema.payment;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import java.math.BigDecimal;
import java.time.Instant;
import ua.lviv.bas.cinema.payment.exception.PaymentProcessingException;
import ua.lviv.bas.cinema.payment.exception.InvalidPaymentStatusException;
import ua.lviv.bas.cinema.booking.BookingStatus;
import ua.lviv.bas.cinema.booking.Booking;
import ua.lviv.bas.cinema.cinema.hall.CinemaHall;
import ua.lviv.bas.cinema.movie.Movie;
import ua.lviv.bas.cinema.cinema.Session;
import ua.lviv.bas.cinema.user.User;
import ua.lviv.bas.cinema.payment.gateway.dto.PaymentLiqPayDataResponse;
import ua.lviv.bas.cinema.exception.core.EntityNotFoundException;
import ua.lviv.bas.cinema.payment.gateway.PaymentGatewayService;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PaymentStatusServiceTest {

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private PaymentService paymentService;

    @Mock
    private PaymentGatewayService paymentGatewayService;

    @InjectMocks
    private PaymentStatusService paymentStatusService;

    private Payment testPayment;
    private User testUser;

    private static final Long PAYMENT_ID = 1L;
    private static final String ORDER_ID = "ORD_TEST123456789";

    @BeforeEach
    void setUp() {
        testUser = User.builder().id(1L).email("test@example.com").build();

        Movie movie = Movie.builder().id(1L).title("Test Movie").build();

        CinemaHall hall = CinemaHall.builder().id(1L).name("Hall A").build();

        Session session = Session.builder().id(1L).movie(movie).hall(hall).build();

        Booking testBooking = Booking.builder().id(1L).user(testUser).session(session).status(BookingStatus.PENDING)
                .expiresAt(Instant.now().plusSeconds(600)).build();

        testPayment = Payment.builder().id(PAYMENT_ID).booking(testBooking).liqpayOrderId(ORDER_ID)
                .status(PaymentStatus.PENDING).build();
    }

    @Test
    void preparePaymentDataShouldSucceed() {
        PaymentLiqPayDataResponse expectedResponse = new PaymentLiqPayDataResponse("test_data", "test_signature",
                "https://payment.url", ORDER_ID);

        when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.of(testPayment));
        when(paymentGatewayService.prepareLiqPayPaymentData(testPayment)).thenReturn(expectedResponse);

        PaymentLiqPayDataResponse response = paymentStatusService.preparePaymentData(PAYMENT_ID, testUser);

        assertThat(response).isNotNull();
        assertThat(response.data()).isEqualTo("test_data");
        assertThat(response.signature()).isEqualTo("test_signature");
        assertThat(response.paymentUrl()).isEqualTo("https://payment.url");
        assertThat(response.liqpayOrderId()).isEqualTo(ORDER_ID);
    }

    @Test
    void preparePaymentDataWhenPaymentExpiredShouldThrowWithoutCheckout() {
        testPayment.setStatus(PaymentStatus.EXPIRED);
        when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.preparePaymentData(PAYMENT_ID, testUser))
                .isInstanceOf(InvalidPaymentStatusException.class);
        verifyNoInteractions(paymentGatewayService);
    }

    @Test
    void preparePaymentDataWhenBookingExpiredShouldThrowWithoutCheckout() {
        testPayment.getBooking().setExpiresAt(Instant.now().minusSeconds(1));
        when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.preparePaymentData(PAYMENT_ID, testUser))
                .isInstanceOf(PaymentProcessingException.class);
        verifyNoInteractions(paymentGatewayService);
    }

    @Test
    void preparePaymentDataWhenPaymentNotFoundShouldThrowException() {
        when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> paymentStatusService.preparePaymentData(PAYMENT_ID, testUser))
                .isInstanceOf(EntityNotFoundException.class);
    }

    @Test
    void preparePaymentDataWhenUserNotAuthorizedShouldThrowException() {
        User otherUser = User.builder().id(999L).build();

        when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.preparePaymentData(PAYMENT_ID, otherUser))
                .isInstanceOf(EntityNotFoundException.class);
    }

    @Test
    void handleCallbackWithSuccessStatusShouldSucceed() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "success");
        decodedData.put("amount", "150.00");
        testPayment.setAmount(new BigDecimal("150.00"));

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).processSuccess(testPayment, decodedData);
    }

    @Test
    void handleCallbackWithMatchingAmountShouldSucceed() {
        testPayment.setAmount(new BigDecimal("150.00"));
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "success");
        decodedData.put("amount", "150");
        decodedData.put("currency", "UAH");

        when(paymentGatewayService.processCallback("data", "sig")).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback("data", "sig");

        verify(paymentService).processSuccess(testPayment, decodedData);
    }

    @Test
    void handleCallbackWithAmountMismatchShouldNotProcessSuccess() {
        testPayment.setAmount(new BigDecimal("150.00"));
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "success");
        decodedData.put("amount", "1");

        when(paymentGatewayService.processCallback("data", "sig")).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.handleCallback("data", "sig"))
                .isInstanceOf(PaymentProcessingException.class);
        verify(paymentService, never()).processSuccess(any(), any());
    }

    @Test
    void handleCallbackWithoutAmountShouldNotProcessSuccess() {
        testPayment.setAmount(new BigDecimal("150.00"));
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "success");

        when(paymentGatewayService.processCallback("data", "sig")).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.handleCallback("data", "sig"))
                .isInstanceOf(PaymentProcessingException.class);
        verify(paymentService, never()).processSuccess(any(), any());
    }

    @Test
    void handleCallbackWithCurrencyMismatchShouldNotProcessSuccess() {
        testPayment.setAmount(new BigDecimal("150.00"));
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "success");
        decodedData.put("amount", "150");
        decodedData.put("currency", "USD");

        when(paymentGatewayService.processCallback("data", "sig")).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        assertThatThrownBy(() -> paymentStatusService.handleCallback("data", "sig"))
                .isInstanceOf(PaymentProcessingException.class);
        verify(paymentService, never()).processSuccess(any(), any());
    }

    @Test
    void handleCallbackWithSandboxStatusShouldSucceed() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "sandbox");
        decodedData.put("amount", "150.00");
        testPayment.setAmount(new BigDecimal("150.00"));

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).processSuccess(testPayment, decodedData);
    }

    @Test
    void handleCallbackWithFailureStatusShouldSucceed() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "failure");

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).processFailure(testPayment, decodedData);
    }

    @Test
    void handleCallbackWithErrorStatusShouldSucceed() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "error");

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).processFailure(testPayment, decodedData);
    }

    @Test
    void handleCallbackWithProcessingStatusShouldDelegateToMarkProcessing() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", "wait_secure");

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).markProcessing(testPayment);
        verify(paymentService, never()).processSuccess(any(), any());
        verify(paymentService, never()).processFailure(any(), any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"processing", "3ds_verify", "wait_accept", "otp_verify", "cvv_verify", "some_new_status"})
    void handleCallbackWithIntermediateOrUnknownStatusShouldMarkProcessingNotFailed(String status) {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);
        decodedData.put("status", status);

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verify(paymentService).markProcessing(testPayment);
        verify(paymentService, never()).processFailure(any(), any());
        verify(paymentService, never()).processSuccess(any(), any());
    }

    @Test
    void handleCallbackWithMissingStatusShouldIgnoreIt() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", ORDER_ID);

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId(ORDER_ID)).thenReturn(Optional.of(testPayment));

        paymentStatusService.handleCallback(data, signature);

        verifyNoInteractions(paymentService);
    }

    @Test
    void handleCallbackWhenPaymentNotFoundShouldThrowException() {
        String data = "encoded_data";
        String signature = "test_signature";
        Map<String, String> decodedData = new HashMap<>();
        decodedData.put("order_id", "ORD_NONEXISTENT");

        when(paymentGatewayService.processCallback(data, signature)).thenReturn(decodedData);
        when(paymentRepository.findByLiqpayOrderId("ORD_NONEXISTENT")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> paymentStatusService.handleCallback(data, signature))
                .isInstanceOf(EntityNotFoundException.class);
    }
}