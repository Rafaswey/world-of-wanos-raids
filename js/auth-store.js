// ============================================================================
// CAPA DE AUTENTICACIÓN (DISCORD) Y DATOS (SUPABASE / MODO DEMO LOCAL)
// ============================================================================

const STORAGE_KEY = "wanos_raids_portal_v3";

class WanosStore {
  constructor() {
    this.cfg = window.WANOS_CONFIG || {};
    this.isOnlineMode = Boolean(
      this.cfg.SUPABASE_URL &&
      this.cfg.SUPABASE_ANON_KEY &&
      window.supabase &&
      typeof window.supabase.createClient === "function"
    );

    this.sb = null;
    this.user = null;
    this.profile = null;
    this.raids = [];
    this.signups = [];
    this.characters = [];
    this.officerNotes = {}; // { [characterId]: string } - solo staff
    this.claimRequests = []; // solicitudes de vinculación de fichas
    this.raidLogs = []; // logs importados de Mizus RaidTracker
    this.raidComments = []; // comentarios públicos en raids
    this.siteVisits = []; // estadísticas de visitas (solo mantenedor)
    this.roleMappings = [];
    this.listeners = [];
    this.realtimeChannel = null;
    this._visitTrackedKey = null;
  }

  subscribe(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  notify() {
    for (const fn of this.listeners) {
      try {
        fn(this);
      } catch (err) {
        console.error("Listener error:", err);
      }
    }
  }

  async init() {
    if (this.isOnlineMode) {
      this.sb = window.supabase.createClient(this.cfg.SUPABASE_URL, this.cfg.SUPABASE_ANON_KEY);
      await this.initOnline();
    } else {
      this.initLocal();
    }
    this.notify();
    setTimeout(() => {
      this.trackSiteVisit({ incrementView: true }).catch(() => {});
    }, 150);
  }

  // --------------------------------------------------------------------------
  // MODO DEMO LOCAL
  // --------------------------------------------------------------------------
  initLocal() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        this.raids = parsed.raids || buildInitialRaids();
        this.signups = parsed.signups || buildInitialSignups();
        this.characters = parsed.characters || buildInitialCharacters();
        this.officerNotes = parsed.officerNotes || { ...SEED_OFFICER_NOTES };
        this.claimRequests = parsed.claimRequests || [];
        this.raidLogs = parsed.raidLogs || [];
        this.raidComments = parsed.raidComments || [];
        this.siteVisits = parsed.siteVisits || [];
        const loadedMappings = parsed.roleMappings || [];
        const hasOnlyDemoPlaceholders =
          loadedMappings.length === 0 ||
          loadedMappings.every((m) => String(m.discord_role_id).startsWith("demo-role-"));
        this.roleMappings = (hasOnlyDemoPlaceholders
          ? [...(this.cfg.DEFAULT_ROLE_MAPPINGS || [])]
          : loadedMappings
        ).map((m) =>
          m.discord_role_id === "1471632110199771240" ? { ...m, app_role: "coronel" } : m
        );
        this.profile = parsed.profile || this.createDemoProfile("officer_admin");
        this.user = { id: this.profile.id };
        return;
      } catch (e) {
        console.warn("Error leyendo localStorage, restaurando semilla:", e);
      }
    }
    this.resetLocalDemo(false);
  }

  createDemoProfile(demoPreset = "officer_admin") {
    const presets = {
      admin: { app_role: "admin", label: "Guild Master / Admin", mode: "admin" },
      officer_admin: { app_role: "admin", label: "Coronel", mode: "officer_admin" },
      coronel: { app_role: "coronel", label: "Coronel", mode: "coronel" },
      officer: { app_role: "officer", label: "Oficial", mode: "officer" },
      raider: { app_role: "raider", label: "Core Raider", mode: "raider" },
      member: { app_role: "member", label: "Miembro", mode: "member" },
      guest: { app_role: "guest", label: "Invitado", mode: "guest" }
    };
    const p = presets[demoPreset] || presets.officer_admin;
    return {
      id: "demo-user",
      discord_id: "demo-franco-id",
      discord_username: "Franco#Wanos",
      discord_global_name: "Franco (Demo Discord)",
      avatar_url: null,
      guild_member: p.app_role !== "guest",
      discord_role_ids: [],
      app_role: p.app_role,
      guild_rank_label: p.label,
      is_maintainer: p.mode === "officer_admin",
      demo_preset: p.mode,
      synced_at: new Date().toISOString()
    };
  }

  saveLocal() {
    if (this.isOnlineMode) return;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        raids: this.raids,
        signups: this.signups,
        characters: this.characters,
        officerNotes: this.officerNotes,
        claimRequests: this.claimRequests,
        raidLogs: this.raidLogs,
        raidComments: this.raidComments,
        siteVisits: this.siteVisits,
        roleMappings: this.roleMappings,
        profile: this.profile
      })
    );
  }

  resetLocalDemo(shouldNotify = true) {
    this.raids = buildInitialRaids();
    this.signups = buildInitialSignups();
    this.characters = buildInitialCharacters();
    this.officerNotes = { ...SEED_OFFICER_NOTES };
    this.claimRequests = [];
    this.raidLogs = [];
    this.raidComments = [];
    this.siteVisits = [];
    this.roleMappings = [...(this.cfg.DEFAULT_ROLE_MAPPINGS || [])];
    this.profile = this.createDemoProfile("officer_admin");
    this.user = { id: this.profile.id };
    this.saveLocal();
    if (shouldNotify) this.notify();
  }

  setDemoRole(demoPreset) {
    if (this.isOnlineMode) return;
    this.profile = this.createDemoProfile(demoPreset);
    this.saveLocal();
    this.notify();
  }

  // --------------------------------------------------------------------------
  // MODO ONLINE SUPABASE + DISCORD
  // --------------------------------------------------------------------------
  async initOnline() {
    const { data: sessionData } = await this.sb.auth.getSession();
    const session = sessionData?.session || null;

    if (session?.user) {
      this.user = session.user;
      await this.loadMyProfile();
      if (session.provider_token) {
        await this.syncDiscordRoles(session.provider_token);
      }
    }

    this.sb.auth.onAuthStateChange(async (event, newSession) => {
      if (event === "SIGNED_IN" && newSession?.user) {
        this.user = newSession.user;
        await this.loadMyProfile();
        if (newSession.provider_token) {
          await this.syncDiscordRoles(newSession.provider_token);
        }
        await this.refreshAllOnline();
        this.trackSiteVisit({ incrementView: false }).catch(() => {});
      } else if (event === "SIGNED_OUT") {
        this.user = null;
        this.profile = null;
        this.officerNotes = {};
        this.siteVisits = [];
        this.notify();
      }
    });

    await this.refreshAllOnline();
    this.setupRealtime();
  }

  async loadMyProfile() {
    if (!this.user) return;
    const { data } = await this.sb.from("profiles").select("*").eq("id", this.user.id).single();
    if (data) {
      this.profile = data;
    } else {
      const meta = this.user.user_metadata || {};
      this.profile = {
        id: this.user.id,
        discord_username: meta.name || meta.user_name || "Aventurero",
        discord_global_name: meta.full_name || meta.name || "Aventurero",
        avatar_url: meta.avatar_url || null,
        guild_member: false,
        app_role: "guest",
        guild_rank_label: "Sin sincronizar"
      };
    }
  }

  async syncDiscordRoles(providerToken = null) {
    if (!this.isOnlineMode || !this.user) return { ok: false, error: "Sin sesión online" };
    try {
      const { data, error } = await this.sb.functions.invoke("sync-discord-roles", {
        body: { provider_token: providerToken }
      });
      if (error) throw error;
      if (data?.profile) {
        this.profile = data.profile;
        await this.refreshAllOnline();
        return { ok: true, profile: data.profile };
      }
      return { ok: false, error: "Respuesta inesperada al sincronizar" };
    } catch (err) {
      console.error("syncDiscordRoles error:", err);
      return { ok: false, error: err.message || String(err) };
    }
  }

  async signInWithDiscord() {
    if (!this.isOnlineMode) {
      throw new Error("Configura SUPABASE_URL y SUPABASE_ANON_KEY en config.js para activar el login real con Discord.");
    }
    const redirectTo = window.location.href.split("#")[0];
    const { error } = await this.sb.auth.signInWithOAuth({
      provider: "discord",
      options: {
        redirectTo,
        scopes: "identify guilds guilds.members.read"
      }
    });
    if (error) throw error;
  }

  async signOut() {
    if (!this.isOnlineMode) return;
    await this.sb.auth.signOut();
    this.user = null;
    this.profile = null;
    this.officerNotes = {};
    this.claimRequests = [];
    this.siteVisits = [];
    this.notify();
  }

  async refreshAllOnline() {
    const queries = [
      this.sb.from("raids").select("*").order("raid_date", { ascending: true }),
      this.sb.from("raid_signups").select("*").order("created_at", { ascending: true }),
      this.sb.from("characters").select("*").order("sort_order", { ascending: true }),
      this.sb.from("discord_role_mappings").select("*").order("priority", { ascending: false }),
      this.sb.from("raid_logs").select("*").order("started_at", { ascending: false }),
      this.sb.from("raid_comments").select("*").order("created_at", { ascending: true })
    ];

    const staffIdx = this.isStaff() ? queries.length : -1;
    if (this.isStaff()) {
      queries.push(this.sb.from("character_officer_notes").select("*"));
    }

    const claimsIdx = this.isGuildMember() ? queries.length : -1;
    if (this.isGuildMember()) {
      queries.push(
        this.sb.from("claim_requests").select("*").order("created_at", { ascending: false })
      );
    }

    const visitsIdx = this.isMaintainer() ? queries.length : -1;
    if (this.isMaintainer()) {
      queries.push(
        this.sb.from("site_visits").select("*").order("visited_at", { ascending: false }).limit(500)
      );
    }

    const results = await Promise.all(queries);
    if (results[0].data) this.raids = results[0].data;
    if (results[1].data) this.signups = results[1].data;
    if (results[2].data) this.characters = results[2].data;
    if (results[3].data) this.roleMappings = results[3].data;
    this.raidLogs = results[4]?.error ? [] : results[4]?.data || [];
    this.raidComments = results[5]?.error ? [] : results[5]?.data || [];

    if (staffIdx >= 0) {
      const notesMap = {};
      for (const row of results[staffIdx]?.data || []) {
        if (row.note) notesMap[row.character_id] = row.note;
      }
      this.officerNotes = notesMap;
    } else {
      this.officerNotes = {};
    }

    if (claimsIdx >= 0) {
      this.claimRequests = results[claimsIdx]?.data || [];
    } else {
      this.claimRequests = [];
    }

    if (visitsIdx >= 0) {
      this.siteVisits = results[visitsIdx]?.error ? [] : results[visitsIdx]?.data || [];
    } else {
      this.siteVisits = [];
    }

    this.notify();
  }

  setupRealtime() {
    if (!this.sb || this.realtimeChannel) return;
    this.realtimeChannel = this.sb
      .channel("wanos-portal-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "raids" }, () => this.refreshAllOnline())
      .on("postgres_changes", { event: "*", schema: "public", table: "raid_signups" }, () => this.refreshAllOnline())
      .on("postgres_changes", { event: "*", schema: "public", table: "characters" }, () => this.refreshAllOnline())
      .on("postgres_changes", { event: "*", schema: "public", table: "character_officer_notes" }, () =>
        this.refreshAllOnline()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "claim_requests" }, () =>
        this.refreshAllOnline()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "raid_logs" }, () =>
        this.refreshAllOnline()
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "raid_comments" }, () =>
        this.refreshAllOnline()
      )
      .subscribe();
  }

  // --------------------------------------------------------------------------
  // PERMISOS BASADOS EN DISCORD
  // --------------------------------------------------------------------------
  getAppRole() {
    if (!this.profile) return "guest";
    return this.profile.app_role || "guest";
  }

  isAdmin() {
    return this.getAppRole() === "admin";
  }

  getPlayerDisplayNameByProfileId(profileId, fallbackName = null) {
    if (profileId) {
      const owned = (this.characters || [])
        .filter((c) => c.owner_profile_id === profileId && (c.player_name || "").trim())
        .sort((a, b) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0) || (a.sort_order ?? 0) - (b.sort_order ?? 0));
      if (owned.length) {
        return owned[0].player_name.trim();
      }
      if (this.profile && this.profile.id === profileId) {
        return (
          this.profile.discord_global_name ||
          this.profile.discord_username ||
          fallbackName ||
          "Aventurero"
        );
      }
    }
    return fallbackName || "Aventurero";
  }

  getCurrentPlayerDisplayName() {
    if (!this.profile) return "Anónimo";
    return this.getPlayerDisplayNameByProfileId(
      this.profile.id,
      this.profile.discord_global_name || this.profile.discord_username || "Aventurero"
    );
  }

  isMaintainer() {
    if (!this.profile) return false;
    if (!this.isOnlineMode) {
      return Boolean(this.profile.is_maintainer || this.profile.demo_preset === "officer_admin");
    }
    return Boolean(this.profile.is_maintainer);
  }

  isCensusEditor() {
    const r = this.getAppRole();
    return r === "admin" || r === "coronel";
  }

  isStaff() {
    const r = this.getAppRole();
    return r === "admin" || r === "coronel" || r === "officer";
  }

  isGuildMember() {
    const r = this.getAppRole();
    return ["admin", "coronel", "officer", "raider", "member"].includes(r);
  }

  canSignupRaid(raid, adminUnlock = false) {
    if (!this.profile) return false;
    if (raid && (raid.status === "completed" || raid.status === "cancelled")) {
      return this.isMaintainer() && Boolean(adminUnlock);
    }
    if (this.isStaff()) return true;
    if (!raid || raid.status !== "open") return false;
    return this.isGuildMember() || Boolean(raid.allow_guests);
  }

  canManageCharacter(char) {
    if (!this.profile) return false;
    if (this.isCensusEditor()) return true;
    return this.isGuildMember() && char.owner_profile_id === this.profile.id;
  }

  canDeleteCharacter(char) {
    if (!this.profile) return false;
    if (this.isAdmin()) return true;
    return this.isGuildMember() && char.owner_profile_id === this.profile.id;
  }

  canReadWriteOfficerNotes() {
    return this.isStaff();
  }

  canReorderCensus() {
    return this.isCensusEditor();
  }

  canModifySignup(signup, raid, adminUnlock = false) {
    if (!this.profile) return false;
    if (raid && (raid.status === "completed" || raid.status === "cancelled")) {
      return this.isMaintainer() && Boolean(adminUnlock);
    }
    if (this.isStaff()) return true;
    return Boolean(raid && raid.status === "open" && signup.profile_id === this.profile.id);
  }

  // --------------------------------------------------------------------------
  // OPERACIONES CRUD: RAIDS
  // --------------------------------------------------------------------------
  async saveRaid(raidObj) {
    const payload = {
      ...raidObj,
      id: raidObj.id || `raid_${Date.now()}`,
      created_by: raidObj.created_by || (this.profile ? this.profile.id : null)
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raids").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idx = this.raids.findIndex((r) => r.id === payload.id);
      if (idx >= 0) this.raids[idx] = payload;
      else this.raids.push(payload);
      this.raids.sort((a, b) => new Date(a.raid_date) - new Date(b.raid_date));
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async saveRaidReport(raidId, reportContent, field = "coach_report") {
    if (!this.isMaintainer()) {
      throw new Error("Solo el mantenedor puede guardar o editar el informe post-raid.");
    }
    if (field !== "coach_report" && field !== "lore_report") {
      throw new Error("Campo de informe no válido.");
    }
    const clean = String(reportContent || "").trim();
    if (this.isOnlineMode) {
      const { error } = await this.sb
        .from("raids")
        .update({ [field]: clean })
        .eq("id", raidId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idx = this.raids.findIndex((r) => r.id === raidId);
      if (idx >= 0) {
        this.raids[idx] = { ...this.raids[idx], [field]: clean };
      }
      this.saveLocal();
      this.notify();
    }
  }

  async saveRaidCoachReport(raidId, reportContent) {
    return this.saveRaidReport(raidId, reportContent, "coach_report");
  }

  async setRaidOffStatus(raidId, { isRaidOff = true, reason = "", nextStatus = "open" } = {}) {
    const raid = this.raids.find((r) => r.id === raidId);
    if (!raid) throw new Error("Raid no encontrada.");

    const wasCancelled = raid.status === "cancelled";
    if (wasCancelled) {
      if (!this.isCensusEditor()) {
        throw new Error("Solo Coroneles y Admin pueden modificar el estado o comentario de un Raid-Off.");
      }
    } else if (!this.isStaff()) {
      throw new Error("Solo Oficiales, Coroneles y Admin pueden marcar una raid como Raid-Off.");
    }

    const cleanReason = String(reason || "").trim();
    if (isRaidOff && !cleanReason) {
      throw new Error("Escribe el motivo del Raid-Off (por ejemplo: falta de gente / tanques / healers).");
    }

    const actorName = this.getCurrentPlayerDisplayName();
    const myDiscordNames = [
      this.profile?.discord_global_name,
      this.profile?.discord_username
    ]
      .filter(Boolean)
      .map((s) => String(s).toLowerCase());
    const keepExistingAuthor =
      wasCancelled &&
      raid.raidoff_by_name &&
      !myDiscordNames.includes(String(raid.raidoff_by_name).toLowerCase());

    const updateFields = isRaidOff
      ? {
          status: "cancelled",
          raidoff_reason: cleanReason,
          raidoff_by_name: keepExistingAuthor ? raid.raidoff_by_name : actorName,
          raidoff_at: wasCancelled && raid.raidoff_at ? raid.raidoff_at : new Date().toISOString()
        }
      : {
          status: nextStatus && nextStatus !== "cancelled" ? nextStatus : "open",
          raidoff_reason: "",
          raidoff_by_name: "",
          raidoff_at: null
        };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raids").update(updateFields).eq("id", raidId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.raids = this.raids.map((r) => (r.id === raidId ? { ...r, ...updateFields } : r));
      this.saveLocal();
      this.notify();
    }
  }

  async deleteRaid(raidId) {
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raids").delete().eq("id", raidId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.raids = this.raids.filter((r) => r.id !== raidId);
      this.signups = this.signups.filter((s) => s.raid_id !== raidId);
      this.saveLocal();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // OPERACIONES CRUD: INSCRIPCIONES (SIGNUPS)
  // --------------------------------------------------------------------------
  async upsertSignup(signupObj) {
    const existing = this.signups.find(
      (s) =>
        s.id === signupObj.id ||
        (s.raid_id === signupObj.raid_id &&
          s.char_name.toLowerCase() === signupObj.char_name.toLowerCase())
    );

    const payload = {
      id: existing?.id || signupObj.id || `sup_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      raid_id: signupObj.raid_id,
      profile_id: signupObj.profile_id !== undefined ? signupObj.profile_id : this.profile?.id || null,
      character_id: signupObj.character_id || null,
      player_name: signupObj.player_name || "",
      char_name: signupObj.char_name,
      class_key: signupObj.class_key,
      spec: signupObj.spec,
      role: signupObj.role,
      gs: signupObj.gs || null,
      status: signupObj.status || "confirmed",
      roster_bucket: signupObj.roster_bucket || (signupObj.status === "absent" ? "absent" : "core"),
      group_number: signupObj.group_number || 1,
      notes: signupObj.notes || ""
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_signups").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idx = this.signups.findIndex((s) => s.id === payload.id);
      if (idx >= 0) this.signups[idx] = payload;
      else this.signups.push(payload);
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async deleteSignup(signupId) {
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_signups").delete().eq("id", signupId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.signups = this.signups.filter((s) => s.id !== signupId);
      this.saveLocal();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // OPERACIONES CRUD: PERSONAJES, CENSO, NOTAS PRIVADAS Y REORDENAMIENTO
  // --------------------------------------------------------------------------
  async saveCharacter(charObj) {
    const payload = {
      id: charObj.id || `char_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      owner_profile_id:
        charObj.owner_profile_id !== undefined ? charObj.owner_profile_id : this.profile?.id || null,
      player_name: charObj.player_name,
      char_name: charObj.char_name,
      is_main: Boolean(charObj.is_main),
      is_guild: charObj.is_guild !== false,
      guild_rank: charObj.guild_rank || (this.profile?.guild_rank_label || "Miembro"),
      class_key: charObj.class_key,
      spec: charObj.spec,
      dual_spec: charObj.dual_spec || "",
      role: charObj.role,
      gs: charObj.gs || null,
      gs_raw: charObj.gs ? formatGsShort(charObj.gs) : charObj.gs_raw || "",
      dual_gs: charObj.dual_gs || null,
      notes: charObj.notes || "",
      sort_order: charObj.sort_order ?? this.characters.length
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("characters").upsert(payload, { onConflict: "id" });
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idx = this.characters.findIndex((c) => c.id === payload.id);
      if (idx >= 0) this.characters[idx] = payload;
      else this.characters.push(payload);
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async deleteCharacter(charId) {
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("characters").delete().eq("id", charId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.characters = this.characters.filter((c) => c.id !== charId);
      delete this.officerNotes[charId];
      this.saveLocal();
      this.notify();
    }
  }

  async renamePlayerCluster(charIds, newPlayerName) {
    const cleanName = String(newPlayerName || "").trim();
    if (!cleanName || !Array.isArray(charIds) || charIds.length === 0) return;

    const idSet = new Set(charIds);
    const affectedChars = this.characters.filter((c) => idSet.has(c.id));
    if (affectedChars.length === 0) return;

    const authorized =
      this.isMaintainer() ||
      (this.isGuildMember() &&
        this.profile &&
        affectedChars.every((c) => c.owner_profile_id === this.profile.id));
    if (!authorized) {
      throw new Error("No tienes permiso para renombrar esta ficha.");
    }

    if (this.isOnlineMode) {
      const { error: charErr } = await this.sb
        .from("characters")
        .update({ player_name: cleanName })
        .in("id", charIds);
      if (charErr) throw charErr;

      // Sincronizar también el nombre de jugador en inscripciones activas si procede
      const activeRaidIds = new Set(
        this.raids
          .filter((r) => r.status !== "completed" && r.status !== "cancelled")
          .map((r) => r.id)
      );
      const signupIdsToUpdate = this.signups
        .filter((s) => idSet.has(s.character_id) && activeRaidIds.has(s.raid_id))
        .map((s) => s.id);
      if (
        signupIdsToUpdate.length > 0 &&
        (this.isStaff() || affectedChars.every((c) => c.owner_profile_id === this.profile?.id))
      ) {
        await this.sb
          .from("raid_signups")
          .update({ player_name: cleanName })
          .in("id", signupIdsToUpdate);
      }
      await this.refreshAllOnline();
    } else {
      this.characters = this.characters.map((c) =>
        idSet.has(c.id) ? { ...c, player_name: cleanName } : c
      );
      this.signups = this.signups.map((s) =>
        idSet.has(s.character_id) ? { ...s, player_name: cleanName } : s
      );
      this.saveLocal();
      this.notify();
    }
  }

  async deletePlayerGroup(playerName) {
    const targets = this.characters.filter((c) => c.player_name === playerName);
    if (targets.length === 0) return;

    if (this.isOnlineMode) {
      const ids = targets.map((c) => c.id);
      const { error } = await this.sb.from("characters").delete().in("id", ids);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idSet = new Set(targets.map((c) => c.id));
      this.characters = this.characters.filter((c) => !idSet.has(c.id));
      for (const id of idSet) delete this.officerNotes[id];
      this.saveLocal();
      this.notify();
    }
  }

  getOfficerNote(characterId) {
    if (!this.canReadWriteOfficerNotes()) return "";
    return this.officerNotes[characterId] || "";
  }

  async saveOfficerNote(characterId, noteText) {
    if (!this.canReadWriteOfficerNotes()) {
      throw new Error("Solo Oficiales y Guild Master pueden editar notas privadas.");
    }
    const cleanNote = String(noteText || "").trim();

    if (this.isOnlineMode) {
      if (!cleanNote) {
        const { error } = await this.sb
          .from("character_officer_notes")
          .delete()
          .eq("character_id", characterId);
        if (error) throw error;
      } else {
        const { error } = await this.sb.from("character_officer_notes").upsert(
          {
            character_id: characterId,
            note: cleanNote,
            updated_by: this.profile?.id || null
          },
          { onConflict: "character_id" }
        );
        if (error) throw error;
      }
      await this.refreshAllOnline();
    } else {
      if (!cleanNote) delete this.officerNotes[characterId];
      else this.officerNotes[characterId] = cleanNote;
      this.saveLocal();
      this.notify();
    }
  }

  // Reordenamiento de personajes y fichas (estilo panel de censo original)
  async normalizeAndPersistSortOrders(orderedChars) {
    orderedChars.forEach((c, idx) => {
      c.sort_order = idx;
    });
    this.characters = orderedChars;

    if (this.isOnlineMode) {
      const updates = orderedChars.map((c) => ({
        ...c,
        sort_order: c.sort_order
      }));
      const { error } = await this.sb.from("characters").upsert(updates, { onConflict: "id" });
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.saveLocal();
      this.notify();
    }
  }

  getOrderedPlayerNames() {
    const sorted = [...this.characters].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const names = [];
    const seen = new Set();
    for (const c of sorted) {
      const p = c.player_name || "Sin jugador";
      if (!seen.has(p)) {
        seen.add(p);
        names.push(p);
      }
    }
    return names;
  }

  async movePlayerOrder(playerName, direction) {
    const names = this.getOrderedPlayerNames();
    const idx = names.indexOf(playerName);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= names.length) return;
    const [moved] = names.splice(idx, 1);
    names.splice(targetIdx, 0, moved);
    await this.applyPlayerNameOrder(names);
  }

  async reorderPlayerBeforeOrAfter(srcPlayerName, targetPlayerName, insertBefore = true) {
    if (!srcPlayerName || !targetPlayerName || srcPlayerName === targetPlayerName) return;
    const names = this.getOrderedPlayerNames();
    const fromIdx = names.indexOf(srcPlayerName);
    if (fromIdx < 0) return;
    const [moved] = names.splice(fromIdx, 1);
    const targetIdx = names.indexOf(targetPlayerName);
    if (targetIdx < 0) return;
    names.splice(insertBefore ? targetIdx : targetIdx + 1, 0, moved);
    await this.applyPlayerNameOrder(names);
  }

  async applyPlayerNameOrder(orderedNames) {
    const sorted = [...this.characters].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const rebuilt = [];
    for (const pName of orderedNames) {
      rebuilt.push(...sorted.filter((c) => (c.player_name || "Sin jugador") === pName));
    }
    await this.normalizeAndPersistSortOrders(rebuilt);
  }

  async moveCharacterWithinPlayer(charId, direction) {
    const sorted = [...this.characters].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const ch = sorted.find((c) => c.id === charId);
    if (!ch) return;

    const pName = ch.player_name || "Sin jugador";
    const groupChars = sorted.filter((c) => (c.player_name || "Sin jugador") === pName);
    const alters = groupChars.filter((c) => !c.is_main);
    const currIdx = alters.findIndex((c) => c.id === charId);
    const targetIdx = currIdx + direction;
    if (currIdx < 0 || targetIdx < 0 || targetIdx >= alters.length) return;

    const [moved] = alters.splice(currIdx, 1);
    alters.splice(targetIdx, 0, moved);

    const mains = groupChars.filter((c) => c.is_main);
    const newGroup = [...mains, ...alters];

    const names = this.getOrderedPlayerNames();
    const rebuilt = [];
    for (const n of names) {
      if (n === pName) rebuilt.push(...newGroup);
      else rebuilt.push(...sorted.filter((c) => (c.player_name || "Sin jugador") === n));
    }
    await this.normalizeAndPersistSortOrders(rebuilt);
  }

  async setMainCharacter(charId) {
    const sorted = [...this.characters].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const target = sorted.find((c) => c.id === charId);
    if (!target) return;
    const pName = target.player_name || "Sin jugador";

    const updated = sorted.map((c) =>
      (c.player_name || "Sin jugador") === pName ? { ...c, is_main: c.id === charId } : c
    );
    await this.normalizeAndPersistSortOrders(updated);
  }

  // --------------------------------------------------------------------------
  // MAPEO DE ROLES DISCORD & SEMILLA SUPABASE
  // --------------------------------------------------------------------------
  async saveRoleMapping(mapping) {
    if (this.isOnlineMode) {
      const { error } = await this.sb
        .from("discord_role_mappings")
        .upsert(mapping, { onConflict: "discord_role_id" });
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      const idx = this.roleMappings.findIndex((m) => m.discord_role_id === mapping.discord_role_id);
      if (idx >= 0) this.roleMappings[idx] = mapping;
      else this.roleMappings.push(mapping);
      this.roleMappings.sort((a, b) => b.priority - a.priority);
      this.saveLocal();
      this.notify();
    }
  }

  async deleteRoleMapping(discordRoleId) {
    if (this.isOnlineMode) {
      const { error } = await this.sb
        .from("discord_role_mappings")
        .delete()
        .eq("discord_role_id", discordRoleId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.roleMappings = this.roleMappings.filter((m) => m.discord_role_id !== discordRoleId);
      this.saveLocal();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // SOLICITUDES DE RECLAMACIÓN DE FICHAS (Validación por Coronel / Admin)
  // --------------------------------------------------------------------------
  async submitClaimRequest(playerName) {
    if (!this.profile || !this.isGuildMember()) {
      throw new Error("Necesitas ser miembro de la hermandad para solicitar una ficha.");
    }
    const duplicate = this.claimRequests.find(
      (r) =>
        r.requester_profile_id === this.profile.id &&
        r.player_name === playerName &&
        r.status === "pending"
    );
    if (duplicate) return duplicate;

    const payload = {
      id: `claim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      requester_profile_id: this.profile.id,
      requester_discord_name:
        this.profile.discord_username || this.profile.discord_global_name || "Miembro",
      requester_avatar_url: this.profile.avatar_url || null,
      player_name: playerName,
      status: "pending"
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("claim_requests").insert(payload);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.claimRequests.unshift({ ...payload, created_at: new Date().toISOString() });
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async approveClaimRequest(requestId) {
    if (!this.isCensusEditor()) {
      throw new Error("Solo Coroneles y Admin pueden aprobar reclamaciones de fichas.");
    }
    const req = this.claimRequests.find((r) => r.id === requestId);
    if (!req) return;

    if (this.isOnlineMode) {
      const { error: charErr } = await this.sb
        .from("characters")
        .update({ owner_profile_id: req.requester_profile_id })
        .eq("player_name", req.player_name);
      if (charErr) throw charErr;

      const { error: reqErr } = await this.sb
        .from("claim_requests")
        .update({
          status: "approved",
          reviewed_by: this.profile?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", req.id);
      if (reqErr) throw reqErr;

      // Rechazar otras solicitudes pendientes sobre la misma ficha
      await this.sb
        .from("claim_requests")
        .update({
          status: "rejected",
          reviewed_by: this.profile?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("player_name", req.player_name)
        .eq("status", "pending")
        .neq("id", req.id);

      await this.refreshAllOnline();
    } else {
      this.characters = this.characters.map((c) =>
        c.player_name === req.player_name
          ? { ...c, owner_profile_id: req.requester_profile_id }
          : c
      );
      this.claimRequests = this.claimRequests.map((r) => {
        if (r.id === req.id) return { ...r, status: "approved", reviewed_at: new Date().toISOString() };
        if (r.player_name === req.player_name && r.status === "pending") {
          return { ...r, status: "rejected", reviewed_at: new Date().toISOString() };
        }
        return r;
      });
      this.saveLocal();
      this.notify();
    }
  }

  async rejectClaimRequest(requestId) {
    if (!this.isCensusEditor()) {
      throw new Error("Solo Coroneles y Admin pueden rechazar reclamaciones.");
    }
    if (this.isOnlineMode) {
      const { error } = await this.sb
        .from("claim_requests")
        .update({
          status: "rejected",
          reviewed_by: this.profile?.id || null,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", requestId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.claimRequests = this.claimRequests.map((r) =>
        r.id === requestId ? { ...r, status: "rejected", reviewed_at: new Date().toISOString() } : r
      );
      this.saveLocal();
      this.notify();
    }
  }

  async cancelClaimRequest(requestId) {
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("claim_requests").delete().eq("id", requestId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.claimRequests = this.claimRequests.filter((r) => r.id !== requestId);
      this.saveLocal();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // LOGS DE RAID IMPORTADOS DE MIZUS RAIDTRACKER (Asistencia real + Botín)
  // --------------------------------------------------------------------------
  async importRaidLog(logData, markRaidCompleted = true) {
    if (!this.isStaff()) {
      throw new Error("Solo Oficiales, Coroneles y Admin pueden importar logs de raid.");
    }
    const existingForRaid = logData.raid_id
      ? this.raidLogs.find((l) => l.raid_id === logData.raid_id)
      : null;

    const payload = {
      id: logData.id || existingForRaid?.id || `rlog_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      raid_id: logData.raid_id || null,
      raid_title: logData.raid_title || logData.zone_name || "Banda",
      zone_name: logData.zone_name || "",
      realm: logData.realm || "",
      size: Number(logData.size) || 25,
      difficulty: Number(logData.difficulty) || 2,
      started_at: logData.started_at || new Date().toISOString(),
      ended_at: logData.ended_at || null,
      boss_kills: Array.isArray(logData.boss_kills) ? logData.boss_kills : [],
      attendees: Array.isArray(logData.attendees) ? logData.attendees : [],
      loot_items: Array.isArray(logData.loot_items) ? logData.loot_items : [],
      imported_by: this.profile?.id || null
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_logs").upsert(payload, { onConflict: "id" });
      if (error) {
        if (error.message?.includes("raid_logs") || error.code === "42P01") {
          throw new Error("Falta crear la tabla raid_logs en Supabase (ejecuta el SQL actualizado de schema.sql).");
        }
        throw error;
      }
      if (markRaidCompleted && payload.raid_id) {
        await this.sb.from("raids").update({ status: "completed" }).eq("id", payload.raid_id);
      }
      await this.refreshAllOnline();
    } else {
      const idx = this.raidLogs.findIndex((l) => l.id === payload.id);
      const record = { ...payload, updated_at: new Date().toISOString() };
      if (idx >= 0) this.raidLogs[idx] = record;
      else this.raidLogs.unshift(record);
      if (markRaidCompleted && payload.raid_id) {
        this.raids = this.raids.map((r) => (r.id === payload.raid_id ? { ...r, status: "completed" } : r));
      }
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async updateRaidLogLoot(logId, lootItems) {
    if (!this.isStaff()) {
      throw new Error("Solo Oficiales, Coroneles y Admin pueden editar receptores de botín.");
    }
    if (this.isOnlineMode) {
      const { error } = await this.sb
        .from("raid_logs")
        .update({ loot_items: lootItems })
        .eq("id", logId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.raidLogs = this.raidLogs.map((l) =>
        l.id === logId ? { ...l, loot_items: lootItems, updated_at: new Date().toISOString() } : l
      );
      this.saveLocal();
      this.notify();
    }
  }

  async deleteRaidLog(logId) {
    if (!this.isStaff()) {
      throw new Error("Solo Oficiales, Coroneles y Admin pueden eliminar logs importados.");
    }
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_logs").delete().eq("id", logId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.raidLogs = this.raidLogs.filter((l) => l.id !== logId);
      this.saveLocal();
      this.notify();
    }
  }

  async seedOfficialDataToSupabase() {
    if (!this.isOnlineMode) return;
    const chars = buildInitialCharacters().map((c) => ({ ...c, owner_profile_id: null }));
    const raids = buildInitialRaids().map((r) => ({ ...r, created_by: this.profile?.id || null }));
    const signups = buildInitialSignups().map((s) => ({ ...s, profile_id: null }));

    const { error: cErr } = await this.sb
      .from("characters")
      .upsert(chars, { onConflict: "id", ignoreDuplicates: true });
    if (cErr) throw cErr;
    const { error: rErr } = await this.sb.from("raids").upsert(raids, { onConflict: "id" });
    if (rErr) throw rErr;
    const { error: sErr } = await this.sb.from("raid_signups").upsert(signups, { onConflict: "id" });
    if (sErr) throw sErr;

    await this.refreshAllOnline();
  }

  // --------------------------------------------------------------------------
  // COMENTARIOS PÚBLICOS EN RAIDS
  // --------------------------------------------------------------------------
  async addRaidComment(raidId, commentText) {
    if (!this.profile) {
      throw new Error("Inicia sesión con Discord para publicar un comentario.");
    }
    const raid = this.raids.find((r) => r.id === raidId);
    if (!raid) {
      throw new Error("Raid no encontrada.");
    }
    const clean = String(commentText || "").trim();
    if (!clean) {
      throw new Error("Escribe un comentario antes de publicarlo.");
    }
    if (clean.length > 2000) {
      throw new Error("El comentario no puede superar los 2000 caracteres.");
    }

    const authorName = this.getCurrentPlayerDisplayName();

    const payload = {
      id: `rcmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      raid_id: raidId,
      profile_id: this.profile.id,
      author_name: authorName,
      author_avatar: this.profile.avatar_url || null,
      author_rank: this.profile.guild_rank_label || "Miembro",
      comment: clean,
      created_at: new Date().toISOString()
    };

    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_comments").insert(payload);
      if (error) {
        if (error.code === "42501" || /row-level security/i.test(error.message || "")) {
          throw new Error("Falta actualizar la política RLS de raid_comments en Supabase para permitir comentarios antes de finalizar la raid.");
        }
        if (error.message?.includes("raid_comments") || error.code === "42P01") {
          throw new Error("Falta crear la tabla raid_comments en Supabase (ejecuta la migración SQL).");
        }
        throw error;
      }
      await this.refreshAllOnline();
    } else {
      this.raidComments.push(payload);
      this.saveLocal();
      this.notify();
    }
    return payload;
  }

  async deleteRaidComment(commentId) {
    const existing = this.raidComments.find((c) => c.id === commentId);
    if (!existing || !this.profile) return;
    if (existing.profile_id !== this.profile.id && !this.isStaff()) {
      throw new Error("No tienes permiso para borrar este comentario.");
    }
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("raid_comments").delete().eq("id", commentId);
      if (error) throw error;
      await this.refreshAllOnline();
    } else {
      this.raidComments = this.raidComments.filter((c) => c.id !== commentId);
      this.saveLocal();
      this.notify();
    }
  }

  // --------------------------------------------------------------------------
  // ESTADÍSTICAS DE VISITAS (EXCLUSIVO DEL MANTENEDOR)
  // --------------------------------------------------------------------------
  detectVisitorClientMeta() {
    const ua = navigator.userAgent || "";
    const isTablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    const isMobile = !isTablet && /Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    const device_type = isTablet ? "Tablet" : isMobile ? "Móvil" : "PC";

    let os_name = "Otro";
    if (/Windows NT/i.test(ua)) os_name = "Windows";
    else if (/Android/i.test(ua)) os_name = "Android";
    else if (/iPhone|iPad|iPod/i.test(ua)) os_name = "iOS";
    else if (/Mac OS X|Macintosh/i.test(ua)) os_name = "macOS";
    else if (/Linux/i.test(ua)) os_name = "Linux";

    let browser_name = "Otro";
    if (/Edg\//i.test(ua)) browser_name = "Edge";
    else if (/OPR\/|Opera/i.test(ua)) browser_name = "Opera";
    else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser_name = "Chrome";
    else if (/Firefox\//i.test(ua)) browser_name = "Firefox";
    else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser_name = "Safari";

    let timezone = "";
    try {
      timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch {
      timezone = "";
    }

    const locale = navigator.language || (Array.isArray(navigator.languages) ? navigator.languages[0] : "") || "";
    const screen_res =
      window.screen && window.screen.width && window.screen.height
        ? `${window.screen.width}x${window.screen.height}`
        : "";
    const referrer = document.referrer || "";
    const entry_path = `${window.location.pathname || "/"}${window.location.search || ""}`;

    return {
      timezone,
      locale,
      device_type,
      os_name,
      browser_name,
      screen_res,
      referrer,
      entry_path
    };
  }

  guessCountryFromTimezoneAndLocale(timezone = "", locale = "") {
    const tzMap = {
      "Europe/Madrid": "ES",
      "Atlantic/Canary": "ES",
      "America/Argentina/Buenos_Aires": "AR",
      "America/Buenos_Aires": "AR",
      "America/Argentina/Cordoba": "AR",
      "America/Argentina/Mendoza": "AR",
      "America/Santiago": "CL",
      "America/Bogota": "CO",
      "America/Mexico_City": "MX",
      "America/Monterrey": "MX",
      "America/Tijuana": "MX",
      "America/Lima": "PE",
      "America/Caracas": "VE",
      "America/Montevideo": "UY",
      "America/Asuncion": "PY",
      "America/La_Paz": "BO",
      "America/Guayaquil": "EC",
      "America/Santo_Domingo": "DO",
      "America/Havana": "CU",
      "America/Panama": "PA",
      "America/Costa_Rica": "CR",
      "America/Guatemala": "GT",
      "America/El_Salvador": "SV",
      "America/Tegucigalpa": "HN",
      "America/Managua": "NI",
      "America/Puerto_Rico": "PR",
      "America/New_York": "US",
      "America/Chicago": "US",
      "America/Denver": "US",
      "America/Los_Angeles": "US",
      "America/Sao_Paulo": "BR",
      "Europe/London": "GB",
      "Europe/Paris": "FR",
      "Europe/Berlin": "DE",
      "Europe/Rome": "IT",
      "Europe/Lisbon": "PT"
    };

    let code = tzMap[timezone] || "";
    if (!code && locale && locale.includes("-")) {
      const region = locale.split("-")[1]?.toUpperCase();
      if (region && region.length === 2 && region !== "419") code = region;
    }

    if (!code) {
      return { country_code: "", country_name: "Desconocido", geo_source: "fallback" };
    }
    return {
      country_code: code,
      country_name: this.formatCountryDisplayName(code),
      geo_source: tzMap[timezone] ? "timezone" : "locale"
    };
  }

  formatCountryDisplayName(countryCode) {
    const code = String(countryCode || "").trim().toUpperCase();
    if (!code) return "Desconocido";
    try {
      if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
        const dn = new Intl.DisplayNames(["es"], { type: "region" });
        return dn.of(code) || code;
      }
    } catch {
      // fallback manual
    }
    return code;
  }

  async resolveVisitorCountry(timezone, locale) {
    try {
      const cached = sessionStorage.getItem("wanos_visit_geo_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && parsed.country_name) return parsed;
      }
    } catch {
      // ignorar
    }

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 1600) : null;
    try {
      const res = await fetch("https://api.country.is/", {
        method: "GET",
        signal: controller ? controller.signal : undefined
      });
      if (timer) clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const code = String(data?.country || "").trim().toUpperCase();
        if (code && code.length === 2) {
          const geo = {
            country_code: code,
            country_name: this.formatCountryDisplayName(code),
            geo_source: "geoip"
          };
          try {
            sessionStorage.setItem("wanos_visit_geo_cache", JSON.stringify(geo));
          } catch {
            // ignorar
          }
          return geo;
        }
      }
    } catch {
      if (timer) clearTimeout(timer);
    }

    return this.guessCountryFromTimezoneAndLocale(timezone, locale);
  }

  getVisitSessionKey() {
    try {
      let key = sessionStorage.getItem("wanos_visit_session_key");
      if (!key) {
        key = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem("wanos_visit_session_key", key);
      }
      return key;
    } catch {
      return `mem_${Date.now().toString(36)}`;
    }
  }

  async trackSiteVisit({ incrementView = true } = {}) {
    const sessionKey = this.getVisitSessionKey();
    const alreadyCountedThisLoad = this._visitTrackedKey === sessionKey;
    const shouldIncrement = Boolean(incrementView && !alreadyCountedThisLoad);
    this._visitTrackedKey = sessionKey;

    const clientMeta = this.detectVisitorClientMeta();
    const geo = await this.resolveVisitorCountry(clientMeta.timezone, clientMeta.locale);

    if (this.isOnlineMode && this.sb) {
      const { error } = await this.sb.rpc("log_site_visit", {
        p_session_key: sessionKey,
        p_country_code: geo.country_code || "",
        p_country_name: geo.country_name || "Desconocido",
        p_geo_source: geo.geo_source || "",
        p_timezone: clientMeta.timezone || "",
        p_locale: clientMeta.locale || "",
        p_device_type: clientMeta.device_type || "PC",
        p_os_name: clientMeta.os_name || "",
        p_browser_name: clientMeta.browser_name || "",
        p_screen_res: clientMeta.screen_res || "",
        p_referrer: clientMeta.referrer || "",
        p_entry_path: clientMeta.entry_path || "",
        p_increment_view: shouldIncrement
      });
      if (!error && this.isMaintainer()) {
        await this.loadSiteVisits();
      }
      return;
    }

    const nowIso = new Date().toISOString();
    const visitorName =
      this.profile?.discord_global_name ||
      this.profile?.discord_username ||
      "Anónimo";
    const appRole = this.profile ? this.getAppRole() : "anon";
    const idx = this.siteVisits.findIndex((v) => v.session_key === sessionKey);

    if (idx >= 0) {
      const prev = this.siteVisits[idx];
      this.siteVisits[idx] = {
        ...prev,
        profile_id: this.profile?.id || prev.profile_id || null,
        visitor_name: this.profile ? visitorName : prev.visitor_name,
        app_role: this.profile ? appRole : prev.app_role,
        country_code: geo.country_code || prev.country_code,
        country_name: geo.country_name || prev.country_name,
        geo_source: geo.geo_source || prev.geo_source,
        page_views: (prev.page_views || 1) + (shouldIncrement ? 1 : 0),
        last_seen_at: nowIso
      };
    } else {
      this.siteVisits.unshift({
        id: `vis_${sessionKey}`,
        session_key: sessionKey,
        profile_id: this.profile?.id || null,
        visitor_name: visitorName,
        app_role: appRole,
        ...geo,
        ...clientMeta,
        page_views: 1,
        visited_at: nowIso,
        last_seen_at: nowIso
      });
    }
    this.saveLocal();
    this.notify();
  }

  async loadSiteVisits() {
    if (!this.isMaintainer()) {
      this.siteVisits = [];
      return [];
    }
    if (!this.isOnlineMode) return this.siteVisits;
    const { data, error } = await this.sb
      .from("site_visits")
      .select("*")
      .order("visited_at", { ascending: false })
      .limit(500);
    if (error) {
      console.warn("Error cargando site_visits:", error.message);
      return this.siteVisits;
    }
    this.siteVisits = data || [];
    this.notify();
    return this.siteVisits;
  }

  async clearSiteVisits() {
    if (!this.isMaintainer()) {
      throw new Error("Solo el mantenedor puede limpiar el historial de visitas.");
    }
    if (this.isOnlineMode) {
      const { error } = await this.sb.from("site_visits").delete().neq("id", "");
      if (error) throw error;
    }
    this.siteVisits = [];
    this.saveLocal();
    this.notify();
  }
}

window.wanosStore = new WanosStore();
