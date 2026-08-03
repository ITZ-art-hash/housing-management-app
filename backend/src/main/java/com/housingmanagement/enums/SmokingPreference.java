package com.housingmanagement.enums;

public enum SmokingPreference {
    NON_SMOKER, SMOKER, OUTSIDE_ONLY,
    // Kept for backward compatibility with profiles saved before the dedicated "no preference"
    // option was removed from the form in favor of just leaving the field blank (null) — no
    // longer offered as a choice, but existing rows with this value must still deserialize.
    NO_PREFERENCE
}
