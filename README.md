# Sunjin Monitoring System

Angular monitoring dashboard built with a Clean Architecture monorepo layout.

## Structure

```text
apps/
  monitoring-shell/          Angular application shell and routing
libs/
  monitoring/
    domain/                  Entities and repository contracts
    application/             Use cases
    infrastructure/          Data adapters; currently in-memory telemetry
    presentation/            Standalone Angular pages and components
  shared/
    ui/                      Shared UI library placeholder
```

## Screens

- Main production dashboard
- Pelleting line overview
- Pellet Mill Line 2 detail page
- Light and dark theme toggle

## Run

Install dependencies with your package manager, then start the Angular dev server:

```bash
npm install
npm start
```

Open `http://localhost:4200`.

## Data Flow

Presentation components call application use cases. Use cases depend on the `MonitoringRepository` domain contract. The current `InMemoryMonitoringRepository` can be replaced with an HTTP, WebSocket, SignalR, MQTT, or OPC-UA gateway without changing the presentation layer.
