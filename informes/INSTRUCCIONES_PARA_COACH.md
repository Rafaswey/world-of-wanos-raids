# Guía para Generar Informes Post-Raid Compatibles con Web Raideos (World of Wanos)

Este documento describe exactamente cómo debe generar el proyecto de **Coach** cada informe post-raid para integrarlo en **Web Raideos** (GitHub Pages) sin saturar la base de datos ni el tráfico de Supabase.

---

## 1. Estructura de entrega (sin base64 pesado)

Por cada raid terminada, genera una carpeta ligera con este formato:

```text
informe_<fecha>_<raid>/
├── informe.html
└── img/                   (opcional, solo si hay gráficas o capturas)
    ├── grafica_dps.webp   (o .png optimizado)
    └── grafica_muertes.png
```

### Reglas obligatorias para imágenes y gráficas
1. **NO incrustar imágenes PNG/JPG en `base64`** (`data:image/png;base64,...`) dentro del HTML.
2. Guardar las imágenes aparte dentro de `img/` (preferiblemente `.webp` o `.png` ligeros, ancho máx. ~`1200px`) y enlazarlas con **ruta relativa**:
   ```html
   <img src="img/grafica_dps.webp" alt="Comparativa de DPS" />
   ```
   *(Web Raideos reescribe automáticamente esas rutas relativas al desplegar el informe en GitHub Pages).*
3. Si generas gráficas vectoriales ligeras en **`<svg>` inline**, sí pueden ir dentro del HTML (ocupan pocos KB y escalan perfecto), siempre **sin** atributos `on*` ni `<script>`.

---

## 2. Reglas técnicas del HTML (para integración nativa sin `<iframe>`)

Web Raideos sanitiza e inyecta el HTML **directamente dentro del DOM** (en `.coach-report-body`), heredando la estética de **Corona de Hielo**:

- **NO incluir:** `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<input>`, `<button>`, ni atributos JS (`onclick`, `onload`, etc.), ni `@import` en CSS.
- **SÍ permitido y recomendado:**
  - Etiquetas estructurales: `<div>`, `<section>`, `<article>`, `<h2>`, `<h3>`, `<h4>`, `<p>`, `<ul>`, `<ol>`, `<li>`, `<table>`/`<thead>`/`<tbody>`/`<tr>`/`<th>`/`<td>`, `<details>`/`<summary>`, `<figure>`/`<img>`/`<figcaption>`, `<strong>`, `<em>`, `<code>`, `<hr>`, `<svg>`.
  - **`<style>` encapsulado:** usa siempre clases prefijadas con **`.wr-`** (como en `PLANTILLA_INFORME_COACH.html`), nunca resets agresivos globales si no hace falta (Web Raideos encapsula automáticamente el `<style>` bajo `.coach-report-body`).
  - **Ancho completo y responsive:** usa `width: 100%; max-width: 100%;` en `.wr-report` (no limites a `1000px` porque el contenedor de Web Raideos mide hasta `~1540px` en monitores grandes), usa CSS Grid con `repeat(auto-fit, minmax(..., 1fr))` y envuelve las tablas anchas en `.wr-table-wrap { overflow-x: auto; }` para que se vea bien en móvil y en PC.

---

## 3. Paleta y Tipografía Oficial de World of Wanos

Usa exactamente `PLANTILLA_INFORME_COACH.html` como base:
- **Fuentes:** `'Cinzel'` (títulos principales), `'Inter'` (cuerpo y tablas).
- **Fondos:** `#07090f` (base), `#0e1422` (tarjetas), `#0a0f1a` (cajas internas).
- **Bordes:** `#23304a` (normal), `#ffd100` (dorado), `#38bdf8` (hielo).
- **Acentos:** Dorado `#ffd100`, Hielo `#38bdf8`, Verde `#10b981`, Ámbar `#f59e0b`, Rojo `#f43f5e`.
- **Colores oficiales de clases WotLK 3.3.5a:**
  - DK: `#c41f3b` | Druida: `#ff7d0a` | Cazador: `#abd473` | Mago: `#69ccf0`
  - Paladín: `#f58cba` | Sacerdote: `#ffffff` | Pícaro: `#fff569` | Chamán: `#0070de`
  - Brujo: `#9482c9` | Guerrero: `#c79c6e`

---

## 4. Cómo se publica después en Web Raideos

1. El proyecto de Coach entrega `informe.html` + su subcarpeta `img/` (si tiene imágenes).
2. En el proyecto **Web Raideos**, se coloca en `informes/<fecha>_<raid>/` y se sube a GitHub Pages.
3. En la ficha de esa raid en Web Raideos (en `coach_report`), solo se guarda el puntero ligero:
   ```text
   @file:informes/<fecha>_<raid>/informe.html
   ```
   *(Solo ~45 bytes en Supabase; los HTML e imágenes se descargan desde GitHub Pages únicamente cuando alguien abre el desplegable del informe).*
