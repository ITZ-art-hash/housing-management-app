package com.housingmanagement.config;

import com.housingmanagement.entity.Property;
import com.housingmanagement.entity.PropertyPhoto;
import com.housingmanagement.entity.TenantProfile;
import com.housingmanagement.entity.User;
import com.housingmanagement.enums.CleanlinessLevel;
import com.housingmanagement.enums.CommunityEnvironment;
import com.housingmanagement.enums.ConditionStatus;
import com.housingmanagement.enums.DietaryPreference;
import com.housingmanagement.enums.DrinkingPreference;
import com.housingmanagement.enums.Gender;
import com.housingmanagement.enums.GuestPolicy;
import com.housingmanagement.enums.HouseSocialVibe;
import com.housingmanagement.enums.LocationRating;
import com.housingmanagement.enums.PetsPreference;
import com.housingmanagement.enums.PropertyPhotoCategory;
import com.housingmanagement.enums.PropertyStatus;
import com.housingmanagement.enums.Role;
import com.housingmanagement.enums.SleepSchedule;
import com.housingmanagement.enums.SmokingPreference;
import com.housingmanagement.enums.SocialEnvironment;
import com.housingmanagement.enums.WorkSchedule;
import com.housingmanagement.repository.PropertyPhotoRepository;
import com.housingmanagement.repository.PropertyRepository;
import com.housingmanagement.repository.TenantProfileRepository;
import com.housingmanagement.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

/**
 * Dev-only convenience: seeds 20 realistic Indian property listings and 20 tenant accounts
 * (each with a linked TenantProfile) so the Properties list, roommate matching, and personality
 * compatibility features all have real data to exercise out of the box. Never active in prod.
 */
@Slf4j
@Component
@Profile("dev")
@RequiredArgsConstructor
public class PropertyTenantDataSeeder implements CommandLineRunner {

    private static final String SEED_EMAIL_DOMAIN = "@seed.housingmanagement.com";

