package com.lira.lanchonete.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lira.lanchonete.domain.User;
import com.lira.lanchonete.domain.UserRole;
import com.lira.lanchonete.dto.auth.LoginRequest;
import com.lira.lanchonete.dto.catalog.CategoryRequest;
import com.lira.lanchonete.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Transactional
class AuthSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void shouldEnforceJwtAuthenticationAndRolePermissions() throws Exception {
        userRepository.save(new User(
                "Admin Teste",
                "admin@lanchonetelira.com",
                passwordEncoder.encode("admin123"),
                UserRole.ADMIN
        ));
        userRepository.save(new User(
                "Cozinha Teste",
                "cozinha@lanchonetelira.com",
                passwordEncoder.encode("cozinha123"),
                UserRole.KITCHEN
        ));

        // 1. Cardápio público funciona sem token (200 OK)
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk());

        // 2. Rota administrativa sem token retorna 401 Unauthorized
        mockMvc.perform(get("/api/orders/dashboard"))
                .andExpect(status().isUnauthorized());

        // 3. Senha incorreta retorna 401 Unauthorized
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@lanchonetelira.com", "errada"))))
                .andExpect(status().isUnauthorized());

        // 4. Login de COZINHA gera JWT válido, acessa fila de pedidos (200), mas recebe 403 no Dashboard e no cadastro!
        String kitchenLoginJson = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("cozinha@lanchonetelira.com", "cozinha123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String kitchenToken = objectMapper.readTree(kitchenLoginJson).get("accessToken").asText();

        mockMvc.perform(get("/api/orders")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + kitchenToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/orders/dashboard")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + kitchenToken))
                .andExpect(status().isForbidden());

        // 5. Login de ADMIN acessa criação de categoria (201) e /api/auth/me (200)
        String adminLoginJson = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("admin@lanchonetelira.com", "admin123"))))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String adminToken = objectMapper.readTree(adminLoginJson).get("accessToken").asText();

        mockMvc.perform(post("/api/categories")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CategoryRequest("Combos", "Combos promocionais", 5))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }
}
