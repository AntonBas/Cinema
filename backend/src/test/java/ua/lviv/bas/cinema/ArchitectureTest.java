package ua.lviv.bas.cinema;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import org.springframework.data.repository.Repository;
import org.springframework.web.bind.annotation.RestController;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

import ua.lviv.bas.cinema.common.NumberGeneratorService;

@AnalyzeClasses(packages = "ua.lviv.bas.cinema", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    private static final String[] DOMAIN_PACKAGES = { "..cinema.movie..", "..cinema.cinema..", "..cinema.user..",
            "..cinema.booking..", "..cinema.payment..", "..cinema.refund..", "..cinema.bonus..", "..cinema.ticket..",
            "..cinema.promotion.." };

    @ArchTest
    static final ArchRule bookingAndPaymentDoNotDependOnRefund = noClasses()
            .that().resideInAnyPackage("..cinema.booking..", "..cinema.payment..")
            .should().dependOnClassesThat().resideInAPackage("..cinema.refund..");

    @ArchTest
    static final ArchRule controllersDoNotUseRepositories = noClasses()
            .that().areAnnotatedWith(RestController.class)
            .should().dependOnClassesThat().areAssignableTo(Repository.class);

    @ArchTest
    static final ArchRule nothingDependsOnControllers = noClasses()
            .should().dependOnClassesThat().areAnnotatedWith(RestController.class);

    @ArchTest
    static final ArchRule infrastructureDoesNotDependOnDomains = noClasses()
            .that().resideInAnyPackage("..cinema.integration..", "..cinema.notification..")
            .should().dependOnClassesThat().resideInAnyPackage(DOMAIN_PACKAGES);

    @ArchTest
    static final ArchRule commonHelpersDoNotDependOnDomains = noClasses()
            .that().resideInAPackage("..cinema.common..")
            .and().doNotBelongToAnyOf(NumberGeneratorService.class)
            .should().dependOnClassesThat().resideInAnyPackage(DOMAIN_PACKAGES);
}
