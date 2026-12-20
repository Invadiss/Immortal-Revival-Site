import { boolean, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

export type ImmortalCopy = Record<string, string>;

export const immortalUsersTable = pgTable("immortal_users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull(),
  usernameNormalized: text("username_normalized").notNull(),
  passwordHash: text("password_hash").notNull(),
  passwordSalt: text("password_salt").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex("immortal_users_username_normalized_unique").on(table.usernameNormalized),
]);

export const immortalSessionsTable = pgTable("immortal_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => immortalUsersTable.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalAdminPinSessionsTable = pgTable("immortal_admin_pin_sessions", {
  id: serial("id").primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalSettingsTable = pgTable("immortal_settings", {
  id: integer("id").primaryKey().default(1),
  siteName: text("site_name").notNull().default("Immortal Revival"),
  serverIp: text("server_ip").notNull().default(""),
  serverVersion: text("server_version").notNull().default(""),
  discordUrl: text("discord_url").notNull().default("https://discord.gg/EEJYKQUQ6M"),
  logoUrl: text("logo_url").notNull().default(""),
  heroImageUrl: text("hero_image_url").notNull().default(""),
  fr: jsonb("fr").$type<ImmortalCopy>().notNull().default({}),
  en: jsonb("en").$type<ImmortalCopy>().notNull().default({}),
  botName: text("bot_name").notNull().default("Discord"),
  botDashboardUrl: text("bot_dashboard_url").notNull().default(""),
  botServerId: text("bot_server_id").notNull().default(""),
  botNotes: text("bot_notes").notNull().default(""),
});

export const immortalWikiPagesTable = pgTable("immortal_wiki_pages", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  body: text("body").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  position: integer("position").notNull().default(0),
  published: boolean("published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalShopItemsTable = pgTable("immortal_shop_items", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  priceCents: integer("price_cents").notNull().default(0),
  currency: text("currency").notNull().default("EUR"),
  buttonLabel: text("button_label").notNull().default("Acheter"),
  linkUrl: text("link_url").notNull().default(""),
  imageUrl: text("image_url").notNull().default(""),
  position: integer("position").notNull().default(0),
  visible: boolean("visible").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalShopClicksTable = pgTable("immortal_shop_clicks", {
  id: serial("id").primaryKey(),
  shopItemId: integer("shop_item_id").notNull().references(() => immortalShopItemsTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalSuggestionsTable = pgTable("immortal_suggestions", {
  id: serial("id").primaryKey(),
  discordMinecraft: text("discord_minecraft").notNull(),
  ideaTitle: text("idea_title").notNull(),
  ideaDescription: text("idea_description").notNull(),
  utility: text("utility").notNull(),
  status: text("status").$type<"new" | "reviewing" | "accepted" | "declined">().notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const immortalSalesTable = pgTable("immortal_sales", {
  id: serial("id").primaryKey(),
  shopItemId: integer("shop_item_id").references(() => immortalShopItemsTable.id, { onDelete: "set null" }),
  itemTitle: text("item_title").notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("EUR"),
  source: text("source").$type<"manual" | "stripe">().notNull().default("manual"),
  reference: text("reference").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
