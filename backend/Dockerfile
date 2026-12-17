FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY src src
RUN mvn -B -ntp package -DskipTests
FROM eclipse-temurin:17-jre-jammy
RUN groupadd --system brainwars && useradd --system --gid brainwars --home /app brainwars && mkdir -p /app /app/certs
ADD https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem /app/certs/rds-ca.pem
RUN chmod 644 /app/certs/rds-ca.pem
WORKDIR /app
COPY --from=build --chown=brainwars:brainwars /build/target/brain-wars-api-1.0.0.jar app.jar
USER brainwars
EXPOSE 8080
ENTRYPOINT ["java","-XX:MaxRAMPercentage=70","-jar","app.jar"]
