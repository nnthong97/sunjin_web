# Sunjin Monitoring API Service Integration Brief

## Purpose

Build a backend API service and Angular infrastructure adapter so the Sunjin Monitoring dashboard reads live data from an API instead of the current in-memory repository.

The existing Angular app is a Clean Architecture monorepo. The presentation layer already depends on use cases, and the use cases depend on the abstract `MonitoringRepository`. The new work should replace only the infrastructure implementation behind that repository.

## Current Frontend Context

Workspace root:

```text
/Users/nguyennhutthong/Workspace/development/sunjin_web
```

Important files:

```text
libs/monitoring/domain/src/lib/entities/monitoring.models.ts
libs/monitoring/domain/src/lib/repositories/monitoring.repository.ts
libs/monitoring/application/src/lib/use-cases/get-dashboard-snapshot.usecase.ts
libs/monitoring/application/src/lib/use-cases/get-pelleting-snapshot.usecase.ts
libs/monitoring/application/src/lib/use-cases/get-pelleting-line.usecase.ts
libs/monitoring/infrastructure/src/lib/repositories/in-memory-monitoring.repository.ts
libs/monitoring/infrastructure/src/lib/provide-monitoring-infrastructure.ts
apps/monitoring-shell/src/app/app.config.ts
```

Current repository contract:

```ts
export abstract class MonitoringRepository {
  abstract getDashboardSnapshot(): Observable<DashboardSnapshot>;
  abstract getPelletingSnapshot(): Observable<PelletingSnapshot>;
  abstract getPelletingLine(lineId: string): Observable<PelletingLine | undefined>;
}
```

The current implementation is `InMemoryMonitoringRepository`. The new implementation should be an HTTP/API-backed repository, for example `ApiMonitoringRepository`.

## Required Backend API

Base path recommendation:

```text
/api/monitoring
```

Required endpoints:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/monitoring/dashboard` | Return the complete dashboard snapshot. |
| `GET` | `/api/monitoring/pelleting` | Return pelleting overview summary and all pelleting lines. |
| `GET` | `/api/monitoring/pelleting/lines/{lineId}` | Return one pelleting line by id. |

Required streaming endpoints:

Use Server-Sent Events by default because the frontend needs read-only real-time telemetry. Use WebSocket only if the backend must support bidirectional commands later.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/monitoring/stream/dashboard` | Stream dashboard-level production, quality, consumable, alert, and process-group updates. |
| `GET` | `/api/monitoring/stream/pelleting` | Stream pelleting overview updates, including line status and summary counts. |
| `GET` | `/api/monitoring/stream/machines/{machineId}/sensors` | Stream real-time sensor readings for one machine. |
| `GET` | `/api/monitoring/stream/pelleting/lines/{lineId}` | Stream real-time line detail updates for all machines in one pelleting line. |

Optional future endpoint:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/monitoring/health` | Return service health, version, and upstream data-source status. |

## Data Contracts

Use these response shapes exactly unless the frontend domain models are updated at the same time.

```ts
type MachineStatus = 'running' | 'warning' | 'stopped';

interface ProductionProgress {
  producedTon: number;
  targetTon: number;
  currentPercent: number;
}

interface ProcessLine {
  id: string;
  name: string;
  unitCount: number;
  status: MachineStatus;
}

interface ProcessGroup {
  id: string;
  name: string;
  asset: MachineAsset;
  status: MachineStatus;
  lines: ProcessLine[];
}

interface MachineMetric {
  label: string;
  value: number;
  unit: string;
  color: 'green' | 'blue' | 'red';
}

interface Machine {
  id: string;
  name: string;
  asset: MachineAsset;
  status: MachineStatus;
  metrics: MachineMetric[];
  temperatureTrend: TrendSeries;
  ampereTrend: TrendSeries;
}

interface PelletingLine {
  id: string;
  name: string;
  status: MachineStatus;
  machines: Machine[];
}

interface TrendSeries {
  unit: string;
  label: string;
  upperLimit: number;
  lowerLimit: number;
  points: number[];
}

interface SensorReading {
  machineId: string;
  sensorId: string;
  label: string;
  value: number;
  unit: string;
  status: MachineStatus;
  upperLimit?: number;
  lowerLimit?: number;
  recordedAt: string;
}

