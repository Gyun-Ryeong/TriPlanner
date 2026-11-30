package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

// festival_schedule 의 복합키: 어느 축제(festivalId)의 몇 년도(year) 일정인지
@Embeddable
public record FestivalScheduleId(
        @Column(name = "festival_id") Long festivalId,
        @Column(name = "year") Integer year
) implements Serializable {
}
