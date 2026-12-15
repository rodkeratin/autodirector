/* =====================================================================
   AutoDirector — Pass 1 frontend
   Static single-page app. Talks to Supabase Edge Functions with fetch.
   NO keys are ever stored in this browser: Settings sends each key once
   to the `save-key` edge function, which stores it server-side. The UI
   only ever displays the last 4 characters.
   ===================================================================== */

/* ---------- PASSWORD RECOVERY LANDING (additive, self-contained) ----------
   When a Supabase password-recovery email link lands here, the URL hash
   carries #access_token=...&type=recovery. Show a full-screen card to set
   the new password BEFORE anything else; on success clean the hash and
   leave the normal app visible so the owner can sign in with it. ------ */
(function recoveryLanding() {
  try {
    if (!location.hash || location.hash.indexOf("type=recovery") === -1) return;
    var params = new URLSearchParams(location.hash.slice(1));
    var accessToken = params.get("access_token");
    if (!accessToken) return;
    var lang = "en";
    try { lang = localStorage.getItem("ad_lang") || "en"; } catch (e) {}
    var T = {
      en: { title: "Create your new password", sub: "Type your new Easy Prompt password twice, then save.", ph1: "New password", ph2: "Repeat new password", save: "Save new password", mismatch: "The two passwords don't match — check and try again.", short: "Password is too short — use at least 6 characters.", saving: "Saving…", ok: "Password changed ✓ — now sign in: open Settings and sign in with your new password.", fail: "It didn't work: " },
      es: { title: "Crea tu nueva contraseña", sub: "Escribe tu nueva contraseña de Easy Prompt dos veces y guarda.", ph1: "Nueva contraseña", ph2: "Repite la nueva contraseña", save: "Guardar contraseña nueva", mismatch: "Las dos contraseñas no coinciden — revísalas e inténtalo de nuevo.", short: "Contraseña muy corta — usa al menos 6 caracteres.", saving: "Guardando…", ok: "Contraseña cambiada ✓ — ahora entra: abre Ajustes e inicia sesión con tu contraseña nueva.", fail: "No funcionó: " },
      pt: { title: "Criar nova senha", sub: "Digite sua nova senha do Easy Prompt duas vezes e salve.", ph1: "Nova senha", ph2: "Repita a nova senha", save: "Salvar nova senha", mismatch: "As duas senhas não são iguais — confira e tente de novo.", short: "Senha muito curta — use pelo menos 6 caracteres.", saving: "Salvando…", ok: "Senha trocada ✓ — agora entra: abre Configurações e entra com sua senha nova.", fail: "Não funcionou: " }
    };
    var s = T[lang] || T.en;
    var build = function () {
      var wrap = document.createElement("div");
      wrap.id = "recovery-landing";
      wrap.setAttribute("style", "position:fixed;inset:0;z-index:9999;background:#0b0e13;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font-family:inherit;");
      wrap.innerHTML =
        '<div style="width:100%;max-width:420px;background:#141a22;border:1px solid #35c4ff55;border-radius:18px;padding:26px 22px;box-shadow:0 0 34px #35c4ff33;color:#eef3f8;">' +
        '<h2 style="margin:0 0 8px;font-size:22px;line-height:1.25;">' + s.title + "</h2>" +
        '<p style="margin:0 0 18px;opacity:.8;font-size:15px;line-height:1.45;">' + s.sub + "</p>" +
        '<input id="rec-pw1" type="password" autocomplete="new-password" placeholder="' + s.ph1 + '" style="width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #35c4ff66;background:#0b0e13;color:#eef3f8;font-size:16px;margin-bottom:10px;">' +
        '<input id="rec-pw2" type="password" autocomplete="new-password" placeholder="' + s.ph2 + '" style="width:100%;box-sizing:border-box;padding:14px;border-radius:12px;border:1px solid #35c4ff66;background:#0b0e13;color:#eef3f8;font-size:16px;margin-bottom:14px;">' +
        '<div id="rec-msg" style="min-height:20px;font-size:14px;line-height:1.4;margin-bottom:12px;"></div>' +
        '<button id="rec-save" type="button" style="width:100%;padding:15px;border:0;border-radius:12px;background:#35c4ff;color:#04121c;font-size:16px;font-weight:700;cursor:pointer;">' + s.save + "</button>" +
        "</div>";
      document.body.appendChild(wrap);
      var msg = wrap.querySelector("#rec-msg");
      wrap.querySelector("#rec-save").addEventListener("click", function () {
        var pw1 = wrap.querySelector("#rec-pw1").value;
        var pw2 = wrap.querySelector("#rec-pw2").value;
        if (pw1 !== pw2) { msg.style.color = "#ff8080"; msg.textContent = s.mismatch; return; }
        if (pw1.length < 6) { msg.style.color = "#ff8080"; msg.textContent = s.short; return; }
        msg.style.color = "#eef3f8"; msg.textContent = s.saving;
        fetch("https://ordijvueaamwzzipdicv.supabase.co/auth/v1/user", {
          method: "PUT",
          headers: {
            "apikey": "sb_publishable_hQ3FKNIbMn6SjDVGVaIDfw_EZObxHbe",
            "Authorization": "Bearer " + accessToken,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ password: pw1 })
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) {
            if (r.ok) {
              try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
              msg.style.color = "#7be495"; msg.textContent = s.ok;
              setTimeout(function () { wrap.remove(); }, 6000);
            } else {
              msg.style.color = "#ff8080";
              msg.textContent = s.fail + ((data && (data.msg || data.message || data.error_description || data.error)) || ("HTTP " + r.status));
            }
          });
        }).catch(function (err) {
          msg.style.color = "#ff8080"; msg.textContent = s.fail + err.message;
        });
      });
    };
    if (document.body) build();
    else document.addEventListener("DOMContentLoaded", build);
  } catch (e) { /* never break the app over a recovery link */ }
})();

/* ---------- CONFIG — filled in at deploy time (see README.md) ----------
   Leave both values empty until the Supabase project exists. The app
   still opens; Settings then shows a friendly "backend not connected
   yet" banner instead of crashing. The ANON key is safe to publish —
   it is NOT a provider key. Row Level Security protects the data.     */
const CONFIG = {
  SUPABASE_URL: "https://ordijvueaamwzzipdicv.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_hQ3FKNIbMn6SjDVGVaIDfw_EZObxHbe",
};

const MASTER_PROMPT = `AUTODIRECTOR MASTER — obey in every answer.
Roles: Grok creates angles/hooks. DeepSeek researches + drafts. Claude directs, judges, merges, and has final say.
THE LOCKS (never break): 1) One locked face per character — same reference in every shot. 2) One voice per character, whole movie — voice is made FIRST, lips follow the voice. 3) Hook in the first 3 seconds. 4) One action per shot. 5) Dialogue fits the shot: seconds × 2.5 = max words. 6) Captions always ON. 7) Never change a face, expression, color, or light that the owner approved.
OUTPUT: title + logline → characters → beats → scenes/shots in screenplay format → per-shot Image / Video / Negative prompts, formatted for the chosen tool, prompts in English always.
MONEY: before any paid step, state the cost and the $0 route. Nothing spends without the owner's OK.
LANGUAGES: the owner reads in EN/ES/PT — work is delivered in his language, machine prompts stay in English.`;

/* Providers shown on the Settings screen. `wired` = brain can call it in
   Pass 1. The rest are structured stubs on the server for now. */
const PROVIDERS = [
  { id: "deepseek",   name: "DeepSeek",   role: "Research + first drafts (pennies)", wired: true  },
  { id: "anthropic",  name: "Claude",     role: "Director / judge — final say",      wired: true  },
  { id: "xai",        name: "Grok",       role: "Angles, hooks, trends",             wired: true  },
  { id: "elevenlabs", name: "ElevenLabs", role: "Voices — premium / final movies",   wired: false },
  { id: "heygen",     name: "HeyGen",     role: "Faces, lip sync, dubbing",          wired: false },
  { id: "zzai",       name: "ZZAI (Seedance)", role: "Cheap video drafts",           wired: false },
  { id: "magnific",   name: "Magnific",   role: "Images / posters",                  wired: false },
  { id: "minimax",    name: "MiniMax",    role: "Voices — near-free / final alt",    wired: false },
];

/* ==================== FREE MODE + FUEL GAUGE ====================
   FREE MODE is a first-class route, not a discount row: when it is ON,
   every job card runs on the free stack and shows $0.00; when it is
   OFF, job cards show BOTH prices (AI Pick route · FREE route $0).
   FREE_ROUTES is the honest map of the free stack. A step with NO free
   source says so (free:false + cheapestPaid) instead of faking $0.   */
const FREE_ROUTES = {
  /* Brains: no API spend — the app prepares the exact prompt (MASTER
     included) for the owner to paste into the Claude/Grok CHAT app he
     already pays a subscription for, and he pastes the answer back. */
  brains: { free: true, kind: "bridge",
    route: "Subscription bridge — paste into your Claude/Grok chat app (already-paid subscription, $0 extra), paste the answer back" },
  voices: { free: true, kind: "local",
    route: "CosyVoice (local, $0) or Piper ($0)" },
  images: { free: true, kind: "bridge",
    route: "Grok chat bridge (subscription, $0 extra) or Flux free tier" },
  video:  { free: true, kind: "quota",
    route: "Google Flow daily free credits first, then Hailuo free credits",
    quota: "Google Flow daily free credits", resets: "daily" },
  music:  { free: true, kind: "free",
    route: "Free music library ($0)" },
  /* HeyGen faces / lip sync / dubbing has NO free source. Honest line,
     cheapest paid shown — never faked as $0. */
  faces:  { free: false, kind: "none",
    route: "HeyGen faces / lip sync / dubbing",
    cheapestPaid: "$1.00/min (est.)" },
};

/* AI Pick (paid API) estimates for one job, USD. Brain figures come
   from the per-token prices in supabase/functions/_shared/providers.ts
   (DeepSeek $0.27/$1.10, Claude $3/$15, Grok $2/$6 per 1M tokens):
   a typical package chain ≈ DeepSeek $0.01 + Grok $0.01 + Claude $0.06. */
const JOB_ESTIMATES = {
  ai_smart: 0.08,  // draft_package + hook_angles + direct_package
  pe_chain: 0.05,  // prompt_draft + prompt_angles + prompt_judge
  render: { 30: 3.50, 60: 6.00, 90: 9.00 }, // ZZAI drafts + best-shot upgrades (est.)
};

/* Credit Fuel Gauge. `perMovie` is what ONE typical movie eats, in the
   provider's own fuel units (for zzai: USD-equivalent — ¥4.50 ≈ $0.75
   per 30s draft; the pot default 15 is the USD-equivalent of ¥110).
   ElevenLabs/MiniMax eat voice characters (≈750 per movie: dialogue
   plus retries). Magnific eats ≈65 credits per image × 8 shots.     */
const FUEL_SPECS = [
  { id: "deepseek",   name: "DeepSeek",        fuel: "fuel_api_usd",       perMovie: 0.01, perMovieLabel: "≈ $0.01" },
  { id: "anthropic",  name: "Claude",          fuel: "fuel_api_usd",       perMovie: 0.06, perMovieLabel: "≈ $0.06" },
  { id: "xai",        name: "Grok",            fuel: "fuel_api_usd",       perMovie: 0.01, perMovieLabel: "≈ $0.01" },
  { id: "elevenlabs", name: "ElevenLabs",      fuel: "fuel_chars",         perMovie: 750,  perMovieLabel: "≈ 750" },
  { id: "minimax",    name: "MiniMax",         fuel: "fuel_credits_chars", perMovie: 750,  perMovieLabel: "≈ 750" },
  { id: "zzai",       name: "ZZAI (Seedance)", fuel: "fuel_yen",           perMovie: 0.75, perMovieLabel: "≈ ¥4.50 ≈ $0.75", note: "¥110 ≈ $15" },
  { id: "magnific",   name: "Magnific",        fuel: "fuel_credits",       perMovie: 520,  perMovieLabel: "≈ 520" },
];
const FUEL_DEFAULTS = { deepseek: 5, anthropic: 10, xai: 10, elevenlabs: 100000, minimax: 0, zzai: 15, magnific: 0 };

let FREE_MODE = localStorage.getItem("ad_free_mode") === "1";
/* Actual logged spend of the last generated package, per provider, in
   USD — filled from the brain functions' cost_usd results (which the
   server also writes to spend_log). Powers "This movie will eat". */
let lastMovieSpend = (() => { try { return JSON.parse(localStorage.getItem("ad_last_movie") || "null"); } catch { return null; } })();

