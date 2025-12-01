package com.ssafy.TestHub.config;


import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;


import java.util.List;

//http://localhost:8080/swagger-ui.html
@Configuration
//@OpenAPIDefinition(info = @Info(title = "",description = ""))
public class SwaggerConfig {
	@Value("${spring.swagger.public.base-url}")
	private String publicBaseUrl;

	@Bean
	public GroupedOpenApi publicApi() {
		return GroupedOpenApi.builder().group("rest-api").pathsToMatch("/**").build();
	}

	@Bean
	public OpenAPI openAPI() {
		final String schemeName = "bearerAuth";
		return new OpenAPI()
				.components(new Components()
						.addSecuritySchemes(schemeName,
								new SecurityScheme()
										.type(SecurityScheme.Type.HTTP)
										.scheme("bearer")
										.bearerFormat("JWT")))
				.addSecurityItem(new SecurityRequirement().addList(schemeName)) // 전역 적용(선택)
				.servers(List.of(new Server().url(publicBaseUrl)));
	}
}
