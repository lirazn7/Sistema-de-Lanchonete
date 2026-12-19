package com.lira.lanchonete.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI lanchoneteOpenAPI() {
        final String schemeName = "bearerAuth";

        return new OpenAPI()
                .info(new Info()
                        .title("Lanchonete Lira API")
                        .version("0.2.0")
                        .description("API RESTful com autenticação JWT para autoatendimento, fila de cozinha (KDS) e gestão da Lanchonete Lira.")
                        .contact(new Contact()
                                .name("Igor Nathan Lira")
                                .email("nathanlira15@gmail.com")
                                .url("https://github.com/lirazn7/Sistema-de-Lanchonete")))
                .addSecurityItem(new SecurityRequirement().addList(schemeName))
                .components(new Components()
                        .addSecuritySchemes(schemeName, new SecurityScheme()
                                .name(schemeName)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}
