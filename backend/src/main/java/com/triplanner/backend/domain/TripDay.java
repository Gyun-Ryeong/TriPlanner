package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;

@Entity
@Table(name = "trip_day")
public class TripDay {

    // 복합키 (trip_id, day_number)
    @EmbeddedId
    private TripDayId id;

    // trip_id 는 복합키 안에 들어 있으므로 여기서는 읽기만 한다
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "trip_id", nullable = false, insertable = false, updatable = false)
    private Trip trip;

    @Column(name = "date")
    private LocalDate date;

    protected TripDay() {
    }

    public TripDay(Trip trip, Integer dayNumber, LocalDate date) {
        this.id = new TripDayId(trip.getTripId(), dayNumber);
        this.trip = trip;
        this.date = date;
    }

    public TripDayId getId() {
        return id;
    }

    public Trip getTrip() {
        return trip;
    }

    public Integer getDayNumber() {
        return id.dayNumber();
    }

    public LocalDate getDate() {
        return date;
    }
}
