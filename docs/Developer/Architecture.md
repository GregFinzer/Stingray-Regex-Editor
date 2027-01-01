# Architecture

## Overview

Stingray Regex Editor uses MVVM. The WebView binds HTML controls to EditorViewModel in ui/model.js. It owns the current JSON project and recent entries. The Rust desktop adapter accepts typed commands, coordinates native services and returns data through the event loop. The engine model uses isolated workers to keep expensive searches off the UI thread.

## Application Architecture

```mermaid
flowchart LR
 subgraph ui
 V[HTML and theme] <--> B[app.js bindings] <--> VM[EditorViewModel]
 end
 subgraph src
 W[Tao and Wry] <--> D[Desktop]
 D --> E[Engine]
 D --> S[Storage]
 D --> L[Diagnostics]
 end
 B <-->|JSON| W
 E --> R[Rust worker]
 E --> A[engines adapters]
 X[examples] --> VM
```

## Information Architecture Diagram

```mermaid
flowchart TD
 M[Main Page] --> T[Toolbar and tabs]
 M --> A[Regex Analyzer] --> ET[Edit Token]
 M --> P[Expression and flags]
 T --> Test[Test Mode] --> Sample[Sample and results]
 T --> Design[Design Mode] --> Builder[Expression builder]
 T --> Sub[Substitution] --> Preview[Live output]
 T --> Ext[Extraction] --> Preview
 T --> Debug[Debugger] --> Trace[Simulated backtracking trace]
 T --> Lib[Expression Library] --> Recent[Recent and saved expressions]
 Recent --> Editor[Edit Expression Library]
 M --> File[File and Settings menus]
 M --> Edit[Edit menu] --> Find[Find and Replace]
 M --> Library[Library menu] --> Lib
 M --> Tools[Tools menu] --> Code[View Code and Timing Test]
 M --> Help[Help menu] --> About[About and logs]
 M --> Error[Error Dialog]
```

## Entity Binding Diagram

```mermaid
flowchart LR
 Project --> Pattern[Pattern and flags]
 Project --> Sample
 Project --> Replacement
 Project --> Library
 Preferences --> Theme
 Session --> Project
 Session --> History
 Request --> Matches --> Results
 Failure --> Report
```

## Evaluate a pattern

```mermaid
sequenceDiagram
 participant U as ui
 participant D as src/desktop
 participant E as src/engine
 participant A as engines
 U->>D: Pattern, flags, subject
 D->>E: Start background thread
 E->>A: Base64 lines on stdin
 A-->>E: Names and UTF-16 ranges
 E-->>D: Finished event
 D-->>U: Matches or validation message
```

## Save a project

```mermaid
flowchart LR
 subgraph ui
 Fields --> ViewModel --> JSON
 end
 subgraph src
 JSON --> Desktop --> Path{Known destination?}
 Path -->|No| Picker
 Picker --> Temporary
 Path -->|Yes| Temporary
 Temporary --> Rename
 end
```

## Report a failure

```mermaid
flowchart LR
 subgraph src
 Failure --> Diagnostics --> Report
 Diagnostics --> Logs
 end
 subgraph ui
 Report --> Dialog --> Review
 Review --> Copy
 Review --> Save
 end
```

Files are local. No database or remote matching service is required. Worker commands receive user content through standard input. Activity logs contain command names. The session file contains the actual text.
