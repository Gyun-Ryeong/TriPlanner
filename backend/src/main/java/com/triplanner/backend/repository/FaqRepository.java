package com.triplanner.backend.repository;

import com.triplanner.backend.domain.Faq;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FaqRepository extends JpaRepository<Faq, Long> {

    List<Faq> findAllByOrderBySortOrderAscFaqIdAsc();
}
