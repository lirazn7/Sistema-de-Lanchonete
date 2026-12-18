package com.lira.lanchonete.dto.order;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record OrderItemRequest(
        @NotNull(message = "O ID do produto é obrigatório")
        Long productId,

        @NotNull(message = "A quantidade é obrigatória")
        @Min(value = 1, message = "A quantidade mínima por item é 1")
        Integer quantity,

        @Size(max = 250, message = "A observação deve ter no máximo 250 caracteres")
        String notes
) {
}
