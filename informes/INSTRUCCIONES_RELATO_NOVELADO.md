# Estándar "Relato Novelado" — World of Wanos (Web Raideos)

Este documento recoge las directivas vivas para redactar el **"Relato novelado"** de una raid: una crónica literaria extensa al estilo Tolkien, independiente del [Informe para Hermandad](file:///F:/IA/trabajos/wow/wanos/Web%20Raideos/informes/INSTRUCCIONES_INFORME_HERMANDAD.md).

---

## 1. Ubicación y Entrega en Carpeta Propia

* **Carpeta independiente:** nunca incrustar el relato dentro de `informe.html`. Crear su propia carpeta en `Web Raideos`:
  ```text
  informes/<fecha>_<raid>_relato/
  ├── relato.html
  └── img/
      ├── hero_*.webp
      └── relato_*.webp
  ```
* Diseñado para mostrarse en su **propio desplegable** dentro de **Web Raideos** (justo debajo del Informe de Hermandad) y también para compartirse directo por enlace en Discord.

---

## 2. Reglas de Inmersión y Tono Literario

1. **Estilo Tolkien + Humor de Taberna (Cero Cuarta Pared):**
   - Narración épica, solemne y aventurera cuando toca el drama, alternando con humor vivo y camaradería cuando surgen bromas reales entre los jugadores.
   - **Prohibido usar términos del mundo real o de interfaz:** nada de `PC`, `cable`, `ratón`, `lag`, `Discord`, `GS`, `DPS`, `HPS`, `ilvl`, `wipe`, `pull`, `buff`, `macro`, `master loot` ni `dados` / `/dados` (para el reparto aleatorio usar expresiones como **«el juego del azar»** o *«aspirantes»*, que mantienen la ambientación y siguen siendo compatibles si se menciona la cifra obtenida).
   - Todo incidente real (caídas de conexión, errores de clic, piezas de equipo viejas, discusiones o chistes) se **traduce e integra dentro de Azeroth**: vértigos helados, brumas etéreas, un lince travieso oculto entre túnicas, viejos guanteletes gastados o pullas de taberna medievalizadas conservando la gracia y la anécdota.
   - **El «DissCordo» (vínculo mental y de visión a distancia):** cuando intervengan voces, bromas o retransmisiones desde Discord (incluidos hermanos que acompañan sin estar dentro de la estancia, como el maestre **Morgo**), represéntalo como **el *DissCordo***: una cuerda mágica en la distancia, un antiguo hechizo de comunión que mantiene enlazadas las mentes de los hermanos en combate y les permite compartir tanto sus voces como visiones encantadas de cuanto contemplan.
   - **El autohechizo estético de Franfranco y sus campeonas:** `Esvelan` y `Velicer` figuran en el lore de la hermandad como compañeras y concubinas del pícaro cazador **Franfranco**. Si en una incursión intervienen parches visuales o modelos esculpidos al gusto del autor (cinturas ceñidas, bustos y caderas realzados, placas transformadas en corsés encadenados u ornamentos atrevidos), intégralo con picardía y humor elegante como un **autohechizo de ilusión estética** que el propio aventurero proyecta sobre sus ojos —y muestra ocasionalmente al resto a través del espejo del *DissCordo* para alegría, asombro y risotadas de la compañía—.
2. **Transmisión Orgánica de los Datos Reales:**
   - No incrustar tablas ni cifras frías de DPS/HPS; narrar las proezas dentro de la acción (quién abrió paso, qué hechizo o flecha dio el golpe de gracia, quién salvó a un compañero al borde del abismo, quién acumuló cada trofeo en el epílogo).
3. **Protagonismo Equilibrado de `Franfranco`:**
   - Participa como un aventurero más en igualdad de condiciones (con sus errores, muertes y aciertos), pudiendo recibir algún matiz discreto de temple o camaradería sin acaparar foco ni sonar a autohomenaje.

---

## 3. Exhaustividad y Fidelidad a WotLK / ICC

1. **Fuentes obligatorias (cruce cronológico completo):**
   - `WaniCoach/backups/combatlogs/WoWCombatLog_*.txt`: bosses y **todas las limpiezas entre alas** (patios, mini-jefes como *Precioso*, *Apestoso*, *Dientefrío*, *Sumos sacerdotes*), golpes mortales, salvadas, cadenas de mecánicas y causa exacta de cada baja segundo a segundo.
   - `Logs/WoWChatLog.txt`: diálogos reales, risas, roces, llegadas/despedidas, gestos y tiradas `/dados`.
   - `WaniCoach/data/fleet_snapshot.json` y `MizusRaidTracker.lua`: razas, armas, abalorios, hermandades y raids previas para *flashbacks* reales.
2. **Fidelidad estricta a las mecánicas y equipo real (texto e imágenes):**
   - Cuidar que ningún detalle contradiga cómo funciona el encuentro en WotLK 3.3.5a (ej.: en *El Rompecielos* se cruza volando con **mochilas propulsoras**, jamás por puentes de madera; respetar la geometría real de salas como la terraza circular de *Sindragosa*, los portales del *Sueño Esmeralda* en *Valithria* sin cadenas de hierro, los mocos gelatinosos verde/rojo pegados al suelo de *Putricidio*, la anatomía real flotante de *Lord Tuétano* y la plataforma del *Trono Helado*). Siempre que sea posible, pasar capturas reales del juego como referencia visual al generador.
   - En la **narración literaria y fichas de reparto** (no solo en las imágenes), comprobar en `WaniCoach/data/fleet_snapshot.json` el equipo exacto de cada protagonista (por ejemplo, si el cazador lleva rifle/arma de fuego como *Lanzaestacas* en lugar de arco, si la paladina blande *Filo de las Sombras* y luce coleta platinada sin yelmo, o si un guerrero combate a dos manos o con placas de *Cólera*) para no inventar armas ni atuendos genéricos que contradigan la banda.
3. **Horarios inmersivos («hora de Azeroth») + adaptación local automática:**
   - Evitar referencias ligadas al reloj español (*«al alba»*, *«de madrugada»*, *«las cuatro de la mañana»*) y **nunca escribir siglas técnicas como `SV` o `UTC` en la prosa literaria**.
   - Escribir todas las horas y rangos de capítulos en hora real del servidor (`datetime="YYYY-MM-DDTHH:MM:00Z"`), marcadas con `data-tz-lore="1"` y texto fallback `HH:MM (hora de Azeroth)` (con `data-end="..."` y `data-tz-show="both"` en encabezados de capítulo, más `<span class="wr-tz-pill" data-tz-badge="lore">🕰️ Crónica según la hora de Azeroth</span>` en portada). Así, leído suelto mantiene la inmersión (*hora de Azeroth*) y en `Web Raideos` se adapta automáticamente a la hora local de cada lector sin romper la atmósfera.

---

## 4. Maquetación y Compatibilidad Técnica

* Usar prefijo CSS `.wr-novel-` (sin `@media` anidados, sin `@import`, sin `<script>`, `<iframe>`, `<form>`, `<button>` ni `on*`, y sin `base64`).
* El contenedor principal (`.wr-novel-book`) debe usar `width: 100%; max-width: 100%;` (sin limitar el ancho exterior a `1000px`, igual que `.wr-report` en `informe.html`), para llenar de lado a lado el desplegable de **Web Raideos**, y **no** incluir botones ni enlaces tipo `← Ir al Informe Técnico`. Además, `font-family: 'Milonga'`, `line-height: 1.84` y `-webkit-font-smoothing: antialiased` deben aplicarse sobre **`.wr-novel-book`** y **nunca sobre `body`**, manteniendo aislado el scoping CSS entre el informe técnico y el relato (`#raid-coach-report-details` vs `#raid-lore-report-details`).
* Tipografía literaria oficial: **`Milonga`** en prosa (`18.5px`, `line-height: 1.84`, hasta `~96ch`) y en títulos (con regrueso uniforme `font-weight: 400; -webkit-text-stroke: 0.7px #ffd100;` en `h1` y `0.55px` en `h2`, `paint-order: stroke fill`), **`Inter`** para controles/índices/pies, y **capitulares iluminadas `78×78 px`** con **`MediciText`** (`44 px`, alojada en `assets/fonts/MediciText.woff2`, sin espacio tras la inicial para lectura TTS limpia) dentro de marco floral SVG tematizado (carmesí `#8b1e1e→#220404` para fuego/Roca Negra o azul real `#193b7a→#060f26` para Corona de Hielo). Incluir índice navegable (`id="indice-cronica"` con enlaces `#cap-*`) y enlace `<div class="wr-novel-chap-foot"><a href="#indice-cronica">↑ Volver al índice</a></div>` al final de cada capítulo.
* Ilustraciones temáticas en `.webp` (`1200px` máx.) guardadas en `./img/` sin texto ni marcas de agua. **Antes de generar cada imagen**, extraer obligatoriamente la **Ficha Visual** desde `WaniCoach/data/fleet_snapshot.json` para describir en el prompt las razas, sexos, armaduras, peinado (sin yelmo cuando aplique) y **armas reales exactas** de cada protagonista (hachas como *Filo de las Sombras*, armas de fuego como *Lanzaestacas*, mazas como *Trauma*, etc.), e indicar qué captura real del juego adjuntar cuando la sala/jefe lo requiera, evitando reajustes posteriores. Si Fran prefiere generar las imágenes externamente en Gemini Web para ahorrar tokens, entregar todos los prompts blindados (y si aparece estandarte de la hermandad, darle tamaño suficiente en escena y adjuntar `world_of_wanos_escudo.png`; si el primer pase acierta la escena pero falla el emblema del estandarte, hacer **1 pase de edición quirúrgica solo sobre el estandarte** con `(1) imagen v1 + (2) escudo` sin regenerar desde cero), recoger los originales de `WaniCoach/backups/art_originals/<fecha>_<raid>/` y convertirlos a `.webp` en lote. Además, **archivar siempre los originales de alta resolución** (`.jpg`/`.png` sin comprimir) en `WaniCoach/backups/art_originals/<fecha>_<raid>/`. Las **ilustraciones interiores** (`.wr-novel-fig`) deben encajar con el ancho del bloque de texto (`max-width: 96ch`) y mostrarse **enteras (`height: auto`, sin `max-height` ni `object-fit: cover`)**; solo la portada (`.wr-novel-cover img`) lleva recorte panorámico.
* **Pre-digest cronológico y cierre `"Listo para Web Raideos"`:** Para grandes raids (`CombatLog` + `ChatLog` + `transcripcion_cronologica.md` de Craig), filtrar primero en Python el ruido para revisar en una sola lectura los pulls de trash, salvadas, muertes y diálogos clave; y al entregar `relato.html`, cerrar siempre con el bloque `"Listo para Web Raideos"` (rutas exactas, `@file:informes/<fecha>_<raid>_relato/relato.html`, estado de `git` y mensaje listo para el agente de Web Raideos / Discord).
* **Audiorelato opcional (`.wr-novel-audio-card`):** los MP3 pesados (~20+ MB) se alojan en **GitHub Releases** (por ejemplo tag `media-audio-v1`) para no engordar Git ni Supabase, enlazados mediante `<audio controls preload="metadata"><source src="..." type="audio/mpeg" /></audio>`, saltos `<a href="#reproductor-cronica" data-audio-seek="SEGUNDOS">MM:SS · Capítulo</a>` (que `app.js` interpreta nativamente) y pie `.wr-novel-spotify-row` con créditos musicales (`.wr-novel-audio-credits`) más botón opcional de episodio en Spotify (`.wr-novel-spotify-btn`).
* **Integración en ficha de raid (`lore_report`):** `@file:informes/<fecha>_<raid>_relato/relato.html`.
