/* Supabase data layer. Must load after config.js and the Supabase CDN script.
   If keys are missing, GLM_SB.enabled is false and every public page keeps its built-in content. */
(function () {
  var url = String(window.GLM_SUPABASE_URL || "").trim();
  var key = String(window.GLM_SUPABASE_ANON_KEY || "").trim();
  var client = null;
  try {
    if (url && key && window.supabase && window.supabase.createClient) {
      client = window.supabase.createClient(url, key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
    }
  } catch (e) { console.warn("Supabase not connected:", e); }

  function need() {
    if (!client) throw new Error("Supabase is not configured. Add the URL and anon key to js/config.js.");
    return client;
  }

  var SB = {
    enabled: !!client,
    client: client,

    async session() {
      if (!client) return null;
      var r = await client.auth.getSession();
      return r.data && r.data.session;
    },
    async user() {
      if (!client) return null;
      var r = await client.auth.getUser();
      return r.data && r.data.user;
    },
    async isAdmin() {
      if (!client) return false;
      var u = await SB.user();
      if (!u) return false;
      var r = await client.from("profiles").select("role").eq("id", u.id).maybeSingle();
      if (r.error) return false;
      return !!(r.data && r.data.role === "admin");
    },
    async signIn(email, password) {
      var r = await need().auth.signInWithPassword({ email: email, password: password });
      if (r.error) throw r.error;
      return r.data;
    },
    async signUp(email, password, name) {
      var options = name ? { data: { name: name } } : {};
      var r = await need().auth.signUp({ email: email, password: password, options: options });
      if (r.error) throw r.error;
      return r.data;
    },
    async signOut() {
      if (client) await client.auth.signOut();
    },

    async getSermons() {
      if (!client) return null;
      var r = await client.from("sermons").select("*").eq("active", true)
        .order("sort_order", { ascending: true }).order("created_at", { ascending: false });
      if (r.error) throw r.error;
      return r.data || [];
    },
    async getService() {
      if (!client) return null;
      var r = await client.from("service").select("*").eq("id", 1).maybeSingle();
      if (r.error) throw r.error;
      return r.data || null;
    },
    async getEvents() {
      if (!client) return null;
      var r = await client.from("events").select("*").eq("active", true)
        .order("sort_order", { ascending: true });
      if (r.error) throw r.error;
      return r.data || [];
    },
    async getGiving() {
      if (!client) return null;
      var r = await client.from("giving_methods").select("*").eq("active", true)
        .order("sort_order", { ascending: true });
      if (r.error) throw r.error;
      return r.data || [];
    },

    admin: {
      async list(table) {
        var r = await need().from(table).select("*")
          .order("sort_order", { ascending: true }).order("created_at", { ascending: false });
        if (r.error) throw r.error;
        return r.data || [];
      },

      async uploadAudio(file) {
        var allowed = ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/wav",
          "audio/x-wav", "audio/ogg", "audio/webm"];
        var ext = (file.name || "").split(".").pop().toLowerCase();
        if (allowed.indexOf(file.type) < 0 && ["mp3", "m4a", "wav", "ogg", "webm"].indexOf(ext) < 0) {
          throw new Error("Please choose an MP3, M4A, WAV, OGG or WebM audio file.");
        }
        if (file.size > 50 * 1024 * 1024) throw new Error("Audio must be 50 MB or smaller.");
        var safe = (file.name || "sermon").replace(/[^a-z0-9._-]+/gi, "-").toLowerCase();
        var path = Date.now() + "-" + safe;
        var r = await need().storage.from("sermon-audio").upload(path, file, { upsert: false, contentType: file.type || "audio/mpeg" });
        if (r.error) throw r.error;
        return need().storage.from("sermon-audio").getPublicUrl(path).data.publicUrl;
      },

      async removeAudio(url) {
        if (!url || !client) return;
        try {
          var parts = String(url).split("/sermon-audio/");
          if (parts.length < 2) return;
          await client.storage.from("sermon-audio").remove([parts[1].split("?")[0]]);
        } catch (e) { /* best effort */ }
      },

      async uploadImage(file) {
        var allowed = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
        var ext = (file.name || "").split(".").pop().toLowerCase();
        if (allowed.indexOf(file.type) < 0 && ["jpg", "jpeg", "png", "webp", "gif", "avif"].indexOf(ext) < 0) {
          throw new Error("Please choose a JPG, PNG, WEBP, GIF or AVIF image.");
        }
        if (file.size > 10 * 1024 * 1024) throw new Error("Image must be 10 MB or smaller.");
        var safe = (file.name || "sermon").replace(/[^a-z0-9._-]+/gi, "-").toLowerCase();
        var path = Date.now() + "-" + safe;
        var r = await need().storage.from("sermon-images").upload(path, file, { upsert: false, contentType: file.type || "image/jpeg" });
        if (r.error) throw r.error;
        return need().storage.from("sermon-images").getPublicUrl(path).data.publicUrl;
      },

      async removeImage(url) {
        if (!url || !client) return;
        try {
          var parts = String(url).split("/sermon-images/");
          if (parts.length < 2) return;
          await client.storage.from("sermon-images").remove([parts[1].split("?")[0]]);
        } catch (e) { /* best effort */ }
      },

      async saveSermon(row, file, imageFile) {
        var db = need();
        var copy = Object.assign({}, row);
        delete copy.id;
        delete copy.created_at;
        if (file) copy.audio_url = await SB.admin.uploadAudio(file);
        if (imageFile) copy.image_url = await SB.admin.uploadImage(imageFile);
        var query = row.id ? db.from("sermons").update(copy).eq("id", row.id)
                           : db.from("sermons").insert(copy);
        var r = await query.select().single();
        if (r.error) throw r.error;
        if (file && row.audio_url && row.audio_url !== r.data.audio_url) await SB.admin.removeAudio(row.audio_url);
        if (imageFile && row.image_url && row.image_url !== r.data.image_url) await SB.admin.removeImage(row.image_url);
        return r.data;
      },

      async deleteSermon(id, audioUrl, imageUrl) {
        var r = await need().from("sermons").delete().eq("id", id);
        if (r.error) throw r.error;
        await SB.admin.removeAudio(audioUrl);
        await SB.admin.removeImage(imageUrl);
      },

      async saveService(row) {
        var copy = Object.assign({}, row, { id: 1 });
        delete copy.created_at;
        var r = await need().from("service").upsert(copy, { onConflict: "id" }).select().single();
        if (r.error) throw r.error;
        return r.data;
      },

      async saveEvent(row) {
        var copy = Object.assign({}, row);
        delete copy.id;
        delete copy.created_at;
        var q = row.id ? need().from("events").update(copy).eq("id", row.id)
                       : need().from("events").insert(copy);
        var r = await q.select().single();
        if (r.error) throw r.error;
        return r.data;
      },

      async deleteEvent(id) {
        var r = await need().from("events").delete().eq("id", id);
        if (r.error) throw r.error;
      },

      async saveGiving(row) {
        var copy = Object.assign({}, row);
        delete copy.id;
        delete copy.created_at;
        var q = row.id ? need().from("giving_methods").update(copy).eq("id", row.id)
                       : need().from("giving_methods").insert(copy);
        var r = await q.select().single();
        if (r.error) throw r.error;
        return r.data;
      },

      async deleteGiving(id) {
        var r = await need().from("giving_methods").delete().eq("id", id);
        if (r.error) throw r.error;
      }
    }
  };

  window.GLM_SB = SB;
})();
