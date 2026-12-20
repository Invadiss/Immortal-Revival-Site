import { Router, type IRouter, type Request, type RequestHandler, type Response } from "express";
import { and, asc, count, desc, eq, gt, lt, sql } from "drizzle-orm";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db, pool, immortalAdminPinSessionsTable, immortalSalesTable, immortalSessionsTable, immortalSettingsTable, immortalShopClicksTable, immortalShopItemsTable, immortalSuggestionsTable, immortalUsersTable, immortalWikiPagesTable } from "@workspace/db";
import {
  ImmortalAdminListShopItemsResponse,
  ImmortalAdminListWikiResponse,
  ImmortalAdminUnlockBody,
  ImmortalCreateShopItemBody,
  ImmortalCreateShopItemResponse,
  ImmortalCreateUserBody,
  ImmortalCreateUserResponse,
  ImmortalCreateWikiPageBody,
  ImmortalCreateWikiPageResponse,
  ImmortalDeleteShopItemParams,
  ImmortalDeleteSuggestionParams,
  ImmortalDeleteUserParams,
  ImmortalDeleteWikiPageParams,
  ImmortalGetAnalyticsResponse,
  ImmortalGetBotConfigResponse,
  ImmortalGetMeResponse,
  ImmortalGetSiteResponse,
  ImmortalListSalesResponse,
  ImmortalListShopItemsResponse,
  ImmortalListSuggestionsResponse,
  ImmortalListUsersResponse,
  ImmortalListWikiResponse,
  ImmortalLoginBody,
  ImmortalLoginResponse,
  ImmortalRecordSaleBody,
  ImmortalRecordSaleResponse,
  ImmortalRegisterBody,
  ImmortalRegisterResponse,
  ImmortalSubmitSuggestionBody,
  ImmortalSubmitSuggestionResponse,
  ImmortalTrackShopClickParams,
  ImmortalTrackShopClickResponse,
  ImmortalUpdateBotConfigBody,
  ImmortalUpdateBotConfigResponse,
  ImmortalUpdateShopItemBody,
  ImmortalUpdateShopItemParams,
  ImmortalUpdateShopItemResponse,
  ImmortalUpdateSiteBody,
  ImmortalUpdateSiteResponse,
  ImmortalUpdateSuggestionBody,
  ImmortalUpdateSuggestionParams,
  ImmortalUpdateSuggestionResponse,
  ImmortalUpdateUserBody,
  ImmortalUpdateUserParams,
  ImmortalUpdateUserResponse,
  ImmortalUpdateWikiPageBody,
  ImmortalUpdateWikiPageParams,
  ImmortalUpdateWikiPageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();
const SESSION_COOKIE = "immortal_session";
const ADMIN_PIN_COOKIE = "immortal_admin_pin";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const ADMIN_PIN_SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const authAttempts = new Map<string, { count: number; resetAt: number }>();
const adminPinAttempts = new Map<string, { count: number; resetAt: number }>();

let schemaReadyPromise: Promise<void> | null = null;

const ensureImmortalSchema = async (): Promise<void> => {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const client = await pool.connect();
      try {
        await client.query("SELECT pg_advisory_lock(843829102)");
        await client.query(`
          CREATE TABLE IF NOT EXISTS "immortal_users" (
            "id" serial PRIMARY KEY NOT NULL,
            "username" text NOT NULL,
            "username_normalized" text NOT NULL,
            "password_hash" text NOT NULL,
            "password_salt" text NOT NULL,
            "is_admin" boolean DEFAULT false NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );
          CREATE UNIQUE INDEX IF NOT EXISTS "immortal_users_username_normalized_unique"
            ON "immortal_users" ("username_normalized");

          CREATE TABLE IF NOT EXISTS "immortal_sessions" (
            "id" serial PRIMARY KEY NOT NULL,
            "user_id" integer NOT NULL REFERENCES "immortal_users"("id") ON DELETE CASCADE,
            "token_hash" text NOT NULL UNIQUE,
            "expires_at" timestamp with time zone NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_admin_pin_sessions" (
            "id" serial PRIMARY KEY NOT NULL,
            "token_hash" text NOT NULL UNIQUE,
            "expires_at" timestamp with time zone NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_settings" (
            "id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
            "site_name" text DEFAULT 'Immortal Revival' NOT NULL,
            "server_ip" text DEFAULT '' NOT NULL,
            "server_version" text DEFAULT '' NOT NULL,
            "discord_url" text DEFAULT 'https://discord.gg/EEJYKQUQ6M' NOT NULL,
            "logo_url" text DEFAULT '' NOT NULL,
            "hero_image_url" text DEFAULT '' NOT NULL,
            "fr" jsonb DEFAULT '{}'::jsonb NOT NULL,
            "en" jsonb DEFAULT '{}'::jsonb NOT NULL,
            "bot_name" text DEFAULT 'Discord' NOT NULL,
            "bot_dashboard_url" text DEFAULT '' NOT NULL,
            "bot_server_id" text DEFAULT '' NOT NULL,
            "bot_notes" text DEFAULT '' NOT NULL
          );
          ALTER TABLE "immortal_settings" ADD COLUMN IF NOT EXISTS "bot_name" text DEFAULT 'Discord' NOT NULL;
          ALTER TABLE "immortal_settings" ADD COLUMN IF NOT EXISTS "bot_dashboard_url" text DEFAULT '' NOT NULL;
          ALTER TABLE "immortal_settings" ADD COLUMN IF NOT EXISTS "bot_server_id" text DEFAULT '' NOT NULL;
          ALTER TABLE "immortal_settings" ADD COLUMN IF NOT EXISTS "bot_notes" text DEFAULT '' NOT NULL;

          CREATE TABLE IF NOT EXISTS "immortal_wiki_pages" (
            "id" serial PRIMARY KEY NOT NULL,
            "title" text NOT NULL,
            "slug" text NOT NULL UNIQUE,
            "body" text DEFAULT '' NOT NULL,
            "image_url" text DEFAULT '' NOT NULL,
            "position" integer DEFAULT 0 NOT NULL,
            "published" boolean DEFAULT true NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_shop_items" (
            "id" serial PRIMARY KEY NOT NULL,
            "title" text NOT NULL,
            "description" text DEFAULT '' NOT NULL,
            "price_cents" integer DEFAULT 0 NOT NULL,
            "currency" text DEFAULT 'EUR' NOT NULL,
            "button_label" text DEFAULT 'Acheter' NOT NULL,
            "link_url" text DEFAULT '' NOT NULL,
            "image_url" text DEFAULT '' NOT NULL,
            "position" integer DEFAULT 0 NOT NULL,
            "visible" boolean DEFAULT true NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_shop_clicks" (
            "id" serial PRIMARY KEY NOT NULL,
            "shop_item_id" integer NOT NULL REFERENCES "immortal_shop_items"("id") ON DELETE CASCADE,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_suggestions" (
            "id" serial PRIMARY KEY NOT NULL,
            "discord_minecraft" text NOT NULL,
            "idea_title" text NOT NULL,
            "idea_description" text NOT NULL,
            "utility" text NOT NULL,
            "status" text DEFAULT 'new' NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );

          CREATE TABLE IF NOT EXISTS "immortal_sales" (
            "id" serial PRIMARY KEY NOT NULL,
            "shop_item_id" integer REFERENCES "immortal_shop_items"("id") ON DELETE SET NULL,
            "item_title" text NOT NULL,
            "amount_cents" integer NOT NULL,
            "currency" text DEFAULT 'EUR' NOT NULL,
            "source" text DEFAULT 'manual' NOT NULL,
            "reference" text DEFAULT '' NOT NULL,
            "created_at" timestamp with time zone DEFAULT now() NOT NULL
          );
        `);
      } finally {
        await client.query("SELECT pg_advisory_unlock(843829102)").catch(() => {});
        client.release();
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
};

router.use("/immortal", async (_req, _res, next) => {
  await ensureImmortalSchema();
  next();
});

const defaultFr = {
  navInformation: "Informations",
  navStore: "Boutique",
  navWiki: "Wiki",
  navSuggestions: "Suggestion",
  navAdmin: "Administration",
  signIn: "Connexion",
  signUp: "Inscription",
  heroEyebrow: "Serveur Minecraft",
  heroTitle: "La légende renaît.",
  heroText: "Entre dans un monde vivant, rejoins la communauté et écris la suite de l'histoire.",
  joinDiscord: "Rejoindre le Discord",
  serverInfoTitle: "Informations du serveur",
  serverIpLabel: "Adresse du serveur",
  serverVersionLabel: "Version",
  copyIp: "Copier l'adresse",
  copied: "Copié",
  storeTitle: "Boutique",
  storeIntro: "Soutiens le serveur et découvre les offres disponibles.",
  wikiTitle: "Wiki",
  wikiIntro: "Les guides et informations de la communauté.",
  suggestionsTitle: "Proposer une idée",
  suggestionsIntro: "Partage une suggestion pour améliorer le serveur.",
  suggestionUsername: "Pseudo Discord et Minecraft",
  suggestionIdea: "Nom de l'idée",
  suggestionDescription: "Description de l'idée",
  suggestionUtility: "Pourquoi serait-elle utile au serveur ?",
  submitSuggestion: "Envoyer la suggestion",
  suggestionSuccess: "Merci, ta suggestion a bien été envoyée.",
  emptyShop: "La boutique prépare ses prochaines offres.",
  emptyWiki: "Les pages du wiki arrivent bientôt.",
  passwordMinimum: "Le mot de passe doit contenir au moins 4 caractères.",
  firstAdminNotice: "Le premier compte créé reçoit les droits administrateur.",
  save: "Enregistrer",
  create: "Créer",
  edit: "Modifier",
  delete: "Supprimer",
  logout: "Déconnexion",
  salesRecordedNotice: "Les ventes externes ne sont pas détectées automatiquement. Enregistre les ventes confirmées ou connecte Stripe.",
  botExternalNotice: "Ce lien ouvre le tableau de bord officiel du bot. Les réglages du bot ne sont pas modifiés directement ici.",
};

const defaultEn = {
  navInformation: "Information",
  navStore: "Store",
  navWiki: "Wiki",
  navSuggestions: "Suggestion",
  navAdmin: "Admin",
  signIn: "Log in",
  signUp: "Create account",
  heroEyebrow: "Minecraft server",
  heroTitle: "The legend rises again.",
  heroText: "Enter a living world, join the community, and write what comes next.",
  joinDiscord: "Join Discord",
  serverInfoTitle: "Server information",
  serverIpLabel: "Server address",
  serverVersionLabel: "Version",
  copyIp: "Copy address",
  copied: "Copied",
  storeTitle: "Store",
  storeIntro: "Support the server and explore available offers.",
  wikiTitle: "Wiki",
  wikiIntro: "Community guides and information.",
  suggestionsTitle: "Suggest an idea",
  suggestionsIntro: "Share an idea to help improve the server.",
  suggestionUsername: "Discord and Minecraft username",
  suggestionIdea: "Idea name",
  suggestionDescription: "Idea description",
  suggestionUtility: "Why would it help the server?",
  submitSuggestion: "Send suggestion",
  suggestionSuccess: "Thanks, your suggestion has been sent.",
  emptyShop: "The store is preparing its next offers.",
  emptyWiki: "Wiki pages are coming soon.",
  passwordMinimum: "Your password must contain at least 4 characters.",
  firstAdminNotice: "The first account created receives administrator access.",
  save: "Save",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  logout: "Log out",
  salesRecordedNotice: "External sales are not detected automatically. Record confirmed sales or connect Stripe.",
  botExternalNotice: "This link opens the bot's official dashboard. Bot settings are not changed directly here.",
};

const defaultSettings = {
  id: 1,
  siteName: "Immortal Revival",
  serverIp: "",
  serverVersion: "",
  discordUrl: "https://discord.gg/EEJYKQUQ6M",
  logoUrl: "",
  heroImageUrl: "",
  fr: defaultFr,
  en: defaultEn,
};

const getSettings = async () => {
  await db.insert(immortalSettingsTable).values(defaultSettings).onConflictDoNothing();
  const [settings] = await db.select().from(immortalSettingsTable).where(eq(immortalSettingsTable.id, 1)).limit(1);
  return settings;
};

const outputUser = (user: typeof immortalUsersTable.$inferSelect) => ({
  id: user.id,
  username: user.username,
  isAdmin: user.isAdmin,
  createdAt: user.createdAt.toISOString(),
});

const outputWiki = (page: typeof immortalWikiPagesTable.$inferSelect) => ({
  id: page.id,
  title: page.title,
  slug: page.slug,
  body: page.body,
  imageUrl: page.imageUrl,
  position: page.position,
  published: page.published,
  createdAt: page.createdAt.toISOString(),
});

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
const normalizeUsername = (username: string) => username.trim().normalize("NFKC");
const validUsername = (username: string) => /^[\p{L}\p{N}_-]{2,24}$/u.test(username);
const isHttpsRequest = (req: Request) =>
  req.secure || req.headers["x-forwarded-proto"]?.toString().split(",")[0].trim() === "https";
const cookieOptions = (req: Request, maxAge = SESSION_TTL_MS) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" && isHttpsRequest(req),
  sameSite: "lax" as const,
  path: "/",
  maxAge,
});

