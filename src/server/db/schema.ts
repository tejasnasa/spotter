import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  nickname: text("nickname").notNull(),
  kind: text("kind").notNull(), // 'guest' | 'demo'
  level: text("level").notNull().default("starter"), // 'starter' | 'easy' | 'steady'
  minutes: integer("minutes").notNull().default(5),
  place: text("place").notNull().default("bedroom"), // 'bedroom' | 'living_room' | 'desk'
  timezone: text("timezone").notNull().default("Asia/Kolkata"),
  demoDayOffset: integer("demo_day_offset").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const guestTokens = pgTable("guest_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const crews = pgTable("crews", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const crewMembers = pgTable(
  "crew_members",
  {
    crewId: uuid("crew_id")
      .notNull()
      .references(() => crews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("crew_members_user_unique").on(table.userId)],
);

export const invites = pgTable("invites", {
  code: text("code").primaryKey(),
  crewId: uuid("crew_id")
    .notNull()
    .references(() => crews.id, { onDelete: "cascade" }),
  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sets = pgTable(
  "sets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    crewId: uuid("crew_id")
      .notNull()
      .references(() => crews.id, { onDelete: "cascade" }),
    localDate: text("local_date").notNull(), // YYYY-MM-DD
    kind: text("kind").notNull().default("daily"), // 'daily' | 'comeback'
    origin: text("origin").notNull().default("fallback"), // 'ai' | 'fallback'
    headline: text("headline").notNull(),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("ready"), // 'ready' | 'done'
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("sets_user_date_unique").on(table.userId, table.localDate)],
);

export const setMoves = pgTable(
  "set_moves",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    setId: uuid("set_id")
      .notNull()
      .references(() => sets.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    moveId: text("move_id").notNull(),
    target: integer("target").notNull(),
    unit: text("unit").notNull(), // 'reps' | 'seconds'
    assignedTo: uuid("assigned_to")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    repsDone: integer("reps_done"),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("set_moves_set_pos_unique").on(table.setId, table.position)],
);

export const spotRequests = pgTable(
  "spot_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    setId: uuid("set_id")
      .notNull()
      .references(() => sets.id, { onDelete: "cascade" }),
    requesterId: uuid("requester_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    crewId: uuid("crew_id")
      .notNull()
      .references(() => crews.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("open"), // 'open' | 'claimed' | 'done' | 'closed'
    claimedBy: uuid("claimed_by").references(() => users.id, { onDelete: "set null" }),
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    replyCode: text("reply_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("spot_requests_set_unique").on(table.setId)],
);

export const progressEvents = pgTable(
  "progress_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    crewId: uuid("crew_id")
      .notNull()
      .references(() => crews.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    setMoveId: uuid("set_move_id")
      .notNull()
      .references(() => setMoves.id, { onDelete: "cascade" }),
    steps: integer("steps").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("progress_events_move_unique").on(table.setMoveId),
    check("progress_events_steps_range", sql`${table.steps} >= 0 AND ${table.steps} <= 10`),
  ],
);

export const routes = pgTable(
  "routes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    crewId: uuid("crew_id")
      .notNull()
      .references(() => crews.id, { onDelete: "cascade" }),
    weekStart: text("week_start").notNull(), // YYYY-MM-DD (Monday)
    name: text("name").notNull(),
    tagline: text("tagline").notNull(),
    targetSteps: integer("target_steps").notNull(),
    origin: text("origin").notNull().default("fallback"), // 'ai' | 'fallback'
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("routes_crew_week_unique").on(table.crewId, table.weekStart)],
);

export const aiCalls = pgTable("ai_calls", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  purpose: text("purpose").notNull(), // 'build_set' | 'name_route'
  outcome: text("outcome").notNull(), // 'ok' | 'fallback' | 'blocked'
  durationMs: integer("duration_ms").notNull().default(0),
  tokens: integer("tokens").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