interface MachineSensorFrame {
  machineId: string;
  lineId: string;
  status: MachineStatus;
  readings: SensorReading[];
  recordedAt: string;
}

interface LineTelemetryFrame {
  lineId: string;
  status: MachineStatus;
  machines: MachineSensorFrame[];
  recordedAt: string;
}

interface DashboardTelemetryFrame {
  progress?: ProductionProgress;
  processGroups?: ProcessGroup[];
  quality?: QualitySummary;
  consumables?: Consumable[];
  alerts?: ActivityAlert[];
  recordedAt: string;
}

interface QualitySummary {
  pass: number;
  pending: number;
  failed: number;
  failedBatches: FailedBatch[];
}

interface FailedBatch {
  time: string;
  code: string;
  line: string;
  issue: string;
}

interface Consumable {
  name: string;
  percent: number;
  status: 'low' | 'out';
}

interface ActivityAlert {
  time: string;
  source: string;
  message: string;
}

interface DashboardSnapshot {
  progress: ProductionProgress;
  processGroups: ProcessGroup[];
  quality: QualitySummary;
  consumables: Consumable[];
  alerts: ActivityAlert[];
}

interface PelletingSnapshot {
  summary: {
    running: number;
    warning: number;
    stopped: number;
  };
  lines: PelletingLine[];
}

type MachineAsset =
  | 'factory'
  | 'storage'
  | 'grinding'
  | 'coarse-mixing'
  | 'fine-mixing'
  | 'pelleting'
  | 'packing'
  | 'steam-press'
  | 'pellet-press'
  | 'cooler';
