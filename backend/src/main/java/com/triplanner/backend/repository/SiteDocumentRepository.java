package com.triplanner.backend.repository;

import com.triplanner.backend.domain.SiteDocument;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SiteDocumentRepository extends JpaRepository<SiteDocument, String> {
}
