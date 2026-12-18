package com.lira.lanchonete.repository;

import com.lira.lanchonete.domain.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.category c
            WHERE (:onlyAvailable = false OR p.available = true)
              AND (:categoryId IS NULL OR c.id = :categoryId)
            ORDER BY c.displayOrder ASC, p.name ASC
            """)
    List<Product> findCatalog(@Param("categoryId") Long categoryId,
                              @Param("onlyAvailable") boolean onlyAvailable);

    @Query("SELECT p FROM Product p JOIN FETCH p.category WHERE p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    boolean existsByCategoryId(Long categoryId);
}