```

## Endpoint Details

Snapshot endpoints provide the initial page state. Streaming endpoints provide updates after the initial snapshot is loaded.

### `GET /api/monitoring/dashboard`

Return a `DashboardSnapshot`.

Example response:

```json
{
  "progress": {
    "producedTon": 96,
    "targetTon": 120,
    "currentPercent": 80
  },
  "processGroups": [
    {
      "id": "pelleting",
      "name": "Pelleting",
      "asset": "pelleting",
      "status": "warning",
      "lines": [
        {
          "id": "pellet-mill-line-2",
          "name": "Pellet Mill Line 2",
          "unitCount": 2,
          "status": "warning"
        }
      ]
    }
  ],
  "quality": {
    "pass": 75,
    "pending": 12.5,
    "failed": 12.5,
    "failedBatches": [
      {
        "time": "14:35",
        "code": "B-260515-02",
        "line": "Pellet Mill Line 02",
        "issue": "Hardness Low"
      }
    ]
  },
  "consumables": [
    {
      "name": "Cutter Blade B",
      "percent": 8,
      "status": "out"
    }
  ],
  "alerts": [
    {
      "time": "14:35",
      "source": "Pellet Line 02",
      "message": "High temperature"
    }
  ]
}
```

### `GET /api/monitoring/pelleting`

Return a `PelletingSnapshot`.

Example response:

```json
{
  "summary": {
    "running": 2,
    "warning": 1,
    "stopped": 0
  },
  "lines": [
    {
      "id": "pellet-mill-line-2",
      "name": "Pellet Mill Line 2",
      "status": "warning",
      "machines": [
        {
          "id": "pellet-press-2",
          "name": "Pellet Press",
          "asset": "pellet-press",
          "status": "warning",
          "metrics": [
            {
              "label": "Temperature",
              "value": 87.2,
              "unit": "°C",
              "color": "red"
            },
            {
              "label": "Ampere",
              "value": 24.1,
              "unit": "A",
              "color": "red"
            }
          ],
          "temperatureTrend": {
            "label": "Temperature",
            "unit": "°C",
            "upperLimit": 68,
            "lowerLimit": 12,
            "points": [54, 58.6, 62.8, 66.2]
          },
          "ampereTrend": {
            "label": "Ampere",
            "unit": "A",
            "upperLimit": 23,
            "lowerLimit": 11,
            "points": [22.6, 24, 25.1, 24.7]
          }
        }
      ]
    }
  ]
}
```

### `GET /api/monitoring/pelleting/lines/{lineId}`

Return a single `PelletingLine`.

If the line is not found:

```text
404 Not Found
```

Example path:

```text
/api/monitoring/pelleting/lines/pellet-mill-line-2
```

### `GET /api/monitoring/stream/dashboard`

Open an SSE connection that emits dashboard-level updates.

Response headers:

```text
Content-Type: text/event-stream
Cache-Control: no-cache
Connection: keep-alive
```

Recommended event types:

| Event | Payload |
| --- | --- |
| `dashboard.snapshot` | Complete `DashboardSnapshot` for initial stream hydration. |
| `dashboard.update` | Partial `DashboardTelemetryFrame` for production, process, quality, consumable, or alert updates. |
| `dashboard.alert` | One `ActivityAlert` when a new alert occurs. |
| `heartbeat` | Lightweight keep-alive event. |

Example event:

```text
event: dashboard.update
data: {"progress":{"producedTon":97.5,"targetTon":120,"currentPercent":81.25},"recordedAt":"2026-06-05T09:15:30.000Z"}
```

### `GET /api/monitoring/stream/pelleting`

Open an SSE connection that emits pelleting overview updates.

Recommended event types:

| Event | Payload |
| --- | --- |
| `pelleting.snapshot` | Complete `PelletingSnapshot` for initial stream hydration. |
| `pelleting.update` | Complete or partial `PelletingSnapshot` when line status, summary counts, or machine metrics change. |
| `heartbeat` | Lightweight keep-alive event. |

### `GET /api/monitoring/stream/machines/{machineId}/sensors`

Open an SSE connection for real-time readings from one machine.

Example path:

```text
/api/monitoring/stream/machines/pellet-press-2/sensors
```

Recommended event types:

| Event | Payload |
| --- | --- |
| `machine.sensors` | `MachineSensorFrame` containing all current readings for the machine. |
| `machine.status` | `{ "machineId": string, "status": MachineStatus, "recordedAt": string }` |
| `heartbeat` | Lightweight keep-alive event. |

Example event:

```text
event: machine.sensors
data: {"machineId":"pellet-press-2","lineId":"pellet-mill-line-2","status":"warning","readings":[{"machineId":"pellet-press-2","sensorId":"temp-main","label":"Temperature","value":87.2,"unit":"°C","status":"warning","upperLimit":68,"lowerLimit":12,"recordedAt":"2026-06-05T09:15:30.000Z"},{"machineId":"pellet-press-2","sensorId":"amp-main","label":"Ampere","value":24.1,"unit":"A","status":"warning","upperLimit":23,"lowerLimit":11,"recordedAt":"2026-06-05T09:15:30.000Z"}],"recordedAt":"2026-06-05T09:15:30.000Z"}
```

### `GET /api/monitoring/stream/pelleting/lines/{lineId}`

Open an SSE connection for real-time telemetry from every machine in one pelleting line.

Example path:

```text
/api/monitoring/stream/pelleting/lines/pellet-mill-line-2
```

Recommended event types:

| Event | Payload |
| --- | --- |
| `line.telemetry` | `LineTelemetryFrame` containing telemetry frames for all machines in the line. |
| `line.status` | `{ "lineId": string, "status": MachineStatus, "recordedAt": string }` |
| `heartbeat` | Lightweight keep-alive event. |

Example event:

```text
event: line.telemetry
data: {"lineId":"pellet-mill-line-2","status":"warning","machines":[{"machineId":"pellet-press-2","lineId":"pellet-mill-line-2","status":"warning","readings":[{"machineId":"pellet-press-2","sensorId":"temp-main","label":"Temperature","value":87.2,"unit":"°C","status":"warning","upperLimit":68,"lowerLimit":12,"recordedAt":"2026-06-05T09:15:30.000Z"}],"recordedAt":"2026-06-05T09:15:30.000Z"}],"recordedAt":"2026-06-05T09:15:30.000Z"}
```

## Data Rules

1. `status` values must be only `running`, `warning`, or `stopped`.
2. `MachineMetric.color` values must be only `green`, `blue`, or `red`.
3. `Consumable.status` values must be only `low` or `out`.
4. `MachineAsset` values must match the union listed in the data contract.
5. Percent values should be numeric percentages from `0` to `100`.
6. Trend `points` should be numeric arrays. The current UI works well with around `96` points, but shorter arrays are acceptable while developing.
7. `PelletingSnapshot.summary` should be derived from `lines[].status` so counts stay consistent.
8. Times currently display as short strings such as `14:35`. ISO timestamps may be added later, but do not replace the existing display fields unless the frontend is updated.

## Frontend Integration Tasks

### 1. Enable Angular HTTP

Update `apps/monitoring-shell/src/app/app.config.ts` to include Angular HTTP providers.

Expected shape:

```ts
import { provideHttpClient } from '@angular/common/http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(),
    provideMonitoringInfrastructure()
  ]
};
```

### 2. Add Streaming Types To Domain Models

Update:

```text
libs/monitoring/domain/src/lib/entities/monitoring.models.ts
```

Add the streaming interfaces from the `Data Contracts` section:

```ts
export interface SensorReading {
  machineId: string;
  sensorId: string;
  label: string;
  value: number;
  unit: string;
  status: MachineStatus;
  upperLimit?: number;
  lowerLimit?: number;
  recordedAt: string;
}