    private final PropertyRepository propertyRepository;
    private final PropertyPhotoRepository propertyPhotoRepository;
    private final UserRepository userRepository;
    private final TenantProfileRepository tenantProfileRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedProperties();
        seedFeaturedProperties();
        seedTenants();
    }

    private void seedProperties() {
        if (propertyRepository.count() > 0) {
            return;
        }
        List<Property> properties = PROPERTY_SEEDS.stream().map(PropertyTenantDataSeeder::toProperty).toList();
        propertyRepository.saveAll(properties);
        log.info("Seeded {} dev properties", properties.size());
    }

    // Curated example listings across varied, non-metro locations (beach, hill station, heritage
    // city, lake town) — each seeded with real PropertyPhoto rows (see generate-seed-images.sh)
    // so the public /browse page's slideshow/lightbox never falls back to the no-photo
    // placeholder for these. Seeded separately from PROPERTY_SEEDS/seedProperties() so it still
    // runs even on a database that already has the original 20 (no-photo) listings.
    private void seedFeaturedProperties() {
        if (propertyRepository.existsByTitle(FEATURED_PROPERTY_SEEDS.get(0).title())) {
            return;
        }
        for (int i = 0; i < FEATURED_PROPERTY_SEEDS.size(); i++) {
            Property saved = propertyRepository.save(toProperty(FEATURED_PROPERTY_SEEDS.get(i)));
            String slug = FEATURED_PROPERTY_SLUGS.get(i);
            List<PropertyPhoto> photos = List.of(1, 2, 3).stream()
                    .map(n -> PropertyPhoto.builder()
                            .property(saved)
                            .category(PropertyPhotoCategory.PROPERTY_VIEW)
                            .url("/property-seed-images/" + slug + "/" + n + ".svg")
                            .sortOrder(n - 1)
                            .build())
                    .toList();
            propertyPhotoRepository.saveAll(photos);
        }
        log.info("Seeded {} featured dev properties with photos", FEATURED_PROPERTY_SEEDS.size());
    }

    private void seedTenants() {
        String markerEmail = "priya.sharma1" + SEED_EMAIL_DOMAIN;
        if (userRepository.existsByEmail(markerEmail)) {
            return;
        }
        int count = 0;
        for (TenantSeed seed : TENANT_SEEDS) {
            String email = seed.emailLocalPart() + SEED_EMAIL_DOMAIN;
            if (userRepository.existsByEmail(email)) {
                continue;
            }
            User user = userRepository.save(User.builder()
                    .firstName(seed.firstName())
                    .lastName(seed.lastName())
                    .email(email)
                    .phone(seed.phone())
                    .gender(seed.gender())
                    .password(passwordEncoder.encode("Tenant@123"))
                    .role(Role.ROLE_TENANT)
                    .emailVerified(true)
                    .build());

            TenantProfile profile = TenantProfile.builder()
                    .user(user)
                    .phone(seed.phone())
                    .email(email)
                    .budget(seed.budget())
                    .preferredBedroomsMin(seed.bedroomsMin())
                    .preferredBedroomsMax(seed.bedroomsMax())
                    .prefersPool(seed.prefersPool())
                    .seekingRoommate(seed.seekingRoommate())
                    .cleanlinessLevel(seed.cleanliness())
                    .sleepSchedule(seed.sleep())
                    .smokingPreference(seed.smoking())
                    .petsPreference(seed.pets())
                    .dietaryPreference(seed.dietary())
                    .drinkingPreference(seed.drinking())
                    .workSchedule(seed.workSchedule())
                    .guestPolicy(seed.guestPolicy())
                    .houseSocialVibe(seed.houseSocialVibe())
                    .personalityOpenness(seed.openness())
                    .personalityConscientiousness(seed.conscientiousness())
                    .personalityExtraversion(seed.extraversion())
                    .personalityAgreeableness(seed.agreeableness())
                    .personalityNeuroticism(seed.neuroticism())
                    .build();
            tenantProfileRepository.save(profile);
            count++;
        }
        log.info("Seeded {} dev tenants (password: Tenant@123) with linked tenant profiles", count);
    }

    private static Property toProperty(PropertySeed s) {
        return Property.builder()
                .title(s.title())
                .address(s.address())
                .city(s.city())
                .state(s.state())
                .zipCode(s.zipCode())
                .phone(s.phone())
                .price(s.price())
                .bedrooms(s.bedrooms())
                .bathrooms(s.bathrooms())
                .areaSqft(s.areaSqft())
                .status(s.status())
                .description(s.description())
                .floors(s.floors())
                .hasPool(s.hasPool())
                .hasWesternBathroom(s.hasWesternBathroom())
                .hasIndianBathroom(s.hasIndianBathroom())
                .yearBuilt(s.yearBuilt())
                .conditionStatus(s.conditionStatus())
                .integrityScore(s.integrityScore())
                .underRenovation(false)
                .locationRating(s.locationRating())
                .communityEnvironment(s.communityEnvironment())
                .socialEnvironment(s.socialEnvironment())
                .hasSecurityGuard(s.hasSecurityGuard())
                .hasGatedEntry(s.hasGatedEntry())
                .hasCctv(s.hasCctv())
                .hasBiometricAccess(s.hasBiometricAccess())
                .hasIntercom(s.hasIntercom())
                .femaleOnlyFloors(s.femaleOnlyFloors())
                .visitorLoggingPolicy(s.visitorLoggingPolicy())
                .build();
    }

    private record PropertySeed(
            String title, String address, String city, String state, String zipCode, String phone,
            BigDecimal price, int bedrooms, int bathrooms, int areaSqft, PropertyStatus status,
            String description, int floors, boolean hasPool, boolean hasWesternBathroom, boolean hasIndianBathroom,
            Integer yearBuilt, ConditionStatus conditionStatus, int integrityScore, LocationRating locationRating,
            CommunityEnvironment communityEnvironment, SocialEnvironment socialEnvironment,
            boolean hasSecurityGuard, boolean hasGatedEntry, boolean hasCctv, boolean hasBiometricAccess,
            boolean hasIntercom, boolean femaleOnlyFloors, boolean visitorLoggingPolicy) {
    }

    private record TenantSeed(
            String firstName, String lastName, String emailLocalPart, String phone, Gender gender,
            BigDecimal budget, int bedroomsMin, int bedroomsMax, boolean prefersPool, boolean seekingRoommate,
            CleanlinessLevel cleanliness, SleepSchedule sleep, SmokingPreference smoking, PetsPreference pets,
            DietaryPreference dietary, DrinkingPreference drinking, WorkSchedule workSchedule,
            GuestPolicy guestPolicy, HouseSocialVibe houseSocialVibe,
            Integer openness, Integer conscientiousness, Integer extraversion, Integer agreeableness, Integer neuroticism) {
    }

    private static final List<PropertySeed> PROPERTY_SEEDS = List.of(
            new PropertySeed("Whitefield Garden Residency", "12 Whitefield Main Road", "Bangalore", "Karnataka",
                    "560066", "9845012345", new BigDecimal("32000.00"), 2, 2, 1100, PropertyStatus.AVAILABLE,
                    "Bright 2BHK apartment near tech parks with modern amenities.", 4, true, true, false, 2018,
                    ConditionStatus.EXCELLENT, 92, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, true, false, true),
            new PropertySeed("Bandra Sea Breeze Apartments", "45 Hill Road", "Mumbai", "Maharashtra",
                    "400050", "9821098765", new BigDecimal("85000.00"), 3, 3, 1450, PropertyStatus.AVAILABLE,
                    "Spacious sea-facing 3BHK in prime Bandra locality.", 12, true, true, true, 2015,
                    ConditionStatus.EXCELLENT, 95, LocationRating.EXCELLENT, CommunityEnvironment.SILENT,
                    SocialEnvironment.NEUTRAL, true, true, true, true, true, false, true),
            new PropertySeed("Kothrud Hillside Flats", "78 Paud Road", "Pune", "Maharashtra",
                    "411038", "9860011223", new BigDecimal("22000.00"), 2, 1, 900, PropertyStatus.AVAILABLE,
                    "Cozy 2BHK close to colleges and IT hubs, ideal for students.", 3, false, false, true, 2010,
                    ConditionStatus.GOOD, 78, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, false, true, true, false, false, true, false),
            new PropertySeed("Adyar Riverside Homes", "23 Lattice Bridge Road", "Chennai", "Tamil Nadu",
                    "600020", "9884023456", new BigDecimal("38000.00"), 3, 2, 1250, PropertyStatus.RENTED,
                    "Well-ventilated 3BHK near Adyar river with good connectivity.", 5, false, true, true, 2012,
                    ConditionStatus.GOOD, 81, LocationRating.GOOD, CommunityEnvironment.SILENT,
                    SocialEnvironment.FRIENDLY, true, true, false, false, true, false, true),
            new PropertySeed("Gachibowli Tech Towers", "56 Financial District Road", "Hyderabad", "Telangana",
                    "500032", "9908034567", new BigDecimal("45000.00"), 2, 2, 1150, PropertyStatus.AVAILABLE,
                    "Modern 2BHK in the heart of Hyderabad's IT corridor.", 15, true, true, false, 2020,
                    ConditionStatus.EXCELLENT, 90, LocationRating.EXCELLENT, CommunityEnvironment.NOISY,
                    SocialEnvironment.NEUTRAL, true, true, true, true, true, false, true),
            new PropertySeed("DLF Cyber City Residences", "8 Golf Course Road", "Gurugram", "Haryana",
                    "122001", "9911045678", new BigDecimal("55000.00"), 3, 3, 1600, PropertyStatus.AVAILABLE,
                    "Premium 3BHK with clubhouse access near Cyber City.", 20, true, true, true, 2019,
                    ConditionStatus.EXCELLENT, 93, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, true, false, true),
            new PropertySeed("Salt Lake Sector Homes", "34 Sector V", "Kolkata", "West Bengal",
                    "700091", "9830056789", new BigDecimal("18000.00"), 2, 1, 850, PropertyStatus.AVAILABLE,
                    "Affordable 2BHK in a well-connected residential sector.", 4, false, false, true, 2008,
                    ConditionStatus.GOOD, 74, LocationRating.GOOD, CommunityEnvironment.SILENT,
                    SocialEnvironment.NEUTRAL, false, false, true, false, false, false, false),
            new PropertySeed("Navrangpura Comfort Apartments", "19 CG Road", "Ahmedabad", "Gujarat",
                    "380009", "9727067890", new BigDecimal("20000.00"), 2, 2, 950, PropertyStatus.AVAILABLE,
                    "Family-friendly 2BHK close to shopping and dining.", 6, false, true, true, 2013,
                    ConditionStatus.GOOD, 80, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, false, true, false, true, false, false),
            new PropertySeed("Malviya Nagar Pink City Homes", "5 Malviya Marg", "Jaipur", "Rajasthan",
                    "302017", "9414078901", new BigDecimal("16000.00"), 1, 1, 650, PropertyStatus.SOLD,
                    "Compact 1BHK suited for singles or young couples.", 3, false, false, true, 2005,
                    ConditionStatus.BAD, 55, LocationRating.BAD, CommunityEnvironment.NOISY,
                    SocialEnvironment.UNFRIENDLY, false, false, false, false, false, false, false),
            new PropertySeed("Sector 62 IT Park View", "27 Sector 62", "Noida", "Uttar Pradesh",
                    "201301", "9560089012", new BigDecimal("28000.00"), 2, 2, 1050, PropertyStatus.AVAILABLE,
                    "Modern 2BHK overlooking Noida's IT park with easy metro access.", 10, true, true, false, 2017,
                    ConditionStatus.EXCELLENT, 88, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, false, false, true),
            new PropertySeed("Sector 17 City Center Flats", "11 Sector 17", "Chandigarh", "Chandigarh",
                    "160017", "9876590123", new BigDecimal("24000.00"), 2, 2, 1000, PropertyStatus.AVAILABLE,
                    "Well-planned 2BHK in the heart of the city center.", 5, false, true, true, 2011,
                    ConditionStatus.GOOD, 83, LocationRating.GOOD, CommunityEnvironment.SILENT,
                    SocialEnvironment.NEUTRAL, true, true, false, false, true, false, true),
            new PropertySeed("Vijay Nagar Residency", "63 Vijay Nagar Square", "Indore", "Madhya Pradesh",
                    "452010", "9425001234", new BigDecimal("15000.00"), 2, 1, 800, PropertyStatus.AVAILABLE,
                    "Budget-friendly 2BHK near shopping malls and colleges.", 4, false, false, true, 2009,
                    ConditionStatus.GOOD, 76, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, false, true, false, false, false, true, false),
            new PropertySeed("Marine Drive Backwater Homes", "9 Marine Drive", "Kochi", "Kerala",
                    "682031", "9447012345", new BigDecimal("30000.00"), 3, 2, 1300, PropertyStatus.AVAILABLE,
                    "Serene 3BHK with backwater views and calm surroundings.", 6, true, true, true, 2016,
                    ConditionStatus.EXCELLENT, 89, LocationRating.EXCELLENT, CommunityEnvironment.SILENT,
                    SocialEnvironment.FRIENDLY, true, true, true, false, true, false, true),
            new PropertySeed("Civil Lines Heritage Flats", "41 Civil Lines", "Nagpur", "Maharashtra",
                    "440001", "9922023456", new BigDecimal("14000.00"), 1, 1, 600, PropertyStatus.RENTED,
                    "Cozy 1BHK in a quiet heritage neighborhood.", 2, false, false, true, 2003,
                    ConditionStatus.BAD, 60, LocationRating.BAD, CommunityEnvironment.SILENT,
                    SocialEnvironment.NEUTRAL, false, false, false, false, false, false, false),
            new PropertySeed("Gomti Nagar Elite Residency", "88 Gomti Nagar Extension", "Lucknow", "Uttar Pradesh",
                    "226010", "9793034567", new BigDecimal("21000.00"), 2, 2, 1000, PropertyStatus.AVAILABLE,
                    "Elegant 2BHK in an upscale, well-planned locality.", 8, true, true, false, 2018,
                    ConditionStatus.EXCELLENT, 87, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, true, false, true),
            new PropertySeed("Vesu Diamond Towers", "17 Vesu Main Road", "Surat", "Gujarat",
                    "395007", "9998045678", new BigDecimal("19000.00"), 2, 2, 950, PropertyStatus.AVAILABLE,
                    "Contemporary 2BHK close to Surat's diamond business district.", 9, false, true, true, 2014,
                    ConditionStatus.GOOD, 79, LocationRating.GOOD, CommunityEnvironment.NOISY,
                    SocialEnvironment.NEUTRAL, true, false, true, false, true, false, false),
            new PropertySeed("Arera Colony Green Homes", "22 Arera Colony", "Bhopal", "Madhya Pradesh",
                    "462016", "9826056789", new BigDecimal("17000.00"), 2, 1, 850, PropertyStatus.AVAILABLE,
                    "Peaceful 2BHK surrounded by parks and greenery.", 3, false, false, true, 2007,
                    ConditionStatus.GOOD, 72, LocationRating.GOOD, CommunityEnvironment.SILENT,
                    SocialEnvironment.FRIENDLY, false, true, false, false, false, true, false),
            new PropertySeed("RS Puram Textile City Flats", "14 RS Puram", "Coimbatore", "Tamil Nadu",
                    "641002", "9787067890", new BigDecimal("18500.00"), 2, 2, 900, PropertyStatus.AVAILABLE,
                    "Comfortable 2BHK near Coimbatore's commercial hub.", 5, false, true, true, 2012,
                    ConditionStatus.GOOD, 82, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, false, true, false, true),
            new PropertySeed("MVP Colony Sea View Homes", "6 MVP Colony", "Visakhapatnam", "Andhra Pradesh",
                    "530017", "9848078901", new BigDecimal("23000.00"), 3, 2, 1200, PropertyStatus.SOLD,
                    "Airy 3BHK with distant sea views in a calm colony.", 4, true, true, false, 2015,
                    ConditionStatus.EXCELLENT, 86, LocationRating.EXCELLENT, CommunityEnvironment.SILENT,
                    SocialEnvironment.NEUTRAL, true, true, true, true, false, false, true),
            new PropertySeed("Vijayanagar Palace View Flats", "29 Vijayanagar", "Mysuru", "Karnataka",
                    "570017", "9880089012", new BigDecimal("16500.00"), 2, 1, 800, PropertyStatus.AVAILABLE,
                    "Charming 2BHK close to Mysuru Palace and city center.", 3, false, false, true, 2006,
                    ConditionStatus.GOOD, 75, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, false, false, true, false, false, true, false));

    // Order must line up 1:1 with FEATURED_PROPERTY_SLUGS (used to attach each listing's
    // generated placeholder photos in seedFeaturedProperties()).
    private static final List<PropertySeed> FEATURED_PROPERTY_SEEDS = List.of(
            new PropertySeed("Beachfront Villa in Goa", "7 Candolim Beach Road", "Goa", "Goa",
                    "403515", "9822011111", new BigDecimal("95000.00"), 4, 4, 2200, PropertyStatus.AVAILABLE,
                    "Private beachfront villa with an infinity pool steps from the sand.", 2, true, true, false, 2019,
                    ConditionStatus.EXCELLENT, 96, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, true, false, true),
            new PropertySeed("Mountain Cabin in Manali", "14 Old Manali Road", "Manali", "Himachal Pradesh",
                    "175131", "9805022222", new BigDecimal("28000.00"), 2, 2, 1100, PropertyStatus.AVAILABLE,
                    "Wooden cabin with mountain views, a fireplace, and a private deck.", 2, false, true, false, 2017,
                    ConditionStatus.EXCELLENT, 90, LocationRating.EXCELLENT, CommunityEnvironment.SILENT,
                    SocialEnvironment.FRIENDLY, false, true, false, false, false, false, false),
            new PropertySeed("City Apartment in Bengaluru", "221 Indiranagar 100 Feet Road", "Bengaluru", "Karnataka",
                    "560038", "9845033333", new BigDecimal("42000.00"), 2, 2, 1150, PropertyStatus.AVAILABLE,
                    "Contemporary 2BHK in the heart of Indiranagar with rooftop access.", 8, false, true, false, 2021,
                    ConditionStatus.EXCELLENT, 91, LocationRating.EXCELLENT, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, true, true, true, true, true, false, true),
            new PropertySeed("Heritage House in Jodhpur", "9 Navchokiya, Blue City", "Jodhpur", "Rajasthan",
                    "342001", "9414044444", new BigDecimal("32000.00"), 3, 2, 1600, PropertyStatus.AVAILABLE,
                    "Restored haveli in the Blue City with carved balconies and a courtyard.", 3, false, false, true, 1998,
                    ConditionStatus.GOOD, 84, LocationRating.GOOD, CommunityEnvironment.FESTIVE,
                    SocialEnvironment.FRIENDLY, false, true, false, false, false, false, false),
            new PropertySeed("Lakeview Cottage in Nainital", "3 Mallital Lake Road", "Nainital", "Uttarakhand",
                    "263001", "9412055555", new BigDecimal("26000.00"), 2, 1, 950, PropertyStatus.AVAILABLE,
                    "Charming cottage overlooking Naini Lake with a private garden.", 1, false, true, false, 2014,
                    ConditionStatus.GOOD, 87, LocationRating.EXCELLENT, CommunityEnvironment.SILENT,
                    SocialEnvironment.FRIENDLY, false, true, false, false, false, false, false));

    private static final List<String> FEATURED_PROPERTY_SLUGS = List.of(
            "goa-villa", "manali-cabin", "bengaluru-apartment", "jodhpur-heritage", "nainital-cottage");

    private static final List<TenantSeed> TENANT_SEEDS = List.of(
            new TenantSeed("Priya", "Sharma", "priya.sharma1", "9845100001", Gender.FEMALE,
                    new BigDecimal("30000"), 1, 2, true, true,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.STANDARD_9_TO_5,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, 72, 80, 55, 85, 30),
            new TenantSeed("Rahul", "Verma", "rahul.verma2", "9845100002", Gender.MALE,
                    new BigDecimal("25000"), 1, 1, false, true,
                    CleanlinessLevel.AVERAGE, SleepSchedule.NIGHT_OWL, SmokingPreference.SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.WORKING_PROFESSIONAL,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, 60, 45, 78, 55, 60),
            new TenantSeed("Ananya", "Iyer", "ananya.iyer3", "9845100003", Gender.FEMALE,
                    new BigDecimal("40000"), 2, 3, true, false,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.HAS_PETS,
                    DietaryPreference.VEGAN, DrinkingPreference.NON_DRINKER, WorkSchedule.WORK_FROM_HOME,
                    GuestPolicy.RARELY_NO_OVERNIGHT_GUESTS, HouseSocialVibe.PRIVATE_QUIET, 65, 88, 40, 70, 35),
            new TenantSeed("Karthik", "Reddy", "karthik.reddy4", "9845100004", Gender.MALE,
                    new BigDecimal("22000"), 1, 2, false, true,
                    CleanlinessLevel.RELAXED, SleepSchedule.NIGHT_OWL, SmokingPreference.OUTSIDE_ONLY, PetsPreference.PET_FRIENDLY,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.REGULAR, WorkSchedule.STUDENT,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, 80, 35, 85, 50, 65),
            new TenantSeed("Sneha", "Patel", "sneha.patel5", "9845100005", Gender.FEMALE,
                    new BigDecimal("28000"), 1, 2, true, true,
                    CleanlinessLevel.TIDY, SleepSchedule.FLEXIBLE, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.WORKING_STUDENT,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, 55, 70, 50, 75, 45),
            new TenantSeed("Arjun", "Nair", "arjun.nair6", "9845100006", Gender.MALE,
                    new BigDecimal("35000"), 2, 2, false, false,
                    CleanlinessLevel.AVERAGE, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.EGGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.STANDARD_9_TO_5,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, null, null, null, null, null),
            new TenantSeed("Meera", "Krishnan", "meera.krishnan7", "9845100007", Gender.FEMALE,
                    new BigDecimal("26000"), 1, 1, false, true,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.NIGHT_SHIFT,
                    GuestPolicy.RARELY_NO_OVERNIGHT_GUESTS, HouseSocialVibe.PRIVATE_QUIET, 45, 90, 30, 80, 25),
            new TenantSeed("Vikram", "Singh", "vikram.singh8", "9845100008", Gender.MALE,
                    new BigDecimal("50000"), 2, 3, true, false,
                    CleanlinessLevel.RELAXED, SleepSchedule.NIGHT_OWL, SmokingPreference.SMOKER, PetsPreference.HAS_PETS,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.REGULAR, WorkSchedule.WORKING_PROFESSIONAL,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, null, null, null, null, null),
            new TenantSeed("Divya", "Menon", "divya.menon9", "9845100009", Gender.FEMALE,
                    new BigDecimal("32000"), 1, 2, true, true,
                    CleanlinessLevel.TIDY, SleepSchedule.FLEXIBLE, SmokingPreference.NON_SMOKER, PetsPreference.PET_FRIENDLY,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.FLEXIBLE,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.SOCIAL_FRIENDLY, 88, 60, 82, 65, 40),
            new TenantSeed("Aditya", "Rao", "aditya.rao10", "9845100010", Gender.MALE,
                    new BigDecimal("20000"), 1, 1, false, true,
                    CleanlinessLevel.AVERAGE, SleepSchedule.NIGHT_OWL, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.STUDENT,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, 50, 55, 60, 60, 55),
            new TenantSeed("Kavya", "Pillai", "kavya.pillai11", "9845100011", Gender.FEMALE,
                    new BigDecimal("45000"), 2, 3, true, false,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGAN, DrinkingPreference.NON_DRINKER, WorkSchedule.WORK_FROM_HOME,
                    GuestPolicy.RARELY_NO_OVERNIGHT_GUESTS, HouseSocialVibe.PRIVATE_QUIET, 70, 92, 35, 78, 20),
            new TenantSeed("Rohan", "Malhotra", "rohan.malhotra12", "9845100012", Gender.MALE,
                    new BigDecimal("27000"), 1, 2, false, true,
                    CleanlinessLevel.RELAXED, SleepSchedule.NIGHT_OWL, SmokingPreference.OUTSIDE_ONLY, PetsPreference.PET_FRIENDLY,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.WORKING_PROFESSIONAL,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, 75, 40, 88, 48, 70),
            new TenantSeed("Isha", "Kapoor", "isha.kapoor13", "9845100013", Gender.FEMALE,
                    new BigDecimal("24000"), 1, 1, true, true,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.STANDARD_9_TO_5,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, null, null, null, null, null),
            new TenantSeed("Siddharth", "Joshi", "siddharth.joshi14", "9845100014", Gender.MALE,
                    new BigDecimal("38000"), 2, 2, false, false,
                    CleanlinessLevel.AVERAGE, SleepSchedule.FLEXIBLE, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.EGGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.STANDARD_9_TO_5,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, 58, 65, 62, 68, 50),
            new TenantSeed("Neha", "Gupta", "neha.gupta15", "9845100015", Gender.FEMALE,
                    new BigDecimal("29000"), 1, 2, false, true,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.WORKING_STUDENT,
                    GuestPolicy.RARELY_NO_OVERNIGHT_GUESTS, HouseSocialVibe.PRIVATE_QUIET, 40, 85, 28, 82, 22),
            new TenantSeed("Manish", "Chatterjee", "manish.chatterjee16", "9845100016", Gender.MALE,
                    new BigDecimal("31000"), 1, 2, true, true,
                    CleanlinessLevel.RELAXED, SleepSchedule.NIGHT_OWL, SmokingPreference.SMOKER, PetsPreference.HAS_PETS,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.REGULAR, WorkSchedule.NIGHT_SHIFT,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, 82, 38, 90, 45, 68),
            new TenantSeed("Pooja", "Desai", "pooja.desai17", "9845100017", Gender.FEMALE,
                    new BigDecimal("33000"), 2, 2, true, false,
                    CleanlinessLevel.TIDY, SleepSchedule.FLEXIBLE, SmokingPreference.NON_SMOKER, PetsPreference.PET_FRIENDLY,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.WORK_FROM_HOME,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, null, null, null, null, null),
            new TenantSeed("Suresh", "Kumar", "suresh.kumar18", "9845100018", Gender.MALE,
                    new BigDecimal("19000"), 1, 1, false, true,
                    CleanlinessLevel.AVERAGE, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGETARIAN, DrinkingPreference.NON_DRINKER, WorkSchedule.STUDENT,
                    GuestPolicy.RARELY_NO_OVERNIGHT_GUESTS, HouseSocialVibe.PRIVATE_QUIET, 62, 72, 48, 74, 38),
            new TenantSeed("Ritika", "Bose", "ritika.bose19", "9845100019", Gender.FEMALE,
                    new BigDecimal("42000"), 2, 3, true, true,
                    CleanlinessLevel.TIDY, SleepSchedule.EARLY_BIRD, SmokingPreference.NON_SMOKER, PetsPreference.NO_PETS,
                    DietaryPreference.VEGAN, DrinkingPreference.NON_DRINKER, WorkSchedule.STANDARD_9_TO_5,
                    GuestPolicy.WEEKENDS_ONLY, HouseSocialVibe.NEUTRAL_INDEPENDENT, 68, 78, 58, 80, 33),
            new TenantSeed("Deepak", "Bhatt", "deepak.bhatt20", "9845100020", Gender.MALE,
                    new BigDecimal("23000"), 1, 2, false, false,
                    CleanlinessLevel.RELAXED, SleepSchedule.NIGHT_OWL, SmokingPreference.OUTSIDE_ONLY, PetsPreference.PET_FRIENDLY,
                    DietaryPreference.NON_VEGETARIAN, DrinkingPreference.SOCIAL_DRINKER, WorkSchedule.WORKING_PROFESSIONAL,
                    GuestPolicy.FLEXIBLE_GUEST_FRIENDLY, HouseSocialVibe.SOCIAL_FRIENDLY, 77, 42, 80, 52, 63));
}