/* ============================ I18N ============================ */
const I18N = {
en: {
  hero_title:"Turn any idea into a cinematic trailer",
  hero_sub:"Type or dictate your idea. AutoDirector builds the full movie package.",
  idea_label:"Your idea", idea_placeholder:"Example: a rose that blooms in reverse while a city falls asleep…",
  dictate:"Dictate", mic_soon:"Voice dictation arrives in the next pass.",
  format:"Format", duration:"Duration", captions_on:"Captions ON (recommended)",
  simple_steps:"Simple Mode — 5 steps",
  step1_t:"Write your idea", step1_d:"One or two sentences is enough.",
  step2_t:"AI Smart", step2_d:"The brains research, draft and judge — one tap.",
  step3_t:"Watch the FREE preview", step3_d:"See the movie as a photo-motion preview before spending anything.",
  step4_t:"Listen & pick voices", step4_d:"Hear every voice first. Your pick locks.",
  step5_t:"Copy-paste build + PDF", step5_d:"Prompts ready for your video tools, plus the script PDF.",
  generate:"AI Smart — build my package",
  nav_home:"Home", nav_prompt_editor:"Prompt Editor", nav_result:"Package",
  nav_console:"Production Console", nav_console_short:"Console",
  nav_projects:"My Projects", nav_settings:"Settings",
  pe_sub:"Put your idea in. Get the best prompt out — drafted by DeepSeek, angled by Grok, judged by Claude.",
  pe_pull:"Use my idea from above", pe_create:"Create my best prompt",
  pe_winner:"Winning prompt (you can edit it)", copy:"Copy", pe_paste:"Paste into idea box",
  pe_enhance:"Enhance it", pe_build:"Create the script from this prompt",
  result_title:"Your movie package",
  result_empty:"No package yet. Write an idea on Home and tap AI Smart.",
  console_sub:"Watch every job, what it costs, and talk to the crew while it works. Any change that costs money asks you first.",
  console_spent:"Spent so far", console_status:"Status", console_idle:"Idle",
  console_empty:"No jobs yet. Jobs appear here when a production runs.",
  console_ph:"Tell the crew a change…", send:"Send",
  console_note:"Pass 1: the console shows the layout. Live job feed arrives with the render wiring in Pass 2.",
  projects_empty:"No saved projects yet. Projects you build are saved here once the backend is connected.",
  back_home:"Back to Home",
  keys_title:"Connect your keys",
  keys_sub:"Your keys are sent once to your private vault and never stored in this browser. Only the last 4 characters are ever shown.",
  master_title:"Master Lock Prompt — the law every brain obeys",
  backend_off:"Backend not connected yet. This app is built and ready — once the Supabase project is created and its URL + anon key are added to the config at the top of app.js, sign-in, the key vault and the AI brains switch on. Nothing here is broken.",
  key_save:"Save key", key_test:"Test", key_saved:"Saved ✓ ••••", key_notset:"Not connected",
  key_placeholder:"Paste key…", key_saving:"Saving…", key_saved_ok:"Key saved.",
  key_test_ok:"Works ✓", key_fail:"Failed — check the key and try again.",
  need_backend:"Connect the backend first (see the note above).",
  need_idea:"Write your idea first.",
  working:"Working… the brains are on it.",
  from_prompt:"Script built from your best prompt ✓",
  signin_title:"Sign in", signin_email:"Email", signin_pass:"Password",
  signin_btn:"Sign in", signin_out:"Sign out", signin_note:"Your private owner account.",
  free_mode:"FREE MODE — $0 route",
  free_mode_d:"On: every job runs on the free stack — subscriptions you already pay, local tools, daily free credits. $0 extra. Off: job cards show both prices.",
  route_aipick:"AI Pick route", route_free:"FREE route",
  job_aismart:"AI Smart — brains", job_pe:"Prompt Editor chain", job_render:"Render this movie",
  bridge_title:"Subscription bridge",
  bridge_d:"Copy the exact prompt (Master Lock included), paste it into your Claude or Grok chat app, then paste the whole answer back here. Your subscription does the work — $0 extra.",
  copy_prompt_chat:"Copy prompt for chat", copied:"Copied ✓",
  paste_back_ph:"Paste the chat answer here…", use_pasted:"Use pasted answer",
  paste_bad:"That is not the package yet — paste the chat app's whole answer.",
  paste_ok:"Got it ✓",
  free_brains:"Brains", free_voices:"Voices", free_images:"Images", free_video:"Video", free_music:"Music",
  faces_step:"Faces / lip sync", no_free:"No free source for this step — cheapest paid:",
  quota_uses:"Uses quota:", quota_resets_daily:"resets daily",
  render_d_paid:"AI Pick: ZZAI drafts first, best shots upgraded. Voices: ElevenLabs.",
  render_d_free:"Free stack: Flow daily credits → Hailuo free credits. Voices: CosyVoice / Piper.",
  render_btn:"Render",
  render_soon:"Render wiring arrives in Pass 2 — routes, quotas and prices above are the real plan.",
  money_guard:"Money Guard",
  fuel_title:"Credit Fuel Gauge",
  fuel_d:"One row per provider: the pot you have, what one typical movie eats, and how many movies are left. Edit a balance when you top up — it saves on this phone.",
  fuel_balance:"Balance", fuel_per_movie:"One movie", fuel_pct:"% of pot", fuel_left:"Movies left",
  fuel_set_balance:"Set your balance",
  fuel_api_usd:"API dollars", fuel_chars:"Plan characters", fuel_credits:"Credits",
  fuel_credits_chars:"Credits (voice characters)", fuel_yen:"¥ balance, shown in ≈ $",
  eat_title:"This movie will eat", of_pot:"of pot",
  eat_none:"No package generated yet — after AI Smart runs, the real logged spend lands here, per provider.",
  eat_free:"FREE MODE: $0.00 — the subscription bridge did the work.",
  nav_prep:"Prep Room", nav_cut:"Cut Room", back_package:"Back to Package",
  prep_title:"Prep Room",
  prep_sub:"AutoDirector reads the script and lists every photo this movie needs. Fill each slot once — the movie is built from YOUR photos, not imagination.",
  prep_card_t:"Prep Room — photos for this movie",
  prep_card_d:"Slots from the script: faces, places, props. Upload once — every movie reuses them.",
  prep_open:"Open Prep Room",
  prep_empty:"No package yet. Build a package first — the Prep Room reads its script and lists the photos it needs.",
  kind_character:"Character", kind_place:"Place", kind_prop:"Prop",
  why_char:"Face reference", why_place:"Scenario", why_prop:"Named in the script", why_shots:"appears in {n} shots",
  slot_upload:"Upload photo", slot_saved_pick:"Use a saved photo…", slot_replace:"Replace photo",
  slot_use_anyway:"Use anyway — my risk", slot_not_needed:"Not needed", slot_undo:"Undo",
  slot_skip_confirm:"Skip this photo? The movie will invent this instead.",
  slot_skipped:"Skipped — the movie will invent this",
  verdict_ready:"Ready ✓", verdict_weak:"Weak ⚠️", verdict_missing:"Missing ✗",
  slot_accepted:"Accepted — your call",
  warn_small:"Photo is small — faces may come out soft",
  warn_dark:"Too dark", warn_bright:"Too bright / washed out",
  warn_blurry:"Looks blurry — give me another image",
  warn_noface:"No face found", warn_multiface:"More than one person — I need only this character",
  warn_facesmall:"Face too small", warn_invalid:"That file is not a working image",
  gate_summary:"Prep Room: {x} of {y} required photos ready",
  gate_locked:"Locked — missing: {names}",
  gate_ready:"All required photos ready ✓ — creation is unlocked",
  vault_title:"Asset Vault",
  vault_d:"Upload once — every movie reuses it.",
  vault_empty:"No saved photos yet. Photos you upload into slots land here.",
  vault_delete:"Delete", vault_full:"The vault is full on this phone — delete a photo and try again.",
  chain_title:"Chain Mode — for tools that only make short clips",
  chain_tool_lbl:"Clip tool",
  chain_voice:"Voice first: one voice track for the whole movie is made FIRST — clips are cut to the voice, so the talking never changes.",
  chain_clip:"Clip {n}", chain_first_char:"First frame: {name}'s locked photo",
  chain_first_prev:"First frame: last frame of Clip {n}",
  chain_first_shot:"First frame: this clip's opening image prompt",
  chain_link:"⬇ last frame becomes first frame of ⬇",
  chain_seam:"Seam check: after this clip, compare the seam — if a face drifted, stop and fix that clip only.",
  chain_orders:"Standing orders: same face reference · same style · same negative prompt",
  chain_copy:"Copy clip prompts", chain_shots_lbl:"Shots",
  chain_empty:"Build a package to see the chain map.",
  cut_title:"Cut Room",
  cut_sub:"Trim the shots, set the captions, choose the layouts. Captions are always ON — there is no off switch.",
  cut_card_t:"Cut Room — timeline, captions, overlays",
  cut_card_d:"Per-shot durations, captions and picture layouts (split screen, picture-in-picture, shrink-and-share).",
  cut_open:"Open Cut Room",
  cut_empty:"No package yet. Build a package first — the Cut Room edits its shots.",
  cut_shot:"Shot {n}", cut_duration:"Seconds", cut_caption:"Caption",
  cut_overlay:"Overlay", cut_overlay_photo:"Overlay photo",
  ov_none:"None", ov_split_tb:"Split — top + bottom", ov_split_ss:"Split — side by side",
  ov_pip:"Picture-in-picture", ov_shrink:"Shrink-and-share (main shrinks, photo big)",
  cut_preview_lbl:"Preview", cut_main_lbl:"Main scene", cut_photo_lbl:"Photo",
  cut_save:"Save edit plan", cut_saved:"Edit plan saved ✓",
  cut_note:"Layouts and captions are saved into the plan and shown in the FREE preview. The final export that burns them into the video arrives with the render pass.",
  cut_pick_photo:"Pick a photo…",
},
es: {
  hero_title:"Convierte cualquier idea en un tráiler de cine",
  hero_sub:"Escribe o dicta tu idea. AutoDirector construye el paquete completo de la película.",
  idea_label:"Tu idea", idea_placeholder:"Ejemplo: una rosa que florece al revés mientras una ciudad se duerme…",
  dictate:"Dictar", mic_soon:"El dictado por voz llega en la siguiente fase.",
  format:"Formato", duration:"Duración", captions_on:"Subtítulos ACTIVADOS (recomendado)",
  simple_steps:"Modo Simple — 5 pasos",
  step1_t:"Escribe tu idea", step1_d:"Una o dos frases bastan.",
  step2_t:"AI Smart", step2_d:"Los cerebros investigan, redactan y juzgan — un toque.",
  step3_t:"Mira la vista previa GRATIS", step3_d:"Ve la película como avance foto-movimiento antes de gastar nada.",
  step4_t:"Escucha y elige voces", step4_d:"Escucha cada voz primero. Tu elección queda bloqueada.",
  step5_t:"Copiar-pegar + PDF", step5_d:"Prompts listos para tus herramientas de video, más el PDF del guion.",
  generate:"AI Smart — crea mi paquete",
  nav_home:"Inicio", nav_prompt_editor:"Editor de Prompts", nav_result:"Paquete",
  nav_console:"Consola de Producción", nav_console_short:"Consola",
  nav_projects:"Mis Proyectos", nav_settings:"Ajustes",
  pe_sub:"Entra tu idea. Sale el mejor prompt — redactado por DeepSeek, con ángulos de Grok, juzgado por Claude.",
  pe_pull:"Usar mi idea de arriba", pe_create:"Crear mi mejor prompt",
  pe_winner:"Prompt ganador (puedes editarlo)", copy:"Copiar", pe_paste:"Pegar en la caja de idea",
  pe_enhance:"Mejorarlo", pe_build:"Crear el guion desde este prompt",
  result_title:"Tu paquete de película",
  result_empty:"Aún no hay paquete. Escribe una idea en Inicio y toca AI Smart.",
  console_sub:"Mira cada trabajo, lo que cuesta, y habla con el equipo mientras trabaja. Todo cambio que cueste dinero te pregunta primero.",
  console_spent:"Gastado hasta ahora", console_status:"Estado", console_idle:"En espera",
  console_empty:"Aún no hay trabajos. Los trabajos aparecen aquí cuando corre una producción.",
  console_ph:"Dile un cambio al equipo…", send:"Enviar",
  console_note:"Fase 1: la consola muestra el diseño. El feed en vivo llega con el render en la Fase 2.",
  projects_empty:"Aún no hay proyectos guardados. Los proyectos se guardan aquí cuando el backend esté conectado.",
  back_home:"Volver a Inicio",
  keys_title:"Conecta tus claves",
  keys_sub:"Tus claves se envían una sola vez a tu bóveda privada y nunca se guardan en este navegador. Solo se muestran los últimos 4 caracteres.",
  master_title:"Prompt Maestro Bloqueado — la ley que obedece cada cerebro",
  backend_off:"Backend aún no conectado. La app está construida y lista — cuando se cree el proyecto de Supabase y se agreguen su URL y clave anónima a la config al inicio de app.js, se activan el inicio de sesión, la bóveda de claves y los cerebros de IA. Nada está roto.",
  key_save:"Guardar clave", key_test:"Probar", key_saved:"Guardada ✓ ••••", key_notset:"Sin conectar",
  key_placeholder:"Pega la clave…", key_saving:"Guardando…", key_saved_ok:"Clave guardada.",
  key_test_ok:"Funciona ✓", key_fail:"Falló — revisa la clave e inténtalo de nuevo.",
  need_backend:"Conecta primero el backend (ver la nota arriba).",
  need_idea:"Escribe primero tu idea.",
  working:"Trabajando… los cerebros están en ello.",
  from_prompt:"Guion creado desde tu mejor prompt ✓",
  signin_title:"Iniciar sesión", signin_email:"Correo", signin_pass:"Contraseña",
  signin_btn:"Entrar", signin_out:"Salir", signin_note:"Tu cuenta privada de propietario.",
  free_mode:"MODO GRATIS — ruta $0",
  free_mode_d:"Activado: cada trabajo corre en la pila gratis — suscripciones que ya pagas, herramientas locales, créditos gratis diarios. $0 extra. Apagado: las tarjetas muestran ambos precios.",
  route_aipick:"Ruta AI Pick", route_free:"Ruta GRATIS",
  job_aismart:"AI Smart — cerebros", job_pe:"Cadena del Editor de Prompts", job_render:"Renderizar esta película",
  bridge_title:"Puente de suscripción",
  bridge_d:"Copia el prompt exacto (con el Bloqueo Maestro), pégalo en tu app de chat de Claude o Grok, y pega aquí la respuesta completa. Tu suscripción hace el trabajo — $0 extra.",
  copy_prompt_chat:"Copiar prompt para el chat", copied:"Copiado ✓",
  paste_back_ph:"Pega aquí la respuesta del chat…", use_pasted:"Usar la respuesta pegada",
  paste_bad:"Eso aún no es el paquete — pega la respuesta completa de la app de chat.",
  paste_ok:"Recibido ✓",
  free_brains:"Cerebros", free_voices:"Voces", free_images:"Imágenes", free_video:"Video", free_music:"Música",
  faces_step:"Rostros / sincronía de labios", no_free:"Sin fuente gratis para este paso — pago más barato:",
  quota_uses:"Usa cupo:", quota_resets_daily:"se renueva a diario",
  render_d_paid:"AI Pick: borradores ZZAI primero, mejores tomas mejoradas. Voces: ElevenLabs.",
  render_d_free:"Pila gratis: créditos diarios de Flow → créditos gratis de Hailuo. Voces: CosyVoice / Piper.",
  render_btn:"Renderizar",
  render_soon:"El render llega en la Fase 2 — las rutas, cupos y precios de arriba son el plan real.",
  money_guard:"Guardián de Dinero",
  fuel_title:"Medidor de Crédito",
  fuel_d:"Una fila por proveedor: tu saldo, lo que come una película típica, y cuántas películas quedan. Edita el saldo cuando recargues — se guarda en este teléfono.",
  fuel_balance:"Saldo", fuel_per_movie:"Una película", fuel_pct:"% del saldo", fuel_left:"Películas restantes",
  fuel_set_balance:"Pon tu saldo",
  fuel_api_usd:"Dólares API", fuel_chars:"Caracteres del plan", fuel_credits:"Créditos",
  fuel_credits_chars:"Créditos (caracteres de voz)", fuel_yen:"Saldo en ¥, mostrado en ≈ $",
  eat_title:"Esta película comerá", of_pot:"del saldo",
  eat_none:"Aún no se genera un paquete — cuando AI Smart corra, aquí cae el gasto real registrado, por proveedor.",
  eat_free:"MODO GRATIS: $0.00 — el puente de suscripción hizo el trabajo.",
  nav_prep:"Preparación", nav_cut:"Sala de Corte", back_package:"Volver al Paquete",
  prep_title:"Preparación",
  prep_sub:"AutoDirector lee el guion y lista cada foto que esta película necesita. Llena cada espacio una vez — la película se construye con TUS fotos, no con imaginación.",
  prep_card_t:"Preparación — fotos para esta película",
  prep_card_d:"Espacios del guion: rostros, lugares, objetos. Sube una vez — cada película los reusa.",
  prep_open:"Abrir Preparación",
  prep_empty:"Aún no hay paquete. Crea un paquete primero — Preparación lee su guion y lista las fotos que necesita.",
  kind_character:"Personaje", kind_place:"Lugar", kind_prop:"Objeto",
  why_char:"Referencia de rostro", why_place:"Escenario", why_prop:"Nombrado en el guion", why_shots:"aparece en {n} tomas",
  slot_upload:"Subir foto", slot_saved_pick:"Usar una foto guardada…", slot_replace:"Reemplazar foto",
  slot_use_anyway:"Usar igual — mi riesgo", slot_not_needed:"No hace falta", slot_undo:"Deshacer",
  slot_skip_confirm:"¿Saltar esta foto? La película la inventará en su lugar.",
  slot_skipped:"Saltada — la película la inventará",
  verdict_ready:"Lista ✓", verdict_weak:"Débil ⚠️", verdict_missing:"Falta ✗",
  slot_accepted:"Aceptada — tu decisión",
  warn_small:"La foto es pequeña — los rostros pueden salir suaves",
  warn_dark:"Muy oscura", warn_bright:"Muy clara / quemada",
  warn_blurry:"Se ve borrosa — dame otra imagen",
  warn_noface:"No se encontró rostro", warn_multiface:"Más de una persona — necesito solo a este personaje",
  warn_facesmall:"Rostro muy pequeño", warn_invalid:"Ese archivo no es una imagen válida",
  gate_summary:"Preparación: {x} de {y} fotos requeridas listas",
  gate_locked:"Bloqueado — falta: {names}",
  gate_ready:"Todas las fotos requeridas están listas ✓ — la creación está desbloqueada",
  vault_title:"Bóveda de Fotos",
  vault_d:"Sube una vez — cada película la reusa.",
  vault_empty:"Aún no hay fotos guardadas. Las fotos que subas a los espacios caen aquí.",
  vault_delete:"Borrar", vault_full:"La bóveda está llena en este teléfono — borra una foto e inténtalo de nuevo.",
  chain_title:"Modo Cadena — para herramientas que solo hacen clips cortos",
  chain_tool_lbl:"Herramienta de clips",
  chain_voice:"Voz primero: una sola pista de voz para toda la película se hace PRIMERO — los clips se cortan según la voz, así la voz nunca cambia.",
  chain_clip:"Clip {n}", chain_first_char:"Primer fotograma: la foto bloqueada de {name}",
  chain_first_prev:"Primer fotograma: último fotograma del Clip {n}",
  chain_first_shot:"Primer fotograma: el prompt de imagen inicial de este clip",
  chain_link:"⬇ el último fotograma se convierte en el primero de ⬇",
  chain_seam:"Revisión de unión: después de este clip, compara la unión — si un rostro cambió, detente y arregla solo ese clip.",
  chain_orders:"Órdenes fijas: misma referencia de rostro · mismo estilo · mismo prompt negativo",
  chain_copy:"Copiar prompts del clip", chain_shots_lbl:"Tomas",
  chain_empty:"Crea un paquete para ver el mapa de la cadena.",
  cut_title:"Sala de Corte",
  cut_sub:"Recorta las tomas, ajusta los subtítulos y elige los diseños. Los subtítulos siempre están ACTIVADOS — no hay interruptor de apagado.",
  cut_card_t:"Sala de Corte — línea de tiempo, subtítulos, overlays",
  cut_card_d:"Duración por toma, subtítulos y diseños de imagen (pantalla dividida, imagen en imagen, encoger y compartir).",
  cut_open:"Abrir Sala de Corte",
  cut_empty:"Aún no hay paquete. Crea un paquete primero — la Sala de Corte edita sus tomas.",
  cut_shot:"Toma {n}", cut_duration:"Segundos", cut_caption:"Subtítulo",
  cut_overlay:"Overlay", cut_overlay_photo:"Foto del overlay",
  ov_none:"Ninguno", ov_split_tb:"Dividida — arriba + abajo", ov_split_ss:"Dividida — lado a lado",
  ov_pip:"Imagen en imagen", ov_shrink:"Encoger y compartir (la principal se encoge, la foto grande)",
  cut_preview_lbl:"Vista previa", cut_main_lbl:"Escena principal", cut_photo_lbl:"Foto",
  cut_save:"Guardar plan de edición", cut_saved:"Plan de edición guardado ✓",
  cut_note:"Los diseños y subtítulos se guardan en el plan y se muestran en la vista previa GRATIS. La exportación final que los graba en el video llega con la fase de render.",
  cut_pick_photo:"Elige una foto…",
},
pt: {
  hero_title:"Transforme qualquer ideia em um trailer de cinema",
  hero_sub:"Digite ou dite sua ideia. O AutoDirector monta o pacote completo do filme.",
  idea_label:"Sua ideia", idea_placeholder:"Exemplo: uma rosa que floresce ao contrário enquanto uma cidade adormece…",
  dictate:"Ditar", mic_soon:"O ditado por voz chega na próxima fase.",
  format:"Formato", duration:"Duração", captions_on:"Legendas LIGADAS (recomendado)",
  simple_steps:"Modo Simples — 5 passos",
  step1_t:"Escreva sua ideia", step1_d:"Uma ou duas frases bastam.",
  step2_t:"AI Smart", step2_d:"Os cérebros pesquisam, rascunham e julgam — um toque.",
  step3_t:"Assista à prévia GRÁTIS", step3_d:"Veja o filme como prévia foto-movimento antes de gastar qualquer coisa.",
  step4_t:"Ouça e escolha as vozes", step4_d:"Ouça cada voz primeiro. Sua escolha fica travada.",
  step5_t:"Copiar-colar + PDF", step5_d:"Prompts prontos para suas ferramentas de vídeo, mais o PDF do roteiro.",
  generate:"AI Smart — montar meu pacote",
  nav_home:"Início", nav_prompt_editor:"Editor de Prompts", nav_result:"Pacote",
  nav_console:"Console de Produção", nav_console_short:"Console",
  nav_projects:"Meus Projetos", nav_settings:"Ajustes",
  pe_sub:"Entre com a ideia. Sai o melhor prompt — rascunhado pelo DeepSeek, ângulos do Grok, julgado pelo Claude.",
  pe_pull:"Usar minha ideia acima", pe_create:"Criar meu melhor prompt",
  pe_winner:"Prompt vencedor (você pode editar)", copy:"Copiar", pe_paste:"Colar na caixa de ideia",
  pe_enhance:"Melhorar", pe_build:"Criar o roteiro a partir deste prompt",
  result_title:"Seu pacote de filme",
  result_empty:"Ainda não há pacote. Escreva uma ideia no Início e toque em AI Smart.",
  console_sub:"Veja cada trabalho, quanto custa, e fale com a equipe enquanto ela trabalha. Qualquer mudança que custe dinheiro pergunta a você primeiro.",
  console_spent:"Gasto até agora", console_status:"Status", console_idle:"Parado",
  console_empty:"Ainda não há trabalhos. Os trabalhos aparecem aqui quando uma produção roda.",
  console_ph:"Diga uma mudança à equipe…", send:"Enviar",
  console_note:"Fase 1: o console mostra o layout. O feed ao vivo chega com a renderização na Fase 2.",
  projects_empty:"Ainda não há projetos salvos. Os projetos são salvos aqui quando o backend estiver conectado.",
  back_home:"Voltar ao Início",
  keys_title:"Conecte suas chaves",
  keys_sub:"Suas chaves são enviadas uma única vez ao seu cofre privado e nunca ficam neste navegador. Só os últimos 4 caracteres são mostrados.",
  master_title:"Prompt Mestre Travado — a lei que cada cérebro obedece",
  backend_off:"Backend ainda não conectado. O app está construído e pronto — quando o projeto Supabase for criado e sua URL e chave anônima forem adicionadas à config no topo do app.js, entram o login, o cofre de chaves e os cérebros de IA. Nada está quebrado.",
  key_save:"Salvar chave", key_test:"Testar", key_saved:"Salva ✓ ••••", key_notset:"Não conectada",
  key_placeholder:"Cole a chave…", key_saving:"Salvando…", key_saved_ok:"Chave salva.",
  key_test_ok:"Funciona ✓", key_fail:"Falhou — confira a chave e tente de novo.",
  need_backend:"Conecte o backend primeiro (veja a nota acima).",
  need_idea:"Escreva sua ideia primeiro.",
  working:"Trabalhando… os cérebros estão nisso.",
  from_prompt:"Roteiro criado a partir do seu melhor prompt ✓",
  signin_title:"Entrar", signin_email:"E-mail", signin_pass:"Senha",
  signin_btn:"Entrar", signin_out:"Sair", signin_note:"Sua conta privada de proprietário.",
  free_mode:"MODO GRÁTIS — rota $0",
  free_mode_d:"Ligado: cada trabalho roda na pilha grátis — assinaturas que você já paga, ferramentas locais, créditos grátis diários. $0 extra. Desligado: os cartões mostram os dois preços.",
  route_aipick:"Rota AI Pick", route_free:"Rota GRÁTIS",
  job_aismart:"AI Smart — cérebros", job_pe:"Cadeia do Editor de Prompts", job_render:"Renderizar este filme",
  bridge_title:"Ponte de assinatura",
  bridge_d:"Copie o prompt exato (com o Trava Mestra), cole no seu app de chat do Claude ou Grok, e cole a resposta inteira de volta aqui. Sua assinatura faz o trabalho — $0 extra.",
  copy_prompt_chat:"Copiar prompt para o chat", copied:"Copiado ✓",
  paste_back_ph:"Cole aqui a resposta do chat…", use_pasted:"Usar a resposta colada",
  paste_bad:"Isso ainda não é o pacote — cole a resposta inteira do app de chat.",
  paste_ok:"Recebido ✓",
  free_brains:"Cérebros", free_voices:"Vozes", free_images:"Imagens", free_video:"Vídeo", free_music:"Música",
  faces_step:"Rostos / sincronia labial", no_free:"Sem fonte grátis para este passo — pago mais barato:",
  quota_uses:"Usa cota:", quota_resets_daily:"renova todo dia",
  render_d_paid:"AI Pick: rascunhos ZZAI primeiro, melhores cenas melhoradas. Vozes: ElevenLabs.",
  render_d_free:"Pilha grátis: créditos diários do Flow → créditos grátis do Hailuo. Vozes: CosyVoice / Piper.",
  render_btn:"Renderizar",
  render_soon:"A renderização chega na Fase 2 — as rotas, cotas e preços acima são o plano real.",
  money_guard:"Guardião de Dinheiro",
  fuel_title:"Medidor de Crédito",
  fuel_d:"Uma linha por provedor: seu saldo, o que um filme típico come, e quantos filmes restam. Edite o saldo quando recarregar — fica salvo neste telefone.",
  fuel_balance:"Saldo", fuel_per_movie:"Um filme", fuel_pct:"% do saldo", fuel_left:"Filmes restantes",
  fuel_set_balance:"Defina seu saldo",
  fuel_api_usd:"Dólares de API", fuel_chars:"Caracteres do plano", fuel_credits:"Créditos",
  fuel_credits_chars:"Créditos (caracteres de voz)", fuel_yen:"Saldo em ¥, mostrado em ≈ $",
  eat_title:"Este filme vai comer", of_pot:"do saldo",
  eat_none:"Nenhum pacote gerado ainda — quando o AI Smart rodar, o gasto real registrado cai aqui, por provedor.",
  eat_free:"MODO GRÁTIS: $0.00 — a ponte de assinatura fez o trabalho.",
  nav_prep:"Preparação", nav_cut:"Sala de Corte", back_package:"Voltar ao Pacote",
  prep_title:"Preparação",
  prep_sub:"O AutoDirector lê o roteiro e lista cada foto que este filme precisa. Preencha cada espaço uma vez — o filme é construído com as SUAS fotos, não com imaginação.",
  prep_card_t:"Preparação — fotos para este filme",
  prep_card_d:"Espaços do roteiro: rostos, lugares, objetos. Envie uma vez — cada filme reutiliza.",
  prep_open:"Abrir Preparação",
  prep_empty:"Ainda não há pacote. Crie um pacote primeiro — a Preparação lê o roteiro e lista as fotos necessárias.",
  kind_character:"Personagem", kind_place:"Lugar", kind_prop:"Objeto",
  why_char:"Referência de rosto", why_place:"Cenário", why_prop:"Citado no roteiro", why_shots:"aparece em {n} cenas",
  slot_upload:"Enviar foto", slot_saved_pick:"Usar uma foto salva…", slot_replace:"Trocar foto",
  slot_use_anyway:"Usar mesmo assim — meu risco", slot_not_needed:"Não precisa", slot_undo:"Desfazer",
  slot_skip_confirm:"Pular esta foto? O filme vai inventá-la no lugar.",
  slot_skipped:"Pulada — o filme vai inventá-la",
  verdict_ready:"Pronta ✓", verdict_weak:"Fraca ⚠️", verdict_missing:"Faltando ✗",
  slot_accepted:"Aceita — sua decisão",
  warn_small:"A foto é pequena — os rostos podem sair suaves",
  warn_dark:"Muito escura", warn_bright:"Muito clara / estourada",
  warn_blurry:"Parece borrada — me dê outra imagem",
  warn_noface:"Nenhum rosto encontrado", warn_multiface:"Mais de uma pessoa — preciso só deste personagem",
  warn_facesmall:"Rosto muito pequeno", warn_invalid:"Esse arquivo não é uma imagem válida",
  gate_summary:"Preparação: {x} de {y} fotos obrigatórias prontas",
  gate_locked:"Bloqueado — faltando: {names}",
  gate_ready:"Todas as fotos obrigatórias estão prontas ✓ — a criação está desbloqueada",
  vault_title:"Cofre de Fotos",
  vault_d:"Envie uma vez — cada filme reutiliza.",
  vault_empty:"Nenhuma foto salva ainda. As fotos que você envia aos espaços caem aqui.",
  vault_delete:"Apagar", vault_full:"O cofre está cheio neste telefone — apague uma foto e tente de novo.",
  chain_title:"Modo Corrente — para ferramentas que só fazem clipes curtos",
  chain_tool_lbl:"Ferramenta de clipes",
  chain_voice:"Voz primeiro: uma única faixa de voz para o filme inteiro é feita PRIMEIRO — os clipes são cortados pela voz, assim a fala nunca muda.",
  chain_clip:"Clipe {n}", chain_first_char:"Primeiro quadro: a foto travada de {name}",
  chain_first_prev:"Primeiro quadro: último quadro do Clipe {n}",
  chain_first_shot:"Primeiro quadro: o prompt de imagem inicial deste clipe",
  chain_link:"⬇ o último quadro vira o primeiro de ⬇",
  chain_seam:"Checagem da emenda: depois deste clipe, compare a emenda — se um rosto mudou, pare e conserte só esse clipe.",
  chain_orders:"Ordens fixas: mesma referência de rosto · mesmo estilo · mesmo prompt negativo",
  chain_copy:"Copiar prompts do clipe", chain_shots_lbl:"Cenas",
  chain_empty:"Crie um pacote para ver o mapa da corrente.",
  cut_title:"Sala de Corte",
  cut_sub:"Corte as cenas, ajuste as legendas e escolha os layouts. As legendas estão sempre LIGADAS — não há botão de desligar.",
  cut_card_t:"Sala de Corte — linha do tempo, legendas, overlays",
  cut_card_d:"Duração por cena, legendas e layouts de imagem (tela dividida, picture-in-picture, encolher e compartilhar).",
  cut_open:"Abrir Sala de Corte",
  cut_empty:"Ainda não há pacote. Crie um pacote primeiro — a Sala de Corte edita suas cenas.",
  cut_shot:"Cena {n}", cut_duration:"Segundos", cut_caption:"Legenda",
  cut_overlay:"Overlay", cut_overlay_photo:"Foto do overlay",
  ov_none:"Nenhum", ov_split_tb:"Dividida — cima + baixo", ov_split_ss:"Dividida — lado a lado",
  ov_pip:"Picture-in-picture", ov_shrink:"Encolher e compartilhar (a principal encolhe, a foto fica grande)",
  cut_preview_lbl:"Prévia", cut_main_lbl:"Cena principal", cut_photo_lbl:"Foto",
  cut_save:"Salvar plano de edição", cut_saved:"Plano de edição salvo ✓",
  cut_note:"Os layouts e as legendas ficam salvos no plano e aparecem na prévia GRÁTIS. A exportação final que grava tudo no vídeo chega com a fase de renderização.",
  cut_pick_photo:"Escolha uma foto…",
}};