export interface MachineSensorFrame {
  machineId: string;
  lineId: string;
  status: MachineStatus;
  readings: SensorReading[];
  recordedAt: string;
}

export interface LineTelemetryFrame {
  lineId: string;
  status: MachineStatus;
  machines: MachineSensorFrame[];
  recordedAt: string;
}

export interface DashboardTelemetryFrame {
  progress?: ProductionProgress;
  processGroups?: ProcessGroup[];
  quality?: QualitySummary;
  consumables?: Consumable[];
  alerts?: ActivityAlert[];
  recordedAt: string;
}
```

### 3. Create API Repository

Create:

```text
libs/monitoring/infrastructure/src/lib/repositories/api-monitoring.repository.ts
```

Expected implementation:

```ts
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  DashboardSnapshot,
  MonitoringRepository,
  PelletingLine,
  PelletingSnapshot
} from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable()
export class ApiMonitoringRepository extends MonitoringRepository {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/monitoring';

  override getDashboardSnapshot(): Observable<DashboardSnapshot> {
    return this.http.get<DashboardSnapshot>(`${this.baseUrl}/dashboard`);
  }

  override getPelletingSnapshot(): Observable<PelletingSnapshot> {
    return this.http.get<PelletingSnapshot>(`${this.baseUrl}/pelleting`);
  }

