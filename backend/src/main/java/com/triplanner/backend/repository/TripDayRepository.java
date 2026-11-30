package com.triplanner.backend.repository;

import com.triplanner.backend.domain.TripDay;
import com.triplanner.backend.domain.TripDayId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripDayRepository extends JpaRepository<TripDay, TripDayId> {

    // 한 여행의 일차들 (1일차부터)
    @Query("select d from TripDay d where d.id.tripId = :tripId order by d.id.dayNumber asc")
    List<TripDay> findAllOfTrip(@Param("tripId") Long tripId);

    // 회원 파기용
    @Modifying
    @Query("delete from TripDay d where d.id.tripId in (select t.tripId from Trip t where t.user.userId = :userId)")
    int deleteAllOfUser(@Param("userId") Long userId);
}
