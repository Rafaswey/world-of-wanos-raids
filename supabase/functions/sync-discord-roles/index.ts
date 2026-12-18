// Supabase Edge Function: sync-discord-roles
// Verifica la pertenencia del usuario al servidor Discord de World of Wanos
// y traduce sus roles de Discord en privilegios reales en `profiles`.
// El secreto privado ADMIN_DISCORD_IDS (solo visible en el panel de Supabase del creador)
// otorga permisos completos de mantenimiento (`admin`) conservando el rango visual de Discord.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RoleMapping {
  discord_role_id: string;
  discord_role_name: string;
  app_role: "admin" | "coronel" | "officer" | "raider" | "member" | "guest";
  guild_rank_label: string;
  priority: number;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const guildId = Deno.env.get("DISCORD_GUILD_ID") ?? "";
    const botToken = Deno.env.get("DISCORD_BOT_TOKEN") ?? "";
    const adminDiscordIds = (Deno.env.get("ADMIN_DISCORD_IDS") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Falta cabecera Authorization" }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return jsonResponse({ error: "Sesión no válida" }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const providerToken: string | undefined = body?.provider_token;

    const adminClient = createClient(supabaseUrl, supabaseServiceKey);

    const meta = user.user_metadata ?? {};
    const discordId: string | undefined =
      meta.provider_id ?? meta.sub ?? user.app_metadata?.provider_id;
    const discordUsername: string =
      meta.name ?? meta.user_name ?? meta.full_name ?? "Aventurero";
    const discordGlobalName: string =
      meta.custom_claims?.global_name ?? meta.full_name ?? discordUsername;
    const avatarUrl: string | null = meta.avatar_url ?? null;

    if (!guildId) {
      return jsonResponse(
        { error: "DISCORD_GUILD_ID no configurado en los secretos de la Edge Function" },
        500
      );
    }

    let guildMember = false;
    let roleIds: string[] = [];
    let memberNick: string | null = null;
    let memberUserGlobalName: string | null = null;
    let memberUserUsername: string | null = null;

    const { data: existingProfile } = await adminClient
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();

    let discordRes: Response | null = null;
    if (providerToken) {
      discordRes = await fetch(
        `https://discord.com/api/v10/users/@me/guilds/${guildId}/member`,
        { headers: { Authorization: `Bearer ${providerToken}` } }
      );
    } else if (botToken && discordId) {
      discordRes = await fetch(
        `https://discord.com/api/v10/guilds/${guildId}/members/${discordId}`,
        { headers: { Authorization: `Bot ${botToken}` } }
      );
    }

    const isMaintainer = Boolean(discordId && adminDiscordIds.includes(discordId));

    if (discordRes && discordRes.ok) {
      const memberData = await discordRes.json();
      guildMember = true;
      roleIds = Array.isArray(memberData.roles) ? memberData.roles : [];
      memberNick = memberData.nick ?? null;
      memberUserGlobalName = memberData.user?.global_name ?? null;
      memberUserUsername = memberData.user?.username ?? null;
    } else if (discordRes && discordRes.status === 404) {
      guildMember = false;
      roleIds = [];
    } else if (!discordRes && existingProfile) {
      // Sin provider_token ni BOT_TOKEN, al menos aseguramos is_maintainer y admin en el perfil existente
      if (
        Boolean(existingProfile.is_maintainer) !== isMaintainer ||
        (isMaintainer && existingProfile.app_role !== "admin")
      ) {
        const { data: patchedProfile } = await adminClient
          .from("profiles")
          .update({
            is_maintainer: isMaintainer,
            app_role: isMaintainer ? "admin" : existingProfile.app_role,
            guild_member: isMaintainer ? true : existingProfile.guild_member,
            synced_at: new Date().toISOString(),
          })
          .eq("id", user.id)
          .select()
          .single();
        return jsonResponse({ profile: patchedProfile ?? { ...existingProfile, is_maintainer: isMaintainer }, skipped: true });
      }
      return jsonResponse({ profile: existingProfile, skipped: true });
    }

    const { data: mappings } = await adminClient
      .from("discord_role_mappings")
      .select("*")
      .order("priority", { ascending: false });

    let appRole: RoleMapping["app_role"] = guildMember ? "member" : "guest";
    let rankLabel = guildMember ? "Miembro" : "Externo";

    if (guildMember && Array.isArray(mappings)) {
      const matched = (mappings as RoleMapping[])
        .filter((m) => roleIds.includes(m.discord_role_id))
        .sort((a, b) => b.priority - a.priority);

      if (matched.length > 0) {
        appRole = matched[0].app_role;
        rankLabel = matched[0].guild_rank_label;
      }
    }

    // Secreto privado del creador/mantenedor de la web:
    // otorga permisos `admin` en BD conservando intacta su etiqueta de rol real de Discord.
    if (isMaintainer) {
      appRole = "admin";
      if (!guildMember) {
        rankLabel = "Coronel";
      }
    }

    const latestGlobalName = memberUserGlobalName || discordGlobalName || discordUsername;
    const latestServerName = memberNick || memberUserGlobalName || discordGlobalName || memberUserUsername || discordUsername;

    const { data: updatedProfile, error: upsertError } = await adminClient
      .from("profiles")
      .upsert(
        {
          id: user.id,
          discord_id: discordId ?? null,
          discord_username: latestServerName,
          discord_global_name: latestGlobalName,
          avatar_url: avatarUrl,
          guild_member: guildMember || isMaintainer,
          discord_role_ids: roleIds,
          app_role: appRole,
          guild_rank_label: rankLabel,
          is_maintainer: isMaintainer,
          synced_at: new Date().toISOString(),
        },
        { onConflict: "id" }
      )
      .select()
      .single();

    if (upsertError) {
      return jsonResponse({ error: upsertError.message }, 500);
    }

    // Si cambió su nick/nombre en Discord respecto al perfil anterior, sincronizar fichas vinculadas
    let renamedChars = 0;
    const candidateOldNames = new Set(
      [
        existingProfile?.discord_username,
        existingProfile?.discord_global_name,
        discordUsername,
        discordGlobalName,
        "Aventurero",
        "",
      ]
        .filter((s): s is string => typeof s === "string")
        .map((s) => s.trim().toLowerCase())
    );
    candidateOldNames.delete(latestServerName.trim().toLowerCase());

    if (latestServerName && candidateOldNames.size > 0) {
      const { data: ownedChars } = await adminClient
        .from("characters")
        .select("id, player_name")
        .eq("owner_profile_id", user.id);

      const idsToRename = (ownedChars ?? [])
        .filter((c) => candidateOldNames.has((c.player_name ?? "").trim().toLowerCase()))
        .map((c) => c.id);

      if (idsToRename.length > 0) {
        await adminClient
          .from("characters")
          .update({ player_name: latestServerName })
          .in("id", idsToRename);

        await adminClient
          .from("raid_signups")
          .update({ player_name: latestServerName })
          .in("character_id", idsToRename);

        renamedChars = idsToRename.length;
      }
    }

    return jsonResponse({ profile: updatedProfile, synced: true, renamedChars });
  } catch (err) {
    return jsonResponse({ error: String(err) }, 500);
  }
});

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