  override getPelletingLine(lineId: string): Observable<PelletingLine | undefined> {
    return this.http.get<PelletingLine>(`${this.baseUrl}/pelleting/lines/${encodeURIComponent(lineId)}`);
  }
}
```

### 4. Create Streaming Service

Create a service for SSE consumption:

```text
libs/monitoring/infrastructure/src/lib/services/monitoring-stream.service.ts
```

Expected shape:

```ts
import { Injectable, NgZone, inject } from '@angular/core';
import {
  DashboardSnapshot,
  DashboardTelemetryFrame,
  LineTelemetryFrame,
  MachineSensorFrame,
  PelletingSnapshot
} from '@sunjin/monitoring/domain';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MonitoringStreamService {
  private readonly zone = inject(NgZone);
  private readonly baseUrl = '/api/monitoring/stream';

  dashboard(): Observable<DashboardSnapshot | DashboardTelemetryFrame> {
    return this.listen<DashboardSnapshot | DashboardTelemetryFrame>(`${this.baseUrl}/dashboard`, [
      'dashboard.snapshot',
      'dashboard.update'
    ]);
  }

  pelleting(): Observable<PelletingSnapshot> {
    return this.listen<PelletingSnapshot>(`${this.baseUrl}/pelleting`, [
      'pelleting.snapshot',
      'pelleting.update'
    ]);
  }

  machineSensors(machineId: string): Observable<MachineSensorFrame> {
    return this.listen<MachineSensorFrame>(
      `${this.baseUrl}/machines/${encodeURIComponent(machineId)}/sensors`,
      ['machine.sensors']
    );
  }

  pelletingLine(lineId: string): Observable<LineTelemetryFrame> {
    return this.listen<LineTelemetryFrame>(
      `${this.baseUrl}/pelleting/lines/${encodeURIComponent(lineId)}`,
      ['line.telemetry']
    );
  }

  private listen<T>(url: string, eventNames: string[]): Observable<T> {
    return new Observable<T>((subscriber) => {
      const source = new EventSource(url);

      const onMessage = (event: MessageEvent<string>) => {
        this.zone.run(() => subscriber.next(JSON.parse(event.data) as T));
      };

      const onError = (event: Event) => {
        this.zone.run(() => subscriber.error(event));
      };

      eventNames.forEach((eventName) => source.addEventListener(eventName, onMessage));
      source.addEventListener('error', onError);

      return () => {
        eventNames.forEach((eventName) => source.removeEventListener(eventName, onMessage));
        source.removeEventListener('error', onError);
        source.close();
      };
    });
  }
}
```

The final implementation may add retry/backoff, auth headers through a tokenized URL, or a WebSocket alternative, but the initial service should expose typed Angular `Observable`s.

### 5. Use Streams In Presentation Components

Keep the snapshot repository calls as the initial page load, then subscribe to streaming updates for live data.

Recommended component behavior:

1. Dashboard route `/` loads `getDashboardSnapshot()` first, then connects to `MonitoringStreamService.dashboard()`.
2. Pelleting route `/pelleting` loads `getPelletingSnapshot()` first, then connects to `MonitoringStreamService.pelleting()`.
3. Line detail route `/pelleting/:lineId` loads `getPelletingLine(lineId)` first, then connects to `MonitoringStreamService.pelletingLine(lineId)`.
4. Machine-level widgets can connect to `MonitoringStreamService.machineSensors(machineId)` when they need direct high-frequency sensor readings.
5. Use `takeUntilDestroyed()` or the Angular async pipe so SSE connections close when the component is destroyed.
6. Update chart point arrays by appending fresh readings and trimming old points to a stable max length, for example `96` points.

### 6. Swap Repository Provider

Update:

```text
libs/monitoring/infrastructure/src/lib/provide-monitoring-infrastructure.ts
```

Change the provider from `InMemoryMonitoringRepository` to `ApiMonitoringRepository`.

Expected shape:

```ts
import { Provider } from '@angular/core';
import { MonitoringRepository } from '@sunjin/monitoring/domain';
import { ApiMonitoringRepository } from './repositories/api-monitoring.repository';

export function provideMonitoringInfrastructure(): Provider[] {
  return [{ provide: MonitoringRepository, useClass: ApiMonitoringRepository }];
}
```

### 7. Export API Repository And Streaming Service

Update:

```text
libs/monitoring/infrastructure/src/public-api.ts
```

Add:

```ts
export * from './lib/repositories/api-monitoring.repository';
export * from './lib/services/monitoring-stream.service';
```

### 8. Local Development Proxy

If the backend runs on another port, add an Angular proxy.

Create:

```text
proxy.conf.json
```

Example:

```json
{
  "/api": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  }
}
```

Then update `package.json`:

```json
{
  "scripts": {
    "start": "ng serve monitoring-shell --proxy-config proxy.conf.json",
    "build": "ng build monitoring-shell"
  }
}
```

## Backend Implementation Guidance

The backend can be implemented in any stack. Recommended minimal service shape:

1. Serve JSON over HTTP.
2. Serve real-time updates over SSE for dashboard, pelleting, line, and machine sensor streams.
3. Add CORS for the Angular dev server if not using the Angular proxy.
4. Keep endpoint responses stable and typed.
5. Validate outgoing data before returning or streaming it.
6. Start with seeded/mock data copied from `InMemoryMonitoringRepository`, then replace the data source with database, PLC, OPC-UA, MQTT, WebSocket, SignalR, or another industrial integration.

Streaming guidance:

1. Emit an initial `*.snapshot` event immediately after a client connects when the stream has a snapshot event type.
2. Emit sensor frames every `1s` to `5s` for development. The final cadence should match actual sensor requirements and infrastructure capacity.
3. Emit `heartbeat` events every `15s` to `30s` so proxies and clients can detect dead connections.
4. Close SSE connections cleanly when clients disconnect.
5. Do not stream unbounded historical arrays. Send current readings, and let the frontend keep the visible chart window.
6. Keep `recordedAt` as an ISO-8601 string in every streaming payload.
7. If upstream sensor data fails, emit a clear terminal error or stop the stream with an appropriate HTTP error before headers are committed.

Recommended service modules:

```text
monitoring/
  monitoring.controller
  monitoring.service
  monitoring.stream
  monitoring.types
  monitoring.mapper
  monitoring.seed-data
