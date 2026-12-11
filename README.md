# 🦍 Gymnacio

App para llevar tu rutina en el gimnasio desde el celular.

| Funcionalidad | Dónde |
|---|---|
| Empezar rutina | Pestaña **Entrenar** → elegir día → *Empezar Día N* (sugiere el siguiente día de la rotación) |
| Máquina ocupada | Durante la rutina → *🚫 Máquina ocupada*: hacerla más tarde o cambiar a otra máquina del mismo músculo |
| Se acabó por hoy | Durante la rutina → *🏁 Se acabó por hoy* (guarda duración, peso corporal y notas; muestra resumen) |
| Registrar máquina | Pestaña **Máquinas** → *➕ Registrar máquina* (también editar, marcar dañada y tomarle foto) |
| Peso de cada ejercicio por día | Pestaña **Rutinas** → tocar el ejercicio → *Peso para este día (kg)*; o desde Entrenar con *💾 Guardar como peso del día* |
| Ejercicio actual | Pestaña **Entrenar**: foto, peso de hoy y peso de la sesión anterior |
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

## Subir a internet (para usarla en el gym)

Se sube **una sola app** a [Render](https://render.com): el `Dockerfile` compila el frontend y lo mete dentro del backend. La base de datos sigue en Supabase. No necesitas Docker en tu PC; Render construye la imagen.

1. Sube el código a GitHub (rama `main` o la que quieras desplegar).
2. Crea una cuenta en https://render.com (puedes entrar con GitHub).
3. **New → Blueprint** → elige el repositorio `Gymnacio`. Render lee `render.yaml`.
4. Llena las variables que te pide:

   | Variable | Valor |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://aws-1-us-east-2.pooler.supabase.com:5432/postgres` |
   | `DB_USERNAME` | tu usuario de Supabase (el mismo de `secrets.properties`) |
   | `DB_PASSWORD` | tu contraseña de Supabase |
   | `APP_ACCESS_KEY` | una clave que inventes; la app te la pedirá una vez en cada celular |

5. **Apply**. El primer build tarda unos 5–10 minutos. Al terminar tendrás una dirección tipo `https://gymnacio.onrender.com`.
6. En el celular abre esa dirección, escribe tu clave y usa **Agregar a pantalla de inicio**.

Cada vez que subas cambios a GitHub, Render vuelve a desplegar solo.

**Plan gratis de Render:** si nadie usa la app por 15 minutos, se "duerme" y la primera vez que la abras tarda ~1 minuto en despertar. Ábrela al salir para el gym y estará lista al llegar. Si te molesta, el plan pagado más barato no se duerme.

## API

Si `APP_ACCESS_KEY` está configurada, todas las rutas `/api/**` exigen la cabecera `X-Access-Key`.

| Método | Ruta | Uso |
|---|---|---|
| GET/POST | `/api/machines` | Listar (`?onlyAvailable=true`) / registrar |
| PUT | `/api/machines/{id}` | Editar |
| PATCH | `/api/machines/{id}/availability?available=` | Dañada / disponible |
| GET | `/api/machines/{id}/alternatives` | Máquina ocupada → alternativas |
| GET/PUT/DELETE | `/api/machines/{id}/photo` | Foto de la máquina (PUT con bytes JPG/PNG/WEBP) |
| GET/POST | `/api/routines` | Días de rutina |
| GET/DELETE | `/api/routines/{day}` | Ver / borrar día |
| POST | `/api/routines/{day}/exercises` | Agregar ejercicio (con `targetWeightKg`) |
| PUT | `/api/routines/{day}/exercises/{id}` | Editar series, reps o peso |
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
| GET | `/api/workout-logs/previous?machineId=` | Series de la sesión anterior (antes de hoy) |
| DELETE | `/api/workout-logs/{id}` | Borrar serie |
| GET/POST | `/api/body-metrics` | Historial / registrar peso |
| GET | `/api/body-metrics/today` | Peso de hoy |
| DELETE | `/api/body-metrics/{id}` | Borrar registro |
