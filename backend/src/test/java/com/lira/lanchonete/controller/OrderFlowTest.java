package com.lira.lanchonete.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lira.lanchonete.domain.OrderStatus;
import com.lira.lanchonete.domain.PaymentMethod;
import com.lira.lanchonete.dto.catalog.CategoryRequest;
import com.lira.lanchonete.dto.catalog.CategoryResponse;
import com.lira.lanchonete.dto.catalog.ProductRequest;
import com.lira.lanchonete.dto.catalog.ProductResponse;
import com.lira.lanchonete.dto.order.CreateOrderRequest;
import com.lira.lanchonete.dto.order.OrderItemRequest;
import com.lira.lanchonete.dto.order.UpdateOrderStatusRequest;
import com.lira.lanchonete.service.CategoryService;
import com.lira.lanchonete.service.ProductService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
@WithMockUser(roles = "ADMIN")
class OrderFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private ProductService productService;

    @Test
    void shouldCalculateOrderTotalAndEnforceKitchenStateTransitions() throws Exception {
        CategoryResponse cat = categoryService.create(new CategoryRequest("Lanches", "Lanches rápidos", 1));
        ProductResponse esfiha = productService.create(
                new ProductRequest("Esfiha de Carne", null, new BigDecimal("10.99"), null, cat.id(), true)
        );
        ProductResponse pepsi = productService.create(
                new ProductRequest("Pepsi Black", null, new BigDecimal("6.99"), null, cat.id(), true)
        );

        CreateOrderRequest orderReq = new CreateOrderRequest(
                "Igor Lira",
                "Mesa 07",
                PaymentMethod.PIX,
                List.of(
                        new OrderItemRequest(esfiha.id(), 2, "Com limão"),
                        new OrderItemRequest(pepsi.id(), 1, null)
                )
        );

        // 2 * 10.99 (21.98) + 1 * 6.99 = 28.97 calculado no servidor
        String createdOrderJson = mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("RECEIVED"))
                .andExpect(jsonPath("$.totalAmount").value(28.97))
                .andExpect(jsonPath("$.items.length()").value(2))
                .andReturn()
                .getResponse()
                .getContentAsString();

        Long orderId = objectMapper.readTree(createdOrderJson).get("id").asLong();

        // Avança: RECEIVED -> PREPARING -> READY -> COMPLETED
        for (OrderStatus next : List.of(OrderStatus.PREPARING, OrderStatus.READY, OrderStatus.COMPLETED)) {
            mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(next))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(next.name()));
        }

        // Tenta voltar um pedido COMPLETED para PREPARING -> deve barrar com 422!
        mockMvc.perform(patch("/api/orders/" + orderId + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(OrderStatus.PREPARING))))
                .andExpect(status().isUnprocessableEntity());

        // Verifica que o Dashboard contabilizou faturamento de 28.97
        mockMvc.perform(get("/api/orders/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(1))
                .andExpect(jsonPath("$.completedOrders").value(1))
                .andExpect(jsonPath("$.totalRevenue").value(28.97));
    }
}
