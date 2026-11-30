package com.triplanner.backend.dto;

import java.time.LocalDate;
import java.util.List;

// 일차는 (여행, dayNumber) 로 구분하므로 따로 id 가 없다
public record TripDayResponse(
        Integer dayNumber,
        LocalDate date,
        List<TripItemResponse> items
) {
}
