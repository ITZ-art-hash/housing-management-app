// Shared between RegisterPage (writes it right after a tenant signs up) and TenantProfilePage
// (reads it once, on first profile creation, then clears it). Persisted rather than passed via
// router state because the tenant may need to verify their email and log in again before ever
// reaching /tenant-profile — plain navigation state wouldn't survive that gap.
export const TENANT_ONBOARDING_PREFILL_KEY = 'tenantOnboardingPrefill'
