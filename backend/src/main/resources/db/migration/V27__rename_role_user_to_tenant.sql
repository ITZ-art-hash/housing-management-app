-- V27: Splits the platform's single "regular user" role into two: ROLE_TENANT (searches/rents,
-- unchanged behavior) and ROLE_RENTER (new — lists/owns properties). Every existing ROLE_USER
-- account (including the ~20 dev-seeded tenants) already behaves like a tenant today, so this
-- migration just renames the label; no behavior changes for existing accounts.
UPDATE users SET role = 'ROLE_TENANT' WHERE role = 'ROLE_USER';
