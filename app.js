/* =====================================================================
   AutoDirector — Pass 1 frontend
   Static single-page app. Talks to Supabase Edge Functions with fetch.
   NO keys are ever stored in this browser: Settings sends each key once
   to the `save-key` edge function, which stores it server-side. The UI
   only ever displays the last 4 characters.
   ===================================================================== */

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
  b.addEventListener("click", () => { LANG = b.dataset.lang; localStorage.setItem("ad_lang", LANG); applyLang(); buildKeysList(); renderBridges(); applyFreeMode(); renderGauges(); }));

/* ============================ NAV ============================ */
function go(screen) {
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === "screen-" + screen));
  document.querySelectorAll(".tab").forEach(tb => tb.classList.toggle("active", tb.dataset.nav === screen));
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
  if (rb) rb.addEventListener("click", () => { document.getElementById("render-status").textContent = t("render_soon"); });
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

/* ==================== INIT ==================== */
document.getElementById("master-text").textContent = MASTER_PROMPT;
applyLang();
buildKeysList();
buildSignIn();
renderBridges();
applyFreeMode();
renderGauges();
loadProjects();