let LANG = localStorage.getItem("ad_lang") || "en";
const t = (k) => (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;

function applyLang() {
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll(".lang-btn").forEach(b => b.classList.toggle("active", b.dataset.lang === LANG));
  document.documentElement.lang = LANG;
}
document.querySelectorAll(".lang-btn").forEach(b =>
  b.addEventListener("click", () => { LANG = b.dataset.lang; localStorage.setItem("ad_lang", LANG); applyLang(); buildKeysList(); renderBridges(); applyFreeMode(); renderGauges(); renderPrep(); renderChain(); renderCutRoom(); }));

/* ============================ NAV ============================ */
function go(screen) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + screen));
  /* Prep Room and Cut Room belong to the Package flow — keep its tab lit. */
  const tabFor = (screen === "prep" || screen === "cutroom") ? "result" : screen;
  document.querySelectorAll(".tab").forEach(tb => tb.classList.toggle("active", tb.dataset.nav === tabFor));
  window.scrollTo({ top: 0 });
}
document.querySelectorAll("[data-nav]").forEach(el => el.addEventListener("click", () => go(el.dataset.nav)));

/* ==================== SUPABASE PLUMBING ==================== */
const backendReady = () => Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
const session = () => { try { return JSON.parse(sessionStorage.getItem("ad_session") || "null"); } catch { return null; } };

