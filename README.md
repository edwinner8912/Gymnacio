# 🦍 Gymnacio

App para llevar tu rutina en el gimnasio desde el celular.

| Funcionalidad | Dónde |
|---|---|
| Empezar rutina | Pestaña **Entrenar** → elegir día → *Empezar Día N* (sugiere el siguiente día de la rotación) |
| Máquina ocupada | Durante la rutina → *🚫 Máquina ocupada*: hacerla más tarde o cambiar a otra máquina del mismo músculo |
| Se acabó por hoy | Durante la rutina → *🏁 Se acabó por hoy* (guarda duración, peso corporal y notas; muestra resumen) |
| Registrar máquina | Pestaña **Máquinas** → *➕ Registrar máquina* (también editar y marcar dañada) |
| Registrar peso de hoy | Pestaña **Entrenar** o **Progreso** (un registro por día, con gráfica) |
| Iniciar cronómetro | Tarjeta *⏱️ Cronómetro* |
| Iniciar cronómetro de descanso | Arranca solo al registrar una serie, o desde *😮‍💨 Descanso*; suena y vibra al terminar |

## Estructura

- `backend/gymnacio` — Spring Boot 4 (Java 21) + PostgreSQL (Supabase)
- `frontend` — React + Vite

## Correr en local

### 1. Backend

Crea `backend/gymnacio/secrets.properties` (copia `secrets.properties.example`) con tus datos de la base. Ese archivo está en `.gitignore`, no se sube.

```powershell
cd backend\gymnacio; .\mvnw.cmd spring-boot:run
```

Modo demo sin tocar Supabase (base H2 en memoria, se borra al cerrar):

```powershell
cd backend\gymnacio; .\mvnw.cmd spring-boot:test-run
```

Pruebas:

```powershell
cd backend\gymnacio; .\mvnw.cmd test
```

### 2. Frontend

```powershell
cd frontend; npm install; npm run dev
```

Abre http://localhost:5173. Para usarlo desde el celular (misma red Wi‑Fi) abre `http://IP-DE-TU-PC:5173`.

## API

| Método | Ruta | Uso |
|---|---|---|
| GET/POST | `/api/machines` | Listar (`?onlyAvailable=true`) / registrar |
| PUT | `/api/machines/{id}` | Editar |
| PATCH | `/api/machines/{id}/availability?available=` | Dañada / disponible |
| GET | `/api/machines/{id}/alternatives` | Máquina ocupada → alternativas |
| GET/POST | `/api/routines` | Días de rutina |
| GET/DELETE | `/api/routines/{day}` | Ver / borrar día |
| POST | `/api/routines/{day}/exercises` | Agregar ejercicio |
| DELETE | `/api/routines/{day}/exercises/{id}` | Quitar ejercicio |
| POST | `/api/sessions/start?dayNumber=` | Empezar rutina |
| GET | `/api/sessions/active` | Sesión en curso (204 si no hay) |
| GET | `/api/sessions/next-day` | Siguiente día sugerido |
| GET | `/api/sessions` | Últimas 30 sesiones |
| POST | `/api/sessions/{id}/finish?bodyWeightKg=&notes=` | Se acabó por hoy |
| POST | `/api/workout-logs` | Registrar serie |
| GET | `/api/workout-logs?date=` | Series del día |
| GET | `/api/workout-logs/last?machineId=` | Última serie en una máquina |
| GET | `/api/workout-logs/history?machineId=` | Historial de una máquina |
| DELETE | `/api/workout-logs/{id}` | Borrar serie |
| GET/POST | `/api/body-metrics` | Historial / registrar peso |
| GET | `/api/body-metrics/today` | Peso de hoy |
| DELETE | `/api/body-metrics/{id}` | Borrar registro |
