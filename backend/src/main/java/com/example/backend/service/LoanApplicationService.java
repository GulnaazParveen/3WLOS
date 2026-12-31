package com.example.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.backend.dto.request.CreateApplicationRequest;
import com.example.backend.dto.response.CreateApplicationResponse;
import com.example.backend.entity.Customer;
import com.example.backend.entity.Loan;
import com.example.backend.entity.LoanApplication;
import com.example.backend.entity.Vehicle;
import com.example.backend.enums.ApplicationStage;
import com.example.backend.enums.ApplicationStatus;
import com.example.backend.repository.LoanApplicationRepository;
import org.springframework.security.core.context.SecurityContextHolder;

import com.example.backend.entity.AppUser;
import com.example.backend.repository.AppUserRepository;

import java.util.List;
import com.example.backend.dto.response.MyApplicationResponse;

@Service
@Transactional
public class LoanApplicationService {

        private final LoanApplicationRepository applicationRepository;
        private final AppUserRepository appUserRepository;

        public LoanApplicationService(
                        LoanApplicationRepository applicationRepository, AppUserRepository appUserRepository) {
                this.applicationRepository = applicationRepository;
                this.appUserRepository = appUserRepository;
        }

        public CreateApplicationResponse createApplication(
                        CreateApplicationRequest request) {

                // 1. Read frontend data
                BigDecimal vehiclePrice = request.getVehicle().getVehiclePrice();

                BigDecimal loanAmount = request.getLoan().getLoanAmount();

                Integer tenure = request.getLoan().getTenureMonths();

                // 2. Validate loan amount
                if (loanAmount.compareTo(vehiclePrice) > 0) {
                        throw new IllegalArgumentException(
                                        "Loan amount cannot be greater than vehicle price");
                }

                // 3. Calculate down payment
                BigDecimal downPayment = vehiclePrice.subtract(loanAmount);

                // 4. Backend decides demo ROI
                BigDecimal interestRate = new BigDecimal("12.00");

                // 5. Calculate EMI
                BigDecimal monthlyEmi = calculateEmi(
                                loanAmount,
                                interestRate,
                                tenure);

                // 6. Create Customer entity
                Customer customer = new Customer();

                customer.setName(request.getCustomer().getName());
                customer.setAge(request.getCustomer().getAge());
                customer.setMobile(request.getCustomer().getMobile());
                customer.setPan(request.getCustomer().getPan());
                customer.setAddress(request.getCustomer().getAddress());

                // 7. Create Vehicle entity
                Vehicle vehicle = new Vehicle();

                vehicle.setVehicleType(
                                request.getVehicle().getVehicleType());

                vehicle.setVehiclePrice(vehiclePrice);

                // 8. Create Loan entity
                Loan loan = new Loan();

                loan.setLoanAmount(loanAmount);
                loan.setDownPayment(downPayment);
                loan.setTenureMonths(tenure);
                loan.setInterestRate(interestRate);
                loan.setMonthlyEmi(monthlyEmi);

                // 9. Create application
                LoanApplication application = new LoanApplication();

                // Get logged-in user's login ID from Spring Security
                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                // Find logged-in FO in APP_USERS table
                AppUser loggedInUser = appUserRepository
                                .findByLoginId(loginId)
                                .orElseThrow(() -> new RuntimeException("Logged-in user not found"));

                // Set application creator (CREATED_BY foreign key)
                application.setCreatedBy(loggedInUser);

                application.setCustomer(customer);
                application.setVehicle(vehicle);
                application.setLoan(loan);

                application.setStatus(
                                ApplicationStatus.DRAFT);

                application.setCurrentStage(
                                ApplicationStage.CUSTOMER_AND_LOAN_DETAILS);

                application.setCreatedAt(LocalDateTime.now());
                application.setUpdatedAt(LocalDateTime.now());

                LoanApplication saved = applicationRepository.save(application);

                return mapToResponse(saved);
        }