```

The mapper should convert upstream/raw machine telemetry into the frontend response contract. Keep raw industrial data separate from API DTOs.

## Error Handling

Recommended API behavior:

| Scenario | Response |
| --- | --- |
| Dashboard data unavailable | `503 Service Unavailable` with `{ "message": "Dashboard data unavailable" }` |
| Pelleting data unavailable | `503 Service Unavailable` with `{ "message": "Pelleting data unavailable" }` |
| Line id not found | `404 Not Found` with `{ "message": "Pelleting line not found" }` |
| Invalid upstream payload | `502 Bad Gateway` with `{ "message": "Invalid upstream monitoring data" }` |
| Stream source unavailable before connection starts | `503 Service Unavailable` with `{ "message": "Monitoring stream unavailable" }` |
| Machine id not found | `404 Not Found` with `{ "message": "Machine not found" }` |

Frontend can initially rely on Angular async pipe behavior, but a later improvement should add explicit loading, reconnecting, stale-data, and error states.

## Acceptance Criteria

1. `GET /api/monitoring/dashboard` returns a valid `DashboardSnapshot`.
2. `GET /api/monitoring/pelleting` returns a valid `PelletingSnapshot`.
3. `GET /api/monitoring/pelleting/lines/pellet-mill-line-2` returns a valid `PelletingLine`.
4. `GET /api/monitoring/stream/dashboard` opens an SSE stream and emits `dashboard.snapshot` or `dashboard.update`.
5. `GET /api/monitoring/stream/pelleting` opens an SSE stream and emits `pelleting.snapshot` or `pelleting.update`.
6. `GET /api/monitoring/stream/machines/pellet-press-2/sensors` opens an SSE stream and emits `machine.sensors`.
7. `GET /api/monitoring/stream/pelleting/lines/pellet-mill-line-2` opens an SSE stream and emits `line.telemetry`.
8. Unknown line ids return `404`.
9. Unknown machine ids return `404`.
10. Angular uses `ApiMonitoringRepository` instead of `InMemoryMonitoringRepository`.
11. Angular exposes `MonitoringStreamService` for dashboard, pelleting, line, and machine sensor streams.
12. Dashboard route `/` renders initial API data and updates when dashboard stream events arrive.
13. Pelleting route `/pelleting` renders initial API data and updates when pelleting stream events arrive.
14. Line detail route `/pelleting/pellet-mill-line-2` renders initial API data and updates when line telemetry events arrive.
15. Machine sensor widgets update temperature and ampere values from real-time stream events.
16. SSE connections are closed when components are destroyed.
17. `npm start` still runs the Angular application.
18. `npm run build` succeeds.

## Suggested AI Agent Prompt

Use this prompt with an implementation agent:

```text
Build a backend API service, streaming telemetry API, and Angular integration for the Sunjin Monitoring app.

Use docs/api-service-integration-brief.md as the source of truth.

Implement the required snapshot API endpoints under /api/monitoring, returning data that matches the TypeScript contracts in the document. Start with seeded data equivalent to the existing InMemoryMonitoringRepository.

Implement the required Server-Sent Events streaming endpoints for dashboard updates, pelleting overview updates, per-line telemetry, and per-machine sensor readings. Use typed payloads, heartbeat events, ISO recordedAt timestamps, and clean connection shutdown.

Then update the Angular infrastructure layer by adding the streaming domain types, ApiMonitoringRepository, MonitoringStreamService, enabling provideHttpClient(), exporting the new infrastructure classes, and swapping provideMonitoringInfrastructure() to use the API repository.

Update the dashboard, pelleting overview, and line detail pages so they load initial snapshots from the repository and then apply live updates from MonitoringStreamService. Machine sensor widgets should update real-time temperature and ampere values from the relevant stream.

If the API runs on a different local port, add an Angular proxy config and update npm start.

Verify that the dashboard, pelleting overview, and pelleting line detail routes render from API data, that SSE streams update visible values in real time, that stream connections close on navigation, and that the project build succeeds before finishing.
```
