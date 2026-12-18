package com.lira.lanchonete.dto.order;

import com.lira.lanchonete.domain.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(
        @NotBlank(message = "O nome do cliente é obrigatório")
        @Size(max = 80, message = "O nome do cliente deve ter no máximo 80 caracteres")
        String customerName,

        @Size(max = 40, message = "A identificação da mesa/balcão deve ter no máximo 40 caracteres")
        String tableOrCounter,

        @NotNull(message = "A forma de pagamento é obrigatória")
        PaymentMethod paymentMethod,

        @NotEmpty(message = "O pedido deve conter pelo menos um item")
        @Valid
        List<OrderItemRequest> items
) {
}
