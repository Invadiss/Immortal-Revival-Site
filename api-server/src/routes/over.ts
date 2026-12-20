import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { and, asc, eq } from "drizzle-orm";
import { db, overAdvsTable, overShopsTable, overUsersTable } from "@workspace/db";
import {
  CalculateAlloyBody,
  CalculateAlloyResponse,
  CreateAdvBody,
  CreateAdvResponse,
  CreateMeBody,
  CreateMeResponse,
  CreateShopBody,
  CreateShopResponse,
  CreateUserBody,
  CreateUserResponse,
  DeleteAdvParams,
  DeleteShopParams,
  DeleteUserParams,
  ListAdvsResponse,
  ListAlloysResponse,
  ListRanksResponse,
  ListShopsResponse,
  ListUsersResponse,
  GetMeResponse,
  UpdateAdvBody,
  UpdateAdvParams,
  UpdateAdvResponse,
  UpdateShopBody,
  UpdateShopParams,
  UpdateShopResponse,
  UpdateUserBody,
  UpdateUserParams,
  UpdateUserResponse,
} from "@workspace/api-zod";
import { randomUUID } from "node:crypto";

const router: IRouter = Router();

const ranks = [
  { id: "gouverneur", name: "Gouverneur", tier: "01", description: "Le sommet. Une vision globale, une base qui ne s'arrête jamais.", image: "logo", color: "#ff7a18" },
  { id: "noble", name: "Noble", tier: "02", description: "Un rang violet pour les joueurs qui font avancer toute la team.", image: "ChatGPT_Image_5_sept._2026,_22_57_40_1789164846544.png", color: "#a855f7" },
  { id: "bourgeois", name: "Bourgeois", tier: "03", description: "Les ressources s'accumulent, les projets prennent de la hauteur.", image: "ChatGPT_Image_5_sept._2026,_21_24_50_1789164860909.png", color: "#8b5cf6" },
  { id: "marchand", name: "Marchand", tier: "04", description: "Le commerce et l'exploration au service de la progression.", image: "ChatGPT_Image_2_sept._2026,_20_16_55_1789164872410.png", color: "#2563eb" },
  { id: "citoyen", name: "Citoyen", tier: "05", description: "Le cœur de la communauté et des premières grandes réussites.", image: "ChatGPT_Image_2_sept._2026,_18_20_16_1789164886038.png", color: "#1d4ed8" },
  { id: "villageois", name: "Villageois", tier: "06", description: "Chaque aventure commence par un premier pas sur Moonaris.", image: "ChatGPT_Image_12_sept._2026,_00_16_49_1789165015190.png", color: "#38bdf8" },
];

const alloys = [
  { id: "moonarium", name: "Moonarium", description: "Un alliage lunaire, froid en apparence et brillant dans la nuit.", icon: "moon", color: "#a78bfa", recipe: [{ name: "Fer lunaire", amount: 4 }, { name: "Poussière d'étoile", amount: 2 }] },
  { id: "obsi-forgee", name: "Obsi Forgée", description: "Une matière dense pour les machines et les fondations.", icon: "obsidian", color: "#c084fc", recipe: [{ name: "Obsidienne", amount: 8 }, { name: "Fer", amount: 2 }] },
  { id: "titane", name: "Titane", description: "Solide, clair et réservé aux projets qui durent.", icon: "diamond", color: "#22d3ee", recipe: [{ name: "Minerai de titane", amount: 6 }, { name: "Diamant", amount: 1 }] },
  { id: "ombralite", name: "Ombralite", description: "Un alliage sombre chargé d'énergie de l'ombre.", icon: "shadow", color: "#7c3aed", recipe: [{ name: "Éclat d'ombre", amount: 5 }, { name: "Obsidienne", amount: 3 }] },
  { id: "acier-trempe", name: "Acier Trempé", description: "La base fiable de l'industrie Over.", icon: "steel", color: "#60a5fa", recipe: [{ name: "Acier", amount: 8 }, { name: "Charbon", amount: 2 }] },
  { id: "bronze-brut", name: "Bronze Brut", description: "Un premier alliage qui ouvre la porte aux grandes machines.", icon: "bronze", color: "#fb923c", recipe: [{ name: "Cuivre", amount: 5 }, { name: "Étain", amount: 3 }] },
];

