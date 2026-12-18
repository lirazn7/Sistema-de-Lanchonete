package com.lira.lanchonete.dto.order;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record DashboardSummaryResponse(
        long totalOrders,
        long activeOrders,
        long completedOrders,
        BigDecimal totalRevenue,
        BigDecimal averageTicket,
        Map<String, Long> ordersByStatus,
        List<TopProductMetric> topProducts
) {
    public record TopProductMetric(
            String productName,
            long unitsSold,
            BigDecimal revenue
    ) {
    }
}
