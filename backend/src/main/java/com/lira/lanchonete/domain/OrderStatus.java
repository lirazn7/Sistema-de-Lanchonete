package com.lira.lanchonete.domain;

public enum OrderStatus {
    RECEIVED,
    PREPARING,
    READY,
    COMPLETED,
    CANCELED;

    public boolean canTransitionTo(OrderStatus next) {
        if (this == next) {
            return true;
        }
        return switch (this) {
            case RECEIVED -> next == PREPARING || next == CANCELED;
            case PREPARING -> next == READY || next == CANCELED;
            case READY -> next == COMPLETED || next == CANCELED;
            case COMPLETED, CANCELED -> false;
        };
    }
}
