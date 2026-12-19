// ============================================================================
// DATOS CANÓNICOS WOTLK 3.3.5a & SEMILLA OFICIAL DE WORLD OF WANOS
// ============================================================================

const WOW_CLASSES = {
  paladin: {
    name: "Paladín",
    color: "#F58CBA",
    specs: ["Pala Sagrado", "Pala Protección", "Pala Reprensión"]
  },
  deathknight: {
    name: "Caballero de la Muerte",
    color: "#C41F3B",
    specs: ["DK Sangre (Tank)", "DK Escarcha", "DK Profano"]
  },
  warrior: {
    name: "Guerrero",
    color: "#C79C6E",
    specs: ["Guerrero Protección", "Guerrero Furia", "Guerrero Armas"]
  },
  shaman: {
    name: "Chamán",
    color: "#0070DE",
    specs: ["Chamán Resto", "Chamán Ele", "Chamán Mejora"]
  },
  druid: {
    name: "Druida",
    color: "#FF7D0A",
    specs: ["Dudu Árbol", "Dudu Oso (Tank)", "Dudu Feral", "Dudu Pollo"]
  },
  priest: {
    name: "Sacerdote",
    color: "#FFFFFF",
    specs: ["Sacer Disci", "Sacer Sagrado", "Sacer Sombras"]
  },
  warlock: {
    name: "Brujo",
    color: "#9482C9",
    specs: ["Brujo Demo", "Brujo Afli", "Brujo Destro", "Brujo Afli/Destro"]
  },
  mage: {
    name: "Mago",
    color: "#69CCF0",
    specs: ["Mago Arcano", "Mago Fuego", "Mago Escarcha", "Mago Arcano/Fuego"]
  },
  hunter: {
    name: "Cazador",
    color: "#ABD473",
    specs: ["Cazador Puntería", "Cazador Supervivencia", "Cazador Bestias"]
  },
  rogue: {
    name: "Pícaro",
    color: "#FFF569",
    specs: ["Pícaro Combate", "Pícaro Asesinato", "Pícaro Sutileza"]
  },
  none: {
    name: "Por definir",
    color: "#94a3b8",
    specs: ["Por definir", "Flex / Heal", "Flex / DPS", "Flex / Tank"]
  }
};

const SPEC_ROLES = {
  "Pala Protección": "tank",
  "Guerrero Protección": "tank",
  "DK Sangre (Tank)": "tank",
  "Dudu Oso (Tank)": "tank",
  "Flex / Tank": "tank",

  "Pala Sagrado": "healer",
  "Sacer Disci": "healer",
  "Sacer Sagrado": "healer",
  "Dudu Árbol": "healer",
  "Chamán Resto": "healer",
  "Flex / Heal": "healer",

  "Cazador Puntería": "ranged",
  "Cazador Supervivencia": "ranged",
  "Cazador Bestias": "ranged",
  "Mago Arcano": "ranged",
  "Mago Fuego": "ranged",
  "Mago Escarcha": "ranged",
  "Mago Arcano/Fuego": "ranged",
  "Brujo Demo": "ranged",
  "Brujo Afli": "ranged",
  "Brujo Destro": "ranged",
  "Brujo Afli/Destro": "ranged",
  "Sacer Sombras": "ranged",
  "Dudu Pollo": "ranged",
  "Chamán Ele": "ranged",
  "Flex / DPS": "ranged",

  "Guerrero Furia": "melee",
  "Guerrero Armas": "melee",
  "DK Escarcha": "melee",
  "DK Profano": "melee",
  "Pícaro Combate": "melee",
  "Pícaro Asesinato": "melee",
  "Pícaro Sutileza": "melee",
  "Pala Reprensión": "melee",
  "Chamán Mejora": "melee",
  "Dudu Feral": "melee"
};

const ROLE_META = {
  tank: { label: "Tanques", short: "Tank", icon: "🛡️" },
  healer: { label: "Sanadores / Healers", short: "Heal", icon: "💚" },
  ranged: { label: "DPS Distancia / Ranged", short: "Ranged", icon: "🏹" },
  melee: { label: "DPS Cuerpo a Cuerpo / Melee", short: "Melee", icon: "🗡️" }
};

