package ua.lviv.bas.cinema.bonus;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.cache.CacheManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import ua.lviv.bas.cinema.bonus.rules.BonusRules;
import ua.lviv.bas.cinema.booking.Booking;
import ua.lviv.bas.cinema.payment.Payment;
import ua.lviv.bas.cinema.common.CinemaTime;
import ua.lviv.bas.cinema.user.User;
import ua.lviv.bas.cinema.user.VerificationStatus;
import ua.lviv.bas.cinema.bonus.exception.BonusValidationException;
import ua.lviv.bas.cinema.bonus.rules.BonusRulesRepository;
import ua.lviv.bas.cinema.audit.AuditService;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class BonusLedgerServiceTest {

    @Mock
    private BonusCardRepository bonusCardRepository;
    @Mock
    private BonusRulesRepository bonusRulesRepository;
    @Mock
    private BonusTransactionRepository bonusTransactionRepository;
    @Mock
    private BonusQueryService bonusQueryService;
    @Mock
    private AuditService auditService;
    @Mock
    private PlatformTransactionManager transactionManager;
    @Mock
    private CacheManager cacheManager;
    @InjectMocks
    private BonusLedgerService bonusLedgerService;
    @Captor
    private ArgumentCaptor<BonusCard> cardCaptor;
    @Captor
    private ArgumentCaptor<BonusTransaction> transactionCaptor;
    @Captor
    private ArgumentCaptor<TransactionDefinition> transactionDefinitionCaptor;

    private final Long USER_ID = 1L;
    private final Long BOOKING_ID = 1L;
    private final Long PAYMENT_ID = 1L;
    private final BonusTransactionType WELCOME = BonusTransactionType.WELCOME_BONUS;
    private final BonusTransactionType BIRTHDAY = BonusTransactionType.BIRTHDAY_BONUS;

    @BeforeEach
    void setUp() {
        lenient().doNothing().when(auditService).logChange(anyString(), anyLong(), anyString(), any(), any(), any());
        lenient().when(cacheManager.getCache(anyString())).thenReturn(null);
    }

    @Test
    void awardWelcomeBonusWhenNotReceivedShouldAddPoints() {
        User user = User.builder().id(USER_ID).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).welcomeBonusReceived(false).build();
        BonusRules rule = BonusRules.builder().points(50).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusRulesRepository.findByBonusTypeAndActiveTrue(WELCOME)).thenReturn(Optional.of(rule));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.awardWelcomeBonus(user);

        assertThat(card.getPointsBalance()).isEqualTo(50);
        assertThat(card.isWelcomeBonusReceived()).isTrue();
        verify(bonusCardRepository).save(cardCaptor.capture());
        verify(bonusTransactionRepository).save(transactionCaptor.capture());

        BonusTransaction transaction = transactionCaptor.getValue();
        assertThat(transaction.getPointsChange()).isEqualTo(50);
        assertThat(transaction.getType()).isEqualTo(WELCOME);
    }

    @Test
    void executeWithOptimisticLockRetryShouldRunInNewTransaction() {
        User user = User.builder().id(USER_ID).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).welcomeBonusReceived(false).build();
        BonusRules rule = BonusRules.builder().points(50).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusRulesRepository.findByBonusTypeAndActiveTrue(WELCOME)).thenReturn(Optional.of(rule));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.awardWelcomeBonus(user);

        verify(transactionManager).getTransaction(transactionDefinitionCaptor.capture());
        assertThat(transactionDefinitionCaptor.getValue().getPropagationBehavior())
                .isEqualTo(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Test
    void awardWelcomeBonusWhenRuleDisabledShouldSkipPointsWithoutFailing() {
        User user = User.builder().id(USER_ID).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).welcomeBonusReceived(false).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusRulesRepository.findByBonusTypeAndActiveTrue(WELCOME)).thenReturn(Optional.empty());

        assertThatCode(() -> bonusLedgerService.awardWelcomeBonus(user)).doesNotThrowAnyException();

        assertThat(card.getPointsBalance()).isZero();
        assertThat(card.isWelcomeBonusReceived()).isFalse();
        verifyNoInteractions(bonusTransactionRepository);
    }

    @Test
    void awardBirthdayBonusWhenRuleDisabledShouldSkipWithoutFailing() {
        User user = User.builder().id(USER_ID).verificationStatus(VerificationStatus.VERIFIED)
                .dateOfBirth(CinemaTime.today()).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusRulesRepository.findByBonusTypeAndActiveTrue(BIRTHDAY)).thenReturn(Optional.empty());

        assertThatCode(() -> bonusLedgerService.awardBirthdayBonus(user)).doesNotThrowAnyException();

        assertThat(card.getLastBirthdayBonusDate()).isNull();
        verifyNoInteractions(bonusTransactionRepository);
    }

    @Test
    void awardWelcomeBonusWhenAlreadyReceivedShouldDoNothing() {
        User user = User.builder().id(USER_ID).build();
        BonusCard card = BonusCard.builder().welcomeBonusReceived(true).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));

        bonusLedgerService.awardWelcomeBonus(user);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void awardBirthdayBonusWhenBirthdayShouldAddPoints() {
        User user = User.builder().id(USER_ID).verificationStatus(VerificationStatus.VERIFIED)
                .dateOfBirth(CinemaTime.today()).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).lastBirthdayBonusDate(null).build();
        BonusRules rule = BonusRules.builder().points(100).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusRulesRepository.findByBonusTypeAndActiveTrue(BIRTHDAY)).thenReturn(Optional.of(rule));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.awardBirthdayBonus(user);

        assertThat(card.getPointsBalance()).isEqualTo(100);
        assertThat(card.getLastBirthdayBonusDate()).isEqualTo(CinemaTime.today());
        verify(bonusCardRepository).save(any(BonusCard.class));
        verify(bonusTransactionRepository).save(argThat(transaction -> transaction.getReferenceId()
                .equals("BIRTHDAY_" + USER_ID + "_" + CinemaTime.today().getYear())));
    }

    @Test
    void awardBirthdayBonusWhenNotVerifiedShouldDoNothing() {
        User user = User.builder().verificationStatus(VerificationStatus.NOT_VERIFIED).build();

        bonusLedgerService.awardBirthdayBonus(user);

        verify(bonusCardRepository, never()).findByUserId(any());
    }

    @Test
    void awardBirthdayBonusWhenNoBirthDateShouldDoNothing() {
        User user = User.builder().verificationStatus(VerificationStatus.VERIFIED).dateOfBirth(null).build();

        bonusLedgerService.awardBirthdayBonus(user);

        verify(bonusCardRepository, never()).findByUserId(any());
    }

    @Test
    void awardBirthdayBonusWhenAlreadyReceivedThisYearShouldDoNothing() {
        User user = User.builder().id(USER_ID).verificationStatus(VerificationStatus.VERIFIED)
                .dateOfBirth(CinemaTime.today()).build();
        BonusCard card = BonusCard.builder().pointsBalance(0).lastBirthdayBonusDate(CinemaTime.today()).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));

        bonusLedgerService.awardBirthdayBonus(user);

        verify(bonusRulesRepository, never()).findByBonusTypeAndActiveTrue(any());
        verify(bonusCardRepository, never()).save(any());
    }

    @Test
    void addPromotionPointsShouldAddPoints() {
        User user = User.builder().id(USER_ID).build();
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.addPromotionPoints(user, 7L, 50, "A promotion title that is much longer than fifty chars");

        assertThat(card.getPointsBalance()).isEqualTo(150);
        verify(bonusCardRepository).findByUserId(USER_ID);
        verify(bonusTransactionRepository)
                .save(argThat(transaction -> "PROMOTION_7".equals(transaction.getReferenceId())));
    }

    @Test
    void addPromotionPointsWhenPointsInvalidShouldThrowException() {
        User user = User.builder().id(USER_ID).build();

        assertThatThrownBy(() -> bonusLedgerService.addPromotionPoints(user, 7L, 0, "PROMO"))
                .isInstanceOf(BonusValidationException.class);
        assertThatThrownBy(() -> bonusLedgerService.addPromotionPoints(user, 7L, null, "PROMO"))
                .isInstanceOf(BonusValidationException.class);
    }

    @Test
    void spendPointsShouldSucceed() {
        Booking booking = Booking.builder().id(BOOKING_ID).build();
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        doNothing().when(bonusQueryService).validateRedemption(USER_ID, 30);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.spendPoints(USER_ID, 30, booking);

        assertThat(card.getPointsBalance()).isEqualTo(70);
        verify(bonusQueryService).validateRedemption(USER_ID, 30);
        verify(bonusCardRepository).save(any(BonusCard.class));
        verify(bonusTransactionRepository).save(any(BonusTransaction.class));
    }

    @Test
    void spendPointsWhenDuplicateReferenceRaceShouldSkip() {
        Booking booking = Booking.builder().id(BOOKING_ID).build();
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        doNothing().when(bonusQueryService).validateRedemption(USER_ID, 30);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate reference"));

        assertThatCode(() -> bonusLedgerService.spendPoints(USER_ID, 30, booking)).doesNotThrowAnyException();

        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void accruePointsForPaymentShouldSucceed() {
        Booking booking = Booking.builder().id(BOOKING_ID).build();
        Payment payment = Payment.builder().id(PAYMENT_ID).build();
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.accruePointsForPayment(USER_ID, 50, booking, payment);

        assertThat(card.getPointsBalance()).isEqualTo(150);
        verify(bonusCardRepository).save(any(BonusCard.class));
        verify(bonusTransactionRepository).save(any(BonusTransaction.class));
    }

    @Test
    void accruePointsForPaymentWhenPointsNullShouldDoNothing() {
        Booking booking = Booking.builder().id(BOOKING_ID).build();
        Payment payment = Payment.builder().id(PAYMENT_ID).build();

        bonusLedgerService.accruePointsForPayment(USER_ID, null, booking, payment);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void accruePointsForPaymentWhenPointsZeroShouldDoNothing() {
        Booking booking = Booking.builder().id(BOOKING_ID).build();
        Payment payment = Payment.builder().id(PAYMENT_ID).build();

        bonusLedgerService.accruePointsForPayment(USER_ID, 0, booking, payment);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void refundPointsShouldSucceed() {
        User user = User.builder().id(USER_ID).build();
        Booking booking = Booking.builder().id(BOOKING_ID).bonusPointsUsed(50).user(user).build();
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        when(bonusTransactionRepository.existsByReferenceId("REFUND_BOOKING_" + BOOKING_ID)).thenReturn(false);
        when(bonusTransactionRepository.existsByReferenceId("BOOKING_" + BOOKING_ID)).thenReturn(true);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.refundPoints(booking);

        assertThat(card.getPointsBalance()).isEqualTo(150);
        verify(bonusCardRepository).save(any(BonusCard.class));
        verify(bonusTransactionRepository).save(any(BonusTransaction.class));
    }

    @Test
    void refundPointsWithoutRecordedSpendShouldNotCreditPoints() {
        User user = User.builder().id(USER_ID).build();
        Booking booking = Booking.builder().id(BOOKING_ID).bonusPointsUsed(50).user(user).build();

        when(bonusTransactionRepository.existsByReferenceId("REFUND_BOOKING_" + BOOKING_ID)).thenReturn(false);
        when(bonusTransactionRepository.existsByReferenceId("BOOKING_" + BOOKING_ID)).thenReturn(false);

        bonusLedgerService.refundPoints(booking);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void refundPointsWhenNoPointsUsedShouldDoNothing() {
        User user = User.builder().id(USER_ID).build();
        Booking booking = Booking.builder().id(BOOKING_ID).bonusPointsUsed(null).user(user).build();

        bonusLedgerService.refundPoints(booking);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void refundPointsWhenPointsZeroShouldDoNothing() {
        User user = User.builder().id(USER_ID).build();
        Booking booking = Booking.builder().id(BOOKING_ID).bonusPointsUsed(0).user(user).build();

        bonusLedgerService.refundPoints(booking);

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void refundPointsForTicketShouldSucceed() {
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(100).build();

        when(bonusTransactionRepository.existsByReferenceId("REFUND_TICKET_1")).thenReturn(false);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));
        when(bonusTransactionRepository.save(any(BonusTransaction.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.refundPointsForTicket(USER_ID, 30, "REFUND_TICKET_1");

        assertThat(card.getPointsBalance()).isEqualTo(130);
        verify(bonusCardRepository).save(any(BonusCard.class));
        verify(bonusTransactionRepository).save(any(BonusTransaction.class));
    }

    @Test
    void refundPointsForTicketWhenAlreadyAppliedShouldSkip() {
        when(bonusTransactionRepository.existsByReferenceId("REFUND_TICKET_1")).thenReturn(true);

        bonusLedgerService.refundPointsForTicket(USER_ID, 30, "REFUND_TICKET_1");

        verify(bonusCardRepository, never()).findByUserId(any());
        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }

    @Test
    void getOrCreateCardWhenExistsShouldReturnCard() {
        BonusCard card = new BonusCard();
        User user = User.builder().id(USER_ID).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));

        BonusCard result = bonusLedgerService.getOrCreateCard(user);

        assertThat(result).isEqualTo(card);
        verify(bonusCardRepository, never()).save(any());
    }

    @Test
    void getOrCreateCardWhenNotExistsShouldCreateCard() {
        User user = User.builder().id(USER_ID).build();

        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.empty());
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));

        BonusCard result = bonusLedgerService.getOrCreateCard(user);

        assertThat(result).isNotNull();
        assertThat(result.getUser()).isEqualTo(user);
        assertThat(result.getPointsBalance()).isZero();
        assertThat(result.isWelcomeBonusReceived()).isFalse();
        verify(bonusCardRepository).save(any(BonusCard.class));
    }

    @Test
    void revokeAccruedPointsShouldDeductPointsAndRecordReversal() {
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(40).build();
        when(bonusTransactionRepository.existsByReferenceId("REFUND_ACCRUAL_TICKET_5")).thenReturn(false);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.revokeAccruedPoints(USER_ID, 15, "REFUND_ACCRUAL_TICKET_5");

        assertThat(card.getPointsBalance()).isEqualTo(25);
        verify(bonusTransactionRepository).save(argThat(transaction -> transaction.getPointsChange() == -15
                && transaction.getType() == BonusTransactionType.ACCRUAL_REVERSAL));
    }

    @Test
    void revokeAccruedPointsWhenBalanceTooLowShouldNotGoNegative() {
        BonusCard card = BonusCard.builder().id(1L).pointsBalance(4).build();
        when(bonusTransactionRepository.existsByReferenceId("REFUND_ACCRUAL_TICKET_5")).thenReturn(false);
        when(bonusCardRepository.findByUserId(USER_ID)).thenReturn(Optional.of(card));
        when(bonusCardRepository.save(any(BonusCard.class))).thenAnswer(i -> i.getArgument(0));

        bonusLedgerService.revokeAccruedPoints(USER_ID, 15, "REFUND_ACCRUAL_TICKET_5");

        assertThat(card.getPointsBalance()).isZero();
        verify(bonusTransactionRepository).save(argThat(transaction -> transaction.getPointsChange() == -4));
    }

    @Test
    void revokeAccruedPointsWhenAlreadyAppliedShouldDoNothing() {
        when(bonusTransactionRepository.existsByReferenceId("REFUND_ACCRUAL_TICKET_5")).thenReturn(true);

        bonusLedgerService.revokeAccruedPoints(USER_ID, 15, "REFUND_ACCRUAL_TICKET_5");

        verify(bonusCardRepository, never()).save(any());
        verify(bonusTransactionRepository, never()).save(any());
    }
}
