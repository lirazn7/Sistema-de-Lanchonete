package com.lira.lanchonete.dto.catalog;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "O nome do produto é obrigatório")
        @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres")
        String name,

        @Size(max = 400, message = "A descrição deve ter no máximo 400 caracteres")
        String description,

        @NotNull(message = "O preço é obrigatório")
        @DecimalMin(value = "0.01", message = "O preço deve ser maior que zero")
        BigDecimal price,

        @Size(max = 500, message = "A URL da imagem deve ter no máximo 500 caracteres")
        String imageUrl,

        @NotNull(message = "A categoria é obrigatória")
        Long categoryId,

        Boolean available
) {
}
