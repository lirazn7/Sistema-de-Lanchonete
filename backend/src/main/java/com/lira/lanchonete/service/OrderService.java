package com.lira.lanchonete.service;

import com.lira.lanchonete.domain.Order;
import com.lira.lanchonete.domain.OrderItem;
import com.lira.lanchonete.domain.OrderStatus;
import com.lira.lanchonete.domain.Product;
import com.lira.lanchonete.dto.order.CreateOrderRequest;
import com.lira.lanchonete.dto.order.DashboardSummaryResponse;
import com.lira.lanchonete.dto.order.DashboardSummaryResponse.TopProductMetric;
import com.lira.lanchonete.dto.order.OrderItemRequest;
import com.lira.lanchonete.dto.order.OrderResponse;
import com.lira.lanchonete.exception.BusinessRuleException;
import com.lira.lanchonete.exception.ResourceNotFoundException;
import com.lira.lanchonete.repository.OrderRepository;
import com.lira.lanchonete.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class OrderService {

    private static final Set<OrderStatus> ACTIVE_KITCHEN_STATUSES =
            EnumSet.of(OrderStatus.RECEIVED, OrderStatus.PREPARING, OrderStatus.READY);

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;

    public OrderService(OrderRepository orderRepository, ProductRepository productRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
    }

    @Transactional
    public OrderResponse create(CreateOrderRequest request) {
        Order order = new Order(
                request.customerName().trim(),
                request.tableOrCounter() != null ? request.tableOrCounter().trim() : "Balcão",
                request.paymentMethod()
        );

        for (OrderItemRequest itemReq : request.items()) {
            Product product = productRepository.findById(itemReq.productId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Produto não encontrado com ID: " + itemReq.productId()));

            if (!product.isAvailable()) {
                throw new BusinessRuleException(
                        "O produto '" + product.getName() + "' está temporariamente indisponível no cardápio.");
            }

            order.addItem(product, itemReq.quantity(), itemReq.notes());
        }

        Order saved = orderRepository.save(order);
        return OrderResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listOrders(boolean activeOnly) {
        List<Order> orders = activeOnly
                ? orderRepository.findByStatusInWithItems(ACTIVE_KITCHEN_STATUSES)
                : orderRepository.findAllWithItems();

        return orders.stream()
                .map(OrderResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse findById(Long id) {
        Order order = orderRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido não encontrado com ID: " + id));
        return OrderResponse.from(order);
    }

    @Transactional
    public OrderResponse updateStatus(Long id, OrderStatus nextStatus) {
        Order order = orderRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pedido não encontrado com ID: " + id));

        if (!order.getStatus().canTransitionTo(nextStatus)) {
            throw new BusinessRuleException(String.format(
                    "Transição inválida de status: não é permitido mudar de %s para %s.",
                    order.getStatus(), nextStatus
            ));
        }

        order.setStatus(nextStatus);
        return OrderResponse.from(order);
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getDashboardSummary() {
        List<Order> allOrders = orderRepository.findAllWithItems();

        Map<String, Long> countByStatus = new LinkedHashMap<>();
        for (OrderStatus status : OrderStatus.values()) {
            countByStatus.put(status.name(), 0L);
        }

        long activeOrders = 0;
        long completedOrders = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        Map<String, ProductAccumulator> productStats = new LinkedHashMap<>();

        for (Order order : allOrders) {
            OrderStatus status = order.getStatus();
            countByStatus.put(status.name(), countByStatus.get(status.name()) + 1);

            if (ACTIVE_KITCHEN_STATUSES.contains(status)) {
                activeOrders++;
            }

            if (status != OrderStatus.CANCELED) {
                if (status == OrderStatus.COMPLETED) {
                    completedOrders++;
                }
                totalRevenue = totalRevenue.add(order.getTotalAmount());

                for (OrderItem item : order.getItems()) {
                    productStats.computeIfAbsent(item.getProductName(), ProductAccumulator::new)
                            .add(item.getQuantity(), item.getSubtotal());
                }
            }
        }

        long validRevenueOrders = allOrders.stream()
                .filter(o -> o.getStatus() != OrderStatus.CANCELED)
                .count();

        BigDecimal averageTicket = validRevenueOrders > 0
                ? totalRevenue.divide(BigDecimal.valueOf(validRevenueOrders), 2, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        List<TopProductMetric> topProducts = productStats.values().stream()
                .map(ProductAccumulator::toMetric)
                .sorted(Comparator.comparingLong(TopProductMetric::unitsSold).reversed())
                .limit(5)
                .toList();

        return new DashboardSummaryResponse(
                allOrders.size(),
                activeOrders,
                completedOrders,
                totalRevenue,
                averageTicket,
                countByStatus,
                topProducts
        );
    }

    private static final class ProductAccumulator {
        private final String productName;
        private long unitsSold = 0;
        private BigDecimal revenue = BigDecimal.ZERO;

        private ProductAccumulator(String productName) {
            this.productName = productName;
        }

        private void add(int quantity, BigDecimal subtotal) {
            this.unitsSold += quantity;
            this.revenue = this.revenue.add(subtotal);
        }

        private TopProductMetric toMetric() {
            return new TopProductMetric(productName, unitsSold, revenue);
        }
    }
}
