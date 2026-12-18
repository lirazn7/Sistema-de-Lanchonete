package com.lira.lanchonete.dto.order;

import com.lira.lanchonete.domain.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateOrderStatusRequest(
        @NotNull(message = "O novo status do pedido é obrigatório")
        OrderStatus status
) {
}