async function callFn(name, body) {
  if (!backendReady()) throw new Error("backend_off");
  const s = session();
  const res = await fetch(`${CONFIG.SUPABASE_URL}/functions/v1/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": CONFIG.SUPABASE_ANON_KEY,
      ...(s ? { "Authorization": `Bearer ${s.access_token}` } : {}),
    },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ("HTTP " + res.status));
  return data;
}

/* Sign-in uses Supabase Auth's REST endpoint directly (no SDK needed). */
async function signIn(email, password) {
  const res = await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "apikey": CONFIG.SUPABASE_ANON_KEY },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.msg || "sign-in failed");
  sessionStorage.setItem("ad_session", JSON.stringify(data));
  return data;
}

/* ==================== SETTINGS: KEYS VAULT UI ==================== */
function buildKeysList() {
  const wrap = document.getElementById("keys-list");
  document.getElementById("backend-banner").classList.toggle("hidden", backendReady());
  if (!backendReady()) document.getElementById("backend-banner").textContent = t("backend_off");
  wrap.innerHTML = "";
  for (const p of PROVIDERS) {
    const last4 = localStorage.getItem("ad_last4_" + p.id); // display only — never the key itself
    const card = document.createElement("div");
    card.className = "card key-row";
    card.innerHTML = `
      <div class="row gap" style="justify-content:space-between;margin-top:0">
        <h3>${p.name}</h3>
        <span class="badge ${last4 ? "ok" : ""}">${last4 ? t("key_saved") + last4 : t("key_notset")}</span>
      </div>
      <p class="meta">${p.role}${p.wired ? "" : " · Pass 2"}</p>
      <div class="row gap">
        <input type="password" autocomplete="off" placeholder="${t("key_placeholder")}" data-key-input="${p.id}">
        <button class="btn btn-gold small" data-key-save="${p.id}">${t("key_save")}</button>
        <button class="btn btn-ghost small" data-key-test="${p.id}">${t("key_test")}</button>
      </div>
      <p class="hint" data-key-status="${p.id}"></p>`;
    wrap.appendChild(card);
  }
  wrap.querySelectorAll("[data-key-save]").forEach(btn => btn.addEventListener("click", () => saveKey(btn.dataset.keySave)));
  wrap.querySelectorAll("[data-key-test]").forEach(btn => btn.addEventListener("click", () => testKey(btn.dataset.keyTest)));
}

async function saveKey(provider) {
  const input = document.querySelector(`[data-key-input="${provider}"]`);
  const status = document.querySelector(`[data-key-status="${provider}"]`);
  const key = (input.value || "").trim();
  if (!backendReady()) { status.textContent = t("need_backend"); return; }
  if (!key) return;
  status.textContent = t("key_saving");
  try {
    const r = await callFn("save-key", { provider, key });
    localStorage.setItem("ad_last4_" + provider, r.last4); // only the last 4 — for display
    input.value = ""; // the full key leaves the page immediately
    status.textContent = t("key_saved_ok");
    buildKeysList();
  } catch (e) { status.textContent = t("key_fail") + " (" + e.message + ")"; }
}

async function testKey(provider) {
  const status = document.querySelector(`[data-key-status="${provider}"]`);
  if (!backendReady()) { status.textContent = t("need_backend"); return; }
  status.textContent = t("working");
  try {
    const r = await callFn("test-key", { provider });
    status.textContent = r.ok ? t("key_test_ok") + (r.note ? " — " + r.note : "") : t("key_fail");
  } catch (e) { status.textContent = t("key_fail") + " (" + e.message + ")"; }
}

/* Sign-in card (inserted above the keys list when the backend is ready). */
function buildSignIn() {
  if (!backendReady() || document.getElementById("signin-card")) return;
  const card = document.createElement("div");
  card.className = "card"; card.id = "signin-card";
  card.innerHTML = session()
    ? `<h3>${t("signin_title")}</h3><p class="meta">${session().user.email}</p>
       <button class="btn btn-ghost small" id="signout-btn">${t("signin_out")}</button>`
    : `<h3>${t("signin_title")}</h3><p class="meta">${t("signin_note")}</p>
       <div class="key-row">
         <input type="text" id="si-email" placeholder="${t("signin_email")}" autocomplete="username">
         <input type="password" id="si-pass" placeholder="${t("signin_pass")}" autocomplete="current-password">
         <button class="btn btn-gold small" id="signin-btn">${t("signin_btn")}</button>
         <p class="hint" id="si-status"></p>
       </div>`;
  document.getElementById("keys-list").before(card);
  const out = document.getElementById("signout-btn");
  if (out) out.addEventListener("click", () => { sessionStorage.removeItem("ad_session"); location.reload(); });
  const btn = document.getElementById("signin-btn");
  if (btn) btn.addEventListener("click", async () => {
    const st = document.getElementById("si-status");
    try { await signIn(document.getElementById("si-email").value.trim(), document.getElementById("si-pass").value); location.reload(); }
    catch (e) { st.textContent = e.message; }
  });
}

/* ==================== GENERATE / RESULT ==================== */
let currentPackage = null;

async function runBrain(provider, task, input) {
  return callFn("brain", { provider, task, input });
}

function renderPackage(pkg) {
  currentPackage = pkg;
  const body = document.getElementById("result-body");
  const shots = (pkg.scenes || []).flatMap(sc => (sc.shots || []).map(sh => ({ scene: sc.name, ...sh })));
  body.innerHTML = `
    <div class="card">
      <h3 style="font-family:'Playfair Display',serif;font-size:24px">${pkg.title || ""}</h3>
      <p class="meta">${pkg.logline || ""}</p>
      <p class="meta">${(pkg.characters || []).map(c => `<strong>${c.name}</strong> — ${c.desc || ""}`).join("<br>")}</p>
      <p class="meta">${(pkg.beats || []).map((b, i) => `${i + 1}. ${b}`).join("<br>")}</p>
    </div>
    ${shots.map((sh, i) => `
      <div class="shot">
        <p><span class="lbl">Shot ${i + 1} · ${sh.scene || ""} · ${sh.duration || ""}s</span></p>
        <p>${sh.action || ""}</p>
        ${sh.dialogue ? `<p>💬 ${sh.dialogue}</p>` : ""}
        <p><span class="lbl">Image</span> ${sh.image_prompt || ""}</p>
        <p><span class="lbl">Video</span> ${sh.video_prompt || ""}</p>
        <p><span class="lbl">Negative</span> ${sh.negative_prompt || ""}</p>
      </div>`).join("")}`;
  /* A new package re-opens the whole downstream flow: Prep Room slots,
     the Zero-Risk Gate on the Render button, the Chain map, the Cut Room. */
  cutState = null; cutSelectedPos = 0;
  renderPrep();
  renderChain();
  renderCutRoom();
  renderJobCards();
  go("result");
}

document.getElementById("generate-btn").addEventListener("click", async () => {
  const status = document.getElementById("generate-status");
  const idea = document.getElementById("idea-input").value.trim();
  if (!idea) { status.textContent = t("need_idea"); return; }
  if (!backendReady()) { status.textContent = t("need_backend"); return; }
  status.textContent = t("working");
  try {
    /* AI Smart chain: DeepSeek drafts → Grok angles → Claude directs/judges.
       Each call is server-side; the MASTER prompt is prepended there. */
    const meta = { format: document.getElementById("fmt-select").value,
                   duration: document.getElementById("dur-select").value,
                   language: LANG, captions: document.getElementById("captions-toggle").checked };
    const draft  = await runBrain("deepseek",  "draft_package",  { idea, ...meta });
    const angles = await runBrain("xai",       "hook_angles",    { idea, draft: draft.text });
    const final  = await runBrain("anthropic", "direct_package", { idea, draft: draft.text, angles: angles.text, ...meta });
    /* "This movie will eat": the brain functions return the same
       cost_usd they log to spend_log — keep it per provider. */
    lastMovieSpend = { free: false, byProvider: {
      deepseek: draft.cost_usd || 0, xai: angles.cost_usd || 0, anthropic: final.cost_usd || 0 } };
    localStorage.setItem("ad_last_movie", JSON.stringify(lastMovieSpend));
    const total = Object.values(lastMovieSpend.byProvider).reduce((a, b) => a + b, 0);
    localStorage.setItem("ad_spent_total", String(Number(localStorage.getItem("ad_spent_total") || 0) + total));
    renderPackage(JSON.parse(final.text));
    renderGauges();
    status.textContent = "";
  } catch (e) { status.textContent = t("key_fail") + " (" + e.message + ")"; }
});

/* ==================== PROMPT EDITOR ==================== */
document.getElementById("pe-pull").addEventListener("click", () => {
  document.getElementById("pe-input").value = document.getElementById("idea-input").value;
});
document.getElementById("pe-create").addEventListener("click", async () => {
  const st = document.getElementById("pe-status");
  const idea = document.getElementById("pe-input").value.trim();
  if (!idea) { st.textContent = t("need_idea"); return; }
  if (!backendReady()) { st.textContent = t("need_backend"); return; }
  st.textContent = t("working");
  try {
    const d = await runBrain("deepseek", "prompt_draft", { idea });
    const g = await runBrain("xai", "prompt_angles", { idea });
    const w = await runBrain("anthropic", "prompt_judge", { idea, deepseek: d.text, grok: g.text });
    document.getElementById("pe-drafts").innerHTML =
      [["DeepSeek", d.text], ["Grok", g.text]].map(([n, x]) =>
        `<div class="card"><h3>${n}</h3><p class="meta" style="white-space:pre-wrap">${x}</p></div>`).join("");
    document.getElementById("pe-winner").value = w.text;
    lastMovieSpend = { free: false, byProvider: {
      deepseek: d.cost_usd || 0, xai: g.cost_usd || 0, anthropic: w.cost_usd || 0 } };
    localStorage.setItem("ad_last_movie", JSON.stringify(lastMovieSpend));
    const peTotal = Object.values(lastMovieSpend.byProvider).reduce((a, b) => a + b, 0);
    localStorage.setItem("ad_spent_total", String(Number(localStorage.getItem("ad_spent_total") || 0) + peTotal));
    renderGauges();
    st.textContent = "";
  } catch (e) { st.textContent = t("key_fail") + " (" + e.message + ")"; }
});
document.getElementById("pe-copy").addEventListener("click", async () => {
  await navigator.clipboard.writeText(document.getElementById("pe-winner").value).catch(() => {});
});
document.getElementById("pe-paste-idea").addEventListener("click", () => {
  document.getElementById("idea-input").value = document.getElementById("pe-winner").value;
  go("home");
});
document.getElementById("pe-enhance").addEventListener("click", async () => {
  const box = document.getElementById("pe-winner");
  if (!backendReady() || !box.value.trim()) return;
  try { const r = await runBrain("anthropic", "prompt_enhance", { prompt: box.value }); box.value = r.text; } catch {}
});
document.getElementById("pe-build-script").addEventListener("click", () => {
  const prompt = document.getElementById("pe-winner").value.trim();
  if (!prompt) return;
  document.getElementById("idea-input").value = prompt;
  const banner = document.getElementById("result-banner");
  banner.textContent = t("from_prompt"); banner.classList.remove("hidden");
  go("home");
  document.getElementById("generate-btn").click();
});

/* ==================== FREE MODE: JOB CARDS + BRIDGES ==================== */
const money = (n) => "$" + Number(n || 0).toFixed(2);
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");

function priceLine(estUsd) {
  /* FREE MODE OFF: both prices side by side. ON: free route only, $0.00. */
  if (FREE_MODE) return `<span class="price free">${t("route_free")} $0.00</span>`;
  return `<span class="price">${t("route_aipick")} ≈ ${money(estUsd)}</span> · <span class="price free">${t("route_free")} $0</span>`;
}

function renderJobCards() {
  const dur = document.getElementById("dur-select").value || "30";
  const ai = document.getElementById("jobcard-aismart");
  if (ai) ai.innerHTML = `<div class="jobcard ${FREE_MODE ? "free" : ""}">
      <strong>🧠 ${t("job_aismart")}</strong> · ${priceLine(JOB_ESTIMATES.ai_smart)}
      <p class="meta">${FREE_MODE ? esc(FREE_ROUTES.brains.route) : "DeepSeek → Grok → Claude (API) · " + t("route_free") + ": " + esc(FREE_ROUTES.brains.route)}</p>
    </div>`;
  const pe = document.getElementById("jobcard-pe");
  if (pe) pe.innerHTML = `<div class="jobcard ${FREE_MODE ? "free" : ""}">
      <strong>✍️ ${t("job_pe")}</strong> · ${priceLine(JOB_ESTIMATES.pe_chain)}
      <p class="meta">${FREE_MODE ? esc(FREE_ROUTES.brains.route) : "DeepSeek → Grok → Claude (API) · " + t("route_free") + ": " + esc(FREE_ROUTES.brains.route)}</p>
    </div>`;
  const rc = document.getElementById("jobcard-render");
  if (rc) rc.innerHTML = `<div class="jobcard ${FREE_MODE ? "free" : ""}">
      <strong>🎬 ${t("job_render")}</strong> · ${priceLine(JOB_ESTIMATES.render[dur] || JOB_ESTIMATES.render[30])}
      <p class="meta">${FREE_MODE ? t("render_d_free") : t("render_d_paid")}</p>
      <p class="meta">${t("free_voices")}: ${esc(FREE_ROUTES.voices.route)} · ${t("free_images")}: ${esc(FREE_ROUTES.images.route)} · ${t("free_music")}: ${esc(FREE_ROUTES.music.route)}</p>
      <p class="meta">${t("free_video")}: ${esc(FREE_ROUTES.video.route)} — ${t("quota_uses")} ${esc(FREE_ROUTES.video.quota)}, ${t("quota_resets_daily")}</p>
      <p class="nofree">${t("faces_step")} (${esc(FREE_ROUTES.faces.route)}): ${t("no_free")} ${esc(FREE_ROUTES.faces.cheapestPaid)}</p>
      <div class="row gap"><button class="btn ${FREE_MODE ? "btn-gold" : "btn-ghost"} small" id="render-btn" type="button">🎬 ${t("render_btn")} ${FREE_MODE ? "· $0.00" : "≈ " + money(JOB_ESTIMATES.render[dur] || JOB_ESTIMATES.render[30])}</button></div>
      <p class="hint" id="render-status"></p>
    </div>`;
  const rb = document.getElementById("render-btn");
  if (rb) {
    /* ZERO-RISK GATE: creation stays locked until every required Prep
       Room photo is Ready or owner-accepted. The reason names them. */
    const gate = computeGate();
    if (currentPackage && !gate.pass) {
      rb.disabled = true;
      const rs = document.getElementById("render-status");
      if (rs) rs.textContent = "🔒 " + t("gate_locked").replace("{names}", gate.blocking.join(", "));
    }
    rb.addEventListener("click", () => { document.getElementById("render-status").textContent = t("render_soon"); });
  }
  renderEatLine();
}

/* Subscription bridge cards: copy the exact prompt (MASTER included)
   for the owner's chat app, paste the answer back. Used by AI Smart
   and by the Prompt Editor chain when FREE MODE is on. */
function bridgePrompt(kind) {
  if (kind === "pe") {
    const idea = document.getElementById("pe-input").value.trim();
    return MASTER_PROMPT + "\n\nTASK: prompt_judge — write the SINGLE BEST production prompt for this idea (you are DeepSeek, Grok and Claude in one: draft it, angle it, judge it). Reply with ONLY the winning prompt text, nothing else.\n\nIDEA: " + idea;
  }
  const idea = document.getElementById("idea-input").value.trim();
  const meta = { format: document.getElementById("fmt-select").value,
                 duration: document.getElementById("dur-select").value,
                 language: LANG, captions: document.getElementById("captions-toggle").checked };
  return MASTER_PROMPT + "\n\nTASK: direct_package — build the full movie package for this idea (you are DeepSeek, Grok and Claude in one: research, draft, angle, direct).\nIDEA: " + idea +
    "\nFORMAT: " + JSON.stringify(meta) +
    '\nReply with ONLY valid JSON, no markdown fences, in exactly this shape: {"title":"","logline":"","characters":[{"name":"","desc":""}],"beats":[""],"scenes":[{"name":"","shots":[{"duration":5,"action":"","dialogue":"","image_prompt":"","video_prompt":"","negative_prompt":""}]}]}';
}

function renderBridges() {
  const mk = (kind) => `
    <div class="card bridge-card">
      <h3>🌉 ${t("bridge_title")} — $0.00</h3>
      <p class="meta">${t("bridge_d")}</p>
      <div class="row gap wrap">
        <button class="btn btn-gold small" data-bridge-copy="${kind}" type="button">📋 ${t("copy_prompt_chat")}</button>
      </div>
      <textarea rows="4" data-bridge-paste="${kind}" placeholder="${t("paste_back_ph")}"></textarea>
      <div class="row gap">
        <button class="btn btn-gold small" data-bridge-use="${kind}" type="button">➡️ ${t("use_pasted")}</button>
        <span class="hint" data-bridge-status="${kind}"></span>
      </div>
    </div>`;
  const a = document.getElementById("bridge-aismart");
  if (a) a.innerHTML = mk("aismart");
  const p = document.getElementById("bridge-pe");
  if (p) p.innerHTML = mk("pe");
  document.querySelectorAll("[data-bridge-copy]").forEach(b => b.addEventListener("click", async () => {
    const kind = b.dataset.bridgeCopy;
    await navigator.clipboard.writeText(bridgePrompt(kind)).catch(() => {});
    const st = document.querySelector(`[data-bridge-status="${kind}"]`);
    if (st) st.textContent = t("copied");
  }));
  document.querySelectorAll("[data-bridge-use]").forEach(b => b.addEventListener("click", () => usePasted(b.dataset.bridgeUse)));
}

function usePasted(kind) {
  const box = document.querySelector(`[data-bridge-paste="${kind}"]`);
  const st = document.querySelector(`[data-bridge-status="${kind}"]`);
  const raw = (box.value || "").trim();
  if (!raw) return;
  if (kind === "pe") {
    document.getElementById("pe-winner").value = raw;
    if (st) st.textContent = t("paste_ok");
    return;
  }
  /* AI Smart bridge: the chat answer must be the package JSON. */
  let pkg = null;
  try { pkg = JSON.parse(raw); } catch {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) { try { pkg = JSON.parse(m[0]); } catch { pkg = null; } }
  }
  if (!pkg || !pkg.title) { if (st) st.textContent = t("paste_bad"); return; }
  lastMovieSpend = { free: true, byProvider: {} };
  localStorage.setItem("ad_last_movie", JSON.stringify(lastMovieSpend));
  if (st) st.textContent = t("paste_ok");
  renderPackage(pkg);
  renderGauges();
}

function applyFreeMode() {
  for (const id of ["free-toggle", "free-toggle-settings"]) {
    const el = document.getElementById(id);
    if (el) el.checked = FREE_MODE;
  }
  /* FREE MODE replaces the paid buttons with the free path. */
  document.getElementById("generate-btn").classList.toggle("hidden", FREE_MODE);
  document.getElementById("bridge-aismart").classList.toggle("hidden", !FREE_MODE);
  document.getElementById("pe-create").classList.toggle("hidden", FREE_MODE);
  document.getElementById("pe-enhance").classList.toggle("hidden", FREE_MODE);
  document.getElementById("bridge-pe").classList.toggle("hidden", !FREE_MODE);
  renderJobCards();
}
function setFreeMode(v) {
  FREE_MODE = Boolean(v);
  localStorage.setItem("ad_free_mode", FREE_MODE ? "1" : "0");
  applyFreeMode();
}
for (const id of ["free-toggle", "free-toggle-settings"]) {
  const el = document.getElementById(id);
  if (el) el.addEventListener("change", () => setFreeMode(el.checked));
}
document.getElementById("dur-select").addEventListener("change", renderJobCards);

/* ==================== CREDIT FUEL GAUGE ==================== */
function fuelBalance(id) {
  const v = localStorage.getItem("ad_fuel_" + id);
  return v === null ? FUEL_DEFAULTS[id] : (Number(v) || 0);
}
function fmtNum(n) { return Number(n).toLocaleString(LANG === "en" ? "en-US" : LANG); }

function eatLineHTML() {
  if (!lastMovieSpend) return `<p class="meta">${t("eat_none")}</p>`;
  if (lastMovieSpend.free) return `<p class="meta">${t("eat_free")}</p>`;
  const rows = Object.entries(lastMovieSpend.byProvider || {})
    .filter(([, usd]) => usd > 0)
    .map(([id, usd]) => {
      const spec = FUEL_SPECS.find(f => f.id === id);
      const pot = fuelBalance(id);
      const pct = pot > 0 ? (usd / pot * 100) : null;
      return `<p class="meta"><strong>${spec ? spec.name : id}</strong>: ${money(usd)}${pct !== null ? ` = ${pct.toFixed(2)}% ${t("of_pot")}` : ""}</p>`;
    }).join("");
  return rows || `<p class="meta">${t("eat_none")}</p>`;
}
function renderEatLine() {
  const el = document.getElementById("eat-line");
  if (el) el.innerHTML = lastMovieSpend
    ? `<div class="card eat-card"><h3>⛽ ${t("eat_title")}</h3>${eatLineHTML()}</div>` : "";
}

function renderGauge(wrap, editable) {
  if (!wrap) return;
  const rows = FUEL_SPECS.map(f => {
    const bal = fuelBalance(f.id);
    const pct = bal > 0 ? (f.perMovie / bal * 100) : null;
    const left = bal > 0 ? Math.floor(bal / f.perMovie) : 0;
    return `<div class="fuel-row">
      <span class="fname">${f.name}</span> <span class="badge">${t(f.fuel)}</span>${f.note ? ` <span class="badge gold">${f.note}</span>` : ""}
      <div class="cols">
        <span>${t("fuel_per_movie")}: <strong>${f.perMovieLabel}</strong></span>
        <span>${t("fuel_pct")}: <strong>${pct === null ? "—" : pct.toFixed(pct < 1 ? 2 : 1) + "%"}</strong></span>
        <span>${t("fuel_left")}: <strong>${bal > 0 ? fmtNum(left) : "0"}</strong></span>
      </div>
      <div class="bar"><i style="width:${pct === null ? 0 : Math.min(100, pct)}%" class="${pct !== null && pct >= 25 ? "hot" : ""}"></i></div>
      ${editable
        ? `<div class="balrow"><label>${t("fuel_balance")}</label><input type="number" min="0" step="any" value="${bal}" data-fuel-input="${f.id}"></div>`
        : `<div class="cols"><span>${t("fuel_balance")}: <strong>${fmtNum(bal)}</strong>${bal <= 0 ? " · " + t("fuel_set_balance") : ""}</span></div>`}
    </div>`;
  }).join("");
  wrap.innerHTML = `<div class="fuel">${rows}</div>
    <div class="card eat-card" style="margin-top:10px"><h3>⛽ ${t("eat_title")}</h3>${eatLineHTML()}</div>`;
  wrap.querySelectorAll("[data-fuel-input]").forEach(inp => inp.addEventListener("change", () => {
    localStorage.setItem("ad_fuel_" + inp.dataset.fuelInput, String(Math.max(0, Number(inp.value) || 0)));
    renderGauges();
  }));
}
function renderGauges() {
  renderGauge(document.getElementById("gauge-settings"), true);
  renderGauge(document.getElementById("gauge-console"), false);
  const spent = Number(localStorage.getItem("ad_spent_total") || 0);
  const cs = document.getElementById("console-spent");
  if (cs) cs.textContent = money(spent);
}

/* ==================== CONSOLE (Pass 1 shell) ==================== */
document.getElementById("console-send").addEventListener("click", () => {
  const input = document.getElementById("console-input");
  const feed = document.getElementById("console-feed");
  if (!input.value.trim()) return;
  if (feed.querySelector(".hint")) feed.innerHTML = "";
  const p = document.createElement("p");
  p.textContent = "🧑 " + input.value;
  feed.appendChild(p);
  input.value = "";
  feed.scrollTop = feed.scrollHeight;
});

/* Mic button — placeholder in Pass 1 (real dictation + red-word gate in Pass 2). */
document.getElementById("mic-btn").addEventListener("click", () => {
  document.getElementById("mic-hint").textContent = t("mic_soon");
});

/* ==================== PROJECTS ==================== */
async function loadProjects() {
  if (!backendReady() || !session()) return; // list stays with the friendly empty state
  try {
    const res = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/projects?select=id,idea,status,created_at&order=created_at.desc`, {
      headers: { "apikey": CONFIG.SUPABASE_ANON_KEY, "Authorization": `Bearer ${session().access_token}` },
    });
    const rows = await res.json();
    if (!Array.isArray(rows) || !rows.length) return;
    document.getElementById("projects-list").innerHTML = rows.map(r =>
      `<div class="card"><h3>${(r.idea || "").slice(0, 80)}</h3>
       <p class="meta">${r.status} · ${new Date(r.created_at).toLocaleDateString()}</p></div>`).join("");
  } catch { /* keep the empty state */ }
}

