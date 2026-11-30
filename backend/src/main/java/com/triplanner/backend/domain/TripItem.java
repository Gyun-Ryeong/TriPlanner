package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinColumns;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalTime;

@Entity
@Table(name = "trip_item")
public class TripItem {

    // 복합키 (trip_id, day_number, item_no)
    @EmbeddedId
    private TripItemId id;

    // (trip_id, day_number) 는 복합키 안에 들어 있으므로 여기서는 읽기만 한다
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumns({
            @JoinColumn(name = "trip_id", referencedColumnName = "trip_id", nullable = false, insertable = false, updatable = false),
            @JoinColumn(name = "day_number", referencedColumnName = "day_number", nullable = false, insertable = false, updatable = false)
    })
    private TripDay tripDay;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "place_id")
    private Place place;

    @Column(name = "item_type")
    private String itemType;

    @Column(name = "visit_order")
    private Integer visitOrder;

    @Column(name = "start_time")
    private LocalTime startTime;

    @Column(name = "memo")
    private String memo;

    protected TripItem() {
    }

    public TripItem(
            TripDay tripDay,
            Integer itemNo,
            Place place,
            String itemType,
            Integer visitOrder,
            LocalTime startTime,
            String memo
    ) {
        this.id = new TripItemId(tripDay.getId().tripId(), tripDay.getId().dayNumber(), itemNo);
        this.tripDay = tripDay;
        this.place = place;
        this.itemType = itemType;
        this.visitOrder = visitOrder;
        this.startTime = startTime;
        this.memo = memo;
    }

    public TripItemId getId() {
        return id;
    }

    public Integer getItemNo() {
        return id.itemNo();
    }

    public TripDay getTripDay() {
        return tripDay;
    }

    public Place getPlace() {
        return place;
    }

    public String getItemType() {
        return itemType;
    }

    public Integer getVisitOrder() {
        return visitOrder;
    }

    public LocalTime getStartTime() {
        return startTime;
    }

    public String getMemo() {
        return memo;
    }

    public void updateDetails(Place place, String itemType, Integer visitOrder, LocalTime startTime, String memo) {
        this.place = place;
        this.itemType = itemType;
        this.visitOrder = visitOrder;
        this.startTime = startTime;
        this.memo = memo;
    }
}
