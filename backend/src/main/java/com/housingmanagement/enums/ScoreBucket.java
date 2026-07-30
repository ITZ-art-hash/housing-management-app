package com.housingmanagement.enums;

public enum ScoreBucket {
    RANGE_0_20("0-20", 0, 20),
    RANGE_21_40("21-40", 21, 40),
    RANGE_41_60("41-60", 41, 60),
    RANGE_61_80("61-80", 61, 80),
    RANGE_81_100("81-100", 81, 100);

    private final String label;
    private final int min;
    private final int max;

    ScoreBucket(String label, int min, int max) {
        this.label = label;
        this.min = min;
        this.max = max;
    }

    public String getLabel() {
        return label;
    }

    public static ScoreBucket fromScore(int score) {
        for (ScoreBucket bucket : values()) {
            if (score >= bucket.min && score <= bucket.max) {
                return bucket;
            }
        }
        return score < 0 ? RANGE_0_20 : RANGE_81_100;
    }
}