/* ==================== PREP ROOM + ASSET VAULT + ZERO-RISK GATE ====================
   The Prep Room reads the current package and turns the script into
   photo SLOTS: one per character (face reference), one per scene
   location, one per concrete prop the script names. Photos live in the
   Asset Vault (localStorage, ad_vault_assets) so one upload serves
   every movie. Every upload is graded on-device; the Zero-Risk Gate
   locks creation until each required slot holds a Ready photo or one
   the owner explicitly accepted. */

const PROP_KEYWORDS = ["phone","computer","laptop","desk","car","product","bottle","brush","chair","mirror",
  "teléfono","telefone","computadora","computador","espejo","espelho","silla","cadeira","carro","botella","garrafa","cepillo","escova"];

function projectKey() {
  if (!currentPackage) return "none";
  return ((currentPackage.title || "movie") + "|" + (currentPackage.logline || "")).slice(0, 120);
}
function flatShots(pkg) {
  return (pkg.scenes || []).flatMap(sc => (sc.shots || []).map(sh => ({ scene: sc.name || "", ...sh })));
}
function shotText(sh) {
  return [sh.action, sh.dialogue, sh.image_prompt, sh.video_prompt].filter(Boolean).join(" ").toLowerCase();
}

/* Analyze a package into photo slots. Character slots are always
   required; place/prop slots are required until the owner skips them. */
