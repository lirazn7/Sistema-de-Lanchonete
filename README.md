# Lanchonete Lira — Plataforma Full-Stack de Cardápio Digital, Cozinha (KDS) e Gestão

Sistema completo para gestão e autoatendimento de lanchonete construído como projeto de portfólio de Engenharia de Software, evoluindo um exercício inicial de orientação a objetos em console (`legacy-console/`) para uma arquitetura full-stack em camadas com **Java 21 + Spring Boot 3** e **Angular 19 + TypeScript**.

---

## Arquitetura Ponta a Ponta

```mermaid
flowchart LR
    subgraph Frontend["Frontend — Angular 19 + TypeScript"]
        UI["Telas Standalone + Signals"]
        Cart["Carrinho (Zustand + localStorage)"]
        Query["TanStack Query (Cache & Polling)"]
        HTTP["Axios + Interceptor JWT"]
    end

    subgraph Backend["Backend — Java 21 + Spring Boot 3"]
        Sec["Spring Security + JWT Filter"]
        Ctrl["REST Controllers + Bean Validation"]
        Svc["Services (@Transactional)"]
        Repo["Spring Data JPA (JOIN FETCH)"]
    end

    DB[("H2 (dev) / PostgreSQL (prod)")]

    UI --> Cart
    UI --> Query
    Query --> HTTP
    HTTP -->|"HTTP/JSON + Bearer JWT"| Sec
    Sec --> Ctrl
    Ctrl --> Svc
    Svc --> Repo
    Repo --> DB
```

---

## Principais Funcionalidades

- **Autoatendimento Digital (Cliente):** vitrine com fotos, busca instantânea, filtro por categorias, carrinho lateral acessível (`@angular/cdk/a11y` com `cdkTrapFocus` e animações `Motion`) persistido via **Zustand**, observações individuais por item, checkout validado com **Zod** e rastreador ao vivo da senha (`LIRA-0001`).
- **Quadro Kanban da Cozinha (KDS):** fila em tempo real com *polling* automático de 4 segundos (`TanStack Query`) e máquina de estados validada no servidor (`RECEIVED ➔ PREPARING ➔ READY ➔ COMPLETED / CANCELED`).
- **Hub Administrativo & Painel Gerencial:** página central de escolha para administradores (acessar Cozinha ou Equipe/Admin), Dashboard com indicadores financeiros (faturamento líquido, ticket médio, gráficos `Chart.js` / `ng2-charts`) e CRUD completo de produtos e categorias com pausa em 1 clique (`PATCH`).
- **Segurança & Confiabilidade:** autenticação *stateless* via JWT (`HMAC256`), senhas com hash `BCrypt`, controle de acesso granular por cargo (`ADMIN` vs `KITCHEN`), precisão monetária com `BigDecimal`, congelamento histórico de preços (*price snapshot* em `OrderItem`) e tratamento global padronizado de erros (`@RestControllerAdvice`).

---

## Stack Tecnológica

| Camada | Tecnologias e Padrões |
| :--- | :--- |
| **Backend** | Java 21 (`record`, `switch` expressions), Spring Boot 3.4, Spring Web, Spring Data JPA (Hibernate), Spring Security + Auth0 Java JWT, Bean Validation, OpenAPI 3 / Swagger UI, JUnit 5 + MockMvc |
| **Banco de Dados** | H2 Database (perfil `dev` pronto para rodar sem dependências externas) e PostgreSQL 16 (perfil `prod` via Docker Compose) |
| **Frontend** | Angular 19 (Standalone Components, Signals, `@if`/`@for`, Lazy Loading), TypeScript, Tailwind CSS, TanStack Angular Query, Zustand (`persist`), Zod + Typed Reactive Forms, Axios (interceptors JWT), Angular CDK (`A11y`), Chart.js (`ng2-charts`), Motion, Lucide Icons e Sonner (`ngx-sonner`) |
| **DevOps** | Docker (Multi-stage builds com Eclipse Temurin 21 e Nginx Alpine) e Docker Compose |

---

## Como Rodar Localmente (Zero Configuração Externa)

### Pré-requisitos
- **Java 21+** (JDK) e **Maven 3.9+** (ou `./mvnw`)
- **Node.js 20+** e **npm** (caso deseje recompilar o frontend)

### 1. Subir a aplicação unificada na porta `8080`
No Windows, basta executar o script na raiz do repositório:
```powershell
.\iniciar-sistema.cmd
```
Ou manualmente:
```bash
# 1. Compilar o frontend Angular
cd frontend
npm install
npm run build

# 2. Iniciar o backend Spring Boot (perfil dev com H2 + dados iniciais)
cd ../backend
mvn spring-boot:run
```

Acesse no navegador:
- **Aplicação Web:** http://localhost:8080
- **Documentação Swagger UI:** http://localhost:8080/swagger-ui.html
- **Console SQL H2:** http://localhost:8080/h2-console (`JDBC URL: jdbc:h2:file:./data/lanchonete-db`, usuário `sa`, senha em branco)

### 2. Rodar com Docker Compose (PostgreSQL + Backend + Frontend Nginx)
```bash
cp .env.example .env
docker compose up --build
```
- **Frontend (Nginx):** http://localhost:4200
- **Backend API:** http://localhost:8080/swagger-ui.html

---

## Contas de Demonstração (Perfil `dev`)

| Perfil | E-mail | Senha | Permissões |
| :--- | :--- | :--- | :--- |
| **Administrador** | `admin@lanchonetelira.com` | `admin123` | Hub Central, Cardápio, Cozinha (KDS), Dashboard Financeiro e CRUD completo |
| **Cozinha (KDS)** | `cozinha@lanchonetelira.com` | `cozinha123` | Quadro Kanban da Cozinha e transição de status de pedidos |

---

## Testes Automatizados (Backend)

```bash
cd backend
mvn test
```
A suíte cobre carregamento de contexto JPA/H2, regras de catálogo e prevenção do problema N+1 (`CatalogServiceTest`), validação HTTP e erros padronizados (`CatalogControllerTest`), cálculo monetário no servidor e transições da máquina de estados (`OrderFlowTest`) e segurança JWT / permissões `401` e `403` (`AuthSecurityTest`).

---

## Origem do Projeto
A pasta [`legacy-console/`](./legacy-console/src) preserva as 3 classes originais em Java puro (`Item.java`, `Carrinho.java`, `Main.java`) que deram origem a esta evolução arquitetural.
