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
2. **Fidelidad estricta a las mecánicas del juego (texto e imágenes):**
   - Cuidar que ningún detalle contradiga cómo funciona el encuentro en WotLK 3.3.5a (ej.: en *El Rompecielos* se cruza volando con **mochilas propulsoras**, jamás por puentes de madera; respetar la geometría real de salas como la terraza circular de *Sindragosa*, los portales del *Sueño Esmeralda* en *Valithria* sin cadenas de hierro, los mocos gelatinosos verde/rojo pegados al suelo de *Putricidio*, la anatomía real flotante de *Lord Tuétano* y la plataforma del *Trono Helado*). Siempre que sea posible, pasar capturas reales del juego como referencia visual al generador.
3. **Horarios inmersivos («hora de Azeroth») + adaptación local automática:**
   - Evitar referencias ligadas al reloj español (*«al alba»*, *«de madrugada»*, *«las cuatro de la mañana»*) y **nunca escribir siglas técnicas como `SV` o `UTC` en la prosa literaria**.
   - Escribir todas las horas y rangos de capítulos en hora real del servidor (`datetime="YYYY-MM-DDTHH:MM:00Z"`), marcadas con `data-tz-lore="1"` y texto fallback `HH:MM (hora de Azeroth)` (con `data-end="..."` y `data-tz-show="both"` en encabezados de capítulo, más `<span class="wr-tz-pill" data-tz-badge="lore">🕰️ Crónica según la hora de Azeroth</span>` en portada). Así, leído suelto mantiene la inmersión (*hora de Azeroth*) y en `Web Raideos` se adapta automáticamente a la hora local de cada lector sin romper la atmósfera.

---

## 4. Maquetación y Compatibilidad Técnica

* Usar prefijo CSS `.wr-novel-` (sin `@media` anidados, sin `@import`, sin `<script>`, `<iframe>`, `<form>`, `<button>` ni `on*`, y sin `base64`).
* El contenedor principal (`.wr-novel-book`) debe usar `width: 100%; max-width: 100%;` (sin limitar el ancho exterior a `1000px`, igual que `.wr-report` en `informe.html`), para llenar de lado a lado el desplegable de **Web Raideos**, y **no** incluir botones ni enlaces tipo `← Ir al Informe Técnico`.
* Tipografía cómoda de lectura (`'Cinzel'` en títulos y capitulares, `'Crimson Pro'` / `'Georgia'` en prosa hasta `~96ch`, con índice navegable (`id="indice-cronica"` con enlaces `#cap-*`) y un enlace discreto `<div class="wr-novel-chap-foot"><a href="#indice-cronica">↑ Volver al índice</a></div>` al final de cada capítulo para facilitar la lectura).
* Ilustraciones temáticas en `.webp` (`1200px` máx.) guardadas en `./img/` sin texto ni marcas de agua. Las **ilustraciones interiores** (`.wr-novel-fig`) deben encajar con el ancho del bloque de texto (`max-width: 96ch`) y mostrarse **enteras (`height: auto`, sin `max-height` ni `object-fit: cover`)**; solo la portada (`.wr-novel-cover img`) lleva recorte panorámico.
* **Audiorelato opcional (`.wr-novel-audio-card`):** los MP3 pesados (~20+ MB) se alojan en **GitHub Releases** (por ejemplo tag `media-audio-v1`) para no engordar Git ni Supabase, enlazados mediante `<audio controls preload="metadata"><source src="..." type="audio/mpeg" /></audio>` y saltos `<a href="#reproductor-cronica" data-audio-seek="SEGUNDOS">MM:SS · Capítulo</a>` (que `app.js` interpreta nativamente).
* **Integración en ficha de raid (`lore_report`):** `@file:informes/<fecha>_<raid>_relato/relato.html`.
