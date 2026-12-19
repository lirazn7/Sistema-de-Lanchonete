package com.lira.lanchonete.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.lira.lanchonete.exception.ApiErrorResponse;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.HeadersConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import java.io.IOException;
import java.time.LocalDateTime;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ObjectMapper objectMapper;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter, ObjectMapper objectMapper) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.objectMapper = objectMapper;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .headers(headers -> headers.frameOptions(HeadersConfigurer.FrameOptionsConfig::sameOrigin))
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint((req, res, authEx) -> writeError(
                                res, HttpStatus.UNAUTHORIZED,
                                "Autenticação necessária. Envie um token JWT válido no cabeçalho Authorization.",
                                req.getRequestURI()
                        ))
                        .accessDeniedHandler((req, res, accessEx) -> writeError(
                                res, HttpStatus.FORBIDDEN,
                                "Acesso negado. Seu perfil não possui permissão para esta operação.",
                                req.getRequestURI()
                        ))
                )
                .authorizeHttpRequests(auth -> auth
                        // Documentação Swagger, Console H2 (dev) e Frontend Angular servido na 8080
                        .requestMatchers(
                                "/", "/index.html", "/favicon.ico", "/*.js", "/*.css", "/*.ico", "/assets/**",
                                "/login", "/hub", "/kitchen", "/admin", "/error",
                                "/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/h2-console/**"
                        ).permitAll()

                        // Autenticação pública
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()

                        // Indicadores financeiros restritos ao ADMIN (declarado antes de /api/orders/{id})
                        .requestMatchers(HttpMethod.GET, "/api/orders/dashboard").hasRole("ADMIN")

                        // Autoatendimento do Cliente (Cardápio público, envio de pedido e consulta individual por ID numérico)
                        .requestMatchers(HttpMethod.GET, "/api/categories/**", "/api/products/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/orders").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/orders/{id:\\d+}").permitAll()

                        // Cozinha (Kanban KDS) e Admin podem listar a fila e mover status de pedidos
                        .requestMatchers(HttpMethod.GET, "/api/orders").hasAnyRole("ADMIN", "KITCHEN")
                        .requestMatchers(HttpMethod.PATCH, "/api/orders/*/status").hasAnyRole("ADMIN", "KITCHEN")

                        // Gestão de cardápio restrita ao ADMIN
                        .requestMatchers("/api/categories/**", "/api/products/**").hasRole("ADMIN")

                        // Qualquer outra rota exige autenticação
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    private void writeError(HttpServletResponse response,
                            HttpStatus status,
                            String message,
                            String path) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");

        ApiErrorResponse errorBody = new ApiErrorResponse(
                LocalDateTime.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                path,
                null
        );
        response.getWriter().write(objectMapper.writeValueAsString(errorBody));
    }
}