const isSafeUrl = (value: string, allowRelative = true) => {
  if (!value) return true;
  if (allowRelative && value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

const readCookie = (req: Request, name: string): string | null => {
  const cookies = req.headers.cookie?.split(";") ?? [];
  const prefix = `${name}=`;
  const entry = cookies.map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
};
const readSessionToken = (req: Request) => readCookie(req, SESSION_COOKIE);
const readAdminPinToken = (req: Request) => readCookie(req, ADMIN_PIN_COOKIE);

const getSessionUser = async (req: Request) => {
  const token = readSessionToken(req);
  if (!token) return null;
  const [row] = await db
    .select({ user: immortalUsersTable })
    .from(immortalSessionsTable)
    .innerJoin(immortalUsersTable, eq(immortalSessionsTable.userId, immortalUsersTable.id))
    .where(and(eq(immortalSessionsTable.tokenHash, tokenHash(token)), gt(immortalSessionsTable.expiresAt, new Date())))
    .limit(1);
  return row?.user ?? null;
};

const getAdminPinSession = async (req: Request) => {
  const token = readAdminPinToken(req);
  if (!token) return null;
  const [session] = await db
    .select({ id: immortalAdminPinSessionsTable.id })
    .from(immortalAdminPinSessionsTable)
    .where(and(eq(immortalAdminPinSessionsTable.tokenHash, tokenHash(token)), gt(immortalAdminPinSessionsTable.expiresAt, new Date())))
    .limit(1);
  return session ?? null;
};

const adminPanelUser = () => ({
  id: -1,
  username: "Panel admin",
  isAdmin: true,
  createdAt: new Date(0).toISOString(),
});

const requireAdmin: RequestHandler = async (req, res, next) => {
  if (await getAdminPinSession(req)) {
    next();
    return;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Code administrateur requis." });
    return;
  }
  if (!user.isAdmin) {
    res.status(403).json({ error: "Accès administrateur requis." });
    return;
  }
  next();
};

const authKey = (req: Request, username: string) => `${req.ip ?? req.socket.remoteAddress ?? "unknown"}:${username.toLocaleLowerCase()}`;
const authBlocked = (req: Request, username: string) => {
  const current = authAttempts.get(authKey(req, username));
  if (!current || current.resetAt < Date.now()) {
    authAttempts.delete(authKey(req, username));
    return false;
  }
  return current.count >= 8;
};
const recordAuthFailure = (req: Request, username: string) => {
  const key = authKey(req, username);
  const current = authAttempts.get(key);
  if (!current || current.resetAt < Date.now()) {
    authAttempts.set(key, { count: 1, resetAt: Date.now() + 15 * 60 * 1000 });
  } else {
    current.count += 1;
  }
};
const clearAuthFailures = (req: Request, username: string) => authAttempts.delete(authKey(req, username));
const adminPinKey = (req: Request) => req.ip ?? req.socket.remoteAddress ?? "unknown";
const adminPinBlocked = (req: Request) => {
  const key = adminPinKey(req);
  const current = adminPinAttempts.get(key);
  if (!current || current.resetAt < Date.now()) {
    adminPinAttempts.delete(key);
    return false;
  }
  return current.count >= 5;
};
const recordAdminPinFailure = (req: Request) => {
  const key = adminPinKey(req);
  const current = adminPinAttempts.get(key);
  if (!current || current.resetAt < Date.now()) {
    adminPinAttempts.set(key, { count: 1, resetAt: Date.now() + 15 * 60 * 1000 });
  } else {
    current.count += 1;
  }
};
const makePassword = (password: string) => {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return { salt, hash };
};
const verifyPassword = (password: string, salt: string, hash: string) => {
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
};
const startSession = async (userId: number, req: Request, res: Response) => {
  const token = randomBytes(32).toString("base64url");
  await db.delete(immortalSessionsTable).where(lt(immortalSessionsTable.expiresAt, new Date()));
  await db.insert(immortalSessionsTable).values({
    userId,
    tokenHash: tokenHash(token),
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  res.cookie(SESSION_COOKIE, token, cookieOptions(req));
};

const handleAuth = async (req: Request, res: Response, mode: "register" | "login"): Promise<void> => {
  const schema = mode === "register" ? ImmortalRegisterBody : ImmortalLoginBody;
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const username = normalizeUsername(parsed.data.username);
  if (!validUsername(username)) {
    res.status(400).json({ error: "Le pseudo doit faire 2 à 24 caractères (lettres, chiffres, _ ou -)." });
    return;
  }
  if (authBlocked(req, username)) {
    res.status(429).json({ error: "Trop de tentatives. Réessaie dans 15 minutes." });
    return;
  }

  if (mode === "register") {
    const normalized = username.toLocaleLowerCase();
    const { salt, hash } = makePassword(parsed.data.password);
    const user = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(843829101)`);
      const [existing] = await tx.select({ id: immortalUsersTable.id })
        .from(immortalUsersTable)
        .where(eq(immortalUsersTable.usernameNormalized, normalized))
        .limit(1);
      if (existing) return null;
      const [created] = await tx.insert(immortalUsersTable).values({
        username,
        usernameNormalized: normalized,
        passwordSalt: salt,
        passwordHash: hash,
        isAdmin: false,
      }).returning();
      return created;
    });
    if (!user) {
      res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
      return;
    }
    clearAuthFailures(req, username);
    await startSession(user.id, req, res);
    res.status(201).json(ImmortalRegisterResponse.parse(outputUser(user)));
    return;
  }

  const [user] = await db.select().from(immortalUsersTable).where(eq(immortalUsersTable.usernameNormalized, username.toLocaleLowerCase())).limit(1);
  if (!user || !verifyPassword(parsed.data.password, user.passwordSalt, user.passwordHash)) {
    recordAuthFailure(req, username);
    res.status(401).json({ error: "Pseudo ou mot de passe incorrect." });
    return;
  }
  clearAuthFailures(req, username);
  await startSession(user.id, req, res);
  res.json(ImmortalLoginResponse.parse(outputUser(user)));
};

router.post("/immortal/auth/register", async (req, res): Promise<void> => handleAuth(req, res, "register"));
router.post("/immortal/auth/login", async (req, res): Promise<void> => handleAuth(req, res, "login"));
router.post("/immortal/admin/unlock", async (req, res): Promise<void> => {
  const parsed = ImmortalAdminUnlockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const expectedCode = (process.env.IMMORTAL_ADMIN_PIN ?? process.env.OVER_ADMIN_PIN_CODE)?.trim();
  if (!expectedCode) {
    res.status(503).json({ error: "Le code administrateur n’est pas configuré." });
    return;
  }
  if (adminPinBlocked(req)) {
    res.status(429).json({ error: "Trop de tentatives. Réessaie dans 15 minutes." });
    return;
  }
  const supplied = Buffer.from(parsed.data.code.trim(), "utf8");
  const expected = Buffer.from(expectedCode, "utf8");
  const isValid = supplied.length === expected.length && supplied.length > 0 && timingSafeEqual(supplied, expected);
  if (!isValid) {
    recordAdminPinFailure(req);
    res.status(401).json({ error: "Code administrateur incorrect." });
    return;
  }

  adminPinAttempts.delete(adminPinKey(req));
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + ADMIN_PIN_SESSION_TTL_MS);
  await db.delete(immortalAdminPinSessionsTable).where(lt(immortalAdminPinSessionsTable.expiresAt, new Date()));
  await db.insert(immortalAdminPinSessionsTable).values({ tokenHash: tokenHash(token), expiresAt });
  res.cookie(ADMIN_PIN_COOKIE, token, cookieOptions(req, ADMIN_PIN_SESSION_TTL_MS));
  res.json(ImmortalGetMeResponse.parse(adminPanelUser()));
});
router.post("/immortal/auth/logout", async (req, res): Promise<void> => {
  const token = readSessionToken(req);
  if (token) await db.delete(immortalSessionsTable).where(eq(immortalSessionsTable.tokenHash, tokenHash(token)));
  const adminPinToken = readAdminPinToken(req);
  if (adminPinToken) await db.delete(immortalAdminPinSessionsTable).where(eq(immortalAdminPinSessionsTable.tokenHash, tokenHash(adminPinToken)));
  const { maxAge: _maxAge, ...clearOptions } = cookieOptions(req);
  res.clearCookie(SESSION_COOKIE, clearOptions);
  res.clearCookie(ADMIN_PIN_COOKIE, clearOptions);
  res.sendStatus(204);
});
router.get("/immortal/auth/me", async (req, res): Promise<void> => {
  if (await getAdminPinSession(req)) {
    res.json(ImmortalGetMeResponse.parse(adminPanelUser()));
    return;
  }
  const user = await getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: "Connexion requise." });
    return;
  }
  res.json(ImmortalGetMeResponse.parse(outputUser(user)));
});

router.get("/immortal/site", async (_req, res): Promise<void> => {
  const settings = await getSettings();
  res.json(ImmortalGetSiteResponse.parse({
    siteName: settings.siteName,
    serverIp: settings.serverIp,
    serverVersion: settings.serverVersion,
    discordUrl: settings.discordUrl,
    logoUrl: settings.logoUrl,
    heroImageUrl: settings.heroImageUrl,
    fr: settings.fr,
    en: settings.en,
  }));
});
router.patch("/immortal/site", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalUpdateSiteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  if (!isSafeUrl(data.discordUrl, false) || !isSafeUrl(data.logoUrl) || !isSafeUrl(data.heroImageUrl)) {
    res.status(400).json({ error: "Les liens doivent être des URL http(s) ou des chemins d’image locaux." });
    return;
  }
  const [settings] = await db.insert(immortalSettingsTable).values({
    id: 1,
    siteName: data.siteName.trim(),
    serverIp: data.serverIp.trim(),
    serverVersion: data.serverVersion.trim(),
    discordUrl: data.discordUrl.trim(),
    logoUrl: data.logoUrl.trim(),
    heroImageUrl: data.heroImageUrl.trim(),
    fr: data.fr,
    en: data.en,
  }).onConflictDoUpdate({
    target: immortalSettingsTable.id,
    set: {
      siteName: data.siteName.trim(),
      serverIp: data.serverIp.trim(),
      serverVersion: data.serverVersion.trim(),
      discordUrl: data.discordUrl.trim(),
      logoUrl: data.logoUrl.trim(),
      heroImageUrl: data.heroImageUrl.trim(),
      fr: data.fr,
      en: data.en,
    },
  }).returning();
  res.json(ImmortalUpdateSiteResponse.parse({
    siteName: settings.siteName,
    serverIp: settings.serverIp,
    serverVersion: settings.serverVersion,
    discordUrl: settings.discordUrl,
    logoUrl: settings.logoUrl,
    heroImageUrl: settings.heroImageUrl,
    fr: settings.fr,
    en: settings.en,
  }));
});

const withClicks = async (items: typeof immortalShopItemsTable.$inferSelect[]) => {
  const rows = await db.select({ shopItemId: immortalShopClicksTable.shopItemId, clicks: count() })
    .from(immortalShopClicksTable).groupBy(immortalShopClicksTable.shopItemId);
  const clickCounts = new Map(rows.map((row) => [row.shopItemId, row.clicks]));
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    priceCents: item.priceCents,
    currency: item.currency,
    buttonLabel: item.buttonLabel,
    linkUrl: item.linkUrl,
    imageUrl: item.imageUrl,
    position: item.position,
    visible: item.visible,
    clicks: clickCounts.get(item.id) ?? 0,
    createdAt: item.createdAt.toISOString(),
  }));
};

router.get("/immortal/shop/items", async (_req, res): Promise<void> => {
  const items = await db.select().from(immortalShopItemsTable)
    .where(eq(immortalShopItemsTable.visible, true))
    .orderBy(asc(immortalShopItemsTable.position), asc(immortalShopItemsTable.id));
  res.json(ImmortalListShopItemsResponse.parse(await withClicks(items)));
});
router.get("/immortal/admin/shop/items", requireAdmin, async (_req, res): Promise<void> => {
  const items = await db.select().from(immortalShopItemsTable)
    .orderBy(asc(immortalShopItemsTable.position), asc(immortalShopItemsTable.id));
  res.json(ImmortalAdminListShopItemsResponse.parse(await withClicks(items)));
});
router.post("/immortal/shop/items/:id/click", async (req, res): Promise<void> => {
  const params = ImmortalTrackShopClickParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [item] = await db.select({ id: immortalShopItemsTable.id }).from(immortalShopItemsTable)
    .where(and(eq(immortalShopItemsTable.id, params.data.id), eq(immortalShopItemsTable.visible, true))).limit(1);
  if (!item) {
    res.status(404).json({ error: "Article introuvable." });
    return;
  }
  await db.insert(immortalShopClicksTable).values({ shopItemId: item.id });
  res.status(204).json(ImmortalTrackShopClickResponse.parse(undefined));
});
router.post("/immortal/admin/shop/items", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalCreateShopItemBody.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.success ? parsed.data.linkUrl : "", false)) {
    res.status(400).json({ error: parsed.success ? "Le lien doit être une URL http(s)." : parsed.error.message });
    return;
  }
  const [item] = await db.insert(immortalShopItemsTable).values({
    ...parsed.data,
    currency: parsed.data.currency.toUpperCase(),
  }).returning();
  res.status(201).json(ImmortalCreateShopItemResponse.parse({ ...item, clicks: 0, createdAt: item.createdAt.toISOString() }));
});
router.patch("/immortal/admin/shop/items/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalUpdateShopItemParams.safeParse(req.params);
  const parsed = ImmortalUpdateShopItemBody.safeParse(req.body);
  if (!params.success || !parsed.success || (parsed.data.linkUrl !== undefined && !isSafeUrl(parsed.data.linkUrl, false))) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [item] = await db.update(immortalShopItemsTable).set({
    ...parsed.data,
    ...(parsed.data.currency ? { currency: parsed.data.currency.toUpperCase() } : {}),
  }).where(eq(immortalShopItemsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Article introuvable." });
    return;
  }
  const [output] = await withClicks([item]);
  res.json(ImmortalUpdateShopItemResponse.parse({ ...output }));
});
router.delete("/immortal/admin/shop/items/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalDeleteShopItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [item] = await db.delete(immortalShopItemsTable).where(eq(immortalShopItemsTable.id, params.data.id)).returning();
  if (!item) {
    res.status(404).json({ error: "Article introuvable." });
    return;
  }
  res.sendStatus(204);
});

router.get("/immortal/wiki", async (_req, res): Promise<void> => {
  const pages = await db.select().from(immortalWikiPagesTable)
    .where(eq(immortalWikiPagesTable.published, true))
    .orderBy(asc(immortalWikiPagesTable.position), asc(immortalWikiPagesTable.id));
  res.json(ImmortalListWikiResponse.parse(pages.map(outputWiki)));
});
router.get("/immortal/admin/wiki", requireAdmin, async (_req, res): Promise<void> => {
  const pages = await db.select().from(immortalWikiPagesTable)
    .orderBy(asc(immortalWikiPagesTable.position), asc(immortalWikiPagesTable.id));
  res.json(ImmortalAdminListWikiResponse.parse(pages.map(outputWiki)));
});
router.post("/immortal/admin/wiki", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalCreateWikiPageBody.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.success ? parsed.data.imageUrl : "")) {
    res.status(400).json({ error: parsed.success ? "L’image doit être une URL http(s) ou un chemin local." : parsed.error.message });
    return;
  }
  const [page] = await db.insert(immortalWikiPagesTable).values(parsed.data).returning();
  res.status(201).json(ImmortalCreateWikiPageResponse.parse(outputWiki(page)));
});
router.patch("/immortal/admin/wiki/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalUpdateWikiPageParams.safeParse(req.params);
  const parsed = ImmortalUpdateWikiPageBody.safeParse(req.body);
  if (!params.success || !parsed.success || (parsed.data.imageUrl !== undefined && !isSafeUrl(parsed.data.imageUrl))) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [page] = await db.update(immortalWikiPagesTable).set(parsed.data)
    .where(eq(immortalWikiPagesTable.id, params.data.id)).returning();
  if (!page) {
    res.status(404).json({ error: "Page introuvable." });
    return;
  }
  res.json(ImmortalUpdateWikiPageResponse.parse(outputWiki(page)));
});
router.delete("/immortal/admin/wiki/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalDeleteWikiPageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [page] = await db.delete(immortalWikiPagesTable).where(eq(immortalWikiPagesTable.id, params.data.id)).returning();
  if (!page) {
    res.status(404).json({ error: "Page introuvable." });
    return;
  }
  res.sendStatus(204);
});

router.post("/immortal/suggestions", async (req, res): Promise<void> => {
  const parsed = ImmortalSubmitSuggestionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [suggestion] = await db.insert(immortalSuggestionsTable).values(parsed.data).returning();
  res.status(201).json(ImmortalSubmitSuggestionResponse.parse({
    ...suggestion,
    createdAt: suggestion.createdAt.toISOString(),
  }));
});
router.get("/immortal/admin/suggestions", requireAdmin, async (_req, res): Promise<void> => {
  const suggestions = await db.select().from(immortalSuggestionsTable).orderBy(desc(immortalSuggestionsTable.createdAt));
  res.json(ImmortalListSuggestionsResponse.parse(suggestions.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
  }))));
});
router.patch("/immortal/admin/suggestions/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalUpdateSuggestionParams.safeParse(req.params);
  const parsed = ImmortalUpdateSuggestionBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [suggestion] = await db.update(immortalSuggestionsTable).set(parsed.data)
    .where(eq(immortalSuggestionsTable.id, params.data.id)).returning();
  if (!suggestion) {
    res.status(404).json({ error: "Suggestion introuvable." });
    return;
  }
  res.json(ImmortalUpdateSuggestionResponse.parse({
    ...suggestion,
    createdAt: suggestion.createdAt.toISOString(),
  }));
});
router.delete("/immortal/admin/suggestions/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalDeleteSuggestionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [suggestion] = await db.delete(immortalSuggestionsTable).where(eq(immortalSuggestionsTable.id, params.data.id)).returning();
  if (!suggestion) {
    res.status(404).json({ error: "Suggestion introuvable." });
    return;
  }
  res.sendStatus(204);
});

router.get("/immortal/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(immortalUsersTable).orderBy(asc(immortalUsersTable.id));
  res.json(ImmortalListUsersResponse.parse(users.map(outputUser)));
});
router.post("/immortal/admin/users", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalCreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const username = normalizeUsername(parsed.data.username);
  if (!validUsername(username)) {
    res.status(400).json({ error: "Pseudo invalide." });
    return;
  }
  const normalized = username.toLocaleLowerCase();
  const [duplicate] = await db.select({ id: immortalUsersTable.id }).from(immortalUsersTable)
    .where(eq(immortalUsersTable.usernameNormalized, normalized)).limit(1);
  if (duplicate) {
    res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
    return;
  }
  const { salt, hash } = makePassword(parsed.data.password);
  try {
    const [user] = await db.insert(immortalUsersTable).values({
      username,
      usernameNormalized: normalized,
      passwordSalt: salt,
      passwordHash: hash,
      isAdmin: parsed.data.isAdmin ?? false,
    }).returning();
    res.status(201).json(ImmortalCreateUserResponse.parse(outputUser(user)));
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
      return;
    }
    throw error;
  }
});
router.patch("/immortal/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalUpdateUserParams.safeParse(req.params);
  const parsed = ImmortalUpdateUserBody.safeParse(req.body);
  if (!params.success || !parsed.success) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [existing] = await db.select().from(immortalUsersTable).where(eq(immortalUsersTable.id, params.data.id)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Compte introuvable." });
    return;
  }
  if (parsed.data.isAdmin === false && existing.isAdmin) {
    const [admins] = await db.select({ count: count() }).from(immortalUsersTable).where(eq(immortalUsersTable.isAdmin, true));
    if (admins.count <= 1) {
      res.status(400).json({ error: "Le dernier administrateur ne peut pas être rétrogradé." });
      return;
    }
  }
  const update: Partial<typeof immortalUsersTable.$inferInsert> = {};
  if (parsed.data.username !== undefined) {
    const username = normalizeUsername(parsed.data.username);
    if (!validUsername(username)) {
      res.status(400).json({ error: "Pseudo invalide." });
      return;
    }
    update.username = username;
    update.usernameNormalized = username.toLocaleLowerCase();
  }
  if (parsed.data.password !== undefined) {
    const { salt, hash } = makePassword(parsed.data.password);
    update.passwordSalt = salt;
    update.passwordHash = hash;
  }
  if (parsed.data.isAdmin !== undefined) update.isAdmin = parsed.data.isAdmin;
  try {
    const [user] = await db.update(immortalUsersTable).set(update)
      .where(eq(immortalUsersTable.id, params.data.id)).returning();
    res.json(ImmortalUpdateUserResponse.parse(outputUser(user)));
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      res.status(409).json({ error: "Ce pseudo est déjà utilisé." });
      return;
    }
    throw error;
  }
});
router.delete("/immortal/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = ImmortalDeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [user] = await db.select().from(immortalUsersTable).where(eq(immortalUsersTable.id, params.data.id)).limit(1);
  if (!user) {
    res.status(404).json({ error: "Compte introuvable." });
    return;
  }
  if (user.isAdmin) {
    const [admins] = await db.select({ count: count() }).from(immortalUsersTable).where(eq(immortalUsersTable.isAdmin, true));
    if (admins.count <= 1) {
      res.status(400).json({ error: "Le dernier administrateur ne peut pas être supprimé." });
      return;
    }
  }
  await db.delete(immortalUsersTable).where(eq(immortalUsersTable.id, params.data.id));
  res.sendStatus(204);
});

router.get("/immortal/admin/sales", requireAdmin, async (_req, res): Promise<void> => {
  const sales = await db.select().from(immortalSalesTable).orderBy(desc(immortalSalesTable.createdAt)).limit(500);
  res.json(ImmortalListSalesResponse.parse(sales.map((sale) => ({
    ...sale,
    createdAt: sale.createdAt.toISOString(),
  }))));
});
router.post("/immortal/admin/sales", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalRecordSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [item] = await db.select().from(immortalShopItemsTable)
    .where(eq(immortalShopItemsTable.id, parsed.data.shopItemId)).limit(1);
  if (!item) {
    res.status(404).json({ error: "Article introuvable." });
    return;
  }
  const [sale] = await db.insert(immortalSalesTable).values({
    shopItemId: item.id,
    itemTitle: item.title,
    amountCents: parsed.data.amountCents,
    currency: parsed.data.currency.toUpperCase(),
    source: "manual",
    reference: parsed.data.reference,
  }).returning();
  res.status(201).json(ImmortalRecordSaleResponse.parse({
    ...sale,
    createdAt: sale.createdAt.toISOString(),
  }));
});
router.get("/immortal/admin/analytics", requireAdmin, async (_req, res): Promise<void> => {
  const [items, clicks, sales] = await Promise.all([
    db.select().from(immortalShopItemsTable).orderBy(asc(immortalShopItemsTable.position), asc(immortalShopItemsTable.id)),
    db.select({ itemId: immortalShopClicksTable.shopItemId, total: count() })
      .from(immortalShopClicksTable).groupBy(immortalShopClicksTable.shopItemId),
    db.select().from(immortalSalesTable),
  ]);
  const clicksByItem = new Map(clicks.map((row) => [row.itemId, row.total]));
  const byItem = items.map((item) => {
    const itemSales = sales.filter((sale) => sale.shopItemId === item.id);
    return {
      label: item.title,
      clicks: clicksByItem.get(item.id) ?? 0,
      sales: itemSales.length,
      revenueCents: itemSales.reduce((sum, sale) => sum + sale.amountCents, 0),
    };
  });
  const result = {
    totalClicks: byItem.reduce((sum, item) => sum + item.clicks, 0),
    totalSales: byItem.reduce((sum, item) => sum + item.sales, 0),
    totalRevenueCents: byItem.reduce((sum, item) => sum + item.revenueCents, 0),
    byItem,
  };
  res.json(ImmortalGetAnalyticsResponse.parse(result));
});

router.get("/immortal/admin/bot", requireAdmin, async (_req, res): Promise<void> => {
  const settings = await getSettings();
  res.json(ImmortalGetBotConfigResponse.parse({
    botName: settings.botName,
    dashboardUrl: settings.botDashboardUrl,
    serverId: settings.botServerId,
    notes: settings.botNotes,
  }));
});
router.patch("/immortal/admin/bot", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ImmortalUpdateBotConfigBody.safeParse(req.body);
  if (!parsed.success || !isSafeUrl(parsed.success ? parsed.data.dashboardUrl : "", false)) {
    res.status(400).json({ error: parsed.success ? "Le tableau de bord doit utiliser une URL http(s)." : parsed.error.message });
    return;
  }
  await getSettings();
  const [settings] = await db.update(immortalSettingsTable).set({
    botName: parsed.data.botName,
    botDashboardUrl: parsed.data.dashboardUrl,
    botServerId: parsed.data.serverId,
    botNotes: parsed.data.notes,
  }).where(eq(immortalSettingsTable.id, 1)).returning();
  res.json(ImmortalUpdateBotConfigResponse.parse({
    botName: settings.botName,
    dashboardUrl: settings.botDashboardUrl,
    serverId: settings.botServerId,
    notes: settings.botNotes,
  }));
});

export default router;
