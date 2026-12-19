package com.lira.lanchonete.dto.auth;

import com.lira.lanchonete.domain.User;
import com.lira.lanchonete.domain.UserRole;

public record UserProfileResponse(
        Long id,
        String name,
        String email,
        UserRole role
) {
    public static UserProfileResponse from(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
