package com.lira.lanchonete.controller;

import com.lira.lanchonete.dto.order.CreateOrderRequest;
import com.lira.lanchonete.dto.order.DashboardSummaryResponse;
import com.lira.lanchonete.dto.order.OrderResponse;
import com.lira.lanchonete.dto.order.UpdateOrderStatusRequest;
import com.lira.lanchonete.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
@Tag(name = "Pedidos & Cozinha", description = "Checkout de pedidos, fila Kanban da cozinha (KDS) e indicadores de vendas")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    @Operation(summary = "Registra um novo pedido e envia automaticamente para a fila da cozinha")
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody CreateOrderRequest request) {
        OrderResponse created = orderService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    @Operation(summary = "Lista pedidos (use activeOnly=true para a fila ativa da cozinha)")
    public ResponseEntity<List<OrderResponse>> listOrders(
            @RequestParam(defaultValue = "false") boolean activeOnly
    ) {
        return ResponseEntity.ok(orderService.listOrders(activeOnly));
    }

    @GetMapping("/dashboard")
    @Operation(summary = "Retorna indicadores de faturamento, ticket médio e produtos mais vendidos")
    public ResponseEntity<DashboardSummaryResponse> getDashboardSummary() {
        return ResponseEntity.ok(orderService.getDashboardSummary());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Consulta os detalhes e status atual de um pedido")
    public ResponseEntity<OrderResponse> findById(@PathVariable Long id) {
        return ResponseEntity.ok(orderService.findById(id));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Avança ou cancela o status de um pedido na fila da cozinha")
    public ResponseEntity<OrderResponse> updateStatus(@PathVariable Long id,
                                                      @Valid @RequestBody UpdateOrderStatusRequest request) {
        return ResponseEntity.ok(orderService.updateStatus(id, request.status()));
    }
}
