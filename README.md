# ⚔️ Web de Raideos — World of Wanos (WotLK 3.3.5a)

Portal web estático alojable en **GitHub Pages** con autenticación por **Discord** y sincronización automática de privilegios según los roles de tu servidor de Discord (mediante **Supabase + Edge Function**).

## ✨ Qué incluye
- **📅 Calendario de Raids:** ICC 25N/25H, ICC 10N/10H, Sagrario Rubí 25N/25H, TOC 25H y Ulduar 25 con cupos por rol, GS mínimo, reglas de botín y estado de inscripción.
- **⚔️ Sala de Raid:**
  - Inscripción en 1 clic eligiendo personaje, especialización (main o dual), estado (`Confirmado`, `Duda`, `Ausente`) y nota.
  - Vista por **Roles** (Tanques, Healers, Ranged, Melee, Banquillo, Ausentes) y **Grupos 5x5 (G1–G5)** con arrastrar y soltar para Raid Leaders.
  - **Matriz de Sinergias WotLK 3.3.5a** en vivo sobre el Core de la banda.
  - Exportación limpia a **Discord Markdown** y botón opcional de anuncio por **Webhook**.
- **🧙 Mis PJs y Censo de Hermandad:** precargado con el censo oficial de World of Wanos; permite reclamar tus fichas existentes o crear nuevos Main/Alters, filtrar por rol/hermandad y reclutar directo a raid.
- **🛡️ Privilegios por Rol de Discord:**
  - `admin` (Guild Master), `officer` (Oficial / RL), `raider`, `member`, `guest` — protegidos en base de datos mediante **Row Level Security (RLS)** en [`supabase/schema.sql`](supabase/schema.sql).

## 🚀 Prueba rápida en local (Modo Demo)
```powershell
python -m http.server 8080
```
Abre `http://localhost:8080` en tu navegador. Usa el selector **"Simular: ..."** en la esquina superior derecha para probar qué ve cada rango de Discord.

## 🌐 Publicar en GitHub Pages con Login real de Discord
Consulta la guía paso a paso en [`SETUP_GITHUB_SUPABASE.md`](SETUP_GITHUB_SUPABASE.md).
