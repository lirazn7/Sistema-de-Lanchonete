package com.lira.lanchonete.repository;

import com.lira.lanchonete.domain.Order;
import com.lira.lanchonete.domain.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    @Query("""
            SELECT DISTINCT o FROM Order o
            LEFT JOIN FETCH o.items i
            LEFT JOIN FETCH i.product
            ORDER BY o.createdAt DESC
            """)
    List<Order> findAllWithItems();

    @Query("""
            SELECT DISTINCT o FROM Order o
            LEFT JOIN FETCH o.items i
            LEFT JOIN FETCH i.product
            WHERE o.status IN :statuses
            ORDER BY o.createdAt ASC
            """)
    List<Order> findByStatusInWithItems(@Param("statuses") Collection<OrderStatus> statuses);

    @Query("""
            SELECT o FROM Order o
            LEFT JOIN FETCH o.items i
            LEFT JOIN FETCH i.product
            WHERE o.id = :id
            """)
    Optional<Order> findByIdWithItems(@Param("id") Long id);

    boolean existsByItemsProductId(Long productId);
}
