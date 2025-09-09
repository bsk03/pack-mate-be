import {
	pgTable,
	serial,
	text,
	timestamp,
	varchar,
	uuid,
	pgEnum,
	integer,
	boolean,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const users = pgTable('users', {
	id: serial('id').primaryKey(),
	email: varchar('email', { length: 255 }).notNull().unique(),
	passwordHash: text('password_hash').notNull(),
	createdAt: timestamp('created_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
});

export const trip = pgTable('trip', {
	id: uuid('id').primaryKey().defaultRandom(),
	userId: integer('user_id')
		.references(() => users.id)
		.notNull(),
	name: varchar('name', { length: 255 }).notNull(),
	destination: varchar('destination', { length: 255 }).notNull(),
	dateStart: timestamp('date_start', { withTimezone: false }).notNull(),
	dateEnd: timestamp('date_end', { withTimezone: false }).notNull(),
	description: text('description').notNull(),
	createdAt: timestamp('created_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
});

const categoriesEnum = pgEnum('categories', [
	'accessories',
	'clothing',
	'electronics',
	'documents',
	'other',
]);

export const item = pgTable('item', {
	id: uuid('id').primaryKey().defaultRandom(),
	key: text('key').notNull().unique(),
	name: varchar('name', { length: 255 }).notNull(),
	category: categoriesEnum('category').notNull(),
	createdAt: timestamp('created_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
});

export const itemTrip = pgTable('item_trip', {
	id: uuid('id').primaryKey().defaultRandom(),
	itemId: uuid('item_id')
		.references(() => item.id)
		.notNull(),
	tripId: uuid('trip_id')
		.references(() => trip.id)
		.notNull(),
	quantity: integer('quantity').default(1).notNull(),
	isPackedForTrip: boolean('is_packed_for_trip').default(false).notNull(),
	isPackedBack: boolean('is_packed_back').default(false).notNull(),
	packedForTripAt: timestamp('packed_for_trip_at', { withTimezone: false }),
	packedBackAt: timestamp('packed_back_at', { withTimezone: false }),
	notes: text('notes'),
	createdAt: timestamp('created_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
});

export const refreshTokens = pgTable('refresh_tokens', {
	id: uuid('id').primaryKey().defaultRandom(),
	userId: integer('user_id')
		.references(() => users.id, { onDelete: 'cascade' })
		.notNull(),
	token: text('token').notNull().unique(),
	expiresAt: timestamp('expires_at', { withTimezone: false }).notNull(),
	createdAt: timestamp('created_at', { withTimezone: false })
		.defaultNow()
		.notNull(),
	isRevoked: boolean('is_revoked').default(false).notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
	trips: many(trip),
	refreshTokens: many(refreshTokens),
}));

export const tripRelations = relations(trip, ({ one, many }) => ({
	user: one(users, {
		fields: [trip.userId],
		references: [users.id],
	}),
	trip_items: many(itemTrip),
}));

export const itemRelations = relations(item, ({ many }) => ({
	trip_items: many(itemTrip),
}));

export const itemTripRelations = relations(itemTrip, ({ one }) => ({
	item: one(item, {
		fields: [itemTrip.itemId],
		references: [item.id],
	}),
	trip: one(trip, {
		fields: [itemTrip.tripId],
		references: [trip.id],
	}),
}));

export const refreshTokensRelations = relations(refreshTokens, ({ one }) => ({
	user: one(users, {
		fields: [refreshTokens.userId],
		references: [users.id],
	}),
}));
