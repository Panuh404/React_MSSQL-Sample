# React + SQL Server CRUD (Sample)

A minimal full‑stack example showing a **React (Vite)** frontend talking
to a **Node/Express** API connected to **Microsoft SQL Server** in
Docker.\
This is a **demo/sample** --- great for quick POCs (not
production‑hardened).

------------------------------------------------------------------------

## Stack

-   **Frontend**: React + Vite + Axios
-   **Backend**: Node.js + Express + `mssql`
-   **DB**: SQL Server 2022 (Docker)

------------------------------------------------------------------------

## Project layout

    react-mssql-crud/
    ├─ api/            # Express API
    │  ├─ index.js
    │  ├─ package.json
    │  └─ .env.example
    ├─ frontend/       # React + Vite app
    │  ├─ src/App.jsx
    │  ├─ vite.config.js
    │  └─ public/index.html
    └─ README.md

------------------------------------------------------------------------

## Prerequisites

-   **Docker Desktop** (with at least 2 CPUs / 4 GB RAM allocated)
-   **Node.js 18+** (22+ works fine)
-   **Git** (optional, for cloning/pushing the repo)

------------------------------------------------------------------------

## 1) Start SQL Server in Docker

### Windows (CMD / PowerShell)

``` bash
docker volume create mssql-data
docker run -d --name sql2022 ^
  -e ACCEPT_EULA=Y ^
  -e MSSQL_SA_PASSWORD=Aw3s0m3_P@ss ^
  -e MSSQL_PID=Developer ^
  -p 1433:1433 ^
  -v mssql-data:/var/opt/mssql ^
  mcr.microsoft.com/mssql/server:2022-latest
```

### macOS / Linux

``` bash
docker volume create mssql-data
docker run -d --name sql2022   -e ACCEPT_EULA=Y   -e MSSQL_SA_PASSWORD=Aw3s0m3_P@ss   -e MSSQL_PID=Developer   -p 1433:1433   -v mssql-data:/var/opt/mssql   mcr.microsoft.com/mssql/server:2022-latest
```

Wait until logs show **"SQL Server is now ready for client
connections."**

``` bash
docker logs -f sql2022
```

### Create demo DB + table

> `sqlcmd` v18 enforces TLS; `-C` trusts the container's self-signed
> cert.

``` bash
docker exec -i sql2022 /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "Aw3s0m3_P@ss" -C -Q "IF DB_ID('DemoCrud') IS NULL CREATE DATABASE DemoCrud;"
docker exec -i sql2022 /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -P "Aw3s0m3_P@ss" -C -d DemoCrud -Q "IF OBJECT_ID('dbo.Items') IS NULL CREATE TABLE dbo.Items (Id INT IDENTITY(1,1) PRIMARY KEY, Name NVARCHAR(100) NOT NULL, Description NVARCHAR(4000) NULL, CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME());"
```

------------------------------------------------------------------------

## 2) Run the API

``` bash
cd api
npm install
# copy .env.example -> .env and adjust if needed
npm run dev
```

API runs at **http://localhost:5179**.

**Default DB config** (dev only):

    DB_USER=sa
    DB_PASS=Aw3s0m3_P@ss
    DB_NAME=DemoCrud
    DB_HOST=127.0.0.1
    DB_PORT=1433

------------------------------------------------------------------------

## 3) Run the React app

``` bash
cd ../frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173** and proxies `/api/*` to the
API.

------------------------------------------------------------------------

## API Endpoints (sample)

-   `GET /api/items` -- list items

-   `POST /api/items` -- create item\
    Body:

    ``` json
    { "Name": "Device-1", "Description": "Keyboard" }
    ```

-   `PUT /api/items/:id` -- update item\
    Body:

    ``` json
    { "Name": "Device-1", "Description": "Mechanical" }
    ```

-   `DELETE /api/items/:id` -- delete item

### Quick curl tests

``` bash
curl http://localhost:5179/api/items

# Create test item
curl -X POST http://localhost:5179/api/items   -H "Content-Type: application/json"   -d "{\"Name\":\"Test-1\",\"Description\":\"This Works\"}"

# Update test item
curl -X PUT http://localhost:5179/api/items/1   -H "Content-Type: application/json"   -d "{\"Name\":\"Test-1\",\"Description\":\"This Changed\"}"

# Delete first item
curl -X DELETE http://localhost:5179/api/items/1
```

------------------------------------------------------------------------

## Environment files

Commit a **safe example** and keep real secrets out of Git.

**`api/.env.example`**

    DB_USER=sa
    DB_PASS=Aw3s0m3_P@ss
    DB_NAME=DemoCrud
    DB_HOST=127.0.0.1
    DB_PORT=1433
    PORT=5179

**`.gitignore` (root)**

    # Node
    node_modules/
    npm-debug.log*

    # Env
    api/.env

    # Vite
    frontend/dist/
    frontend/.vite/

    # Docker local data (if using bind mounts)
    .docker/

    # OS
    .DS_Store

------------------------------------------------------------------------

## Common issues & fixes

-   **Can't connect / ECONNREFUSED**\
    Ensure container is up, port mapped, and API uses
    `server: 127.0.0.1` + `port: 1433`:

    ``` bash
    docker ps
    docker port sql2022 1433        # expect 0.0.0.0:1433
    docker logs -f sql2022
    ```

-   **Login failed for user 'sa'**\
    The `MSSQL_SA_PASSWORD` only applies on first init. If you changed
    it later, recreate with a new **named volume**.

-   **sqlcmd SSL error (ODBC 18)**\
    Add `-C` to trust the self‑signed certificate.

-   **CORS**\
    The Vite dev server proxies `/api` to the API, so CORS shouldn't
    trigger in dev. If you call the API directly from a different
    origin, enable CORS in Express:

    ``` js
    app.use(cors({ origin: 'http://localhost:5173' }));
    ```

------------------------------------------------------------------------

## Notes (because this is a sample)

-   Uses the `sa` (System Administrator) login for simplicity --- **don't** do this in
    production. Create a least‑privileged user instead.
-   SQL injection is mitigated by parameterized queries (`@name`,
    `@desc`).
-   No migrations here; table is created once by `sqlcmd`. For real
    projects, use a migration tool or ORM.