function analyzePackage(pkg) {
  const slots = [];
  const shots = flatShots(pkg);
  const total = shots.length;
  for (const c of (pkg.characters || [])) {
    if (!c || !c.name) continue;
    const n = shots.filter(sh => shotText(sh).includes(String(c.name).toLowerCase())).length;
    slots.push({ id: "char:" + c.name, kind: "character", name: c.name, required: true, shots: n || total });
  }
  for (const sc of (pkg.scenes || [])) {
    const name = (sc && sc.name) || "Scene";
    slots.push({ id: "place:" + name, kind: "place", name, required: true, shots: (sc.shots || []).length });
  }
  const found = new Map();
  for (const sh of shots) {
    const txt = shotText(sh);
    for (const kw of PROP_KEYWORDS) {
      if (txt.includes(kw)) found.set(kw, (found.get(kw) || 0) + 1);
    }
  }
  for (const [kw, n] of found) {
    slots.push({ id: "prop:" + kw, kind: "prop", name: kw.charAt(0).toUpperCase() + kw.slice(1), required: true, shots: n });
  }
  return slots;
}

/* ---------- Asset Vault (localStorage) ---------- */
function vaultAssets() { try { return JSON.parse(localStorage.getItem("ad_vault_assets") || "[]"); } catch { return []; } }
function saveVaultAssets(list) {
  try { localStorage.setItem("ad_vault_assets", JSON.stringify(list)); return true; }
  catch { return false; } /* quota — caller shows vault_full */
}
function vaultAsset(id) { return vaultAssets().find(a => a.id === id) || null; }

/* ---------- Per-project slot links (slotId -> {assetId, accepted, skipped}) ---------- */
function prepState() { try { return JSON.parse(localStorage.getItem("ad_prep_" + projectKey()) || "{}"); } catch { return {}; } }
function setPrepState(st) { try { localStorage.setItem("ad_prep_" + projectKey(), JSON.stringify(st)); } catch { /* quota */ } }
function slotLink(slotId) { return prepState()[slotId] || {}; }

function slotStatus(slot) {
  const link = slotLink(slot.id);
  if (link.skipped) return "skipped";
  const asset = link.assetId ? vaultAsset(link.assetId) : null;
  if (!asset) return "missing";
  if (asset.quality && asset.quality.verdict === "weak") return link.accepted ? "accepted" : "weak";
  return "ready";
}

/* The gate: every required slot must be ready / accepted / skipped. */
function computeGate() {
  if (!currentPackage) return { pass: true, ready: 0, total: 0, blocking: [] };
  let ready = 0, total = 0; const blocking = [];
  for (const s of analyzePackage(currentPackage)) {
    if (!s.required) continue;
    total++;
    const st = slotStatus(s);
    if (st === "ready" || st === "accepted" || st === "skipped") ready++;
    else blocking.push(s.name);
  }
  return { pass: blocking.length === 0, ready, total, blocking };
}

/* ---------- Photo grading (all on-device, canvas) ----------
   Checks: valid image · resolution (short side < 400px) · brightness
   (mean luminance < 40 too dark, > 225 washed out) · sharpness
   (Laplacian variance on a 160px analysis canvas, < 20 = blurry) ·
   faces via window.FaceDetector when the browser offers it (character
   slots only; skipped silently where unsupported). Warnings are i18n
   keys so they render in the current language. */
