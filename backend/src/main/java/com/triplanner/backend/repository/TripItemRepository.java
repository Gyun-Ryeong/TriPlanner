package com.triplanner.backend.repository;

import com.triplanner.backend.domain.TripItem;
import com.triplanner.backend.domain.TripItemId;
import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripItemRepository extends JpaRepository<TripItem, TripItemId> {

    // 한 여행의 한 일차에 들어 있는 항목 (방문 순서대로)
    @Query("select i from TripItem i where i.id.tripId = :tripId and i.id.dayNumber = :dayNumber order by i.visitOrder asc")
    List<TripItem> findDayItems(@Param("tripId") Long tripId, @Param("dayNumber") Integer dayNumber);

    // 그 일차에 새 항목을 만들 때 쓸 다음 번호 (1부터, 지워서 생긴 빈 번호는 다시 쓰지 않는다)
    @Query("select coalesce(max(i.id.itemNo), 0) + 1 from TripItem i where i.id.tripId = :tripId and i.id.dayNumber = :dayNumber")
    int nextItemNo(@Param("tripId") Long tripId, @Param("dayNumber") Integer dayNumber);

    // 챗봇 취향 요약용: 회원이 저장한 여행의 장소 (최근 여행·늦은 일차·나중에 넣은 항목부터)
    @Query("select i from TripItem i join fetch i.place join fetch i.tripDay d join fetch d.trip t"
            + " where t.user.email = :email order by t.tripId desc, d.id.dayNumber desc, i.id.itemNo desc")
    List<TripItem> findRecentWithPlaceByEmail(@Param("email") String email, Pageable pageable);

    // 회원 파기용
    @Modifying
    @Query("delete from TripItem i where i.id.tripId in (select t.tripId from Trip t where t.user.userId = :userId)")
    int deleteAllOfUser(@Param("userId") Long userId);
}
