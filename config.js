// ============================================================================
// CONFIGURACIÓN DE CONEXIÓN - WORLD OF WANOS (GitHub Pages + Supabase + Discord)
// ============================================================================
// Mientras SUPABASE_URL y SUPABASE_ANON_KEY estén vacíos, la web arranca
// automáticamente en "Modo Demo Local" con los datos reales de World of Wanos
// guardados en localStorage y un selector para simular cada rango de Discord.
// Cuando configures Supabase siguiendo SETUP_GITHUB_SUPABASE.md, pega tus claves aquí.

window.WANOS_CONFIG = {
  GUILD_NAME: "World of Wanos",
  SERVER_NAME: "UltimoWoW · WotLK 3.3.5a",

  // Rellenar tras crear el proyecto en Supabase:
  SUPABASE_URL: "https://wqtkvbjtutqyamhkbvde.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_PA_n7_ai8RVb28-_9s2BPQ_bwaT8_z2",

  // ID del servidor de Discord de World of Wanos (Modo Desarrollador -> Copiar ID del servidor)
  DISCORD_GUILD_ID: "1461511689206890539",

  // (Opcional) Webhook de un canal de Discord para anunciar raids con 1 clic
  DISCORD_WEBHOOK_URL: "",

  // Mapeo oficial de Roles del Discord de World of Wanos
  DEFAULT_ROLE_MAPPINGS: [
    {
      discord_role_id: "1471631342654718042",
      discord_role_name: "Admin",
      app_role: "admin",
      guild_rank_label: "Guild Master / Admin",
      priority: 100
    },
    {
      discord_role_id: "1471632110199771240",
      discord_role_name: "CORONEL",
      app_role: "coronel",
      guild_rank_label: "Coronel",
      priority: 80
    },
    {
      discord_role_id: "1494381832894943262",
      discord_role_name: "OFICIAL",
      app_role: "officer",
      guild_rank_label: "Oficial",
      priority: 60
    },
    {
      discord_role_id: "1545933041648795710",
      discord_role_name: "Miembro",
      app_role: "member",
      guild_rank_label: "Miembro",
      priority: 30
    },
    {
      discord_role_id: "1555830448767242241",
      discord_role_name: "Invitado",
      app_role: "guest",
      guild_rank_label: "Invitado",
      priority: 10
    }
  ]
};