const defaultAdvs = [
  { name: "Tous les adv", description: "Un objectif collectif : compléter chaque aventure de Moonaris.", status: "En cours", icon: "compass", accent: "#ff6b35" },
  { name: "Souls", description: "Réunir toutes les souls et documenter chaque étape.", status: "En cours", icon: "soul", accent: "#a855f7" },
  { name: "Machines & fermes", description: "Construire une base où chaque ressource est automatisée.", status: "Priorité", icon: "machine", accent: "#22d3ee" },
];

const outputUser = (user: typeof overUsersTable.$inferSelect) => ({
  id: user.id,
  clerkUserId: user.clerkUserId,
  email: user.email,
  displayName: user.displayName,
  isAdmin: user.isAdmin,
  createdAt: user.createdAt.toISOString(),
});

const getUserId = (req: Request) => getAuth(req).userId;

const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
  if (!getUserId(req)) {
    res.status(401).json({ error: "Connexion requise." });
    return;
  }
  next();
};

const ADMIN_PIN_HEADER = "x-admin-pin";
const ADMIN_PIN_CODE = process.env.OVER_ADMIN_PIN_CODE ?? "1109";

const requireAdmin = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const pin = req.header(ADMIN_PIN_HEADER);
  if (pin && pin === ADMIN_PIN_CODE) {
    next();
    return;
  }
  const clerkUserId = getUserId(req);
  if (!clerkUserId) {
    res.status(401).json({ error: "Connexion requise." });
    return;
  }
  const [user] = await db.select().from(overUsersTable).where(eq(overUsersTable.clerkUserId, clerkUserId)).limit(1);
  if (!user?.isAdmin) {
    res.status(403).json({ error: "Accès administrateur requis." });
    return;
  }
  next();
};

router.get("/shops", async (_req, res): Promise<void> => {
  const shops = await db.select().from(overShopsTable).orderBy(asc(overShopsTable.id));
  res.json(ListShopsResponse.parse(shops));
});

router.post("/shops", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateShopBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [shop] = await db.insert(overShopsTable).values(parsed.data).returning();
  res.status(201).json(CreateShopResponse.parse(shop));
});

router.patch("/shops/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateShopParams.safeParse(req.params);
  const body = UpdateShopBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [shop] = await db.update(overShopsTable).set(body.data).where(eq(overShopsTable.id, params.data.id)).returning();
  if (!shop) {
    res.status(404).json({ error: "Shop introuvable." });
    return;
  }
  res.json(UpdateShopResponse.parse(shop));
});

router.delete("/shops/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteShopParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [shop] = await db.delete(overShopsTable).where(eq(overShopsTable.id, params.data.id)).returning();
  if (!shop) {
    res.status(404).json({ error: "Shop introuvable." });
    return;
  }
  res.sendStatus(204);
});

router.get("/advs", async (_req, res): Promise<void> => {
  const advs = await db.select().from(overAdvsTable).orderBy(asc(overAdvsTable.id));
  res.json(ListAdvsResponse.parse(advs));
});

router.post("/advs", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateAdvBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [adv] = await db.insert(overAdvsTable).values(parsed.data).returning();
  res.status(201).json(CreateAdvResponse.parse(adv));
});

router.patch("/advs/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateAdvParams.safeParse(req.params);
  const body = UpdateAdvBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [adv] = await db.update(overAdvsTable).set(body.data).where(eq(overAdvsTable.id, params.data.id)).returning();
  if (!adv) {
    res.status(404).json({ error: "Adv introuvable." });
    return;
  }
  res.json(UpdateAdvResponse.parse(adv));
});

