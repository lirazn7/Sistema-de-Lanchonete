package com.lira.lanchonete.service;

import com.lira.lanchonete.dto.catalog.CategoryRequest;
import com.lira.lanchonete.dto.catalog.CategoryResponse;
import com.lira.lanchonete.dto.catalog.ProductRequest;
import com.lira.lanchonete.dto.catalog.ProductResponse;
import com.lira.lanchonete.exception.BusinessRuleException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class CatalogServiceTest {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private ProductService productService;

    @Test
    void shouldCreateCategoryAndProductsAndPreventDuplicateCategory() {
        CategoryResponse salgados = categoryService.create(
                new CategoryRequest("Salgados", "Salgados assados e fritos na hora", 1)
        );

        assertThatThrownBy(() -> categoryService.create(
                new CategoryRequest("salgados", "Duplicada com letra minúscula", 2)
        )).isInstanceOf(BusinessRuleException.class);

        ProductResponse esfiha = productService.create(new ProductRequest(
                "Esfiha de Carne",
                "Massa macia recheada com carne temperada e limão",
                new BigDecimal("10.99"),
                null,
                salgados.id(),
                true
        ));

        List<ProductResponse> catalog = productService.listCatalog(salgados.id(), true);

        assertThat(catalog).hasSize(1);
        assertThat(catalog.getFirst().id()).isEqualTo(esfiha.id());
        assertThat(catalog.getFirst().categoryName()).isEqualTo("Salgados");
        assertThat(catalog.getFirst().price()).isEqualByComparingTo("10.99");
    }
}
