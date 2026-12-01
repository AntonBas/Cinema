package ua.lviv.bas.cinema.user;

import java.time.Instant;
import java.time.Duration;
import java.time.LocalDate;
import java.util.Map;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import ua.lviv.bas.cinema.audit.AuditAction;
import ua.lviv.bas.cinema.audit.AuditDetails;
import ua.lviv.bas.cinema.audit.AuditService;
import ua.lviv.bas.cinema.common.EmailNormalizer;
import ua.lviv.bas.cinema.config.security.CustomUserDetailsService;
import ua.lviv.bas.cinema.exception.core.EntityNotFoundException;
import ua.lviv.bas.cinema.user.exception.EmailAlreadyExistsException;
import ua.lviv.bas.cinema.user.exception.InvalidCurrentPasswordException;
import ua.lviv.bas.cinema.user.exception.PasswordMismatchException;
import ua.lviv.bas.cinema.user.exception.ResendCooldownException;
import ua.lviv.bas.cinema.user.exception.SameEmailException;
import ua.lviv.bas.cinema.user.exception.SamePasswordException;
import ua.lviv.bas.cinema.notification.EmailService;
import ua.lviv.bas.cinema.user.auth.EmailTokenGeneratorService;
import ua.lviv.bas.cinema.user.auth.EmailTokenRepository;
import ua.lviv.bas.cinema.user.auth.TokenType;
import ua.lviv.bas.cinema.user.auth.dto.UserRegistrationRequest;
import ua.lviv.bas.cinema.user.dto.UserPasswordUpdateRequest;
import ua.lviv.bas.cinema.user.dto.UserProfileResponse;
import ua.lviv.bas.cinema.user.dto.UserResponse;
import ua.lviv.bas.cinema.user.dto.UserUpdateRequest;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final EmailTokenRepository emailTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserMapper userMapper;
    private final EmailTokenGeneratorService emailTokenGeneratorService;
    private final AuditService auditService;
    private final CustomUserDetailsService customUserDetailsService;
    private final EmailService emailService;

    @CacheEvict(value = "users", allEntries = true)
    @Transactional
    public UserResponse register(UserRegistrationRequest request) {
        validatePasswordMatch(request.password(), request.passwordConfirm());
        validateEmailNotExists(request.email());

        var user = userMapper.toEntity(request);
        user.setEmail(EmailNormalizer.normalize(request.email()));
        user.setPassword(passwordEncoder.encode(request.password()));

        var saved = userRepository.save(user);
        log.info("User registered: {}", request.email());
        emailTokenGeneratorService.generateVerificationToken(saved);
        saved.setLastVerificationEmailSentAt(Instant.now());
        auditRegister(saved);

        return userMapper.toUserResponse(saved);
    }

    @CacheEvict(value = "users", allEntries = true)
    @Transactional
    public UserProfileResponse update(Long userId, UserUpdateRequest request) {
        var user = userRepository.findById(userId).orElseThrow(() -> new EntityNotFoundException("User", userId));
        var oldDetails = captureDetails(user);
        var oldDateOfBirth = user.getDateOfBirth();

        userMapper.updateEntity(request, user);

        if (isDateOfBirthChanged(request.dateOfBirth(), oldDateOfBirth)) {
            revokeVerificationIfNeeded(user);
        }

        var updated = userRepository.save(user);
        log.info("User updated: {}", userId);
        auditUpdate(userId, updated.getEmail(), oldDetails, updated);

        return userMapper.toUserProfileResponse(updated);
    }

    @CacheEvict(value = "users", allEntries = true)
    @Transactional
    public void requestEmailChange(Long userId, String currentPassword, String newEmail) {
        var user = getUser(userId);
        var oldEmail = user.getEmail();

        validateCurrentPassword(user, currentPassword);
        validateNewEmail(user.getEmail(), newEmail);
        validateEmailNotExists(newEmail);

        emailTokenGeneratorService.generateEmailChangeToken(user, EmailNormalizer.normalize(newEmail));
        log.info("Email change requested for user {} to {}", userId, newEmail);
        auditEmailChangeRequested(userId, oldEmail, newEmail);
    }

    @CacheEvict(value = "users", allEntries = true)
    @Transactional
    public void updatePassword(Long userId, UserPasswordUpdateRequest request) {
        var user = getUser(userId);

        validatePasswordMatch(request.newPassword(), request.passwordConfirm());
        validateCurrentPassword(user, request.currentPassword());
        validateNewPasswordDifferent(user, request.newPassword());

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        user.setTokenVersion(user.getTokenVersion() + 1);
        userRepository.save(user);
        emailTokenRepository.deleteByUserAndType(user, TokenType.EMAIL_CHANGE);
        emailTokenRepository.deleteByUserAndType(user, TokenType.PASSWORD_RESET);
        customUserDetailsService.evict(user.getEmail());
        emailService.sendPasswordChangedNotification(user.getEmail());
        log.info("Password updated for user {}", userId);
        auditPasswordChanged(userId, user.getEmail());
    }

    private static final long RESEND_COOLDOWN_SECONDS = 60;

    @Transactional
    public int resendVerificationEmail(String email) {
        var userOpt = userRepository.findByEmailForUpdate(email);
        if (userOpt.isEmpty()) {
            log.info("Resend verification requested for unknown email: {}", email);
            return (int) RESEND_COOLDOWN_SECONDS;
        }

        var user = userOpt.get();
        if (user.isEmailVerified()) {
            log.info("Resend verification requested for already verified email: {}", email);
            return (int) RESEND_COOLDOWN_SECONDS;
        }

        var lastSentAt = user.getLastVerificationEmailSentAt();
        if (lastSentAt != null) {
            long remaining = remainingCooldownSeconds(lastSentAt);
            if (remaining > 0) {
                throw new ResendCooldownException(remaining);
            }
        }

        emailTokenGeneratorService.generateVerificationToken(user);
        user.setLastVerificationEmailSentAt(Instant.now());
        userRepository.save(user);
        log.info("Verification email resent to: {}", email);

        return (int) RESEND_COOLDOWN_SECONDS;
    }

    public int getResendCooldownStatus(String email) {
        return userRepository.findByEmail(email)
                .filter(user -> !user.isEmailVerified())
                .map(User::getLastVerificationEmailSentAt)
                .map(this::remainingCooldownSeconds)
                .filter(remaining -> remaining > 0)
                .map(Long::intValue)
                .orElse(0);
    }

    private long remainingCooldownSeconds(Instant lastSentAt) {
        var remaining = Duration.between(Instant.now(), lastSentAt.plusSeconds(RESEND_COOLDOWN_SECONDS));
        return remaining.isNegative() ? 0 : remaining.toSeconds();
    }

    public User getUser(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new EntityNotFoundException("User", id));
    }

    @Cacheable(value = "users", key = "#id")
    public UserResponse getUserResponse(Long id) {
        return userMapper.toUserResponse(getUser(id));
    }

    public User getUser(String email) {
        return userRepository.findByEmail(email).orElseThrow(() -> new EntityNotFoundException("User", email));
    }

    public boolean emailExists(String email) {
        return userRepository.existsByEmail(email);
    }

    public UserProfileResponse getProfile(Long id) {
        return userMapper.toUserProfileResponse(getUser(id));
    }

    private void validatePasswordMatch(String password, String confirm) {
        if (!password.equals(confirm)) {
            throw new PasswordMismatchException();
        }
    }

    private void validateEmailNotExists(String email) {
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyExistsException(email);
        }
    }

    private void validateCurrentPassword(User user, String currentPassword) {
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new InvalidCurrentPasswordException();
        }
    }

    private void validateNewPasswordDifferent(User user, String newPassword) {
        if (passwordEncoder.matches(newPassword, user.getPassword())) {
            throw new SamePasswordException();
        }
    }

    private void validateNewEmail(String currentEmail, String newEmail) {
        if (currentEmail.equalsIgnoreCase(newEmail)) {
            throw new SameEmailException();
        }
    }

    private boolean isDateOfBirthChanged(LocalDate newDate, LocalDate oldDate) {
        return newDate != null && !newDate.equals(oldDate);
    }

    private void revokeVerificationIfNeeded(User user) {
        if (user.getVerificationStatus() == VerificationStatus.VERIFIED) {
            user.setVerificationStatus(VerificationStatus.NOT_VERIFIED);
            user.setVerifiedAt(null);
            log.info("Birth date verification revoked for user {}", user.getId());
        }
    }

    private Map<String, Object> captureDetails(User user) {
        return AuditDetails.of().put("firstName", user.getFirstName()).put("lastName", user.getLastName())
                .put("city", user.getCity()).put("phoneNumber", user.getPhoneNumber())
                .put("dateOfBirth", user.getDateOfBirth()).build();
    }

    private void auditRegister(User user) {
        var details = AuditDetails.of().put("email", user.getEmail()).put("firstName", user.getFirstName())
                .put("lastName", user.getLastName()).build();
        auditService.logChange("User", user.getId(), user.getEmail(), AuditAction.REGISTER, null, details);
    }

    private void auditUpdate(Long userId, String email, Map<String, Object> oldDetails, User updated) {
        Map<String, Object> newDetails = captureDetails(updated);
        auditService.logChange("User", userId, email, AuditAction.UPDATED, oldDetails, newDetails);
    }

    private void auditEmailChangeRequested(Long userId, String oldEmail, String newEmail) {
        var oldDetails = AuditDetails.of().put("email", oldEmail).build();
        var newDetails = AuditDetails.of().put("email", newEmail).build();
        auditService.logChange("User", userId, oldEmail, AuditAction.EMAIL_CHANGE_REQUESTED, oldDetails, newDetails);
    }

    private void auditPasswordChanged(Long userId, String email) {
        var oldDetails = AuditDetails.of().put("passwordChanged", true).build();
        auditService.logChange("User", userId, email, AuditAction.PASSWORD_CHANGED, oldDetails, null);
    }
}