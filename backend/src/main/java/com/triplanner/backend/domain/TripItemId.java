package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

// trip_item 의 복합키: 어느 여행(tripId)의 몇 일차(dayNumber) 안에서 몇 번째로 만든 항목(itemNo)인지.
// itemNo 는 한 번 정해지면 바뀌지 않는 번호이고, 화면에 보이는 순서는 visit_order 가 따로 맡는다
@Embeddable
public record TripItemId(
        @Column(name = "trip_id") Long tripId,
        @Column(name = "day_number") Integer dayNumber,
        @Column(name = "item_no") Integer itemNo
) implements Serializable {
}