router.delete("/advs/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteAdvParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [adv] = await db.delete(overAdvsTable).where(eq(overAdvsTable.id, params.data.id)).returning();
  if (!adv) {
    res.status(404).json({ error: "Adv introuvable." });
    return;
  }
  res.sendStatus(204);
});

router.get("/ranks", (_req, res): void => {
  res.json(ListRanksResponse.parse(ranks));
});

router.get("/alloys", (_req, res): void => {
  res.json(ListAlloysResponse.parse(alloys));
});

router.post("/alloys/calculate", (req, res): void => {
  const parsed = CalculateAlloyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const alloy = alloys.find((item) => item.id === parsed.data.alloyId);
  if (!alloy) {
    res.status(404).json({ error: "Alliage introuvable." });
    return;
  }
  res.json(CalculateAlloyResponse.parse({
    alloyId: alloy.id,
    alloyName: alloy.name,
    quantity: parsed.data.quantity,
    items: alloy.recipe.map((item) => ({ ...item, amount: item.amount * parsed.data.quantity })),
  }));
});

router.get("/me", requireAuth, async (req, res): Promise<void> => {
  const clerkUserId = getUserId(req)!;
  const [user] = await db.select().from(overUsersTable).where(eq(overUsersTable.clerkUserId, clerkUserId)).limit(1);
  if (!user) {
    res.status(404).json({ error: "Profil non créé." });
    return;
  }
  res.json(GetMeResponse.parse(outputUser(user)));
});

router.post("/me", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateMeBody.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const clerkUserId = getUserId(req)!;
  const [existing] = await db.select().from(overUsersTable).where(eq(overUsersTable.clerkUserId, clerkUserId)).limit(1);
  const claims = getAuth(req).sessionClaims as Record<string, unknown> | undefined;
  const email = typeof claims?.email === "string" ? claims.email : `${clerkUserId.slice(0, 12)}@moonaris.local`;
  const displayName = parsed.data.displayName?.trim() || (typeof claims?.name === "string" ? claims.name : "Membre de L'Over");
  const isAdmin = existing?.isAdmin || parsed.data.inviteCode === ADMIN_PIN_CODE;
  const [user] = existing
    ? await db.update(overUsersTable).set({ displayName, email, isAdmin }).where(eq(overUsersTable.id, existing.id)).returning()
    : await db.insert(overUsersTable).values({ clerkUserId, email, displayName, isAdmin }).returning();
  res.json(CreateMeResponse.parse(outputUser(user)));
});

router.get("/admin/users", requireAdmin, async (_req, res): Promise<void> => {
  const users = await db.select().from(overUsersTable).orderBy(asc(overUsersTable.id));
  res.json(ListUsersResponse.parse(users.map(outputUser)));
});

router.post("/admin/users", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [user] = await db.insert(overUsersTable).values({
    clerkUserId: `manual-${randomUUID()}`,
    email: parsed.data.email,
    displayName: parsed.data.displayName,
    isAdmin: parsed.data.isAdmin ?? false,
  }).returning();
  res.status(201).json(CreateUserResponse.parse(outputUser(user)));
});

router.patch("/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateUserParams.safeParse(req.params);
  const body = UpdateUserBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: "Données invalides." });
    return;
  }
  const [user] = await db.update(overUsersTable).set(body.data).where(eq(overUsersTable.id, params.data.id)).returning();
  if (!user) {
    res.status(404).json({ error: "Compte introuvable." });
    return;
  }
  res.json(UpdateUserResponse.parse(outputUser(user)));
});

router.delete("/admin/users/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteUserParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Identifiant invalide." });
    return;
  }
  const [user] = await db.delete(overUsersTable).where(eq(overUsersTable.id, params.data.id)).returning();
  if (!user) {
    res.status(404).json({ error: "Compte introuvable." });
    return;
  }
  res.sendStatus(204);
});

export default router;