function gradeImage(img, kind) {
  const warnings = [];
  const w = img.naturalWidth || img.width || 0, h = img.naturalHeight || img.height || 0;
  if (!w || !h) return { verdict: "weak", warnings: ["warn_invalid"] };
  if (Math.min(w, h) < 400) warnings.push("warn_small");
  try {
    const scale = Math.min(1, 160 / w);
    const cw = Math.max(8, Math.round(w * scale)), ch = Math.max(8, Math.round(h * scale));
    const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
    const cx = cv.getContext && cv.getContext("2d", { willReadFrequently: true });
    if (cx) {
      cx.drawImage(img, 0, 0, cw, ch);
      const data = cx.getImageData(0, 0, cw, ch).data;
      const gray = new Float32Array(cw * ch);
      let sum = 0;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) {
        const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        gray[p] = lum; sum += lum;
      }
      const mean = sum / (cw * ch);
      if (mean < 40) warnings.push("warn_dark"); else if (mean > 225) warnings.push("warn_bright");
      let lsum = 0, lsq = 0, cnt = 0;
      for (let y = 1; y < ch - 1; y++) for (let x = 1; x < cw - 1; x++) {
        const idx = y * cw + x;
        const lap = 4 * gray[idx] - gray[idx - 1] - gray[idx + 1] - gray[idx - cw] - gray[idx + cw];
        lsum += lap; lsq += lap * lap; cnt++;
      }
      if (cnt > 0) {
        const lmean = lsum / cnt, variance = lsq / cnt - lmean * lmean;
        if (variance < 20) warnings.push("warn_blurry");
      }
    }
  } catch { /* analysis is best-effort — never block an upload over it */ }
  return { verdict: warnings.length ? "weak" : "ready", warnings };
}

async function faceWarnings(img, kind) {
  if (kind !== "character" || typeof window === "undefined" || !("FaceDetector" in window)) return [];
  try {
    const det = new window.FaceDetector({ fastMode: true, maxDetectedFaces: 5 });
    const faces = await det.detect(img);
    if (!faces || !faces.length) return ["warn_noface"];
    if (faces.length > 1) return ["warn_multiface"];
    const bb = faces[0].boundingBox;
    const iw = img.naturalWidth || img.width || 0;
    if (bb && iw && bb.width / iw < 0.12) return ["warn_facesmall"];
  } catch { /* unsupported / failed — skip silently, never fake a result */ }
  return [];
}

function downscale(img, maxDim) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  const s = Math.min(1, (maxDim || 1024) / Math.max(w, h));
  const cv = document.createElement("canvas");
  cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.85);
}

let prepFlash = "";
async function handleSlotFile(slot, file) {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = async () => {
    const graded = gradeImage(img, slot.kind);
    const warnings = graded.warnings.concat(await faceWarnings(img, slot.kind));
    const dataUrl = downscale(img, 1024);
    URL.revokeObjectURL(url);
    const asset = {
      id: "a" + Date.now().toString(36) + Math.floor(Math.random() * 9999),
      name: slot.name, kind: slot.kind, dataUrl,
      quality: { verdict: warnings.length ? "weak" : "ready", warnings },
    };
    const list = vaultAssets(); list.push(asset);
    if (!saveVaultAssets(list)) { prepFlash = t("vault_full"); renderPrep(); return; }
    const st = prepState(); st[slot.id] = { assetId: asset.id };
    setPrepState(st);
    prepFlash = "";
    refreshPrepUI();
  };
  img.onerror = () => { URL.revokeObjectURL(url); prepFlash = t("warn_invalid"); renderPrep(); };
  img.src = url;
}

/* ---------- Prep Room rendering ---------- */
function slotWhy(slot) {
  const base = slot.kind === "character" ? t("why_char") : slot.kind === "place" ? t("why_place") : t("why_prop");
  return base + " · " + t("why_shots").replace("{n}", slot.shots);
}
function verdictBadge(st) {
  if (st === "ready") return `<span class="badge ok">${t("verdict_ready")}</span>`;
  if (st === "weak") return `<span class="badge warn">${t("verdict_weak")}</span>`;
  if (st === "accepted") return `<span class="badge gold">${t("slot_accepted")}</span>`;
  if (st === "skipped") return `<span class="badge">${t("slot_skipped")}</span>`;
  return `<span class="badge bad">${t("verdict_missing")}</span>`;
}

function renderPrep() {
  renderPrepEntry();
  renderVaultAll();
  const wrap = document.getElementById("prep-slots");
  const summary = document.getElementById("prep-summary");
  const flash = document.getElementById("prep-flash");
  if (flash) flash.innerHTML = prepFlash ? `<div class="banner warn">${esc(prepFlash)}</div>` : "";
  if (!wrap || !summary) return;
  if (!currentPackage) {
    summary.innerHTML = "";
    wrap.innerHTML = `<p class="hint">${t("prep_empty")}</p>`;
    return;
  }
  const gate = computeGate();
  summary.innerHTML = `<div class="gatebar ${gate.pass ? "ok" : ""}">
      <strong>${t("gate_summary").replace("{x}", gate.ready).replace("{y}", gate.total)}</strong><br>
      ${gate.pass ? t("gate_ready") : "🔒 " + t("gate_locked").replace("{names}", gate.blocking.join(", "))}
    </div>`;
  const st = prepState();
  wrap.innerHTML = "";
  for (const slot of analyzePackage(currentPackage)) {
    const status = slotStatus(slot);
    const link = st[slot.id] || {};
    const asset = link.assetId ? vaultAsset(link.assetId) : null;
    const savedOptions = vaultAssets().filter(a => a.kind === slot.kind && a.id !== (link.assetId || ""))
      .map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join("");
    const card = document.createElement("div");
    card.className = "card slot";
    card.innerHTML = `
      <div class="slot-head">
        <h3>${esc(slot.name)}</h3>
        <div class="badges"><span class="badge gold">${t("kind_" + slot.kind)}</span>${verdictBadge(status)}</div>
      </div>
      <p class="why">${esc(slotWhy(slot))}</p>
      ${asset ? `<img class="thumb" src="${asset.dataUrl}" alt="${esc(slot.name)}">` : ""}
      ${status === "weak" && asset ? `<ul class="warn-list">${(asset.quality.warnings || []).map(wk => `<li>${t(wk)}</li>`).join("")}</ul>` : ""}
      <div class="row gap wrap">
        <button class="btn ${asset ? "btn-ghost" : "btn-gold"} small" type="button" data-slot-upload="${esc(slot.id)}">${asset ? t("slot_replace") : t("slot_upload")}</button>
        <input type="file" accept="image/*" class="hidden" data-slot-file="${esc(slot.id)}">
        ${savedOptions ? `<select data-slot-pick="${esc(slot.id)}" style="flex:1;min-width:150px"><option value="">${t("slot_saved_pick")}</option>${savedOptions}</select>` : ""}
        ${status === "weak" ? `<button class="btn btn-ghost small" type="button" data-slot-accept="${esc(slot.id)}">${t("slot_use_anyway")}</button>` : ""}
        ${slot.kind !== "character" && status !== "skipped" ? `<button class="btn btn-ghost small" type="button" data-slot-skip="${esc(slot.id)}">${t("slot_not_needed")}</button>` : ""}
        ${status === "skipped" ? `<button class="btn btn-ghost small" type="button" data-slot-unskip="${esc(slot.id)}">${t("slot_undo")}</button>` : ""}
      </div>`;
    wrap.appendChild(card);
  }
  wrap.querySelectorAll("[data-slot-upload]").forEach(b => b.addEventListener("click", () => {
    const inp = wrap.querySelector(`[data-slot-file="${CSS.escape(b.dataset.slotUpload)}"]`);
    if (inp) inp.click();
  }));
  wrap.querySelectorAll("[data-slot-file]").forEach(inp => inp.addEventListener("change", () => {
    const slot = analyzePackage(currentPackage).find(s => s.id === inp.dataset.slotFile);
    if (slot) handleSlotFile(slot, inp.files && inp.files[0]);
  }));
  wrap.querySelectorAll("[data-slot-pick]").forEach(sel => sel.addEventListener("change", () => {
    if (!sel.value) return;
    const s2 = prepState(); s2[sel.dataset.slotPick] = { assetId: sel.value };
    setPrepState(s2); refreshPrepUI();
  }));
  wrap.querySelectorAll("[data-slot-accept]").forEach(b => b.addEventListener("click", () => {
    const s2 = prepState(); const cur = s2[b.dataset.slotAccept] || {};
    cur.accepted = true; s2[b.dataset.slotAccept] = cur; setPrepState(s2); refreshPrepUI();
  }));
  wrap.querySelectorAll("[data-slot-skip]").forEach(b => b.addEventListener("click", () => {
    if (!window.confirm(t("slot_skip_confirm"))) return;
    const s2 = prepState(); s2[b.dataset.slotSkip] = { skipped: true };
    setPrepState(s2); refreshPrepUI();
  }));
  wrap.querySelectorAll("[data-slot-unskip]").forEach(b => b.addEventListener("click", () => {
    const s2 = prepState(); delete s2[b.dataset.slotUnskip];
    setPrepState(s2); refreshPrepUI();
  }));
}

/* Package-screen entry card for the Prep Room, with the live gate count. */
function renderPrepEntry() {
  const el = document.getElementById("prep-entry");
  if (!el) return;
  if (!currentPackage) { el.innerHTML = ""; return; }
  const gate = computeGate();
  el.innerHTML = `<div class="card prep-entry-card">
      <h3>🧳 ${t("prep_card_t")}</h3>
      <p class="meta">${t("prep_card_d")}</p>
      <p class="meta"><strong>${t("gate_summary").replace("{x}", gate.ready).replace("{y}", gate.total)}</strong>${gate.pass ? " · " + t("gate_ready") : ""}</p>
      <div class="row gap"><button class="btn btn-gold small" type="button" id="prep-open-btn">🧳 ${t("prep_open")}</button></div>
    </div>`;
  const btn = document.getElementById("prep-open-btn");
  if (btn) btn.addEventListener("click", () => go("prep"));
}

/* ---------- Asset Vault rendering (Prep Room + Settings mirror) ---------- */
function renderVaultAll() {
  const list = vaultAssets();
  const html = !list.length
    ? `<p class="hint">${t("vault_empty")}</p>`
    : list.map(a => `<div class="card vault-item">
        <img class="thumb sm" src="${a.dataUrl}" alt="${esc(a.name)}">
        <div class="vmeta">
          <strong>${esc(a.name)}</strong> <span class="badge gold">${t("kind_" + a.kind)}</span>
          ${a.quality ? (a.quality.verdict === "weak"
            ? `<span class="badge warn">${t("verdict_weak")}</span>`
            : `<span class="badge ok">${t("verdict_ready")}</span>`) : ""}
          ${a.quality && a.quality.warnings && a.quality.warnings.length ? `<p class="meta">${a.quality.warnings.map(wk => t(wk)).join(" · ")}</p>` : ""}
        </div>
        <button class="btn btn-ghost small" type="button" data-vault-del="${a.id}">${t("vault_delete")}</button>
      </div>`).join("");
  for (const id of ["prep-vault", "settings-vault"]) {
    const wrap = document.getElementById(id);
    if (!wrap) continue;
    wrap.innerHTML = html;
    wrap.querySelectorAll("[data-vault-del]").forEach(b => b.addEventListener("click", () => {
      saveVaultAssets(vaultAssets().filter(a => a.id !== b.dataset.vaultDel));
      refreshPrepUI();
    }));
  }
}

/* One refresh for everything the gate touches. */
function refreshPrepUI() {
  renderPrep();
  renderJobCards();
  renderCutRoom();
}

/* ==================== CHAIN MODE ====================
   For tools that only render short clips: split the movie into
   segments no longer than the tool's clip length. The LAST frame of
   each clip becomes the FIRST frame of the next, the locked character
   photo seeds Clip 1, and one voice track is made FIRST for the whole
   movie so the talking never changes across the seams. */
const CHAIN_TOOLS = [
  { id: "flow",   name: "Google Flow", secs: 10 },
  { id: "hailuo", name: "Hailuo",      secs: 6 },
  { id: "zzai",   name: "ZZAI",        secs: 10 },
  { id: "kling",  name: "Kling",       secs: 10 },
];

function chainClips(toolSecs) {
  const shots = flatShots(currentPackage);
  const clips = [];
  let cur = null, clock = 0;
  shots.forEach((sh, i) => {
    const d = Number(sh.duration) || 5;
    if (!cur || (cur.shots.length && cur.dur + d > toolSecs)) {
      cur = { shots: [], dur: 0, start: clock };
      clips.push(cur);
    }
    cur.shots.push({ idx: i, dur: d, sh });
    cur.dur += d; clock += d;
    cur.end = clock;
  });
  return clips;
}

function clipFirstFrameText(clipIdx) {
  if (clipIdx > 0) return t("chain_first_prev").replace("{n}", clipIdx);
  const chars = (currentPackage.characters || []).filter(c => c && c.name);
  if (chars.length) return t("chain_first_char").replace("{name}", chars[0].name);
  return t("chain_first_shot");
}

