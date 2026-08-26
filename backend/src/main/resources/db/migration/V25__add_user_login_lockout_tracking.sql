-- V25: Graduated login-attempt lockout. failed_login_score accrues 0.5 per failed attempt and
-- resets to 0 on success or once it trips the lockout; locked_until holds the temporary lockout
-- expiry (null when the account isn't locked).
ALTER TABLE users
    ADD COLUMN failed_login_score NUMERIC(3,1) NOT NULL DEFAULT 0,
    ADD COLUMN locked_until       TIMESTAMP WITH TIME ZONE;
