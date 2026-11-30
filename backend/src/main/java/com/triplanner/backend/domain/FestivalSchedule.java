package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "festival_schedule")
public class FestivalSchedule {

    // 복합키 (festival_id, year)
    @EmbeddedId
    private FestivalScheduleId id;

    // festival_id 는 복합키 안에 들어 있으므로 여기서는 읽기만 한다
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "festival_id", nullable = false, insertable = false, updatable = false)
    private Festival festival;

    @Column(name = "start_date")
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    public FestivalSchedule() {
    }

    public FestivalSchedule(Festival festival, Integer year, LocalDate startDate, LocalDate endDate) {
        this.id = new FestivalScheduleId(festival.getFestivalId(), year);
        this.festival = festival;
        this.startDate = startDate;
        this.endDate = endDate;
    }

}
