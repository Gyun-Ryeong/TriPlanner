package com.triplanner.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;

// trip_checklist_item 의 복합키: 어느 여행(tripId)의 몇 번째로 만든 항목(itemNo)인지
@Embeddable
public record TripChecklistItemId(
        @Column(name = "trip_id") Long tripId,
        @Column(name = "item_no") Integer itemNo
) implements Serializable {
}