        // Update existing Customer & Loan details after OPS sends back the application.
        public LoanApplication updateCustomerAndLoanDetails(
                        Long applicationId,
                        CreateApplicationRequest request) {

                // 1. Find existing application
                LoanApplication application = applicationRepository.findById(applicationId)
                                .orElseThrow(() -> new RuntimeException("Application not found"));

                // 2. Get logged-in FO
                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                AppUser loggedInUser = appUserRepository.findByLoginId(loginId)
                                .orElseThrow(() -> new RuntimeException("Logged-in user not found"));

                // 3. Verify application ownership
                if (application.getCreatedBy() == null
                                || !application.getCreatedBy().getUserId()
                                                .equals(loggedInUser.getUserId())) {

                        throw new IllegalStateException(
                                        "You are not authorized to update this application");
                }

                // 4. Allow update only for Customer & Loan correction
                if (application.getStatus() != ApplicationStatus.SENT_BACK
                                || application.getReturnedStage() != ApplicationStage.CUSTOMER_AND_LOAN_DETAILS) {

                        throw new IllegalStateException(
                                        "Application was not returned for Customer & Loan Details correction");
                }

                // 5. Get existing linked entities (do not create new records)
                Customer customer = application.getCustomer();
                Vehicle vehicle = application.getVehicle();
                Loan loan = application.getLoan();

                if (customer == null || vehicle == null || loan == null) {
                        throw new IllegalStateException(
                                        "Customer, Vehicle or Loan details are missing");
                }

                // 6. Read updated values
                BigDecimal vehiclePrice = request.getVehicle().getVehiclePrice();
                BigDecimal loanAmount = request.getLoan().getLoanAmount();
                Integer tenure = request.getLoan().getTenureMonths();

                // 7. Validate loan details
                if (vehiclePrice == null || loanAmount == null
                                || tenure == null || vehiclePrice.signum() <= 0
                                || loanAmount.signum() <= 0 || tenure <= 0) {

                        throw new IllegalArgumentException(
                                        "Please provide valid vehicle price, loan amount and tenure");
                }

                if (loanAmount.compareTo(vehiclePrice) > 0) {
                        throw new IllegalArgumentException(
                                        "Loan amount cannot be greater than vehicle price");
                }

                // 8. Update existing Customer
                customer.setName(request.getCustomer().getName());
                customer.setAge(request.getCustomer().getAge());
                customer.setMobile(request.getCustomer().getMobile());
                customer.setPan(request.getCustomer().getPan());
                customer.setAddress(request.getCustomer().getAddress());

                // 9. Update existing Vehicle
                vehicle.setVehicleType(request.getVehicle().getVehicleType());
                vehicle.setVehiclePrice(vehiclePrice);

                // 10. Recalculate loan values
                BigDecimal downPayment = vehiclePrice.subtract(loanAmount);

                BigDecimal interestRate = loan.getInterestRate();

                BigDecimal monthlyEmi = calculateEmi(
                                loanAmount,
                                interestRate,
                                tenure);

                // 11. Update existing Loan
                loan.setLoanAmount(loanAmount);
                loan.setDownPayment(downPayment);
                loan.setTenureMonths(tenure);
                loan.setMonthlyEmi(monthlyEmi);

                // 12. Mark correction complete after successful updates
                application.setCorrectionCompleted(true);
                application.setUpdatedAt(LocalDateTime.now());

                return applicationRepository.save(application);
        }

        public LoanApplication submitApplication(Long applicationId) {

                LoanApplication application = applicationRepository.findById(applicationId)
                                .orElseThrow(() -> new RuntimeException("Application not found"));

                // Module 1 must be completed before moving to Module 2
                if (application.getCurrentStage() != ApplicationStage.CUSTOMER_AND_LOAN_DETAILS) {

                        throw new IllegalStateException(
                                        "Application is not in Customer & Loan Details stage");
                }

                // Move to Module 2
                application.setCurrentStage(
                                ApplicationStage.KYC_AND_ELIGIBILITY);

                // Application is now submitted
                application.setStatus(
                                ApplicationStatus.SUBMITTED);

                application.setUpdatedAt(LocalDateTime.now());

                return applicationRepository.save(application);
        }

        // FO resubmits an application after completing OPS corrections
        public LoanApplication resubmitApplication(Long applicationId) {

                // 1. Find the existing application
                LoanApplication application = applicationRepository.findById(applicationId)
                                .orElseThrow(() -> new RuntimeException("Application not found"));

                // 2. Identify the logged-in FO
                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                AppUser loggedInUser = appUserRepository.findByLoginId(loginId)
                                .orElseThrow(() -> new RuntimeException("Logged-in user not found"));

                // 3. Make sure this application belongs to the logged-in FO
                if (application.getCreatedBy() == null
                                || !application.getCreatedBy().getUserId().equals(loggedInUser.getUserId())) {

                        throw new IllegalStateException(
                                        "You are not authorized to resubmit this application");
                }

                // Only applications sent back by OPS can be resubmitted.
                if (application.getStatus() != ApplicationStatus.SENT_BACK) {
                        throw new IllegalStateException(
                                        "Only returned applications can be resubmitted.");
                }

                // FO must save the returned-stage correction first.
                if (!Boolean.TRUE.equals(application.getCorrectionCompleted())) {
                        throw new IllegalStateException(
                                        "Please complete the returned stage before submitting.");
                }

                application.setStatus(ApplicationStatus.SUBMITTED);
                application.setCurrentStage(ApplicationStage.KFS_AND_AGREEMENT);
                application.setReturnedStage(null);
                application.setOpsRemarks(null);
                application.setCorrectionCompleted(false);
                application.setUpdatedAt(LocalDateTime.now());

                return applicationRepository.save(application);
        }

