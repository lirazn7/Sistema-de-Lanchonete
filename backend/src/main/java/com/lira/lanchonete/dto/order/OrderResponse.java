package com.lira.lanchonete.dto.order;

import com.lira.lanchonete.domain.Order;
import com.lira.lanchonete.domain.OrderStatus;
import com.lira.lanchonete.domain.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OrderResponse(
        Long id,
        String code,
        String customerName,
        String tableOrCounter,
        OrderStatus status,
        PaymentMethod paymentMethod,
        BigDecimal totalAmount,
        List<OrderItemResponse> items,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {
    public static OrderResponse from(Order order) {
        String formattedCode = String.format("LIRA-%04d", order.getId());
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(OrderItemResponse::from)
                .toList();

        return new OrderResponse(
                order.getId(),
                formattedCode,
                order.getCustomerName(),
                order.getTableOrCounter(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getTotalAmount(),
                itemResponses,
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
