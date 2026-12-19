# Stage 1: Build do JAR executável com Maven e Java 21
FROM maven:3.9.9-eclipse-temurin-21-alpine AS build
WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src
RUN mvn clean package -DskipTests -B

# Stage 2: Runtime enxuto (somente JRE 21 Alpine)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /app/target/lanchonete-api-*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