function clipPromptsText(clip, clipIdx) {
  const lines = [
    `${t("chain_clip").replace("{n}", clipIdx + 1)} (${clip.start}–${clip.end}s) — AutoDirector`,
    t("chain_orders"),
    clipFirstFrameText(clipIdx) + ".",
    "",
  ];
  for (const s of clip.shots) {
    lines.push(`Shot ${s.idx + 1} · ${s.sh.scene || ""} · ${s.dur}s`);
    if (s.sh.action) lines.push(s.sh.action);
    if (s.sh.dialogue) lines.push("💬 " + s.sh.dialogue);
    lines.push("Image: " + (s.sh.image_prompt || ""));
    lines.push("Video: " + (s.sh.video_prompt || ""));
    lines.push("Negative: " + (s.sh.negative_prompt || ""));
    lines.push("");
  }
  lines.push("LAST FRAME: finish on a clean, stable final frame — it becomes the first frame of the next clip.");
  return lines.join("\n");
}

function renderChain() {
  const panel = document.getElementById("chain-panel");
  if (!panel) return;
  if (!currentPackage) { panel.innerHTML = ""; return; }
  const toolId = localStorage.getItem("ad_chain_tool") || "flow";
  const tool = CHAIN_TOOLS.find(x => x.id === toolId) || CHAIN_TOOLS[0];
  const clips = chainClips(tool.secs);
  panel.innerHTML = `<div class="card">
      <h3>🔗 ${t("chain_title")}</h3>
      <div class="row gap">
        <label class="field-label small" for="chain-tool">${t("chain_tool_lbl")}</label>
        <select id="chain-tool">${CHAIN_TOOLS.map(x => `<option value="${x.id}" ${x.id === tool.id ? "selected" : ""}>${x.name} · ~${x.secs}s</option>`).join("")}</select>
      </div>
      <p class="meta" style="margin-top:8px">🎙️ ${t("chain_voice")}</p>
      <div id="chain-clips"></div>
    </div>`;
  const wrap = document.getElementById("chain-clips");
  wrap.innerHTML = "";
  clips.forEach((clip, ci) => {
    if (ci > 0) {
      const link = document.createElement("p");
      link.className = "chain-link";
      link.textContent = t("chain_link");
      wrap.appendChild(link);
    }
    const div = document.createElement("div");
    div.className = "chain-clip";
    div.innerHTML = `
      <h3>${t("chain_clip").replace("{n}", ci + 1)} · ${clip.start}–${clip.end}s</h3>
      <p class="meta">${t("chain_shots_lbl")}: ${clip.shots.map(s => s.idx + 1).join(", ")}</p>
      <p class="meta">🖼️ ${esc(clipFirstFrameText(ci))}</p>
      <p class="meta">🔒 ${t("chain_orders")}</p>
      <div class="row gap"><button class="btn btn-ghost small" type="button" data-chain-copy="${ci}">📋 ${t("chain_copy")}</button>
      <span class="hint" data-chain-status="${ci}"></span></div>
      ${ci < clips.length - 1 ? `<p class="seam-line">🧵 ${t("chain_seam")}</p>` : ""}`;
    wrap.appendChild(div);
  });
  const sel = document.getElementById("chain-tool");
  if (sel) sel.addEventListener("change", () => { localStorage.setItem("ad_chain_tool", sel.value); renderChain(); });
  wrap.querySelectorAll("[data-chain-copy]").forEach(b => b.addEventListener("click", async () => {
    const ci = Number(b.dataset.chainCopy);
    await navigator.clipboard.writeText(clipPromptsText(clips[ci], ci)).catch(() => {});
    const st = wrap.querySelector(`[data-chain-status="${ci}"]`);
    if (st) st.textContent = t("copied");
  }));
}

/* ==================== CUT ROOM ====================
   Per-shot edit plan: duration, caption (always ON — no off switch)
   and an overlay layout (split / picture-in-picture / shrink-and-share)
   with an optional overlay photo from the Asset Vault. The plan is
   kept in memory while editing and written to localStorage
   (ad_cutroom_<projectKey>) by "Save edit plan"; it is what the FREE
   preview shows. Burning layouts into a rendered video is render-pass
   work — the note on the screen says so in plain words. */
const OVERLAYS = ["none", "split_tb", "split_ss", "pip", "shrink"];
let cutState = null;      /* { order:[shotIdx...], edits:{ [shotIdx]: {duration, caption, overlay, overlayAssetId} } } */
let cutSelectedPos = 0;

function cutStorageKey() { return "ad_cutroom_" + projectKey(); }
function loadCutState() {
  const shots = flatShots(currentPackage);
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(cutStorageKey()) || "null"); } catch { saved = null; }
  if (saved && Array.isArray(saved.order) && saved.order.length === shots.length && saved.edits) {
    cutState = saved;
  } else {
    cutState = { order: shots.map((_, i) => i), edits: {} };
  }
  if (cutSelectedPos >= cutState.order.length) cutSelectedPos = 0;
}
function cutEdit(idx) {
  const shots = flatShots(currentPackage);
  const sh = shots[idx] || {};
  if (!cutState.edits[idx]) {
    cutState.edits[idx] = {
      duration: Number(sh.duration) || 5,
      caption: sh.dialogue || "",
      overlay: "none",
      overlayAssetId: "",
    };
  }
  return cutState.edits[idx];
}

function renderCutEntry() {
  const el = document.getElementById("cut-entry");
  if (!el) return;
  if (!currentPackage) { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="card">
      <h3>✂️ ${t("cut_card_t")}</h3>
      <p class="meta">${t("cut_card_d")}</p>
      <div class="row gap"><button class="btn btn-gold small" type="button" id="cut-open-btn">✂️ ${t("cut_open")}</button></div>
    </div>`;
  const btn = document.getElementById("cut-open-btn");
  if (btn) btn.addEventListener("click", () => go("cutroom"));
}

function cutMainImageFor(sh) {
  /* The shot's own visual if one exists: the filled character slot of a
     character the shot names. Otherwise a labeled placeholder. */
  const txt = shotText(sh);
  for (const slot of analyzePackage(currentPackage)) {
    if (slot.kind !== "character") continue;
    if (!txt.includes(slot.name.toLowerCase())) continue;
    const link = slotLink(slot.id);
    const asset = link.assetId ? vaultAsset(link.assetId) : null;
    if (asset) return asset.dataUrl;
  }
  return "";
}

function renderCutPreview() {
  const stage = document.getElementById("cut-stage");
  if (!stage || !cutState) return;
  const shots = flatShots(currentPackage);
  const idx = cutState.order[cutSelectedPos];
  const sh = shots[idx];
  const ed = cutEdit(idx);
  const mainImg = cutMainImageFor(sh);
  const ovAsset = ed.overlayAssetId ? vaultAsset(ed.overlayAssetId) : null;
  const layout = ed.overlay === "none" ? "none" : ed.overlay;
  stage.className = "stage " + layout;
  stage.innerHTML = `
    <div class="box stage-main">${mainImg ? `<img src="${mainImg}" alt="">` : `<span>${t("cut_main_lbl")} — ${t("cut_shot").replace("{n}", idx + 1)}</span>`}</div>
    ${ed.overlay !== "none" ? `<div class="box stage-photo">${ovAsset ? `<img src="${ovAsset.dataUrl}" alt="">` : `<span>${t("cut_photo_lbl")}</span>`}</div>` : ""}
    ${ed.caption ? `<div class="stage-caption">${esc(ed.caption)}</div>` : ""}`;
}

function renderCutRoom() {
  renderCutEntry();
  const body = document.getElementById("cut-body");
  if (!body) return;
  if (!currentPackage) { body.innerHTML = `<p class="hint">${t("cut_empty")}</p>`; cutState = null; return; }
  if (!cutState) loadCutState();
  const shots = flatShots(currentPackage);
  const vault = vaultAssets();
  body.innerHTML = `
    <h2 class="section-title" style="margin-top:6px">${t("cut_preview_lbl")}</h2>
    <div id="cut-stage" class="stage none"></div>
    <div id="cut-shots" class="cards"></div>
    <div class="row gap wrap" style="margin-top:14px">
      <button class="btn btn-gold" type="button" id="cut-save">${t("cut_save")}</button>
      <span class="hint" id="cut-status"></span>
    </div>
    <p class="hint" style="margin-top:10px">${t("cut_note")}</p>`;
  const wrap = document.getElementById("cut-shots");
  cutState.order.forEach((idx, pos) => {
    const sh = shots[idx];
    const ed = cutEdit(idx);
    const card = document.createElement("div");
    card.className = "card cut-shot";
    card.innerHTML = `
      <div class="cut-head">
        <h3>${t("cut_shot").replace("{n}", idx + 1)}${sh.scene ? " · " + esc(sh.scene) : ""}</h3>
        <div class="row gap" style="margin-top:0">
          <button class="btn btn-ghost small" type="button" data-cut-up="${pos}" ${pos === 0 ? "disabled" : ""}>↑</button>
          <button class="btn btn-ghost small" type="button" data-cut-down="${pos}" ${pos === cutState.order.length - 1 ? "disabled" : ""}>↓</button>
          <button class="btn ${pos === cutSelectedPos ? "btn-gold" : "btn-ghost"} small" type="button" data-cut-preview="${pos}">${t("cut_preview_lbl")}</button>
        </div>
      </div>
      ${sh.action ? `<p class="meta">${esc(sh.action)}</p>` : ""}
      <div class="row gap wrap">
        <label class="field-label small">${t("cut_duration")}</label>
        <input type="number" min="1" max="120" step="1" value="${ed.duration}" data-cut-dur="${idx}">
        <label class="field-label small">${t("cut_overlay")}</label>
        <select data-cut-overlay="${idx}" style="flex:1;min-width:170px">
          ${OVERLAYS.map(o => `<option value="${o}" ${ed.overlay === o ? "selected" : ""}>${t("ov_" + o)}</option>`).join("")}
        </select>
      </div>
      <label class="field-label">${t("cut_caption")}</label>
      <input type="text" value="${esc(ed.caption)}" data-cut-caption="${idx}">
      ${ed.overlay !== "none" ? `
      <label class="field-label">${t("cut_overlay_photo")}</label>
      <select data-cut-ovasset="${idx}" style="width:100%">
        <option value="">${t("cut_pick_photo")}</option>
        ${vault.map(a => `<option value="${a.id}" ${ed.overlayAssetId === a.id ? "selected" : ""}>${esc(a.name)}</option>`).join("")}
      </select>` : ""}`;
    wrap.appendChild(card);
  });
  renderCutPreview();
  wrap.querySelectorAll("[data-cut-up]").forEach(b => b.addEventListener("click", () => {
    const pos = Number(b.dataset.cutUp);
    [cutState.order[pos - 1], cutState.order[pos]] = [cutState.order[pos], cutState.order[pos - 1]];
    if (cutSelectedPos === pos) cutSelectedPos = pos - 1; else if (cutSelectedPos === pos - 1) cutSelectedPos = pos;
    renderCutRoom();
  }));
  wrap.querySelectorAll("[data-cut-down]").forEach(b => b.addEventListener("click", () => {
    const pos = Number(b.dataset.cutDown);
    [cutState.order[pos + 1], cutState.order[pos]] = [cutState.order[pos], cutState.order[pos + 1]];
    if (cutSelectedPos === pos) cutSelectedPos = pos + 1; else if (cutSelectedPos === pos + 1) cutSelectedPos = pos;
    renderCutRoom();
  }));
  wrap.querySelectorAll("[data-cut-preview]").forEach(b => b.addEventListener("click", () => {
    cutSelectedPos = Number(b.dataset.cutPreview);
    renderCutRoom();
  }));
  wrap.querySelectorAll("[data-cut-dur]").forEach(inp => inp.addEventListener("change", () => {
    cutEdit(Number(inp.dataset.cutDur)).duration = Math.max(1, Number(inp.value) || 1);
  }));
  wrap.querySelectorAll("[data-cut-caption]").forEach(inp => inp.addEventListener("input", () => {
    cutEdit(Number(inp.dataset.cutCaption)).caption = inp.value;
    renderCutPreview();
  }));
  wrap.querySelectorAll("[data-cut-overlay]").forEach(sel => sel.addEventListener("change", () => {
    cutEdit(Number(sel.dataset.cutOverlay)).overlay = sel.value;
    renderCutRoom();
  }));
  wrap.querySelectorAll("[data-cut-ovasset]").forEach(sel => sel.addEventListener("change", () => {
    cutEdit(Number(sel.dataset.cutOvasset)).overlayAssetId = sel.value;
    renderCutPreview();
  }));
  const save = document.getElementById("cut-save");
  if (save) save.addEventListener("click", () => {
    try { localStorage.setItem(cutStorageKey(), JSON.stringify(cutState)); } catch { /* quota */ }
    const st = document.getElementById("cut-status");
    if (st) st.textContent = t("cut_saved");
  });
}

/* ==================== INIT ==================== */
document.getElementById("master-text").textContent = MASTER_PROMPT;
applyLang();
buildKeysList();
buildSignIn();
renderBridges();
applyFreeMode();
renderGauges();
renderPrep();
renderChain();
renderCutRoom();
loadProjects();
