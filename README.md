# Icarus

Launcher per Minecraft, app desktop per uso personale. Cerca e installa mod e modpack da Modrinth, gestisce le istanze e avvia il gioco con un account Microsoft oppure con un nick offline.

Basato sul codice open source di [Modrinth](https://github.com/modrinth/code), non affiliato.

## Struttura

| Cartella            | Contenuto                                        |
| ------------------- | ------------------------------------------------ |
| `apps/app`          | Finestra dell'app (Tauri, Rust)                  |
| `apps/app-frontend` | Interfaccia (Vue 3)                              |
| `packages/app-lib`  | Motore: istanze, download, account, avvio (Rust) |
| `packages/ui`       | Componenti dell'interfaccia                      |
| `packages/*`        | Altre librerie condivise                         |

## Sviluppo

Servono Rust, Node con pnpm, un JDK 17 o più recente e, su Windows, gli strumenti C++ di Visual Studio.

```sh
pnpm install
pnpm app:dev
```

Prima bisogna creare il file `.env` in `packages/app-lib/`, copiando `.env.prod`. Le regole per chi lavora sul codice sono in [AGENTS.md](AGENTS.md).

## Licenza

GPL-3.0, come il progetto di origine. I dettagli sono in [COPYING.md](COPYING.md).
