import { createInsertSchema } from "drizzle-zod";
import { boolean, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const overUsersTable = pgTable("over_users", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  displayName: text("display_name").notNull(),
  isAdmin: boolean("is_admin").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const overShopsTable = pgTable("over_shops", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: text("price").notNull(),
  icon: text("icon").notNull(),
  accent: text("accent").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const overAdvsTable = pgTable("over_advs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull(),
  icon: text("icon").notNull(),
  accent: text("accent").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOverUserSchema = createInsertSchema(overUsersTable).omit({
  id: true,
  createdAt: true,
});
export const insertOverShopSchema = createInsertSchema(overShopsTable).omit({
  id: true,
  createdAt: true,
});
export const insertOverAdvSchema = createInsertSchema(overAdvsTable).omit({
  id: true,
  createdAt: true,
});

export type OverUser = typeof overUsersTable.$inferSelect;
export type OverShop = typeof overShopsTable.$inferSelect;
export type OverAdv = typeof overAdvsTable.$inferSelect;
export type InsertOverUser = z.infer<typeof insertOverUserSchema>;
export type InsertOverShop = z.infer<typeof insertOverShopSchema>;
export type InsertOverAdv = z.infer<typeof insertOverAdvSchema>;