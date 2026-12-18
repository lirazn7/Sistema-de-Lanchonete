package com.lira.lanchonete.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI lanchoneteOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("Lanchonete Lira API")
                .version("0.1.0")
                .description("API RESTful completa para autoatendimento, fila de cozinha (KDS) e gestão da Lanchonete Lira.")
                .contact(new Contact()
                        .name("Igor Nathan Lira")
                        .email("nathanlira15@gmail.com")
                        .url("https://github.com/lirazn7/Sistema-de-Lanchonete")));
    }
}
