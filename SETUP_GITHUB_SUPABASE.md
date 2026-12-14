# 🚀 Guía de Despliegue: GitHub Pages + Supabase + Login con Discord (World of Wanos)

Esta web funciona **de dos formas**:
1. **Modo Local / Demo (sin configurar nada):** abre `index.html` mediante un servidor local (`python -m http.server 8080`) para probar todo al instante con los datos reales del censo de World of Wanos y el simulador de rangos Discord.
2. **Modo Online Real (GitHub Pages + Supabase + Discord):** toda la hermandad entra por tu enlace de GitHub, inicia sesión con su cuenta de Discord, el sistema lee sus **roles reales del servidor de Discord de World of Wanos** y habilita sus permisos automáticamente.

---

## Paso 1: Crear la App en Discord Developer Portal

1. Entra en [https://discord.com/developers/applications](https://discord.com/developers/applications) y pulsa **New Application** (ej. `World of Wanos Raids`).
2. Ve a **OAuth2** en el menú izquierdo:
   - Copia el **Client ID** y genera/copia el **Client Secret**.
   - En **Redirects**, añade la URL de callback que te dará Supabase en el Paso 2:
     `https://TU_PROYECTO.supabase.co/auth/v1/callback`
3. *(Opcional recomendado para sincronización permanente)*: en **Bot**, puedes usar el token de tu bot si ya tienes uno en el Discord de la hermandad, aunque también funciona solo con OAuth2 (`guilds.members.read`).
4. Activa el **Modo Desarrollador** en tu Discord (Ajustes de usuario -> Avanzado -> Modo desarrollador) para poder hacer clic derecho -> **Copiar ID** en:
   - El **ID del servidor (Guild ID)** de World of Wanos.
   - Los **IDs de los roles** de tu servidor (Guild Master, Coronel/SubGM, Oficial, Core Raider, Miembro).

---

## Paso 2: Crear el proyecto gratis en Supabase

1. Crea una cuenta gratuita en [https://supabase.com](https://supabase.com) y pulsa **New Project**.
2. Ve a **SQL Editor** -> **New query**, pega el contenido completo de [`supabase/schema.sql`](supabase/schema.sql) y pulsa **Run**.
3. Ve a **Authentication -> Providers -> Discord**:
   - Actívalo (**Enable Discord provider**).
   - Pega el **Client ID** y el **Client Secret** de Discord.
   - Copia la **Callback URL** que aparece ahí y asegúrate de que sea la misma que pusiste en Discord Developer Portal.
4. Ve a **Authentication -> URL Configuration**:
   - **Site URL:** `https://TU_USUARIO.github.io/TU_REPOSITORIO/`
   - **Redirect URLs:** añade `https://TU_USUARIO.github.io/TU_REPOSITORIO/**` y `http://localhost:8080/**` (para pruebas locales).
5. Ve a **Project Settings -> API** y copia:
   - **Project URL** (`SUPABASE_URL`)
   - **anon public key** (`SUPABASE_ANON_KEY`)

---

## Paso 3: Desplegar la Edge Function que lee los Roles de Discord

Para que nadie pueda falsificar su rango desde el navegador, la comprobación de roles se hace en el servidor seguro de Supabase:

1. Instala la CLI de Supabase o créala desde el panel **Edge Functions** de Supabase con el nombre `sync-discord-roles` pegando [`supabase/functions/sync-discord-roles/index.ts`](supabase/functions/sync-discord-roles/index.ts).
2. En **Edge Functions -> Secrets** (o con CLI `supabase secrets set`), configura:
   - `DISCORD_GUILD_ID` = el ID de tu servidor de Discord.
   - `ADMIN_DISCORD_IDS` = **tu ID numérico de usuario de Discord** (secreto privado del servidor de Supabase, invisible en la web y para el resto de usuarios). Así tú tendrás permisos completos de mantenimiento (`admin`) sin necesidad de tener el rol de Guild Master en Discord y conservando tu rango visual de Oficial.
   - *(Opcional)* `DISCORD_BOT_TOKEN` = token de tu bot si quieres que refresque roles incluso días después del login.

---

## Paso 4: Configurar `config.js` y subir a GitHub Pages

1. Abre [`config.js`](config.js) y rellena:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `DISCORD_GUILD_ID`
   - *(Opcional)* `DISCORD_WEBHOOK_URL` si quieres botón de anunciar raids en un canal de Discord.
2. Sube toda la carpeta `Web Raideos` a un repositorio de GitHub (público o privado con GitHub Pages).
3. En tu repositorio de GitHub ve a **Settings -> Pages**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)`
4. En 1 minuto tendrás tu web activa en `https://TU_USUARIO.github.io/TU_REPOSITORIO/`.

---

## Paso 5: Verificar los roles de Discord en la Web

1. Los 5 roles actuales de World of Wanos (`Admin`, `CORONEL`, `OFICIAL`, `Miembro`, `Invitado`) ya quedan precargados al ejecutar [`supabase/schema.sql`](supabase/schema.sql).
2. Entra a tu web, pulsa **Entrar con Discord**.
3. Como pusiste tu ID en `ADMIN_DISCORD_IDS`, conservarás tu etiqueta de Oficial de Discord pero tendrás acceso completo de administración.
4. En la pestaña **🛡️ Permisos Discord & Datos** podrás ajustar prioridades o añadir nuevos roles si creas alguno más en Discord (por ejemplo `Core Raider`).
