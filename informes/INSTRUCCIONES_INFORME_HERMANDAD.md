# Estándar "Informe para Hermandad" — World of Wanos (Web Raideos)

Este documento define el formato vivo **"informe para hermandad"**, pensado para publicarse en **Web Raideos** (`informes/<fecha>_<raid>/informe.html`) para lectura abierta de toda la hermandad. Completa las reglas técnicas de [INSTRUCCIONES_PARA_COACH.md](file:///F:/IA/trabajos/wow/wanos/Web%20Raideos/informes/INSTRUCCIONES_PARA_COACH.md).

---

## 1. Qué incluir y qué omitir (Privacidad y Enfoque Colectivo)

1. **Omitir siempre el coaching personal de Franfranco:**
   - NO incluir la sección *"Desempeño de Franfranco"* ni autocríticas privadas de cooldowns, pociones, parries o hit personal.
   - En las tablas generales de DPS o chips de asistencia final de la raid, Franfranco aparece únicamente como un jugador más del roster, sin foco especial.
2. **Enfoque colectivo y constructivo:**
   - Crónica general de la raid (ritmo, tramo limpio, muros reales y por qué ocurrieron los wipes).
   - Reconocimiento a los jugadores clave de la noche (Top DPS, Top Healers, núcleo de **World of Wanos** y refuerzos que cubrieron huecos vacíos).
   - Focos específicos solicitados por Fran para la hermandad (p. ej., comparativa de una clase como Warriors Furia, alertas constructivas de equipo/cap de Defensa sin señalar de forma destructiva).
   - Resumen de botín destacado y **tabla visible de botín por boss con destinatarios reales** (cruzando `MizusRaidTracker`/`RaidTracker` con las tiradas `/dados` de `WoWChatLog.txt` cuando el Maestro Despojador recoge primero los ítems).
   - Objetivos accionables para la siguiente semana.

---

## 2. Reglas de Diseño ("Que respire, nada apelotonado")

1. **Espaciado generoso:**
   - Separación amplia entre secciones (`gap: 32px–36px`) y relleno cómodo en bloques (`padding: 26px–30px` en `.wr-section`, `18px–22px` en tarjetas).
   - Párrafos cortos (2–3 líneas máx.) y listas concisas; nunca muros densos de texto continuo.
2. **Qué va visible vs. en desplegables (`<details>`):**
   - Lo visual, conclusiones, focos clave y **la tabla de botín por jefe con sus ganadores/destinatarios** van **visibles directamente** (sin ocultar el loot en `<details>`).
   - Cronologías extensas de todos los pulls o rankings completos de 20+ jugadores van dentro de `<details class="wr-details">` para no saturar el scroll inicial.
3. **Paleta y tipografía oficial World of Wanos (Corona de Hielo):**
   - Fondos `#07090f` / `#0a101d` / `#0f1626`, borde `#23314d`, acentos Dorado `#ffd100`, Hielo `#38bdf8`, Verde `#10b981`, Ámbar `#f59e0b`, Rojo `#f43f5e`.
   - Tipografías: `'Cinzel'` para títulos hero/secciones y `'Inter'` para texto y métricas.
   - Colores oficiales de clase WotLK 3.3.5a (`.c-dk`, `.c-druid`, `.c-hunter`, `.c-mage`, `.c-paladin`, `.c-priest`, `.c-rogue`, `.c-shaman`, `.c-warlock`, `.c-warrior`).

---

## 3. Ilustraciones y Gráficas

1. **Regla de cantidad y flujo de imágenes (`1` portada + `1` opcional):**
   - Generar **1 portada** obligatoria y **como máximo 1 lámina adicional únicamente si hubo un evento o hito visual muy significativo**; si no hay nada especialmente relevante, ahorrar la segunda imagen.
   - **Antes de generar cada imagen (consulta obligatoria al Atlas Visual y Ficha de Equipo):**
     - Consultar primero **`Estudio_Relatos/atlas_pjs/registry.json`** (y sus capturas reales en `Estudio_Relatos/atlas_pjs/refs/` y `refs/salas/`) junto con **`WaniCoach/data/fleet_snapshot.json`** (y el `UnitSex` real en `WaniCoach/backups/mrt/*.lua` si un PJ aún no tiene ficha verificada en el Atlas).
     - Describir con precisión en el prompt la **raza, sexo real, peinado/yelmo, aspecto, esbirros/mascotas, conjunto de armadura y armas reales exactas** equipadas por cada protagonista (p. ej. hacha *Filo de las Sombras*, rifle *Lanzaestacas*, mandoble/maza, placas *Cólera*, etc.), evitando erratas de sexo o equipo genérico.
   - **Flujo estándar en Gemini Web (*Nano Banana*, ahorro de tokens y sin pase extra de óleo):**
     - Para las portadas y láminas de `informe.html`, usar **Gemini Web (*Nano Banana*)** como vía habitual (reservando el pase adicional de pintura al óleo en *PicLumen GPT-Image-2.6 Sunburst* únicamente para los relatos novelados).
     - Entregar a Fran los prompts ya blindados indicando exactamente qué archivos adjuntar: capturas reales de PJ desde `Estudio_Relatos/atlas_pjs/refs/`, captura limpia de sala/jefe desde `Estudio_Relatos/atlas_pjs/refs/salas/` y `world_of_wanos_escudo.png` si lleva estandarte/escudo de hermandad.
     - Recoger los originales descargados (en `Estudio_Relatos/arte_originales/<fecha>_<raid>/`) y optimizarlos a `.webp`. Si el estandarte sale en primer plano con buen tamaño, el emblema saldrá nítido; y si en el primer pase la escena/personajes quedan geniales pero el escudo sobre el estandarte queda pequeño o genérico, **no regenerar desde cero**: dar un prompt de **edición quirúrgica solo del estandarte** adjuntando `(1) la imagen generada + (2) world_of_wanos_escudo.png` para mantener intacto el 100% de la escena y sustituir únicamente el emblema sobre la tela.
   - Estilo fantasía Warcraft WotLK semi-realista coherente con `world_of_wanos_escudo.png` / `assets/banner_hermandad.jpg` (acero oscuro de Corona de Hielo, magia azul hielo `#38bdf8`, oro bruñido `#ffd100`, **cero texto ni marcas de agua dentro de la imagen**).
   - Guardar optimizadas en `.webp` (`ancho máx. 1200px`, `<200 KB` idealmente) dentro de `informes/<fecha>_<raid>/img/` y enlazar con ruta relativa `img/...` (nunca `base64`), archivando siempre los originales de alta resolución (`.jpg`/`.png` sin comprimir).
   - Las **ilustraciones interiores** (`.wr-figure img`) se muestran **enteras (`height: auto`, sin `max-height` ni `object-fit: cover`)** y alineadas al bloque de contenido para no recortar detalles; solo la portada (`.wr-hero-media img`) usa recorte panorámico.
2. **Gráficas de datos comprensibles:**
   - Priorizar gráficas visuales claras que expliquen la historia de la raid (ej.: evolución de asistencia Wanos vs refuerzos + wipes por jefe, barras Top DPS por clase, comparativa GS vs DPS real en focos de clase).
   - Usar `<svg>` vectorial inline limpio (o `.webp`/`.png` ligeros en `img/`) **sin** `<script>` ni eventos `on*`.

---

## 4. Compatibilidad estricta con el Sanitizer de Web Raideos

* **Prefijo `.wr-` obligatorio** en todas las clases dentro de `<style>` (y `.wr-novel-` para la sección literaria).
* **Prohibido:** `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>`, `<button>`, atributos `on*`, `@import`.
* **Evitar `@media` anidados dentro de `<style>`:** `scopeCoachCss` en `js/app.js` encapsula cada selector bajo `.coach-report-body`; usar Grid fluido (`repeat(auto-fit, minmax(..., 1fr))`) y `clamp()` para responsive nativo sin romper llaves.
* **Horarios en Hora Server (`UTC`) con traducción local automática:**
  - Los logs locales del PC de Franfranco están en hora de España (`CET`/`CEST`), así que **toda hora escrita en el HTML debe ir convertida a Hora Server (`UTC`)** (nunca texto suelto como `"las 4 de la mañana"` o `"madrugada"`).
  - Envolver cada hora/rango en `<time datetime="YYYY-MM-DDTHH:MM:00Z">HH:MM SV</time>` (para rangos usar `data-end="..."`, añadir `data-tz-show="both"` en cabeceras/títulos, `data-utc`/`data-utc-end`/`data-tpl` en `<text>` de SVG, y `<span class="wr-tz-pill" data-tz-badge="1">🕒 Horario en Hora Server (UTC)</span>` en el hero); `hydrateCoachReportTimes()` en `js/app.js` lo convierte al vuelo a la franja horaria de Windows o selector de cada jugador.
* **Integración en ficha de raid (`coach_report`):** `@file:informes/<fecha>_<raid>/informe.html`.
* **Nota:** Para la narración novelesca extensa en carpeta aparte, seguir [INSTRUCCIONES_RELATO_NOVELADO.md](file:///F:/IA/trabajos/wow/wanos/Web%20Raideos/informes/INSTRUCCIONES_RELATO_NOVELADO.md).