        // NEW: Fetch all applications belonging to the logged-in FO
        public List<MyApplicationResponse> getMyApplications() {

                // 1. Get logged-in user's login ID from Spring Security
                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                // 2. Find the logged-in user
                AppUser loggedInUser = appUserRepository
                                .findByLoginId(loginId)
                                .orElseThrow(() -> new RuntimeException("Logged-in user not found"));

                // 3. Fetch only applications created by this user
                List<LoanApplication> applications = applicationRepository
                                .findByCreatedBy_UserIdOrderByCreatedAtDesc(
                                                loggedInUser.getUserId());

                // 4. Convert entities into dashboard response DTOs
                return applications.stream()
                                .map(application -> new MyApplicationResponse(
                                                application.getApplicationId(),
                                                application.getCustomer().getName(),
                                                application.getCurrentStage(),
                                                application.getStatus(),
                                                application.getReturnedStage(),
                                                application.getOpsRemarks()))
                                .toList();
        }

        private BigDecimal calculateEmi(
                        BigDecimal principal,
                        BigDecimal annualRate,
                        int tenureMonths) {

                double p = principal.doubleValue();

                double r = annualRate.doubleValue() / 12 / 100;

                double n = tenureMonths;

                double emi = p * r * Math.pow(1 + r, n)
                                / (Math.pow(1 + r, n) - 1);

                return BigDecimal
                                .valueOf(emi)
                                .setScale(2, RoundingMode.HALF_UP);
        }

        private CreateApplicationResponse mapToResponse(
                        LoanApplication application) {

                return new CreateApplicationResponse(
                                application.getApplicationId(),
                                application.getStatus(),
                                application.getCurrentStage(),
                                new CreateApplicationResponse.CustomerResponse(
                                                application.getCustomer().getCustomerId(),
                                                application.getCustomer().getName(),
                                                application.getCustomer().getAge(),
                                                application.getCustomer().getMobile(),
                                                application.getCustomer().getPan(),
                                                application.getCustomer().getAddress()),
                                new CreateApplicationResponse.VehicleResponse(
                                                application.getVehicle().getVehicleId(),
                                                application.getVehicle().getVehicleType(),
                                                application.getVehicle().getVehiclePrice()),
                                new CreateApplicationResponse.LoanResponse(
                                                application.getLoan().getLoanId(),
                                                application.getLoan().getLoanAmount(),
                                                application.getLoan().getDownPayment(),
                                                application.getLoan().getTenureMonths(),
                                                application.getLoan().getInterestRate(),
                                                application.getLoan().getMonthlyEmi()));
        }

        // Fetch existing application details for the logged-in FO
        public CreateApplicationResponse getApplicationForEdit(Long applicationId) {

                LoanApplication application = applicationRepository.findById(applicationId)
                                .orElseThrow(() -> new RuntimeException("Application not found"));

                String loginId = SecurityContextHolder
                                .getContext()
                                .getAuthentication()
                                .getName();

                AppUser loggedInUser = appUserRepository.findByLoginId(loginId)
                                .orElseThrow(() -> new RuntimeException("Logged-in user not found"));

                // Verify that this application belongs to the logged-in FO
                if (application.getCreatedBy() == null
                                || !application.getCreatedBy().getUserId()
                                                .equals(loggedInUser.getUserId())) {

                        throw new IllegalStateException(
                                        "You are not authorized to view this application");
                }

                // Only allow fetching the form for Stage 1 correction
                if (application.getStatus() != ApplicationStatus.SENT_BACK
                                || application.getReturnedStage() != ApplicationStage.CUSTOMER_AND_LOAN_DETAILS) {

                        throw new IllegalStateException(
                                        "Application is not returned for Customer & Loan Details correction");
                }

                return mapToResponse(application);
        }

}
