package com.triplanner.backend.repository;

import com.triplanner.backend.domain.TripChecklistItem;
import com.triplanner.backend.domain.TripChecklistItemId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TripChecklistItemRepository extends JpaRepository<TripChecklistItem, TripChecklistItemId> {

    // 한 여행의 체크리스트 (기한이 먼 것부터, 같으면 정렬 번호·만든 순서대로)
    @Query("select c from TripChecklistItem c where c.id.tripId = :tripId"
            + " order by c.dueOffsetDays desc, c.sortOrder asc, c.id.itemNo asc")
    List<TripChecklistItem> findAllOfTrip(@Param("tripId") Long tripId);

    // 그 여행에 새 항목을 만들 때 쓸 다음 번호 (1부터, 지워서 생긴 빈 번호는 다시 쓰지 않는다)
    @Query("select coalesce(max(c.id.itemNo), 0) + 1 from TripChecklistItem c where c.id.tripId = :tripId")
    int nextItemNo(@Param("tripId") Long tripId);

    // 여행 삭제용
    @Modifying
    @Query("delete from TripChecklistItem c where c.id.tripId = :tripId")
    int deleteAllOfTrip(@Param("tripId") Long tripId);

    // 회원 파기용
    @Modifying
    @Query("delete from TripChecklistItem c where c.id.tripId in (select t.tripId from Trip t where t.user.userId = :userId)")
    int deleteAllOfUser(@Param("userId") Long userId);
}