// Plantillas completas de todas las bandas de WotLK 3.3.5a
const INSTANCE_TEMPLATES = {
  icc25n: {
    label: "ICC 25 Normal",
    short: "ICC 25N",
    heroic: false,
    size: 25,
    minGs: 5400,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS (mín. 8k DPS) · 1 Marca/ID (1x T10 gem/enc) · Sin límite ítems · Saros/BOEs/Sangres Hermandad"
  },
  icc25h: {
    label: "ICC 25 Heroico",
    short: "ICC 25H",
    heroic: true,
    size: 25,
    minGs: 5800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS por rendimiento (mín. 8k+ DPS) · 1 Marca H/ID (T10 gem/enc) · Sin límite ítems · Saros/BOEs Hermandad"
  },
  icc10h: {
    label: "ICC 10 Heroico",
    short: "ICC 10H",
    heroic: true,
    size: 10,
    minGs: 5600,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Discord obligatorio · Sin límite ítems · Verdes/Azules prohibido Need"
  },
  icc10n: {
    label: "ICC 10 Normal",
    short: "ICC 10N",
    heroic: false,
    size: 10,
    minGs: 5100,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Ideal alters / equipamiento · Sin límite ítems · Verdes/Azules prohibido Need"
  },
  rs25n: {
    label: "Sagrario Rubí 25N (Halion)",
    short: "SR 25N",
    heroic: false,
    size: 25,
    minGs: 5500,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS por rendimiento (Escamas Top DPS/Heal) · Discord obligatorio · Sin límite ítems · BOEs Hermandad"
  },
  rs25h: {
    label: "Sagrario Rubí 25H (Halion)",
    short: "SR 25H",
    heroic: true,
    size: 25,
    minGs: 6000,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS Core 25H (Escamas Top DPS/Heal) · Discord obligatorio · Sin límite ítems · BOEs Hermandad"
  },
  rs10h: {
    label: "Sagrario Rubí 10H (Halion)",
    short: "SR 10H",
    heroic: true,
    size: 10,
    minGs: 5700,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS por rendimiento · Discord obligatorio · Sin límite ítems"
  },
  rs10n: {
    label: "Sagrario Rubí 10N (Halion)",
    short: "SR 10N",
    heroic: false,
    size: 10,
    minGs: 5200,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Semanal · Discord obligatorio · Sin límite ítems"
  },
  toc25h: {
    label: "Prueba del Gran Cruzado 25H (TOGC)",
    short: "TOC 25H",
    heroic: true,
    size: 25,
    minGs: 5400,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS por rendimiento · Capa 50 intentos Core · Orbes/BOEs Hermandad"
  },
  toc25n: {
    label: "Prueba del Cruzado 25N (TOC)",
    short: "TOC 25N",
    heroic: false,
    size: 25,
    minGs: 4800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS · Trofeos de la Cruzada · Sin límite ítems · Orbes/BOEs Hermandad"
  },
  toc10h: {
    label: "Prueba del Gran Cruzado 10H",
    short: "TOC 10H",
    heroic: true,
    size: 10,
    minGs: 5200,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Logro 50 intentos · Sin límite ítems"
  },
  toc10n: {
    label: "Prueba del Cruzado 10N",
    short: "TOC 10N",
    heroic: false,
    size: 10,
    minGs: 4500,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Equipar alters · Sin límite ítems"
  },
  ulduar25: {
    label: "Ulduar 25 (Logros / Val'anyr / Yogg+0)",
    short: "Ulduar 25",
    heroic: false,
    size: 25,
    minGs: 4900,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "Fragmentos Val'anyr Hermandad · Resto MS > OS · Sin límite ítems"
  },
  ulduar10: {
    label: "Ulduar 10 (Algalon / Logros)",
    short: "Ulduar 10",
    heroic: false,
    size: 10,
    minGs: 4700,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Montura Protodraco / Logros · Sin límite ítems"
  },
  voa25: {
    label: "Cámara de Archavon 25 (Toravon)",
    short: "VOA 25",
    heroic: false,
    size: 25,
    minGs: 4800,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "Por clase y especialización (PvE > PvP) · Discord obligatorio"
  },
  voa10: {
    label: "Cámara de Archavon 10",
    short: "VOA 10",
    heroic: false,
    size: 10,
    minGs: 4600,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "Por clase y especialización · MS > OS"
  },
  onyxia25: {
    label: "Guarida de Onyxia 25",
    short: "Onyxia 25",
    heroic: false,
    size: 25,
    minGs: 4600,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Montura y bolsas por dados · Sin límite ítems"
  },
  onyxia10: {
    label: "Guarida de Onyxia 10",
    short: "Onyxia 10",
    heroic: false,
    size: 10,
    minGs: 4400,
    slots: { tank: 1, healer: 2, ranged: 4, melee: 3 },
    defaultLoot: "MS > OS · Montura por dados · Sin límite ítems"
  },
  naxx25: {
    label: "Naxxramas 25 (Semanal / Logros)",
    short: "Naxx 25",
    heroic: false,
    size: 25,
    minGs: 3800,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS · Transfiguración y logros · Sin límite ítems"
  },
  naxx10: {
    label: "Naxxramas 10",
    short: "Naxx 10",
    heroic: false,
    size: 10,
    minGs: 3500,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Sin límite ítems"
  },
  os25: {
    label: "Sagrario Obsidiana 25 (Sartharion 3D)",
    short: "SO 25",
    heroic: false,
    size: 25,
    minGs: 4600,
    slots: { tank: 2, healer: 4, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Draco Crepuscular por dados · Sin límite ítems"
  },
  os10: {
    label: "Sagrario Obsidiana 10 (Sartharion 3D)",
    short: "SO 10",
    heroic: false,
    size: 10,
    minGs: 4400,
    slots: { tank: 2, healer: 2, ranged: 3, melee: 3 },
    defaultLoot: "MS > OS · Draco Negro por dados · Sin límite ítems"
  },
  eoe25: {
    label: "Ojo de la Eternidad 25 (Malygos)",
    short: "Malygos 25",
    heroic: false,
    size: 25,
    minGs: 4300,
    slots: { tank: 1, healer: 5, ranged: 10, melee: 9 },
    defaultLoot: "MS > OS · Semanal / Montura · Sin límite ítems"
  },
  eoe10: {
    label: "Ojo de la Eternidad 10 (Malygos)",
    short: "Malygos 10",
    heroic: false,
    size: 10,
    minGs: 4000,
    slots: { tank: 1, healer: 2, ranged: 4, melee: 3 },
    defaultLoot: "MS > OS · Sin límite ítems"
  },
  mc40: {
    label: "Núcleo de Magma 40 (Molten Core)",
    short: "MC 40",
    heroic: false,
    size: 40,
    minGs: 0,
    slots: { tank: 3, healer: 7, ranged: 15, melee: 15 },
    defaultLoot: "MS > OS / Transfiguración y Logros · Legendarias (Sulfuras / Thunderfury) según aviso del RL"
  },
  custom: {
    label: "Banda Personalizada / Evento",
    short: "Evento",
    heroic: false,
    size: 25,
    minGs: 5000,
    slots: { tank: 2, healer: 5, ranged: 9, melee: 9 },
    defaultLoot: "MS > OS · A definir por el Raid Leader"
  }
};

// Reglas completas de banda World of Wanos
const ICC25_FULL_RULES = [
  "Quien no está en Discord no rolea; manqueos reiterados, AFKs o pullear sin ser el tank es KICK. Los DPS deberán pegar mínimo 8k en todos los jefes (si no llegas NO tienes derecho a loot).",
  "1 marca por ID de Main (se pide 1 T10 engemado y encantado). Marca por Dual no se pide nada. NO hay límite de ítems.",
  "Testamento del Libramorte: 5% de daño en adds (Libramorte) y Top 5 cerrado (Panzachancro). Si alguien del Top 5 ya posee este trinket, cede lugar al siguiente en lista. Rolean de main: Hunter, Rogue Combate, DK, Warrior, Chamán Mejora y Feral (Paladín no rolea Testa).",
  "Abominación diminuta en un tarro: 5% de daño en adds (Libramorte) y Top 5 cerrado (Panzachancro). Si el Top 5 ya lo posee, cede lugar al siguiente en lista. Rolean: Paladines y Pícaro Asesinato.",
  "Objeto desprendido extraño: Top 5 cerrado (Libramorte). Prioridad Brujo / Sacer Sombras / Mago Arcano (Mago Fuego / Pollo / Elemental rolean si la prioridad no lo necesita).",
  "Filacteria del exánime innombrable: 12% de daño en mocos en total (Putricidio) y Top 3 cerrado en Putricidio; Brujo Demo / Pollo / Elemental Top 4 (Mago Arcano no rolea).",
  "Ábaco de Althor: Top 3 heal en Reina (Paladín no rolea).",
  "Trauma: Top 3 heal en Reina; prioridad Druida Árbol y Sacer Sagrado (Chamán rolea de dual; Pala / Disci no rolean).",
  "Armas de Rey Exánime (LK): Top 10 cerrado (Druida heal no rolea Cetro real de Terenas II).",
  "Saronitas primordiales y BOEs no se rolean (van para la hermandad).",
  "Para poder shardear (Agonía) es obligatorio tankear o ser Pala Holy. Shard por posada: 2k de oro c/u + festín de pescado.",
  "Sangres de Panzachancro/Carapútrea son para la hermandad, salvo que ya las tengan.",
  "El tiempo de roll de ítems puede ser en trash o al final de la raid, sin excepción (si te tienes que ir queda bajo tu responsabilidad).",
  "Queda totalmente prohibido dar Need a ítems verdes y azules (no hay honor haciendo esto y deja mucho que desear como persona)."
];

const RAID_FULL_RULES = {
  icc25n: ICC25_FULL_RULES,
  icc25h: [
    ...ICC25_FULL_RULES.slice(0, 1),
    "1 Marca Heroica por ID de Main (se pide T10 correspondiente engemado y encantado). Por Dual sin requisito adicional. NO hay límite de ítems.",
    ...ICC25_FULL_RULES.slice(2)
  ],
  rs25n: [
    "Quien no está en Discord no rolea; AFKs o pullear sin ser el tank es KICK. Rendimiento mínimo exigido por el RL.",
    "Loteo MS > OS sin límite de ítems.",
    "Escamas Crepusculares (Afilada / Carbonizada / Resplandeciente / Escama): por rendimiento en Top DPS físico, Top DPS caster o Top Heal / función de reino según indique el RL.",
    "BOEs y materiales especiales van para el banco de la hermandad.",
    "El roll de ítems puede hacerse al finalizar Halion o durante limpieza, sin excepción.",
    "Queda totalmente prohibido dar Need a ítems verdes y azules."
  ],
  rs25h: [
    "Quien no está en Discord no rolea; AFKs, fallos repetidos en corte/meteoritos o pullear sin ser el tank es KICK.",
    "Loteo MS > OS por rendimiento Core 25H sin límite de ítems.",
    "Escamas Crepusculares Heroicas: según Top DPS/Heal y cumplimiento mecánico en Reino Físico / Crepuscular.",
    "BOEs para el banco de la hermandad.",
    "Prohibido dar Need a ítems verdes y azules."
  ],
  _default: [
    "Obligatorio estar en Discord durante toda la banda para poder rolear.",
    "AFKs sin aviso, manqueos graves o pullear antes que el tanque = KICK.",
    "Loteo MS > OS (Main > Dual), sin límite de ítems por jugador.",
    "El tiempo de roll puede ser en trash o al final de la raid, sin excepción.",
    "Queda totalmente prohibido dar Need a ítems verdes y azules."
  ]
};

function getFullLootRulesForRaid(raid) {
  if (!raid) return RAID_FULL_RULES._default;
  if (RAID_FULL_RULES[raid.instance_key]) return RAID_FULL_RULES[raid.instance_key];
  if (raid.instance_key === "toc25h" || raid.instance_key === "toc25n") {
    return [
      ...RAID_FULL_RULES._default,
      "Orbes de cruzado y BOEs reservados para el banco de la hermandad.",
      raid.instance_key === "toc25h"
        ? "Cofre de 50 intentos (Capas): a dados entre miembros Core sin muertes evitables."
        : "Trofeos de la Cruzada por MS > OS."
    ];
  }
  return RAID_FULL_RULES._default;
}

// Recomendaciones por casilla según mecánicas y bufos (ICC 25N basado en ficha oficial World of Wanos)
const RAID_SLOT_TEMPLATES = {
  _default25: {
    tank: [
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Main Tank · Garras Heladas + Cuerno de Invierno" },
      { spec: "Pala Protección", classKey: "paladin", reason: "Off Tank · Sacrificio divino + Bendición de Reyes" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal de la Luz en Tanques + Maestría de Auras" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Escudos preventivos de banda + Supresión de dolor" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs en movimiento + Renacer / Estimular" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Sanación en cadena + Ansia / Heroísmo" },
      { spec: "Chamán Resto / Sacer Sagrado", classKey: "shaman", altClassKeys: ["priest"], reason: "Apoyo de curación en área y disipaciones" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+Poder hechizos) · Piedras e invocación" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Aura +10% PA · Redirección en pull" },
      { spec: "Mago Arcano/Fuego", classKey: "mage", reason: "DPS ráfaga + Intelecto Arcano (+3% daño si Arcano)" },
      { spec: "Mago Fuego", classKey: "mage", reason: "+5% crítico mágico en jefe + DPS sostenido" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Daño AoE en adds + Respaldo Intelecto" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Reposición + Himno de esperanza (+3% golpe / +5% celeridad)" },
      { spec: "Sacer Sombras / Brujo Afli", classKey: "priest", altClassKeys: ["warlock"], reason: "DPS + Himno o +13% daño mágico / Piedras" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Redirección + Disparo tranquilizante" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+5% crítico hechizos +13% daño mágico · Estimular / Renacer" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura (-20%) + Grito de batalla/orden" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño banda + Reposición + Bendiciones" },
      { spec: "DK Profano", classKey: "deathknight", reason: "+13% daño mágico (Pesteador) + Zona antimagia" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% daño físico + Secretos del oficio + Cortes" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "Respaldo Bendiciones + Mano de salvación / Sacri" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Off-tank backup + Renacer" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "Alto daño unitarget + Secretos del oficio + Cortes" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Trauma (+30% sangrado) + Hender armadura" },
      { spec: "DK Escarcha / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "+20% celeridad melee (Garras Heladas / Tótem Viento)" }
    ]
  },
  _default10: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Main/Off Tank · Bendición Reyes + Sacrificio divino" },
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Tanque + Garras Heladas / Cuerno de Invierno" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal de la Luz en Tanques + Maestría de Auras" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo + Curación banda o Escudos" }
    ],
    ranged: [
      { spec: "Dudu Pollo / Brujo Demo", classKey: "druid", altClassKeys: ["warlock"], reason: "+13% daño mágico + Poder con hechizos / Renacer" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "+10% PA + Redirección + Disparo tranquilizante" },
      { spec: "Mago Fuego / Sacer Sombras", classKey: "mage", altClassKeys: ["priest"], reason: "Intelecto / +3% golpe + Reposición / Control" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño general + Bendiciones + Mano de salvación" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Ansia si falta en heals + Cortes / +13% mágico" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "Hender armadura o +4% daño físico + Secretos" }
    ]
  },
  icc25n: {
    tank: [
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Main Tank · Garras Heladas + Cuerno (Segador LK)" },
      { spec: "Pala Protección", classKey: "paladin", reason: "Off Tank · Sacrificio divino + Bendición Reyes/Salvaguarda" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Prioridad Core · Señal en Tanques + Maestría Auras" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Cobertura de escudos (Infestar LK / Panzachancro)" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "Curación en movimiento · HoTs de banda + Renacer" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Sanación en cadena + Ansia / Heroísmo" },
      { spec: "Chamán Resto / Sacer Sagrado", classKey: "shaman", altClassKeys: ["priest"], reason: "Quinto heal de apoyo en área (Valithria / Reina)" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Bufo de poder con hechizos (+SP) · Piedras e invocación" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Aura +10% PA · Redirección en pull/LK" },
      { spec: "Mago Arcano/Fuego", classKey: "mage", reason: "DPS ráfaga + Intelecto + Control" },
      { spec: "Mago Fuego", classKey: "mage", reason: "+5% crítico mágico + Daño sostenido" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Daño AoE (Val'kyr / mocos) + Respaldo Intelecto" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Reposición / Himno de esperanza (+3% golpe / +5% celeridad)" },
      { spec: "Sacer Sombras / Brujo Afli", classKey: "priest", altClassKeys: ["warlock"], reason: "DPS + Himno o Piedras de alma / +13% mágico" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Redirección + Disparo tranquilizante (Enfurecer)" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+5% crítico spell + +13% daño mágico · Estimular / Renacer" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura (-20%) + Grito de batalla/orden" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Reposición + Bendiciones" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Peste + +13% daño mágico (Pesteador de Ébano)" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% daño físico + Secretos del oficio + Cortes" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Reposición + Sacrificio divino" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Off-tank backup + Renacer" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "DPS unitarget alto + Secretos del oficio (Lady/LK)" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Trauma (+30% sangrado) + Hender armadura" },
      { spec: "DK Escarcha / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "+20% celeridad melee (Garras Heladas / Tótem Viento)" }
    ]
  },
  icc25h: {
    tank: [
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Main Tank · Segador de Almas (AMS / Sangre vampírica)" },
      { spec: "Pala Protección", classKey: "paladin", reason: "Off Tank · Defensor candente + Sacrificio divino en Infestar" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tank 1 + Maestría de Auras en Reina/Sindragosa" },
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tank 2 + Sacrificio divino y Mano de protección" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Escudos obligatorios para Infestar LK 25H + Supresión" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs constantes en Reina/Sindragosa + Renacer" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo + Tótem marea + Sanación en Valithria" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + Portal en Profano/LK" },
      { spec: "Brujo Afli", classKey: "warlock", reason: "Daño sostenido en Val'kyr/LK + +13% mágico + Piedras" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Tranquilizante (Horror LK) + Trampa escarcha Val'kyr" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Aura +10% PA + Redirección en Bestias/Lady/LK" },
      { spec: "Mago Fuego", classKey: "mage", reason: "DPS burst + Cubo de hielo en Sindragosa/Profanar" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Burst Val'kyr/adds + Intelecto Arcano" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Dispersión en Profano/Sindragosa + Himnos + 3% hit" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+5% crit spell +13% mágico + Tifón en Val'kyr/Bestias" },
      { spec: "Chamán Ele / Mago Fuego", classKey: "shaman", altClassKeys: ["mage"], reason: "Respaldo Ansia + Tótems o burst Val'kyr" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Sacrificio divino + Stun Val'kyr" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Zona antimagia + +13% daño mágico + Cadenas Val'kyr" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura (-20%) + Grito de orden en Infestar" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% daño físico + Secretos + Capa de sombras" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Traumar + Renacer" },
      { spec: "DK Escarcha / Pala Reprensión", classKey: "deathknight", altClassKeys: ["paladin"], reason: "Garras Heladas (+20% celeridad) o Sacrificio divino" },
      { spec: "Pícaro Combate / Asesinato", classKey: "rogue", reason: "Daño puro unitarget en Profano/LK + Secretos" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Trauma (+30% sangrado) + Cortes en Lady" },
      { spec: "Chamán Mejora / Pícaro", classKey: "shaman", altClassKeys: ["rogue"], reason: "Purgar en Lady + Tótem celeridad + Cortes" }
    ]
  },
  icc10h: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Main/Off Tank · Sacrificio divino + Bendición de Reyes" },
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Segador de Almas LK + Garras Heladas (+20% celeridad)" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal en Tanques + Maestría de Auras (Reina/Sindragosa)" },
      { spec: "Sacer Disci / Chamán Resto", classKey: "priest", altClassKeys: ["shaman"], reason: "Escudos para Infestar LK o Ansia/Heroísmo" }
    ],
    ranged: [
      { spec: "Dudu Pollo / Brujo Demo", classKey: "druid", altClassKeys: ["warlock"], reason: "+13% daño mágico + Tifón Val'kyr / Renacer o +SP" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Tranquilizante (Horror LK) + Trampa escarcha + Redirección" },
      { spec: "Chamán Ele / Mago Fuego", classKey: "shaman", altClassKeys: ["mage"], reason: "Ansia/Heroísmo (si no hay en heal) + Burst Val'kyr" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Stun en Val'kyr + Bendiciones" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Cadenas Val'kyr / Cortes Lady o Ansia si falta" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "Hender armadura / +4% daño físico + Secretos" }
    ]
  },
  rs25n: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Tanque Reino Físico (Halion) + Sacrificio divino" },
      { spec: "DK Sangre (Tank) / Guerrero Prot", classKey: "deathknight", altClassKeys: ["warrior"], reason: "Tanque Reino Crepuscular (AMS / Supervivencia)" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanque Físico + Limpiar combustión" },
      { spec: "Pala Sagrado / Sacer Disci", classKey: "paladin", altClassKeys: ["priest"], reason: "Tanque Crepuscular + Disipar magia / Escudos" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Disipar en masa + Escudos en Combustión/Consumo" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs durante corte crepuscular + Quitar maldición" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo + Limpiar espíritu + Cadenas" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + Portal en Reino Crepuscular" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Disipar en masa + Himnos + +3% golpe hechizos" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% daño mágico + Quitar maldición + Estimular" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Daño fuerte en Reino Crepuscular + Quitar maldición" },
      { spec: "Mago Arcano/Fuego", classKey: "mage", reason: "DPS mágico + Intelecto Arcano + Bloque de hielo" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "DPS Físico (equilibrar corporeidad) + Redirección adds F1" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Aura +10% PA + Daño sostenido en Reino Físico" },
      { spec: "Brujo Afli / Mago Fuego", classKey: "warlock", altClassKeys: ["mage"], reason: "DPS Crepuscular en movimiento (DoTs / instantáneos)" },
      { spec: "Chamán Ele / Sacer Sombras", classKey: "shaman", altClassKeys: ["priest"], reason: "Tótem cólera + Respaldo Ansia en Fase 2/3" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura + Daño clave en Reino Físico" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Limpiar combustión + Sacrificio divino" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% físico + Secretos + Capa sombras en corte" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Traumar + Renacer" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Zona antimagia en corte crepuscular + +13% mágico" },
      { spec: "DK Escarcha", classKey: "deathknight", reason: "Garras Heladas (+20% celeridad) + DPS Físico" },
      { spec: "Pícaro Combate / Asesinato", classKey: "rogue", reason: "Alto DPS unitarget para igualar corporeidad" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Trauma (+30% sangrado) + Grito de orden" },
      { spec: "Chamán Mejora / Pala Reprensión", classKey: "shaman", altClassKeys: ["paladin"], reason: "Tótem viento + Purgar o Limpiar magia" }
    ]
  },
  rs10n: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Tanque Reino Físico (Halion) + Sacrificio divino" },
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Tanque Reino Crepuscular + Garras Heladas" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Heal en Reino Físico + Limpiar combustión" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo en F3 + Disipar en Crepuscular" }
    ],
    ranged: [
      { spec: "Brujo Demo / Dudu Pollo", classKey: "warlock", altClassKeys: ["druid"], reason: "DPS mágico en Reino Crepuscular + +13% / +SP" },
      { spec: "Mago Fuego / Sacer Sombras", classKey: "mage", altClassKeys: ["priest"], reason: "DPS Crepuscular + Intelecto o Disipar en masa" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "DPS en Reino Físico (corporeidad) + Redirección adds" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Limpiar magia + Bendiciones" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "DPS alto en Reino Físico + Hender / +4% físico" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Zona antimagia / Ansia en Reino Físico" }
    ]
  },
  toc25h: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Adds en Anub'arak F1/F3 (Bloqueo) + Campeones" },
      { spec: "DK Sangre (Tank) / Guerrero Prot", classKey: "deathknight", altClassKeys: ["warrior"], reason: "Main Tank Anub'arak + Tanque Valkyr Gemela" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal en Tanques + Maestro de Auras en Anub F3" },
      { spec: "Pala Sagrado / Sacer Disci", classKey: "paladin", altClassKeys: ["priest"], reason: "Curación directa a objetivos de Penetración de frío" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Escudos en Penetración de frío y Gemelas" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs medidos en Anub F3 (mantener vida justa)" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo en Bestias/Anub + Tótem sanación F3" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "+Poder hechizos + Miedo/Desterrar en Campeones" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Tranquilizante + Trampa escarcha (Campeones / Anub)" },
      { spec: "Mago Arcano/Fuego", classKey: "mage", reason: "Polimorfia + Robar hechizo en Campeones + Burst" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Control de adds + DPS en Gemelas" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Disipar en masa en Campeones + Himnos + 3% hit" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% daño mágico + Ciclón/Raíces en Campeones" },
      { spec: "Brujo Afli / Mago", classKey: "warlock", altClassKeys: ["mage"], reason: "Multidot en Jaraxxus / Gemelas" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Kiteo / Soak de orbes en Gemelas + Redirección" },
      { spec: "Chamán Ele / Sacer Sombras", classKey: "shaman", altClassKeys: ["priest"], reason: "Purgar en Campeones + Cortes de viento" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura + Desarmar/Cortes en Campeones" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Arrepentimiento/Limpiar en Campeones" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Atracción letal + Cadenas de hielo en Campeones" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% físico + Cortes curadores + Veneno ralentizador" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Traumar + Renacer" },
      { spec: "Pícaro Combate / Asesinato", classKey: "rogue", reason: "Control / Cortes en Campeones + Burst Gemelas" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Trauma + Intercepción en adds" },
      { spec: "DK Escarcha", classKey: "deathknight", reason: "Garras Heladas + Ralentizar adds en Anub" },
      { spec: "Chamán Mejora / Pala Reprensión", classKey: "shaman", altClassKeys: ["paladin"], reason: "Purgar en Jaraxxus/Campeones + Tótem viento" }
    ]
  },
  toc10h: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Tanque Adds Anub'arak + Mano de protección en F3" },
      { spec: "DK Sangre (Tank)", classKey: "deathknight", reason: "Main Tank Anub'arak / Gemelas + Garras Heladas" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanques + Curar Penetración de frío en F3" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo o Escudos + Disipar Campeones" }
    ],
    ranged: [
      { spec: "Brujo Demo / Dudu Pollo", classKey: "warlock", altClassKeys: ["druid"], reason: "CC Campeones (Miedo/Ciclón) + +13% mágico" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Tranquilizante + Trampa hielo en Anub/Campeones" },
      { spec: "Mago Fuego / Sacer Sombras", classKey: "mage", altClassKeys: ["priest"], reason: "Polimorfia/Robar hechizo o Disipar en masa" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Arrepentimiento + Limpiar magia" },
      { spec: "Pícaro Combate / Guerrero Furia", classKey: "rogue", altClassKeys: ["warrior"], reason: "Cortes curadores en Campeones + Desarmar/Hender" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Atracción letal / Purgar + Ansia si falta" }
    ]
  },
  voa25: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Rotación de marcas (Mordedura congelante) en Toravon" },
      { spec: "DK Sangre (Tank) / Guerrero Prot", classKey: "deathknight", altClassKeys: ["warrior"], reason: "Relevo de taunt a 3–4 marcas en Toravon" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal en Tanques ante daño creciente de Toravon" },
      { spec: "Sacer Disci / Sagrado", classKey: "priest", reason: "Curación en área (Ventisca / Koralon)" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs constantes en banda ante AoE de escarcha" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo al pull + Sanación en cadena" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + Limpiar orbes heladas" },
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "Intelecto Arcano + Burst rápido a orbes heladas" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "+10% PA + Cambio rápido a orbes heladas" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Entereza + Reposición + Daño a orbes" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% daño mágico + +5% crítico hechizos" },
      { spec: "Chamán Ele", classKey: "shaman", reason: "Tótem cólera + Respaldo Heroísmo" },
      { spec: "Mago / Brujo (Loot clase)", classKey: "mage", altClassKeys: ["warlock"], reason: "DPS rango adicional + cobertura de orbes" },
      { spec: "Cazador (Loot clase)", classKey: "hunter", reason: "Redirección en pull + DPS constante" },
      { spec: "Sacer / Dudu Pollo (Loot clase)", classKey: "priest", altClassKeys: ["druid"], reason: "Variedad de clases para reparto de tier/PvP" },
      { spec: "Caster Ranged (Loot clase)", classKey: "warlock", altClassKeys: ["mage", "shaman"], reason: "Remate rápido de orbes en Toravon" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura + Grito (loot de Guerrero)" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Bendiciones (loot de Paladín)" },
      { spec: "DK Profano / Escarcha", classKey: "deathknight", reason: "+13% mágico o Garras Heladas (loot de DK)" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% daño físico + Secretos (loot de Pícaro)" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Renacer (loot de Druida)" },
      { spec: "Chamán Mejora", classKey: "shaman", reason: "Tótem viento + Daño rápido (loot de Chamán)" },
      { spec: "Pala Reprensión / Guerrero", classKey: "paladin", altClassKeys: ["warrior"], reason: "DPS melee sostenido en jefe" },
      { spec: "Pícaro / DK", classKey: "rogue", altClassKeys: ["deathknight"], reason: "Alto DPS en carrera de Ventisca" },
      { spec: "Melee Flex (Loot clase)", classKey: "warrior", altClassKeys: ["rogue", "deathknight"], reason: "Completar daño físico antes de stacks altos" }
    ]
  },
  voa10: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Rotación de marcas en Toravon + Reyes" },
      { spec: "DK Sangre (Tank) / Dudu Oso", classKey: "deathknight", altClassKeys: ["druid"], reason: "Relevo de taunt cada 3–4 marcas" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Curación de Tanques en Toravon" },
      { spec: "Chamán Resto / Dudu Árbol", classKey: "shaman", altClassKeys: ["druid"], reason: "Ansia/Heroísmo + Curación en área" }
    ],
    ranged: [
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "Intelecto + Burst a orbes heladas" },
      { spec: "Brujo Demo / Dudu Pollo", classKey: "warlock", altClassKeys: ["druid"], reason: "+SP / +13% mágico + Ranged para orbes" },
      { spec: "Cazador Puntería / Sacer Sombras", classKey: "hunter", altClassKeys: ["priest"], reason: "Daño a orbes + Redirección o Entereza" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Bendición" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "Hender armadura o +4% daño físico" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Garras/Tótem + Ansia si falta" }
    ]
  },
  onyxia25: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Main Tank Onyxia + Control rápido de crías" },
      { spec: "DK Sangre (Tank) / Guerrero Prot", classKey: "deathknight", altClassKeys: ["warrior"], reason: "Off-Tank crías + Guardia del Norte/Sur en F2" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanque + Aura resistencia fuego" },
      { spec: "Sacer Disci / Sagrado", classKey: "priest", reason: "Escudos/Curación durante Aliento profundo y Miedo F3" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs en movimiento al esquivar Aliento F2" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia en Fase 2/3 + Tótem Estremecedor (Miedo F3)" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + AoE Semillas a crías F2" },
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "DPS clave mientras Onyxia vuela en F2" },
      { spec: "Mago Fuego", classKey: "mage", reason: "Explosión AoE crías + Daño en el aire F2" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Daño físico en el aire F2 + Redirección en F3" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "+10% PA + Trampa explosiva crías" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Abrasamiento mental en crías + DoTs en F2" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% mágico + Lluvia de estrellas en F2" },
      { spec: "Brujo Afli / Chamán Ele", classKey: "warlock", altClassKeys: ["shaman"], reason: "DPS sostenido en F2 + Respaldo Ansia" },
      { spec: "Mago / Cazador", classKey: "mage", altClassKeys: ["hunter"], reason: "Acelerar Fase 2 aérea (evitar alientos)" },
      { spec: "Ranged Flex", classKey: "warlock", altClassKeys: ["hunter", "mage"], reason: "DPS distancia para bajarla rápido en Fase 2" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Ira rabiosa (inmune Miedo F3) + Hender armadura" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + AoE Tormenta divina a crías" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Muerte y descomposición + Peste en crías F2" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "Aluvión de acero en crías + +4% daño físico" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Flagelo en crías" },
      { spec: "Guerrero Furia / Armas", classKey: "warrior", reason: "Rajar/Torbellino en crías + Trauma" },
      { spec: "DK Escarcha", classKey: "deathknight", reason: "Explosión aullante AoE a crías + Garras Heladas" },
      { spec: "Chamán Mejora", classKey: "shaman", reason: "Tótem Estremecedor en F3 + Nova de fuego" },
      { spec: "Melee Flex", classKey: "paladin", altClassKeys: ["rogue", "deathknight"], reason: "Limpieza de Guardias y crías en F2/F3" }
    ]
  },
  onyxia10: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Tanque principal + Consagración para crías F2" }
    ],
    healer: [
      { spec: "Pala Sagrado / Dudu Árbol", classKey: "paladin", altClassKeys: ["druid"], reason: "Curación Tanque + Aura fuego" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo + Tótem Estremecedor (Miedo F3)" }
    ],
    ranged: [
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "DPS aéreo en Fase 2 + AoE crías" },
      { spec: "Brujo Demo / Dudu Pollo", classKey: "warlock", altClassKeys: ["druid"], reason: "AoE crías + Daño en Fase 2 aérea" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "DPS aéreo en F2 + Redirección en F3" },
      { spec: "Sacer Sombras / Chamán Ele", classKey: "priest", altClassKeys: ["shaman"], reason: "Abrasamiento crías + Tótem Estremecedor/Ansia" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Limpieza crías F2" },
      { spec: "DK Profano / Escarcha", classKey: "deathknight", reason: "AoE crías (Muerte y desc.) + Garras/Peste" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "Inmune Miedo F3 / Aluvión en crías" }
    ]
  },
  eoe25: {
    tank: [
      { spec: "DK Sangre (Tank) / Pala Prot", classKey: "deathknight", altClassKeys: ["paladin"], reason: "Tanque único Malygos + Aliento Arcano en F1" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanque en F1 + Maestría Auras en Vórtice" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs ideales durante Vórtice y F2 burbujas" },
      { spec: "Sacer Disci / Sagrado", classKey: "priest", reason: "Escudos y sanación en grupo tras Vórtice" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo en Chispa de poder F1" },
      { spec: "Healer Apoyo (Sacer / Chamán)", classKey: "priest", altClassKeys: ["shaman", "druid"], reason: "Estabilizar banda en F1 y transición a F2" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + Burn en Chispa F1" },
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "Intelecto + Burst en Chispas de poder F1" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "+10% PA + Disparo a Señores del Nexo F2" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "Reposición + DoTs en Vástagos F2" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% daño mágico + Tifón/Fuego estelar en F1" },
      { spec: "DK / Mago / Cazador (Ranged)", classKey: "mage", altClassKeys: ["hunter", "warlock"], reason: "Bajar discos en Fase 2 rápido" },
      { spec: "Ranged Burst", classKey: "hunter", altClassKeys: ["warlock"], reason: "Evitar segundo Vórtice quemando F1" },
      { spec: "Ranged Caster", classKey: "mage", altClassKeys: ["priest"], reason: "Daño sobre Vástagos voladores en F2" },
      { spec: "Ranged Caster", classKey: "warlock", altClassKeys: ["shaman"], reason: "Apoyo daño mágico con Chispas" },
      { spec: "Ranged Flex", classKey: "hunter", altClassKeys: ["mage", "druid"], reason: "Fase 1 rápida y control F2 (F3 todos en draco)" }
    ],
    melee: [
      { spec: "DK Profano / Escarcha", classKey: "deathknight", reason: "Atracción letal para juntar Chispas de poder F1" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Stun a Chispas en F1" },
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura + Grito en F1" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% físico + Secretos en F1/F2" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Renacer" },
      { spec: "DK / Pala / Pícaro", classKey: "deathknight", altClassKeys: ["paladin", "rogue"], reason: "Atracción/Ralentizar Chispas y burst F1" },
      { spec: "Guerrero / Pícaro", classKey: "warrior", altClassKeys: ["rogue"], reason: "Subir a discos rápido en F2" },
      { spec: "Chamán Mejora", classKey: "shaman", reason: "Tótem viento + Respaldo Ansia en F1" },
      { spec: "Melee Flex", classKey: "paladin", altClassKeys: ["warrior", "deathknight"], reason: "DPS en F1 (en F3 todos usan dragones 1-1-2-3)" }
    ]
  },
  eoe10: {
    tank: [
      { spec: "Pala Protección / DK Sangre", classKey: "paladin", altClassKeys: ["deathknight"], reason: "Tanque único Malygos + F1 Chispas" }
    ],
    healer: [
      { spec: "Dudu Árbol / Pala Sagrado", classKey: "druid", altClassKeys: ["paladin"], reason: "HoTs en Vórtice + Curar Tanque" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo en Chispa F1 + Escudos" }
    ],
    ranged: [
      { spec: "Mago / Brujo Demo", classKey: "mage", altClassKeys: ["warlock"], reason: "Burst Chispas F1 + Discos F2" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Daño constante en Vástagos voladores F2" },
      { spec: "Dudu Pollo / Sacer Sombras", classKey: "druid", altClassKeys: ["priest"], reason: "+13% mágico + Daño en movimiento Vórtice" },
      { spec: "Ranged Flex", classKey: "warlock", altClassKeys: ["mage", "shaman"], reason: "Acelerar Fase 1 y 2 antes de dragones F3" }
    ],
    melee: [
      { spec: "DK Profano / Escarcha", classKey: "deathknight", reason: "Atracción letal para juntar Chispas de poder F1" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Stun Chispas F1" },
      { spec: "Guerrero Furia / Pícaro", classKey: "warrior", altClassKeys: ["rogue"], reason: "Hender armadura / +4% físico en F1" }
    ]
  },
  os25: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Main Tank Sartharion + Sacrificio divino en Alientos" },
      { spec: "DK Sangre (Tank) / Dudu Oso", classKey: "deathknight", altClassKeys: ["druid"], reason: "Off-Tank 3 Dragones (Tenebron/Shadron/Vesperon) + Crías" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanque Sartharion + Aura resistencia fuego" },
      { spec: "Sacer Disci", classKey: "priest", reason: "Escudos en Aliento/Muros de lava + Disipar" },
      { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs dentro de portal crepuscular + Renacer" },
      { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo al pull (zerg/burst 1er dragón)" }
    ],
    ranged: [
      { spec: "Brujo Demo", classKey: "warlock", reason: "Pacto Demoníaco (+SP) + Burst al 1er dragón" },
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "DPS explosivo para quemar dragones rápido" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "Redirección dragones/elementales al Off-Tank" },
      { spec: "Dudu Pollo", classKey: "druid", reason: "+13% mágico + +5% crítico + Estimular" },
      { spec: "Sacer Sombras", classKey: "priest", reason: "+3% golpe + Himno + Daño sostenido" },
      { spec: "Mago / Brujo", classKey: "mage", altClassKeys: ["warlock"], reason: "Burst unitarget antes de que bajen los demás dragones" },
      { spec: "Cazador Puntería", classKey: "hunter", reason: "+10% PA + Redirección adds" },
      { spec: "Chamán Ele / Sacer", classKey: "shaman", altClassKeys: ["priest"], reason: "Tótem cólera + Respaldo Lust" },
      { spec: "Ranged Burst", classKey: "warlock", altClassKeys: ["mage"], reason: "DPS máximo en carrera 3D" },
      { spec: "Ranged Flex", classKey: "mage", altClassKeys: ["hunter"], reason: "Limpieza portal / elementales de fuego" }
    ],
    melee: [
      { spec: "Guerrero Furia", classKey: "warrior", reason: "Hender armadura + Burst 1er dragón" },
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Sacrificio divino en Alientos" },
      { spec: "DK Profano", classKey: "deathknight", reason: "Zona antimagia en Alientos + +13% mágico" },
      { spec: "Pícaro Combate", classKey: "rogue", reason: "+4% daño físico + Secretos + Capa sombras" },
      { spec: "Dudu Feral", classKey: "druid", reason: "+5% crítico melee + Traumar + Renacer" },
      { spec: "Pala Reprensión / DK", classKey: "paladin", altClassKeys: ["deathknight"], reason: "DPS burst + Manos salvación" },
      { spec: "Pícaro / Guerrero", classKey: "rogue", altClassKeys: ["warrior"], reason: "Daño unitarget a dragones" },
      { spec: "DK Escarcha", classKey: "deathknight", reason: "Garras Heladas + AoE crías" },
      { spec: "Chamán Mejora", classKey: "shaman", reason: "Tótem viento + Purgar escudos" }
    ]
  },
  os10: {
    tank: [
      { spec: "Pala Protección", classKey: "paladin", reason: "Tanque Sartharion + Aura fuego / Sacrificio divino" },
      { spec: "DK Sangre (Tank) / Dudu Oso", classKey: "deathknight", altClassKeys: ["druid"], reason: "Off-Tank dragones y elementales (o zerg 3D)" }
    ],
    healer: [
      { spec: "Pala Sagrado", classKey: "paladin", reason: "Curación Tanque + Resistencia fuego" },
      { spec: "Chamán Resto / Sacer Disci", classKey: "shaman", altClassKeys: ["priest"], reason: "Ansia/Heroísmo al pull (clave para Zerg 3D)" }
    ],
    ranged: [
      { spec: "Brujo Demo / Dudu Pollo", classKey: "warlock", altClassKeys: ["druid"], reason: "Burst mágico máximo en Sartharion 3D" },
      { spec: "Mago Fuego/Arcano", classKey: "mage", reason: "Intelecto + Burst rápido en 3D" },
      { spec: "Cazador Puntería / Sacer Sombras", classKey: "hunter", altClassKeys: ["priest"], reason: "Redirección / +10% PA o +3% golpe" }
    ],
    melee: [
      { spec: "Pala Reprensión", classKey: "paladin", reason: "+3% daño + Sacrificio divino" },
      { spec: "Guerrero Furia / Pícaro Combate", classKey: "warrior", altClassKeys: ["rogue"], reason: "Hender armadura o +4% físico + Secretos" },
      { spec: "DK Profano / Chamán Mejora", classKey: "deathknight", altClassKeys: ["shaman"], reason: "Zona antimagia / Tótem viento + Lust" }
    ]
  }
};

// Alias para variantes Normal/Heroico/Ulduar/Naxx que comparten estructura base de 25 o 10 jugadores
RAID_SLOT_TEMPLATES.icc10n = RAID_SLOT_TEMPLATES.icc10h;
RAID_SLOT_TEMPLATES.rs25h = RAID_SLOT_TEMPLATES.rs25n;
RAID_SLOT_TEMPLATES.rs10h = RAID_SLOT_TEMPLATES.rs10n;
RAID_SLOT_TEMPLATES.toc25n = RAID_SLOT_TEMPLATES.toc25h;
RAID_SLOT_TEMPLATES.toc10n = RAID_SLOT_TEMPLATES.toc10h;
RAID_SLOT_TEMPLATES.ulduar25 = {
  ...RAID_SLOT_TEMPLATES._default25,
  healer: [
    { spec: "Pala Sagrado", classKey: "paladin", reason: "Señal Tanques (Algalon / Mimiron / Thorim) + Auras" },
    { spec: "Sacer Disci", classKey: "priest", reason: "Escudos en Big Bang Algalon / Decimación XT" },
    { spec: "Dudu Árbol", classKey: "druid", reason: "HoTs en Hodir/Freya/Mimiron + Renacer" },
    { spec: "Chamán Resto", classKey: "shaman", reason: "Ansia/Heroísmo + Tótem descarga tierra (Yogg/Freya)" },
    { spec: "Sacer Sagrado / Chamán Resto", classKey: "priest", altClassKeys: ["shaman"], reason: "Sanación banda en área (Vezax sin maná / Algalon)" }
  ]
};
RAID_SLOT_TEMPLATES.ulduar10 = RAID_SLOT_TEMPLATES._default10;
RAID_SLOT_TEMPLATES.naxx25 = {
  ...RAID_SLOT_TEMPLATES._default25,
  ranged: [
    ...RAID_SLOT_TEMPLATES._default25.ranged.slice(0, 7),
    { spec: "Cazador Puntería", classKey: "hunter", reason: "Tranquilizante + Kiting adds en Gluth/Razuvio" },
    { spec: "Dudu Pollo / Mago", classKey: "druid", altClassKeys: ["mage"], reason: "Quitar maldición en Noth/Sapphiron + +13% mágico" }
  ]
};
RAID_SLOT_TEMPLATES.naxx10 = RAID_SLOT_TEMPLATES._default10;
RAID_SLOT_TEMPLATES.custom = RAID_SLOT_TEMPLATES._default25;

function getRecommendedOpenSlots(instanceKey, roleKey, assignedPlayers = [], targetCap = 0) {
  const missingCount = Math.max(0, targetCap - assignedPlayers.length);
  if (missingCount === 0) return [];

  const tpl = RAID_SLOT_TEMPLATES[instanceKey] || (targetCap <= 3 ? RAID_SLOT_TEMPLATES._default10 : RAID_SLOT_TEMPLATES._default25);
  let pool = (tpl[roleKey] || []).map((item) => ({ ...item }));

  const genericPad = {
    tank: { spec: "Tanque Principal / Off-Tank", classKey: "none", reason: "Supervivencia y control de amenazas" },
    healer: { spec: "Sanador de Banda / Apoyo", classKey: "none", reason: "Cobertura de curación y disipaciones" },
    ranged: { spec: "DPS Ranged (Caster / Cazador)", classKey: "none", reason: "Daño a distancia y control de mecánicas" },
    melee: { spec: "DPS Melee (Cuerpo a cuerpo)", classKey: "none", reason: "Daño cuerpo a cuerpo e interrupciones" }
  };
  while (pool.length < targetCap) {
    pool.push({ ...genericPad[roleKey] });
  }

  const usedSlotIndices = new Set();
  const unmatchedPlayers = [];

  for (const p of assignedPlayers) {
    const pSpec = (p.spec || "").toLowerCase();
    let matchIdx = pool.findIndex((slot, idx) => {
      if (usedSlotIndices.has(idx)) return false;
      const specs = slot.spec.split("/").map((s) => s.trim().toLowerCase());
      return specs.some((sp) => pSpec === sp || (sp.length > 4 && pSpec.includes(sp)));
    });
    if (matchIdx < 0) {
      matchIdx = pool.findIndex((slot, idx) => {
        if (usedSlotIndices.has(idx)) return false;
        const classes = [slot.classKey, ...(slot.altClassKeys || [])];
        return classes.includes(p.class_key);
      });
    }
    if (matchIdx >= 0) {
      usedSlotIndices.add(matchIdx);
    } else {
      unmatchedPlayers.push(p);
    }
  }

  for (let i = 0; i < unmatchedPlayers.length; i++) {
    for (let idx = pool.length - 1; idx >= 0; idx--) {
      if (!usedSlotIndices.has(idx)) {
        usedSlotIndices.add(idx);
        break;
      }
    }
  }

  const openSlots = [];
  for (let idx = 0; idx < pool.length && openSlots.length < missingCount; idx++) {
    if (!usedSlotIndices.has(idx)) {
      openSlots.push(pool[idx]);
    }
  }
  while (openSlots.length < missingCount) {
    openSlots.push({ ...genericPad[roleKey] });
  }
  return openSlots;
}

const APP_ROLES_INFO = {
  admin: {
    label: "Guild Master / Admin",
    icon: "👑",
    permissions: [
      "Todo lo de Coronel",
      "Eliminar cualquier PJ o ficha completa del Censo",
      "Configurar mapeo de Roles de Discord y copias JSON"
    ]
  },
  coronel: {
    label: "Coronel",
    icon: "🎖️",
    permissions: [
      "Todo lo de Oficial / Raid Leader",
      "Editar cualquier PJ del Censo completo",
      "Reordenar fichas y alters dentro del Censo"
    ]
  },
  officer: {
    label: "Oficial / Raid Leader",
    icon: "⚔️",
    permissions: [
      "Crear, editar, cerrar o cancelar raids",
      "Leer y escribir notas privadas de Oficial por PJ",
      "Mover jugadores entre Core, Banquillo y Grupos 5x5",
      "Reclutar cualquier PJ del censo y anunciar en Discord",
      "Editar sus propios PJs (sin editar PJs ajenos)"
    ]
  },
  raider: {
    label: "Core Raider",
    icon: "🛡️",
    permissions: [
      "Apuntarse a raids abiertas con Main o Alters",
      "Crear, editar y eliminar sus propios personajes",
      "Ver calendario, grupos 5x5, sinergias y censo público"
    ]
  },
  member: {
    label: "Miembro Hermandad",
    icon: "🌿",
    permissions: [
      "Apuntarse a raids abiertas con sus PJs",
      "Crear y actualizar sus propias fichas",
      "Consultar calendario y composición de banda"
    ]
  },
  guest: {
    label: "Externo / Invitado",
    icon: "🌐",
    permissions: [
      "Ver calendario público y composición",
      "Apuntarse solo en raids que permitan externos"
    ]
  }
};

// Enciclopedia completa de Bufos y Sinergias WotLK 3.3.5a (13 sinergias clave de ICC 25)
const RAID_BUFFS_CONFIG = [
  {
    id: "bloodlust",
    name: "Ansia de Sangre / Heroísmo",
    desc: "+30% de celeridad durante 40 segundos",
    icon: "⚡",
    category: "Bufo de Banda (Temporal / CD Mayor)",
    detailedDesc: "Aumenta la velocidad de ataque cuerpo a cuerpo, a distancia y de lanzamiento de hechizos en un +30% durante 40 segundos a toda la banda. Es el recurso de daño explosivo colectivo más potente de todo WotLK para fases de quemar jefes o transiciones difíciles. Deja el perjuicio de Saciado / Agotamiento (10 minutos) que impide recibir otro en el mismo combate.",
    providers: [
      { classKey: "shaman", specName: "Cualquier Chamán (Elemental, Mejora, Resto)", spellName: "Ansia de Sangre (Horda) / Heroísmo (Alianza)", talentNote: "Habilidad base aprendida a nivel 70. Requiere coordinación con el Raid Leader." }
    ],
    matchPlayer: (p) => p.class_key === "shaman"
  },
  {
    id: "spell_dmg",
    name: "+13% Daño Mágico recibido",
    desc: "Aumenta todo el daño mágico sobre los jefes",
    icon: "🔮",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Provoca que el jefe reciba un +13% de daño extra de cualquier fuente mágica (Fuego, Escarcha, Sombras, Arcano, Naturaleza y Sagrado). Indispensable para maximizar el DPS de Magos, Brujos, Chamanes Ele, Sacerdotes Sombras, Druidas Pollo e incluso Paladines. Basta con que una sola clase lo aplique en el combate.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Tierra y Luna", talentNote: "Talento pasivo en rama Equilibrio (Fila 10). Se aplica automáticamente al castear Fuego Estelar o Cólera." },
      { classKey: "warlock", specName: "Brujo (Aflicción / Cualquiera)", spellName: "Maleficio de los Elementos", talentNote: "Maldición activa instantánea. Suele asignarse al Brujo Aflicción." },
      { classKey: "deathknight", specName: "DK Profano (Unholy)", spellName: "Pesteador de Ébano", talentNote: "Talento en rama Profano (Fila 9). Se aplica pasivamente con Fiebre del Criptócrata." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.spec.includes("Afli") || p.spec.includes("Profano")
  },
  {
    id: "spell_crit",
    name: "+5% Crítico con Hechizos",
    desc: "Otorga 5% de crítico mágico a toda la banda",
    icon: "✨",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Incrementa un +5% la probabilidad de golpe crítico con todos los hechizos mágicos y sanaciones a toda la banda. Multiplica la probabilidad de golpes devastadores para casters y curas críticas de sanadores.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Aura de Forma de Lechúcico Lunar", talentNote: "Aura permanente mientras esté en forma de pollo." },
      { classKey: "shaman", specName: "Chamán Elemental", spellName: "Juramento Elemental", talentNote: "Talento pasivo en rama Elemental (Fila 8). Otorga el 5% de crítico a la banda tras asestar un crítico." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.spec.includes("Chamán Ele")
  },
  {
    id: "melee_crit",
    name: "+5% Crítico Melee y a Distancia",
    desc: "Líder de la manada o Furia desatada",
    icon: "🐾",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Otorga un +5% de probabilidad de golpe crítico físico tanto cuerpo a cuerpo como a distancia a toda la banda. Vital para activar procs de Guerreros, Pícaros y Cazadores.",
    providers: [
      { classKey: "druid", specName: "Druida Feral (Gato o Tanque Oso)", spellName: "Líder de la Manada", talentNote: "Aura pasiva de rama Feral (Fila 7). Además cura a los miembros al hacer crítico." },
      { classKey: "warrior", specName: "Guerrero Furia", spellName: "Furia Desatada (Rampage)", talentNote: "Talento pasivo en rama Furia (Fila 9). Se activa automáticamente al golpear." }
    ],
    matchPlayer: (p) => p.spec.includes("Feral") || p.spec.includes("Oso") || p.spec.includes("Furia")
  },
  {
    id: "general_dmg",
    name: "+3% Daño General de Banda",
    desc: "Veredicto santificado o Presencia arcana",
    icon: "⚔️",
    category: "Bufo de Banda (Aura Permanente)",
    detailedDesc: "Aumenta un +3% plano todo el daño infligido por todos los miembros de la banda (físico y mágico). Se acumula multiplicativamente con todos los demás bufos.",
    providers: [
      { classKey: "paladin", specName: "Paladín Reprensión", spellName: "Veredicto Santificado", talentNote: "Talento pasivo en rama Reprensión (Fila 9). Afecta a toda la banda en aura de 40m." },
      { classKey: "mage", specName: "Mago Arcano", spellName: "Presencia Arcana Mejorada", talentNote: "Talento pasivo en rama Arcano (Fila 9)." }
    ],
    matchPlayer: (p) => p.spec.includes("Reprensión") || p.spec.includes("Arcano")
  },
  {
    id: "spell_haste",
    name: "+5% Celeridad de Hechizos",
    desc: "Tótem cólera de aire o Forma de sombras",
    icon: "🌀",
    category: "Bufo de Banda / Tótem o Aura",
    detailedDesc: "Acelera un +5% la velocidad de lanzamiento de todos los hechizos y adelanta los pulsos periódicos de DoTs y HoTs. Esencial para sanadores y casters.",
    providers: [
      { classKey: "shaman", specName: "Cualquier Chamán (Elemental, Mejora, Resto)", spellName: "Tótem Cólera de Aire", talentNote: "Tótem básico de la escuela de Aire. Debe estar colocado en el suelo." },
      { classKey: "priest", specName: "Sacerdote Sombras", spellName: "Forma de Sombras Mejorada", talentNote: "Aura pasiva al estar en Forma de Sombras (Talento fila 7 en Sombras)." }
    ],
    matchPlayer: (p) => p.class_key === "shaman" || p.spec.includes("Sombras")
  },
  {
    id: "melee_haste",
    name: "+20% Celeridad Melee",
    desc: "Tótem Viento Furioso (Mejora) o Garras heladas de DK",
    icon: "💨",
    category: "Bufo de Banda / Aura o Tótem",
    detailedDesc: "Aumenta un +20% la velocidad de ataque automático con armas cuerpo a cuerpo, multiplicando generación de Ira, Energía, Runas y procs de sellos y venenos.",
    providers: [
      { classKey: "deathknight", specName: "DK Sangre Tanque (Híbrido 43/21/7)", spellName: "Garras Heladas Mejoradas", talentNote: "Pone 21p en rama Escarcha alcanzando Garras Heladas Mejoradas manteniendo supervivencia de Tanque." },
      { classKey: "deathknight", specName: "DK Escarcha (DPS o Tanque puro)", spellName: "Garras Heladas Mejoradas", talentNote: "Talento natural en rama Escarcha (Fila 5). Se activa al aplicar Fiebre de Escarcha." },
      { classKey: "shaman", specName: "Chamán Mejora", spellName: "Tótem Viento Furioso Mejorado", talentNote: "Talento en rama Mejora (Fila 4). Requiere colocar el tótem de viento." }
    ],
    matchPlayer: (p) =>
      p.spec.includes("Mejora") ||
      p.spec.includes("DK Escarcha") ||
      (p.class_key === "deathknight" && (p.notes || "").toLowerCase().includes("garras"))
  },
  {
    id: "replenishment",
    name: "Reposición (Replenishment)",
    desc: "Regenera el 1% del maná máximo cada 5s",
    icon: "💧",
    category: "Bufo de Banda / Regeneración de Maná",
    detailedDesc: "Otorga una regeneración pasiva y continua del 1% del maná total cada 5 segundos a los 10 jugadores con menor porcentaje de maná. Pilar fundamental en los combates largos de ICC.",
    providers: [
      { classKey: "priest", specName: "Sacerdote Sombras", spellName: "Toque Vampírico", talentNote: "Aplica Reposición a 10 personas al golpear con Explosión Mental bajo Toque Vampírico." },
      { classKey: "paladin", specName: "Paladín Reprensión", spellName: "Sentencias del Sabio", talentNote: "Talento en rama Reprensión (Fila 6). Se activa con cada Sentencia." },
      { classKey: "warlock", specName: "Brujo Destrucción", spellName: "Alma Desalmada", talentNote: "Talento en rama Destrucción (Fila 8)." },
      { classKey: "hunter", specName: "Cazador Supervivencia", spellName: "Cazar y Recolectar", talentNote: "Talento en rama Supervivencia (Fila 9)." }
    ],
    matchPlayer: (p) =>
      p.spec.includes("Sombras") || p.spec.includes("Reprensión") || p.spec.includes("Destro") || p.spec.includes("Supervivencia")
  },
  {
    id: "sp_power",
    name: "Poder con Hechizos Dinámico (+SP)",
    desc: "Pacto Demoníaco (+10% SP) o Tótem Cólera (+280 SP)",
    icon: "🔥",
    category: "Bufo de Banda (Potenciador de Daño Mágico)",
    detailedDesc: "Otorga un aumento brutal de Poder con Hechizos (Spell Power) a todos los lanzadores de hechizos y sanadores. El Pacto Demoníaco escala con el equipo del brujo (+350 a +500 SP), superando al tótem estático.",
    providers: [
      { classKey: "warlock", specName: "Brujo Demonología", spellName: "Pacto Demoníaco", talentNote: "Talento en rama Demonología (Fila 9). Cuando la pet hace crítico otorga el 10% del SP del brujo a la banda." },
      { classKey: "shaman", specName: "Chamán Elemental", spellName: "Tótem de Cólera", talentNote: "Tótem de fuego que da +280 SP plano. Pacto Demoníaco lo sobrescribe si es mayor." }
    ],
    matchPlayer: (p) => p.spec.includes("Demo") || p.spec.includes("Chamán Ele")
  },
  {
    id: "armor_major",
    name: "-20% Armadura Mayor del Jefe",
    desc: "Hender Armadura o Exponer Armadura",
    icon: "🛡️",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Destruye un 20% de la armadura total del jefe. La armadura de los bosses de ICC mitiga gran parte del daño físico; perforarla dispara el DPS melee y de cazadores.",
    providers: [
      { classKey: "warrior", specName: "Guerrero (Tanque, Furia o Armas)", spellName: "Hender Armadura (5 cargas)", talentNote: "Habilidad base. Reduce 4% por carga hasta un máximo de 5 cargas (-20%)." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Exponer Armadura", talentNote: "Remate que gasta puntos de combo. Reduce el 20% de golpe durante 30s." }
    ],
    matchPlayer: (p) => p.class_key === "warrior" || p.class_key === "rogue"
  },
  {
    id: "armor_minor",
    name: "-5% Armadura Menor del Jefe",
    desc: "Fuego feérico o Maleficio de debilidad",
    icon: "🌿",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Aplica una reducción de armadura complementaria del 5% acumulable con el -20% de armadura mayor, dejando al jefe en su resistencia física mínima.",
    providers: [
      { classKey: "druid", specName: "Druida (Feral, Pollo o Resto)", spellName: "Fuego Feérico (Faerie Fire)", talentNote: "Dura 5 minutos. También evita que los objetivos se vuelvan invisibles." },
      { classKey: "warlock", specName: "Brujo (Cualquiera)", spellName: "Maleficio de Debilidad", talentNote: "Maldición activa que reduce armadura y daño físico del jefe." }
    ],
    matchPlayer: (p) => p.class_key === "druid" || p.class_key === "warlock"
  },
  {
    id: "phys_dmg",
    name: "+4% Daño Físico recibido",
    desc: "Pícaro Combate o Guerrero Armas",
    icon: "🗡️",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Provoca que el jefe reciba un +4% de daño físico directo adicional de todos los ataques cuerpo a cuerpo y a distancia. Análogo físico al +13% de daño mágico.",
    providers: [
      { classKey: "rogue", specName: "Pícaro Combate", spellName: "Golpes Salvajes (Savage Combat)", talentNote: "Talento en rama Combate (Fila 9). Se aplica automáticamente al envenenar al jefe." },
      { classKey: "warrior", specName: "Guerrero Armas", spellName: "Frenesí Sangriento", talentNote: "Talento en rama Armas (Fila 9). Se aplica automáticamente con Desgarrar o Heridas profundas." }
    ],
    matchPlayer: (p) => p.spec.includes("Combate") || p.spec.includes("Armas")
  },
  {
    id: "bleed_dmg",
    name: "+30% Daño de Sangrados",
    desc: "Destrozar de Druida o Trauma de Guerrero Armas",
    icon: "🩸",
    category: "Perjuicio (Debuff) sobre el Jefe",
    detailedDesc: "Incrementa un +30% todo el daño causado por sangrados en el objetivo (Heridas Profundas, Desgarrar, Ruptura, Destripar, Arañazo).",
    providers: [
      { classKey: "druid", specName: "Druida Feral (Gato o Tanque)", spellName: "Destrozar (Mangle)", talentNote: "Habilidad básica en la rotación feral. Dura 1 minuto en el jefe." },
      { classKey: "warrior", specName: "Guerrero Armas", spellName: "Trauma", talentNote: "Talento pasivo en rama Armas (Fila 6). Se activa al hacer crítico cuerpo a cuerpo." }
    ],
    matchPlayer: (p) => p.class_key === "druid" || p.spec.includes("Armas")
  },
  {
    id: "boss_miss",
    name: "-3% Probabilidad de Golpe del Jefe",
    desc: "Luciérnagas de Pollo o Picadura de escorpido",
    icon: "🎯",
    category: "Perjuicio (Debuff) de Mitigación",
    detailedDesc: "Reduce un 3% la probabilidad de impacto del jefe con sus ataques físicos contra los tanques. Mitigación pasiva enorme en combates duros como Rey Exánime o Panzachancro.",
    providers: [
      { classKey: "druid", specName: "Druida Equilibrio (Pollo)", spellName: "Luciérnagas Mejoradas", talentNote: "Talento en rama Equilibrio (Fila 7). Reduce el golpe del jefe en 3% y suma +3% crítico de raid." },
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Picadura de Escorpido", talentNote: "Picadura activa. Disminuye la probabilidad de golpe del objetivo un 3%." }
    ],
    matchPlayer: (p) => p.spec.includes("Pollo") || p.class_key === "hunter"
  },
  // UTILIDADES ESPECÍFICAS POR BANDA / ENCUENTRO WOTLK 3.3.5a
  {
    id: "icc_frost_res",
    name: "Resistencia a Escarcha (Sindragosa)",
    desc: "Aura de Paladín o Tótem de Chamán para Aliento/Sacudida",
    icon: "❄️",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "Imprescindible en Sindragosa (especialmente en 25H/10H) y útil en Reina de Sangre/Rey Exánime para mitigar daño de Escarcha constante en toda la banda.",
    providers: [
      { classKey: "paladin", specName: "Cualquier Paladín", spellName: "Aura de Resistencia a la Escarcha", talentNote: "Activable por cualquier paladín (+130 resistencia). No se acumula con el tótem." },
      { classKey: "shaman", specName: "Cualquier Chamán", spellName: "Tótem de Resistencia a la Escarcha", talentNote: "Tótem de agua (+130 resistencia para su grupo/banda)." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "shaman"
  },
  {
    id: "icc_tranq_enrage",
    name: "Quitar Enfurecer (Horrores / Putricidio)",
    desc: "Disparo tranquilizante o Puya (Anestésico)",
    icon: "💉",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "En Rey Exánime, los Horrores Desgarbados lanzan Enfurecer que puede matar al Off-Tank de un golpe en 25H/10H si no se disipa al instante.",
    providers: [
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Disparo tranquilizante", talentNote: "Disipa inmediatamente efectos de Enfurecer a distancia." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Puya + Veneno anestésico", talentNote: "Aplicación en melee para limpiar Enfurecer." }
    ],
    matchPlayer: (p) => p.class_key === "hunter" || p.class_key === "rogue"
  },
  {
    id: "icc_disease_cleanse",
    name: "Limpiar Enfermedades (Peste Necrótica)",
    desc: "Limpiar / Purificar / Suprimir enfermedad / Tótem limpieza",
    icon: "🧪",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h"],
    category: "Utilidad de Encuentro (ICC)",
    detailedDesc: "Esencial en Rey Exánime (Peste Necrótica sobre el tanque/adds para acumular cargas sin matar aliados) y en Panzachancro/Putricidio.",
    providers: [
      { classKey: "paladin", specName: "Paladín (Sagrado/Prot/Retri)", spellName: "Purificar / Limpiar", talentNote: "Instantáneo sobre el objetivo marcado; muy cómodo en Sagrado." },
      { classKey: "priest", specName: "Sacerdote (Cualquiera)", spellName: "Curar / Suprimir enfermedad", talentNote: "Muy útil como respaldo en fase 1 de LK." },
      { classKey: "shaman", specName: "Chamán (Resto / cualquiera)", spellName: "Limpiar espíritu / Tótem de limpieza", talentNote: "El tótem limpia pulsando automáticamente." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "priest" || p.class_key === "shaman"
  },
  {
    id: "icc_misdirect",
    name: "Redirección / Secretos del Oficio",
    desc: "Control de amenaza inicial en pulls y adds",
    icon: "🎯",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h", "rs25n", "rs25h", "rs10n", "rs10h"],
    category: "Utilidad de Banda (Amenaza)",
    detailedDesc: "Permite transferir agro al Tanque Principal en Libramorte, Horrores/Espíritus en LK, Adds de Lady Susurramuerte o Halion al cambiar de fase.",
    providers: [
      { classKey: "hunter", specName: "Cazador (Cualquiera)", spellName: "Redirección", talentNote: "Cada 30s transfiere la amenaza de los siguientes ataques al tanque." },
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Secretos del oficio", talentNote: "Transfiere amenaza y da +15% daño al objetivo." }
    ],
    matchPlayer: (p) => p.class_key === "hunter" || p.class_key === "rogue"
  },
  {
    id: "sr_fire_res",
    name: "Resistencia al Fuego (Halion / Dragones)",
    desc: "Aura o Tótem de Resistencia al Fuego",
    icon: "🔥",
    isEncounterUtility: true,
    instances: ["rs25n", "rs25h", "rs10n", "rs10h", "os25", "os10", "onyxia25", "onyxia10"],
    category: "Utilidad de Encuentro (Fuego)",
    detailedDesc: "Reduce el daño constante de Fuego en la fase física de Halion (Sagrario Rubí), Sartharion 3D y aliento de Onyxia.",
    providers: [
      { classKey: "paladin", specName: "Cualquier Paladín", spellName: "Aura de Resistencia al Fuego", talentNote: "+130 resistencia al fuego a toda la banda." },
      { classKey: "shaman", specName: "Cualquier Chamán", spellName: "Tótem de Resistencia al Fuego", talentNote: "+130 resistencia al fuego." }
    ],
    matchPlayer: (p) => p.class_key === "paladin" || p.class_key === "shaman"
  },
  {
    id: "dispels_mass",
    name: "Disipación Mágica / Purgar",
    desc: "Disipar magia, Disipación en masa, Purgar o Robar hechizo",
    icon: "🫧",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10h", "rs25n", "rs25h", "rs10n", "rs10h", "toc25n", "toc25h", "toc10n", "toc10h", "naxx25", "naxx10"],
    category: "Utilidad de Encuentro (Dispel)",
    detailedDesc: "Necesario para disipar escudos/buffs enemigos o debuffs mágicos críticos en Campeones de Facción (TOC), Lady Susurramuerte (Control mental / Escudo), Halion y Kel'Thuzad.",
    providers: [
      { classKey: "priest", specName: "Sacerdote (Disci/Sagrado/Sombras)", spellName: "Disipar magia / Disipación en masa", talentNote: "Indispensable en Disipación en masa para áreas." },
      { classKey: "shaman", specName: "Chamán (Cualquiera)", spellName: "Purgar", talentNote: "Limpia bufos mágicos enemigos al instante." },
      { classKey: "mage", specName: "Mago (Cualquiera)", spellName: "Robar hechizo", talentNote: "Roba escudos/bufos en Campeones o Lady." },
      { classKey: "paladin", specName: "Paladín (Sagrado)", spellName: "Limpiar (Sagrado)", talentNote: "Disipa magia en aliados." }
    ],
    matchPlayer: (p) => p.class_key === "priest" || p.class_key === "shaman" || p.class_key === "mage" || p.spec.includes("Sagrado")
  },
  {
    id: "boss_interrupts",
    name: "Cortes de Casteo (Interrupciones)",
    desc: "Patada, Zurrar, Corte de viento o Helada mental",
    icon: "🔇",
    isEncounterUtility: true,
    instances: ["icc25n", "icc25h", "icc10n", "icc10h", "toc25n", "toc25h", "toc10n", "toc10h", "ulduar25", "ulduar10", "naxx25", "naxx10"],
    category: "Utilidad de Encuentro (Cortes)",
    detailedDesc: "Clave para cortar Descarga de Escarcha en Lady Susurramuerte, Quemadura de las Sombras en General Vezax (Ulduar), curas en Campeones (TOC) y Kel'Thuzad (Naxx).",
    providers: [
      { classKey: "rogue", specName: "Pícaro (Cualquiera)", spellName: "Patada", talentNote: "CD corto de 10s, muy fiable." },
      { classKey: "shaman", specName: "Chamán (Cualquiera)", spellName: "Corte de viento", talentNote: "A distancia, CD de 6s (el mejor corte de WotLK)." },
      { classKey: "warrior", specName: "Guerrero (Furia/Armas/Prot)", spellName: "Zurrar / Azote de escudo", talentNote: "Requiere actitud rabiosa/defensiva." },
      { classKey: "deathknight", specName: "DK (Cualquiera)", spellName: "Helada mental", talentNote: "CD 10s (cuesta poder rúnico sin talento)." }
    ],
    matchPlayer: (p) =>
      p.class_key === "rogue" || p.class_key === "shaman" || p.class_key === "warrior" || p.class_key === "deathknight"
  }
];

function getSynergyPriorityForRaid(buff, raid) {
  const size = raid?.size || 25;
  const inst = raid?.instance_key || "icc25n";
  const highEnd25 = ["icc25h", "icc25n", "rs25h", "rs25n", "toc25h", "ulduar25", "custom"];
  const highEnd10 = ["icc10h", "rs10h", "toc10h", "ulduar10"];

  if (buff.isEncounterUtility) {
    if (size >= 25) {
      if (highEnd25.includes(inst)) return buff.id === "icc_misdirect" ? "recommended" : "required";
      return "recommended";
    }
    if (highEnd10.includes(inst) && ["icc_frost_res", "icc_tranq_enrage", "icc_disease_cleanse", "sr_fire_res", "dispels_mass", "boss_interrupts"].includes(buff.id)) {
      return "required";
    }
    return "recommended";
  }

  if (size <= 10) {
    if (["bloodlust", "replenishment", "armor_major", "sp_power"].includes(buff.id)) return "required";
    if (["spell_dmg", "spell_crit", "melee_crit", "spell_haste", "armor_minor"].includes(buff.id)) return "recommended";
    return "optional";
  }

  if (highEnd25.includes(inst)) {
    if (buff.id === "boss_miss" && !["icc25h", "rs25h"].includes(inst)) return "recommended";
    return "required";
  }

  if (["bloodlust", "replenishment", "armor_major", "sp_power", "spell_haste"].includes(buff.id)) {
    return "required";
  }
  return "recommended";
}

function evaluateRaidSynergies(raid, core) {
  const inst = raid?.instance_key || "icc25n";
  const applicable = RAID_BUFFS_CONFIG.filter(
    (b) => !b.instances || b.instances.includes(inst)
  );

  const items = applicable.map((buff) => {
    const providers = core.filter((p) => buff.matchPlayer(p));
    const covered = providers.length > 0;
    const priority = getSynergyPriorityForRaid(buff, raid);
    return { buff, providers, covered, priority };
  });

  const requiredItems = items.filter((i) => i.priority === "required");
  const requiredCovered = requiredItems.filter((i) => i.covered).length;
  const totalCovered = items.filter((i) => i.covered).length;

  return {
    items,
    requiredCount: requiredItems.length,
    requiredCovered,
    totalCount: items.length,
    totalCovered
  };
}

// Clave compartida de ID semanal (en WotLK 3.3.5a ICC 25N/25H comparten ID, igual 10N/10H y SR 25/10)
function getRaidLockoutKey(instanceKey) {
  if (!instanceKey || instanceKey === "custom") return null;
  if (instanceKey === "icc25n" || instanceKey === "icc25h") return "icc25";
  if (instanceKey === "icc10n" || instanceKey === "icc10h") return "icc10";
  if (instanceKey === "rs25n" || instanceKey === "rs25h") return "rs25";
  if (instanceKey === "rs10n" || instanceKey === "rs10h") return "rs10";
  return instanceKey;
}

// Ventana de reset semanal WotLK: miércoles a las 10:00 AM hora server (UTC)
function getWotlkResetWindow(iso) {
  const d = new Date(iso);
  const t = d.getTime();
  if (Number.isNaN(t)) return null;
  const dayOfWeek = d.getUTCDay(); // 0=Dom .. 3=Mié .. 6=Sáb
  const diffToWed = (dayOfWeek - 3 + 7) % 7;
  let resetStart = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate() - diffToWed,
    10,
    0,
    0,
    0
  );
  if (t < resetStart) {
    resetStart -= 7 * 86400000;
  }
  return { start: resetStart, end: resetStart + 7 * 86400000 };
}

function parseGsInput(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().replace(",", ".").replace(/k$/i, "").replace(/\s+/g, "");
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (Number.isNaN(num) || num <= 0) return null;
  if (num < 100) return Math.round(num * 1000);
  return Math.round(num);
}

function formatGsShort(gs) {
  if (!gs || Number.isNaN(Number(gs))) return "—";
  return (Number(gs) / 1000).toFixed(1);
}

function resolveCanonicalRole(spec, fallbackRole) {
  if (spec && SPEC_ROLES[spec]) return SPEC_ROLES[spec];
  return fallbackRole || "ranged";
}

// ============================================================================
// CENSO OFICIAL INICIAL DE WORLD OF WANOS (actualizado sin Padilla)
// ============================================================================
const SEED_CENSUS_RAW = [
  {
    playerName: "Morgorotth",
    isGuild: true,
    guildRank: "Guild Master",
    main: { id: "char_morgo_main", name: "Morgorotth", classKey: "warlock", spec: "Brujo Demo", gs: 5986, notes: "Tu amo" },
    alters: [
      { id: "alt_1792513862379", name: "Workingman", classKey: "paladin", spec: "Pala Reprensión", gs: 6800, notes: "El mas pitudo" },
      { id: "alt_1792513987763", name: "Gaaman", classKey: "deathknight", spec: "DK Escarcha", gs: 5900, notes: "El segundo mas pitudo" },
      { id: "alt_1792616782121", name: "Brakarelduro", classKey: "paladin", spec: "Pala Reprensión", gs: 5700, gsRaw: "5.7", notes: "" }
    ]
  },
  {
    playerName: "Franco",
    isGuild: true,
    guildRank: "Oficial / Coronel",
    main: { id: "char_franco_main", name: "FranFranco", classKey: "hunter", spec: "Cazador Puntería", gs: 5860, notes: "Caza pervertido · Organizador de raid" },
    alters: [
      { id: "alt_1792470292985", name: "Velicer", classKey: "mage", spec: "Mago Fuego", gs: 5880, notes: "Maga sexy" },
      { id: "alt_1792470330977", name: "Esvelan", classKey: "paladin", spec: "Pala Reprensión", gs: 6030, notes: "Paladina sexy" }
    ]
  },
  {
    playerName: "TheKing",
    isGuild: true,
    guildRank: "Coronel / SubGM",
    main: { id: "char_theking_main", name: "TheKingPene", classKey: "hunter", spec: "Cazador Puntería", gs: 5969, notes: "" },
    alters: [
      { id: "alt_1792635192228", name: "ElCaminon", classKey: "druid", spec: "Dudu Árbol", gs: 6046, notes: "Y pollo 6046" },
      { id: "alt_1792635283227", name: "ElNefrotkla", classKey: "mage", spec: "Mago Fuego", gs: 6051, notes: "" },
      { id: "alt_1792635364500", name: "Coloteton", classKey: "paladin", spec: "Pala Sagrado", gs: 5400, gsRaw: "5.4", notes: "Dual Retri 5050" },
      { id: "alt_1792635432904", name: "ElXokitas", classKey: "warrior", spec: "Guerrero Furia", gs: 5200, gsRaw: "5.2", notes: "Dual tank 5.0" },
      { id: "alt_1792635529476", name: "ElPeladodagger", classKey: "rogue", spec: "Pícaro Combate", gs: 5200, gsRaw: "5.2", notes: "" },
      { id: "alt_1792635843976", name: "Secrecion", classKey: "priest", spec: "Sacer Disci", gs: 5800, gsRaw: "5.8", notes: "Dual Sombra 5.8" },
      { id: "alt_1792635907856", name: "PegaCamion", classKey: "shaman", spec: "Chamán Resto", gs: 5921, notes: "" }
    ]
  },
  {
    playerName: "Sebas",
    isGuild: true,
    guildRank: "Oficial",
    main: { id: "char_sebas_main", name: "Evelynns", classKey: "warrior", spec: "Guerrero Furia", gs: 6100, gsRaw: "6.1", notes: "" },
    alters: [
      { id: "alt_1792616576296", name: "Sbash", classKey: "warrior", spec: "Guerrero Furia", gs: 5500, gsRaw: "5.5", notes: "" },
      { id: "alt_1792616624167", name: "Dachel", classKey: "rogue", spec: "Pícaro Asesinato", gs: 5600, gsRaw: "5.6", notes: "" }
    ]
  },
  {
    playerName: "Nunu",
    isGuild: true,
    guildRank: "Coronel / SubGM",
    main: { id: "char_nunu_main", name: "Nunurut", classKey: "priest", spec: "Sacer Disci", gs: 5700, notes: "Dual es sombra 5600" },
    alters: [
      { id: "alt_1792541699592", name: "Tuturut", classKey: "druid", spec: "Dudu Árbol", gs: 5900, notes: "Dual Pollo 5700", isGuild: false },
      { id: "alt_1792541766985", name: "Ekio", classKey: "deathknight", spec: "DK Profano", gs: 5500, notes: "Dual tank sangre 5200", isGuild: false },
      { id: "alt_1792541812317", name: "Pupurut", classKey: "paladin", spec: "Pala Protección", gs: 5800, notes: "Dual sagrado heal 5400", isGuild: false },
      { id: "alt_1792541973767", name: "Cucurut", classKey: "shaman", spec: "Chamán Resto", gs: 5800, notes: "Dual elemental dps 5400", isGuild: false },
      { id: "alt_1792542167254", name: "Gugurut", classKey: "warrior", spec: "Guerrero Furia", gs: 5500, notes: "Dual prot tank 5000", isGuild: false }
    ]
  },
  {
    playerName: "Turotial",
    isGuild: true,
    guildRank: "Core Raider",
    main: { id: "char_turotial_main", name: "Turotial", classKey: "deathknight", spec: "DK Sangre (Tank)", gs: 5700, notes: "Main Tank (con Garras)" },
    alters: []
  },
  {
    playerName: "Yatala",
    isGuild: true,
    guildRank: "Core Raider",
    main: { id: "char_yatala_main", name: "Yatala", classKey: "paladin", spec: "Pala Protección", gs: 5900, notes: "Off Tank / Sacrificio divino" },
    alters: []
  }
];

const SEED_OFFICER_NOTES = {
  char_turotial_main: "Muy fiable de Main Tank; avisarle 15 min antes para bufos y garras.",
  char_franco_main: "Organizador de banda y redirecciones en pulls de LK/Putricidio."
};

function buildInitialCharacters() {
  const rows = [];
  let idx = 0;
  for (const player of SEED_CENSUS_RAW) {
    const ownerId = player.playerName === "Franco" ? "demo-user" : null;
    rows.push({
      id: player.main.id,
      owner_profile_id: ownerId,
      player_name: player.playerName,
      char_name: player.main.name,
      is_main: true,
      is_guild: player.isGuild !== false,
      guild_rank: player.guildRank || "Miembro",
      class_key: player.main.classKey,
      spec: player.main.spec,
      dual_spec: "",
      role: resolveCanonicalRole(player.main.spec, player.main.role),
      gs: player.main.gs || null,
      gs_raw: player.main.gs ? formatGsShort(player.main.gs) : player.main.gsRaw || "",
      notes: player.main.notes || "",
      sort_order: idx++
    });
    for (const alt of player.alters) {
      rows.push({
        id: alt.id,
        owner_profile_id: ownerId,
        player_name: player.playerName,
        char_name: alt.name,
        is_main: false,
        is_guild: alt.isGuild !== undefined ? alt.isGuild : player.isGuild !== false,
        guild_rank: player.guildRank || "Miembro",
        class_key: alt.classKey,
        spec: alt.spec,
        dual_spec: "",
        role: resolveCanonicalRole(alt.spec, alt.role),
        gs: alt.gs || null,
        gs_raw: alt.gs ? formatGsShort(alt.gs) : alt.gsRaw || "",
        notes: alt.notes || "",
        sort_order: idx++
      });
    }
  }
  return rows;
}

const COMMON_TIMEZONES = [
  { id: "auto", label: "Automática del sistema (sin ubicación)" },
  { id: "Europe/Madrid", label: "España Peninsular (CET/CEST)" },
  { id: "Atlantic/Canary", label: "Canarias / Portugal (WET/WEST)" },
  { id: "America/Argentina/Buenos_Aires", label: "Argentina / Uruguay (ART)" },
  { id: "America/Santiago", label: "Chile (CLT/CLST)" },
  { id: "America/Bogota", label: "Colombia / Perú / Ecuador (COT)" },
  { id: "America/Mexico_City", label: "México Centro (CST)" },
  { id: "America/Caracas", label: "Venezuela / Bolivia (VET)" },
  { id: "UTC", label: "Hora Server / Zulú (UTC)" }
];

function buildFutureUtcIso(daysAhead, utcHour = 0, utcMinute = 0) {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead, utcHour, utcMinute, 0, 0)
  ).toISOString();
}

function buildFutureIso(daysAhead, hour, minute = 0) {
  return buildFutureUtcIso(daysAhead, hour, minute);
}

function buildInitialRaids() {
  return [
    {
      id: "raid_icc25n_viernes",
      title: "ICC 25N — Core Hermandad",
      instance_key: "icc25n",
      size: 25,
      raid_date: buildFutureUtcIso(2, 0, 0),
      min_gs: 5400,
      loot_rules: INSTANCE_TEMPLATES.icc25n.defaultLoot,
      description: "Limpieza completa 12/12 + intentos a Rey Exánime. Estar en Discord 15 min antes con frascos y comidas.",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_icc25h_sabado",
      title: "ICC 25H — Progreso Heroico",
      instance_key: "icc25h",
      size: 25,
      raid_date: buildFutureUtcIso(3, 0, 0),
      min_gs: 5800,
      loot_rules: INSTANCE_TEMPLATES.icc25h.defaultLoot,
      description: "Avance en modos heroicos (Tuétano, Lady, Barcos, Libramorte, Carapútrea, Panzachancro).",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_sr25n_domingo",
      title: "Sagrario Rubí 25N — Semanal",
      instance_key: "rs25n",
      size: 25,
      raid_date: buildFutureUtcIso(4, 0, 0),
      min_gs: 5500,
      loot_rules: INSTANCE_TEMPLATES.rs25n.defaultLoot,
      description: "Halion 25N rápido antes del reinicio semanal.",
      status: "open",
      allow_guests: true,
      slots_config: { tank: 2, healer: 5, ranged: 9, melee: 9 }
    },
    {
      id: "raid_icc10h_miercoles",
      title: "ICC 10H — Grupo 1",
      instance_key: "icc10h",
      size: 10,
      raid_date: buildFutureUtcIso(6, 0, 0),
      min_gs: 5600,
      loot_rules: INSTANCE_TEMPLATES.icc10h.defaultLoot,
      description: "Run ágil de 10 jugadores para marcas y armas heroicas.",
      status: "open",
      allow_guests: false,
      slots_config: { tank: 2, healer: 2, ranged: 3, melee: 3 }
    }
  ];
}

function buildInitialSignups() {
  return [
    {
      id: "sup_1",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_turotial_main",
      player_name: "Turotial",
      char_name: "Turotial",
      class_key: "deathknight",
      spec: "DK Sangre (Tank)",
      role: "tank",
      gs: 5700,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Main Tank (con Garras)"
    },
    {
      id: "sup_2",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_yatala_main",
      player_name: "Yatala",
      char_name: "Yatala",
      class_key: "paladin",
      spec: "Pala Protección",
      role: "tank",
      gs: 5900,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Off Tank / Sacrificio divino"
    },
    {
      id: "sup_3",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_nunu_main",
      player_name: "Nunu",
      char_name: "Nunurut",
      class_key: "priest",
      spec: "Sacer Disci",
      role: "healer",
      gs: 5700,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 2,
      notes: "Escudos / Dual sombra 5600"
    },
    {
      id: "sup_4",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792635192228",
      player_name: "TheKing",
      char_name: "ElCaminon",
      class_key: "druid",
      spec: "Dudu Árbol",
      role: "healer",
      gs: 6046,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 2,
      notes: "Dual Pollo 6046"
    },
    {
      id: "sup_5",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792635907856",
      player_name: "TheKing",
      char_name: "PegaCamion",
      class_key: "shaman",
      spec: "Chamán Resto",
      role: "healer",
      gs: 5921,
      status: "tentative",
      roster_bucket: "core",
      group_number: 2,
      notes: "Ansia de sangre"
    },
    {
      id: "sup_6",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_morgo_main",
      player_name: "Morgorotth",
      char_name: "Morgorotth",
      class_key: "warlock",
      spec: "Brujo Demo",
      role: "ranged",
      gs: 5986,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 3,
      notes: "Pacto Demoníaco (+SP)"
    },
    {
      id: "sup_7",
      raid_id: "raid_icc25n_viernes",
      profile_id: "demo-user",
      character_id: "char_franco_main",
      player_name: "Franco",
      char_name: "FranFranco",
      class_key: "hunter",
      spec: "Cazador Puntería",
      role: "ranged",
      gs: 5860,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 1,
      notes: "Redirección"
    },
    {
      id: "sup_9",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "char_sebas_main",
      player_name: "Sebas",
      char_name: "Evelynns",
      class_key: "warrior",
      spec: "Guerrero Furia",
      role: "melee",
      gs: 6100,
      status: "confirmed",
      roster_bucket: "core",
      group_number: 4,
      notes: "Hender armadura"
    },
    {
      id: "sup_10",
      raid_id: "raid_icc25n_viernes",
      profile_id: null,
      character_id: "alt_1792470330977",
      player_name: "Franco",
      char_name: "Esvelan",
      class_key: "paladin",
      spec: "Pala Reprensión",
      role: "melee",
      gs: 6030,
      status: "confirmed",
      roster_bucket: "bench",
      group_number: 5,
      notes: "Alter listo si falta melee"
    }
  ];
}

// ============================================================================
// PARSER XML DE MIZUS RAIDTRACKER (CTRT <RaidInfo>) Y UTILIDADES DE LOOT
// ============================================================================

function parseMrtDateTime(raw) {
  const txt = String(raw || "").trim();
  if (!txt) return null;
  // Formato por defecto MRT: MM/DD/YY HH:MM:SS (o MM/DD/YYYY HH:MM:SS)
  const m = txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    const mm = Number(m[1]);
    const dd = Number(m[2]);
    let yyyy = Number(m[3]);
    if (yyyy < 100) yyyy += 2000;
    const hh = Number(m[4] || 0);
    const mi = Number(m[5] || 0);
    const ss = Number(m[6] || 0);
    return new Date(Date.UTC(yyyy, mm - 1, dd, hh, mi, ss)).toISOString();
  }
  const d = new Date(txt);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function mrtDirectText(parent, tagName) {
  if (!parent) return "";
  for (const ch of parent.children) {
    if (ch.tagName === tagName) return (ch.textContent || "").trim();
  }
  return "";
}

function mrtDirectChild(parent, tagName) {
  if (!parent) return null;
  for (const ch of parent.children) {
    if (ch.tagName === tagName) return ch;
  }
  return null;
}

function getMrtDifficultyMeta(diffCode) {
  const code = Number(diffCode) || 2;
  const map = {
    1: { code: 1, size: 10, label: "10N", isHeroic: false },
    2: { code: 2, size: 25, label: "25N", isHeroic: false },
    3: { code: 3, size: 10, label: "10H", isHeroic: true },
    4: { code: 4, size: 25, label: "25H", isHeroic: true }
  };
  return map[code] || map[2];
}

function getWowheadWotlkItemUrl(itemId) {
  const id = Number(itemId);
  if (!id) return "";
  return `https://www.wowhead.com/wotlk/es/item=${id}`;
}

function parseMrtXml(xmlText) {
  const raw = String(xmlText || "").trim();
  if (!raw) throw new Error("Pega primero el texto XML exportado por Mizus RaidTracker.");

  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, "text/xml");
  if (doc.querySelector("parsererror")) {
    throw new Error("El texto no es un XML válido. Asegúrate de copiarlo entero desde <RaidInfo> hasta </RaidInfo>.");
  }
  const root = doc.documentElement;
  if (!root || root.tagName !== "RaidInfo") {
    throw new Error("No se encontró la etiqueta raíz <RaidInfo>. Usa el formato CTRT/XML de Mizus RaidTracker.");
  }

  const zoneName = mrtDirectText(root, "zone") || "Banda";
  const realm = mrtDirectText(root, "realm") || "";
  const startIso = parseMrtDateTime(mrtDirectText(root, "start") || mrtDirectText(root, "key")) || new Date().toISOString();
  const endIso = parseMrtDateTime(mrtDirectText(root, "end"));

  // Mapa inicial de jugadores desde <PlayerInfos> y <Join>/<Leave>
  const attendeesMap = new Map();
  const ensureAttendee = (charName, classKeyRaw = "") => {
    const clean = String(charName || "").trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    const cls = String(classKeyRaw || "").trim().toLowerCase();
    const validClass = WOW_CLASSES[cls] ? cls : "none";
    if (!attendeesMap.has(key)) {
      attendeesMap.set(key, {
        char_name: clean,
        class_key: validClass,
        boss_count: 0,
        first_seen: null,
        last_seen: null
      });
    } else if (validClass !== "none" && attendeesMap.get(key).class_key === "none") {
      attendeesMap.get(key).class_key = validClass;
    }
    return attendeesMap.get(key);
  };

  const playerInfosEl = mrtDirectChild(root, "PlayerInfos");
  if (playerInfosEl) {
    for (const kEl of playerInfosEl.children) {
      ensureAttendee(mrtDirectText(kEl, "name"), mrtDirectText(kEl, "class"));
    }
  }

  const joinEl = mrtDirectChild(root, "Join");
  if (joinEl) {
    for (const kEl of joinEl.children) {
      const entry = ensureAttendee(mrtDirectText(kEl, "player"), mrtDirectText(kEl, "class"));
      const t = parseMrtDateTime(mrtDirectText(kEl, "time"));
      if (entry && t && (!entry.first_seen || t < entry.first_seen)) entry.first_seen = t;
    }
  }

  const leaveEl = mrtDirectChild(root, "Leave");
  if (leaveEl) {
    for (const kEl of leaveEl.children) {
      const entry = ensureAttendee(mrtDirectText(kEl, "player"));
      const t = parseMrtDateTime(mrtDirectText(kEl, "time"));
      if (entry && t && (!entry.last_seen || t > entry.last_seen)) entry.last_seen = t;
    }
  }

  // BossKills
  const bossKills = [];
  const bossKillsEl = mrtDirectChild(root, "BossKills");
  let detectedDiff = null;
  if (bossKillsEl) {
    for (const bEl of bossKillsEl.children) {
      const bossName = mrtDirectText(bEl, "name") || "Boss";
      const diff = Number(mrtDirectText(bEl, "difficulty")) || 2;
      if (!detectedDiff) detectedDiff = diff;
      const bossTime = parseMrtDateTime(mrtDirectText(bEl, "time"));
      const attEl = mrtDirectChild(bEl, "attendees");
      const bossAttendees = [];
      const seenBoss = new Set();
      if (attEl) {
        for (const aEl of attEl.children) {
          const aName = mrtDirectText(aEl, "name");
          if (!aName) continue;
          const lower = aName.toLowerCase();
          if (seenBoss.has(lower)) continue;
          seenBoss.add(lower);
          const entry = ensureAttendee(aName);
          if (entry) entry.boss_count += 1;
          bossAttendees.push(entry ? entry.char_name : aName);
        }
      }
      bossKills.push({
        name: bossName,
        difficulty: diff,
        time_iso: bossTime,
        attendees: bossAttendees
      });
    }
  }

  // Loot (filtrando Destroyed Magic Item ID 35788 de compatibilidad CTRT)
  const lootItems = [];
  const lootEl = mrtDirectChild(root, "Loot");
  if (lootEl) {
    for (const lEl of lootEl.children) {
      const itemName = mrtDirectText(lEl, "ItemName");
      const itemIdRaw = mrtDirectText(lEl, "ItemID");
      const itemId = Number((itemIdRaw.split(":")[0] || "").trim()) || 0;
      if (itemId === 35788 || itemName === "Destroyed Magic Item") continue;
      if (!itemName && !itemId) continue;

      const diff = Number(mrtDirectText(lEl, "Difficulty")) || detectedDiff || 2;
      if (!detectedDiff) detectedDiff = diff;
      const player = mrtDirectText(lEl, "Player") || "";
      const boss = mrtDirectText(lEl, "Boss") || "";
      const color = mrtDirectText(lEl, "Color") || "ffa335ee";
      const count = Number(mrtDirectText(lEl, "Count")) || 1;
      const timeIso = parseMrtDateTime(mrtDirectText(lEl, "Time"));

      lootItems.push({
        item_id: itemId,
        item_name: itemName || `Objeto #${itemId}`,
        color,
        count,
        player,
        boss,
        time_iso: timeIso,
        difficulty: diff,
        is_disenchanted: player.toLowerCase() === "disenchanted"
      });
    }
  }

  // Dificultad/tamaño fallback si no hubo BossKills ni Loot (ej. solo snapshot/asistentes)
  if (!detectedDiff) {
    const instEl = mrtDirectChild(root, "instance");
    const instDiff = Number(mrtDirectText(instEl, "difficulty"));
    if (instDiff >= 1 && instDiff <= 4) detectedDiff = instDiff;
    else detectedDiff = attendeesMap.size > 12 ? 2 : 1;
  }
  const diffMeta = getMrtDifficultyMeta(detectedDiff);

  const attendees = Array.from(attendeesMap.values()).sort((a, b) => {
    if (b.boss_count !== a.boss_count) return b.boss_count - a.boss_count;
    return a.char_name.localeCompare(b.char_name, "es");
  });

  return {
    zone_name: zoneName,
    realm,
    size: diffMeta.size,
    difficulty: diffMeta.code,
    difficulty_label: diffMeta.label,
    started_at: startIso,
    ended_at: endIso,
    boss_kills: bossKills,
    attendees,
    loot_items: lootItems
  };
}
