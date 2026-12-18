package com.lira.lanchonete.dto.catalog;

import com.lira.lanchonete.domain.Category;

public record CategoryResponse(
        Long id,
        String name,
        String description,
        Integer displayOrder
) {
    public static CategoryResponse from(Category category) {
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getDescription(),
                category.getDisplayOrder()
        );
    }
}
