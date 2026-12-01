package ua.lviv.bas.cinema.user.auth;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import ua.lviv.bas.cinema.config.security.CustomUserDetailsService;
import ua.lviv.bas.cinema.notification.EmailService;
import ua.lviv.bas.cinema.user.User;
import ua.lviv.bas.cinema.user.exception.InvalidTokenException;
import ua.lviv.bas.cinema.user.exception.SamePasswordException;
import ua.lviv.bas.cinema.user.exception.TokenExpiredException;
import ua.lviv.bas.cinema.user.UserRepository;
import ua.lviv.bas.cinema.audit.AuditService;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class UserPasswordResetServiceTest {

    @Mock
    private EmailTokenGeneratorService tokenGeneratorService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private EmailTokenRepository tokenRepository;

    @Mock
    private AuditService auditService;

    @Mock
    private CustomUserDetailsService customUserDetailsService;

    @Mock
    private EmailService emailService;

    @InjectMocks
    private UserPasswordResetService userPasswordResetService;

    @BeforeEach
    void setUp() {
        lenient().doNothing().when(auditService).logChange(any(), any(), any(), any(), any(), any());
    }

    @Test
    void requestResetShouldGenerateTokenWhenUserExistsAndEnabled() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEnabled(true);
        user.setEmailVerified(true);
        user.setId(1L);

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService).generatePasswordResetToken(user);
        verify(userRepository).save(user);
        assertThat(user.getLastPasswordResetSentAt()).isNotNull();
    }

    @Test
    void requestResetShouldSilentlyReturnWhenUserNotExists() {
        String email = "unknown@example.com";

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.empty());

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService, never()).generatePasswordResetToken(any());
    }

    @Test
    void requestResetShouldSendVerificationEmailWhenEmailNotVerified() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEmailVerified(false);
        user.setEnabled(true);

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService, never()).generatePasswordResetToken(any());
        verify(tokenGeneratorService).generateVerificationToken(user);
        assertThat(user.getLastVerificationEmailSentAt()).isNotNull();
    }

    @Test
    void requestResetShouldSkipVerificationEmailForUnverifiedAccountWithinCooldown() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEmailVerified(false);
        user.setEnabled(true);
        user.setLastVerificationEmailSentAt(Instant.now().minusSeconds(10));

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService, never()).generateVerificationToken(any());
    }

    @Test
    void requestResetShouldSilentlyReturnWhenUserBlocked() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEmailVerified(true);
        user.setEnabled(false);

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService, never()).generatePasswordResetToken(any());
    }

    @Test
    void requestResetShouldSilentlyReturnWhenWithinCooldown() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEnabled(true);
        user.setEmailVerified(true);
        user.setLastPasswordResetSentAt(Instant.now().minus(Duration.ofSeconds(10)));

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService, never()).generatePasswordResetToken(any());
    }

    @Test
    void requestResetShouldGenerateTokenWhenCooldownExpired() {
        String email = "test@example.com";
        User user = new User();
        user.setEmail(email);
        user.setEnabled(true);
        user.setEmailVerified(true);
        user.setLastPasswordResetSentAt(Instant.now().minus(Duration.ofSeconds(61)));

        when(userRepository.findByEmailForUpdate(email)).thenReturn(Optional.of(user));

        userPasswordResetService.requestReset(email);

        verify(tokenGeneratorService).generatePasswordResetToken(user);
    }

    @Test
    void resetShouldResetPasswordWhenTokenIsValid() {
        String token = "valid-token";
        String newPassword = "newPassword123";
        String encodedPassword = "encodedNewPassword";

        User user = new User();
        user.setId(1L);
        user.setEmail("test@example.com");
        user.setPassword("oldEncodedPassword");
        user.setEnabled(true);
        user.setEmailVerified(true);
        int originalTokenVersion = user.getTokenVersion();

        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().plus(Duration.ofHours(1))).user(user).confirmed(false).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.matches(newPassword, "oldEncodedPassword")).thenReturn(false);
        when(passwordEncoder.encode(newPassword)).thenReturn(encodedPassword);
        when(userRepository.save(any())).thenReturn(user);
        when(tokenRepository.save(any())).thenReturn(resetToken);

        userPasswordResetService.reset(token, newPassword);

        verify(tokenRepository).findByTokenHash(EmailToken.hash(token));
        verify(passwordEncoder).matches(newPassword, "oldEncodedPassword");
        verify(passwordEncoder).encode(newPassword);
        verify(userRepository).save(user);
        verify(tokenRepository).save(resetToken);
        verify(tokenRepository).deleteByUserAndType(user, TokenType.EMAIL_CHANGE);
        verify(emailService).sendPasswordChangedNotification("test@example.com");
        assertThat(user.getTokenVersion()).isEqualTo(originalTokenVersion + 1);
    }

    @Test
    void resetShouldThrowInvalidTokenExceptionWhenTokenNotFound() {
        String token = "invalid-token";
        String newPassword = "newPassword123";

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userPasswordResetService.reset(token, newPassword))
                .isInstanceOf(InvalidTokenException.class);

        verify(userRepository, never()).save(any());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    void resetShouldThrowInvalidTokenExceptionWhenTokenTypeWrong() {
        String token = "wrong-type-token";
        String newPassword = "newPassword123";

        User user = new User();
        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.VERIFICATION)
                .expiresAt(Instant.now().plus(Duration.ofHours(1))).user(user).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));

        assertThatThrownBy(() -> userPasswordResetService.reset(token, newPassword))
                .isInstanceOf(InvalidTokenException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void resetShouldThrowTokenExpiredExceptionWhenTokenExpired() {
        String token = "expired-token";
        String newPassword = "newPassword123";

        User user = new User();
        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().minus(Duration.ofHours(1))).user(user).confirmed(false).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));

        assertThatThrownBy(() -> userPasswordResetService.reset(token, newPassword))
                .isInstanceOf(TokenExpiredException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void resetShouldThrowInvalidTokenExceptionWhenTokenAlreadyConfirmed() {
        String token = "confirmed-token";
        String newPassword = "newPassword123";

        User user = new User();
        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().plus(Duration.ofHours(1))).user(user).confirmed(true).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));

        assertThatThrownBy(() -> userPasswordResetService.reset(token, newPassword))
                .isInstanceOf(InvalidTokenException.class);

        verify(userRepository, never()).save(any());
    }

    @Test
    void validateResetTokenShouldPassForUnusedToken() {
        String token = "valid-token";
        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().plus(Duration.ofMinutes(30))).user(new User()).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));

        assertThatCode(() -> userPasswordResetService.validateResetToken(token)).doesNotThrowAnyException();
    }

    @Test
    void validateResetTokenShouldThrowForUsedToken() {
        String token = "used-token";
        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().plus(Duration.ofMinutes(30))).user(new User()).confirmed(true).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));

        assertThatThrownBy(() -> userPasswordResetService.validateResetToken(token))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void validateResetTokenShouldThrowForUnknownToken() {
        when(tokenRepository.findByTokenHash(EmailToken.hash("unknown"))).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userPasswordResetService.validateResetToken("unknown"))
                .isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void resetShouldThrowSamePasswordExceptionWhenNewPasswordMatchesOld() {
        String token = "valid-token";
        String newPassword = "samePassword";

        User user = new User();
        user.setPassword("oldEncodedPassword");

        EmailToken resetToken = EmailToken.builder().tokenHash(token).type(TokenType.PASSWORD_RESET)
                .expiresAt(Instant.now().plus(Duration.ofHours(1))).user(user).confirmed(false).build();

        when(tokenRepository.findByTokenHash(EmailToken.hash(token))).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.matches(newPassword, "oldEncodedPassword")).thenReturn(true);

        assertThatThrownBy(() -> userPasswordResetService.reset(token, newPassword))
                .isInstanceOf(SamePasswordException.class);

        verify(passwordEncoder, never()).encode(any());
        verify(userRepository, never()).save(any());
    }
}