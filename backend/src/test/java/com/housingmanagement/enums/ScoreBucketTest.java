package com.housingmanagement.enums;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ScoreBucketTest {

    @Test
    void fromScore_boundaries() {
        assertThat(ScoreBucket.fromScore(0)).isEqualTo(ScoreBucket.RANGE_0_20);
        assertThat(ScoreBucket.fromScore(20)).isEqualTo(ScoreBucket.RANGE_0_20);
        assertThat(ScoreBucket.fromScore(21)).isEqualTo(ScoreBucket.RANGE_21_40);
        assertThat(ScoreBucket.fromScore(40)).isEqualTo(ScoreBucket.RANGE_21_40);
        assertThat(ScoreBucket.fromScore(41)).isEqualTo(ScoreBucket.RANGE_41_60);
        assertThat(ScoreBucket.fromScore(60)).isEqualTo(ScoreBucket.RANGE_41_60);
        assertThat(ScoreBucket.fromScore(61)).isEqualTo(ScoreBucket.RANGE_61_80);
        assertThat(ScoreBucket.fromScore(80)).isEqualTo(ScoreBucket.RANGE_61_80);
        assertThat(ScoreBucket.fromScore(81)).isEqualTo(ScoreBucket.RANGE_81_100);
        assertThat(ScoreBucket.fromScore(100)).isEqualTo(ScoreBucket.RANGE_81_100);
    }

    @Test
    void fromScore_outOfRangeClampsToNearestBucket() {
        assertThat(ScoreBucket.fromScore(-5)).isEqualTo(ScoreBucket.RANGE_0_20);
        assertThat(ScoreBucket.fromScore(150)).isEqualTo(ScoreBucket.RANGE_81_100);
    }

    @Test
    void getLabel_matchesBucketName() {
        assertThat(ScoreBucket.RANGE_41_60.getLabel()).isEqualTo("41-60");
    }
}
