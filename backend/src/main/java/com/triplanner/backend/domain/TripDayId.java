package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

// trip_day 의 복합키: 어느 여행(tripId)의 몇 일차(dayNumber)인지
@Embeddable
public record TripDayId(
        @Column(name = "trip_id") Long tripId,
        @Column(name = "day_number") Integer dayNumber
) implements Serializable {
}
