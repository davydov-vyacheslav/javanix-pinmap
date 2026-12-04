package com.javanix.pinmap.geo.internal.search;

import com.javanix.pinmap.geo.internal.DatasetEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DatasetRepository extends JpaRepository<DatasetEntity, String> {
}
