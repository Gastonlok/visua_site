import {sql} from 'drizzle-orm';
import { boolean, check, pgTable, pgEnum, date as pgDate, text, integer, timestamp, jsonb, index, uniqueIndex, real, customType, primaryKey } from 'drizzle-orm/pg-core';
import type { Experience } from '../lib/models';
export const userRole = pgEnum('user_role', ['admin', 'support', 'content_manager', 'editor', 'viewer']);
export const userStatus = pgEnum('user_status', ['active', 'disabled']);
export const ficheStatus = pgEnum('fiche_status', ['draft', 'review', 'verified', 'published', 'archived']);
export const ficheType = pgEnum('fiche_type', ['metier', 'destination', 'demo', 'projet']);
export const requestStatus = pgEnum('request_status', ['new', 'contacted', 'quoted', 'closed']);
const date = (name: string) => timestamp(name, { withTimezone: true, mode: 'string' }).notNull().defaultNow();
const bytea = customType<{ data: Buffer }>({ dataType: () => 'bytea' });
export const users = pgTable('users', {
 id: text('id').primaryKey(), email: text('email').notNull(), name: text('name').notNull(),
 role: userRole('role').notNull().default('viewer'), status: userStatus('status').notNull().default('active'),
 passwordHash: text('password_hash').notNull(), createdAt: date('created_at'), updatedAt: date('updated_at'),
}, t => [uniqueIndex('users_email_unique').on(t.email)]);
export const sessions = pgTable('sessions', {
 tokenHash: text('token_hash').primaryKey(), userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
 expiresAt: date('expires_at'), createdAt: date('created_at'),
}, t => [index('sessions_user').on(t.userId), index('sessions_expiry').on(t.expiresAt)]);
export const fiches = pgTable('fiches', {
 id: text('id').primaryKey(), slug: text('slug').notNull().unique(), type: ficheType('type').notNull(),
 title: text('title').notNull(), summary: text('summary').notNull(), body: text('body').notNull(),
 status: ficheStatus('status').notNull().default('draft'), authorId: text('author_id').references(() => users.id, { onDelete: 'set null' }),
 seoTitle: text('seo_title').notNull().default(''), seoDescription: text('seo_description').notNull().default(''),
 metadata: jsonb('metadata').$type<Partial<Experience>>().notNull().default({}), version: integer('version').notNull().default(1),
 createdAt: date('created_at'), updatedAt: date('updated_at'),
}, t => [index('fiches_status_type').on(t.status, t.type)]);
export const media = pgTable('media', {
 id: text('id').primaryKey(), ficheId: text('fiche_id').notNull().references(() => fiches.id, { onDelete: 'cascade' }),
 url: text('url').notNull(), type: text('type').notNull(), credits: text('credits').notNull(), source: text('source').notNull(),
 alt: text('alt').notNull().default(''), position: integer('position').notNull().default(0),
}, t => [index('media_fiche').on(t.ficheId)]);
export const uploadedImages = pgTable('uploaded_images', {
 id: text('id').primaryKey(), mimeType: text('mime_type').notNull(), data: bytea('data'), byteSize: integer('byte_size').notNull(),
 storage: text('storage').notNull().default('database'),
 ficheId: text('fiche_id').references(() => fiches.id, { onDelete: 'cascade' }),
 createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }), createdAt: date('created_at'),
}, t => [index('uploaded_images_fiche').on(t.ficheId), index('uploaded_images_created_at').on(t.createdAt), check('uploaded_images_storage', sql`${t.storage} = 'r2' OR (${t.storage} = 'database' AND ${t.data} IS NOT NULL)`)]);
export const mediaAssets = pgTable('media_assets', {
 id: text('id').primaryKey(), name: text('name').notNull(), kind: text('kind').notNull(), mimeType: text('mime_type').notNull(),
 byteSize: integer('byte_size').notNull(), category: text('category').notNull(), chunkSize: integer('chunk_size').notNull(),
 chunkCount: integer('chunk_count').notNull(), status: text('status').notNull().default('uploading'),
 storage: text('storage').notNull().default('database'),
 createdBy: text('created_by').references(() => users.id, { onDelete: 'set null' }), createdAt: date('created_at'),
}, t => [index('media_assets_kind_category').on(t.kind, t.category), index('media_assets_created_at').on(t.createdAt), check('media_assets_storage', sql`${t.storage} IN ('database','r2')`)]);
export const mediaAssetChunks = pgTable('media_asset_chunks', {
 mediaId: text('media_id').notNull().references(() => mediaAssets.id, { onDelete: 'cascade' }),
 position: integer('position').notNull(), data: bytea('data').notNull(), byteSize: integer('byte_size').notNull(),
}, t => [primaryKey({columns:[t.mediaId,t.position]}), index('media_asset_chunks_media').on(t.mediaId)]);
/** Files to remove from R2. Filled by triggers when a media row disappears, even through a cascade. */
export const storageDeletions = pgTable('storage_deletions', { key: text('key').primaryKey(), createdAt: date('created_at') }).enableRLS();
export const pointsOfInterest = pgTable('points_of_interest', {
 id: text('id').primaryKey(), ficheId: text('fiche_id').notNull().references(() => fiches.id, { onDelete: 'cascade' }),
 label: text('label').notNull(), description: text('description').notNull(), yaw: real('yaw').notNull(), pitch: real('pitch').notNull(),
 position: integer('position').notNull().default(0),
}, t => [index('poi_fiche').on(t.ficheId)]);
export const requests = pgTable('requests', {
 id: text('id').primaryKey(), ficheId: text('fiche_id').references(() => fiches.id, { onDelete: 'set null' }),
 userId: text('user_id').references(() => users.id, { onDelete: 'set null' }), name: text('name').notNull(),
 email: text('email').notNull(), organization: text('organization').notNull().default(''), intent: text('intent').notNull(),
 message: text('message').notNull(), status: requestStatus('status').notNull().default('new'),
 fingerprint: text('fingerprint').notNull(), createdAt: date('created_at'), updatedAt: date('updated_at'),
}, t => [index('requests_user').on(t.userId), index('requests_fiche').on(t.ficheId), index('requests_date').on(t.createdAt)]);
export const auditLog = pgTable('audit_log', {
 id: text('id').primaryKey(), userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
 action: text('action').notNull(), target: text('target').notNull(), metadata: jsonb('metadata').notNull().default({}), createdAt: date('created_at'),
});
export const settings = pgTable('settings', { key: text('key').primaryKey(), value: jsonb('value').notNull(), updatedAt: date('updated_at') });
export const rateLimits = pgTable('rate_limits', { key: text('key').primaryKey(), count: integer('count').notNull(), expiresAt: date('expires_at') });

export const subscriptions=pgTable('subscriptions',{
 id:text('id').primaryKey(),name:text('name').notNull(),email:text('email').notNull(),organization:text('organization').notNull().default(''),
 offer:text('offer').notNull(),startsOn:pgDate('starts_on').notNull(),endsOn:pgDate('ends_on'),status:text('status').notNull().default('active'),notes:text('notes').notNull().default(''),
 version:integer('version').notNull().default(1),createdBy:text('created_by').references(()=>users.id,{onDelete:'set null'}),createdAt:date('created_at'),updatedAt:date('updated_at'),
},t=>[index('subscriptions_status_end').on(t.status,t.endsOn),check('subscriptions_status_check',sql`${t.status} IN ('pending','active','paused','ended','cancelled')`),check('subscriptions_dates_check',sql`${t.endsOn} IS NULL OR ${t.endsOn} >= ${t.startsOn}`)]);
export const pageVisuals=pgTable('page_visuals',{
 slot:text('slot').primaryKey(),value:jsonb('value'),version:integer('version').notNull().default(1),
 mediaId:text('media_id').references(()=>mediaAssets.id,{onDelete:'restrict'}),imageId:text('image_id').references(()=>uploadedImages.id,{onDelete:'restrict'}),
 updatedBy:text('updated_by').references(()=>users.id,{onDelete:'set null'}),updatedAt:date('updated_at'),
},t=>[index('page_visuals_media').on(t.mediaId),index('page_visuals_image').on(t.imageId)]);

export const newsArticles = pgTable('news_articles', {
 id: text('id').primaryKey(),
 title: text('title').notNull(),
 topic: text('topic').notNull(),
 summary: text('summary').notNull().default(''),
 body: text('body').notNull().default(''),
 imageId: text('image_id').references(()=>uploadedImages.id,{onDelete:'restrict'}),
 imageAlt: text('image_alt').notNull().default(''),
 imageCredit: text('image_credit').notNull().default(''),
 publishedAt: timestamp('published_at',{withTimezone:true,mode:'string'}),
 updatedAt: date('updated_at'),
 updatedBy: text('updated_by').references(()=>users.id,{onDelete:'set null'}),
 version: integer('version').notNull().default(1),
}, t=>[
 check('news_topic',sql`${t.topic} IN ('visua','metiers','territoires')`),
 index('news_published').on(t.publishedAt),
 index('news_image').on(t.imageId),
]);

/** Row level security closes the table to Supabase's public web API; the site connects as the owner. */
export const questions = pgTable('questions', {
 slug: text('slug').primaryKey(),
 content: jsonb('content').notNull(),
 imageId: text('image_id').references(()=>uploadedImages.id,{onDelete:'restrict'}),
 publishedAt: timestamp('published_at',{withTimezone:true,mode:'string'}),
 updatedAt: date('updated_at'),
 updatedBy: text('updated_by').references(()=>users.id,{onDelete:'set null'}),
 version: integer('version').notNull().default(1),
}, t=>[index('questions_image').on(t.imageId)]).enableRLS();

/** Categories (« rubrique ») and topics (« sujet ») changed or added in the dashboard. The built-in ones live in lib/library-terms.ts; a row with the same id replaces one of them. */
export const libraryTerms = pgTable('library_terms', {
 id: text('id').primaryKey(),
 kind: text('kind').notNull(),
 slug: text('slug').notNull(),
 parentId: text('parent_id'),
 label: text('label').notNull(),
 labelEn: text('label_en').notNull().default(''),
 description: text('description').notNull().default(''),
 position: integer('position').notNull().default(0),
 hidden: boolean('hidden').notNull().default(false),
 imageId: text('image_id').references(()=>uploadedImages.id,{onDelete:'restrict'}),
 updatedAt: date('updated_at'),
 updatedBy: text('updated_by').references(()=>users.id,{onDelete:'set null'}),
 version: integer('version').notNull().default(1),
}, t=>[check('library_terms_kind',sql`${t.kind} IN ('rubrique','sujet')`),uniqueIndex('library_terms_slug').on(t.kind,t.slug),index('library_terms_image').on(t.imageId)]).enableRLS();

/** One resource of the media library. Its main file is in media_assets; a gallery has its photos in library_item_images. */
export const libraryItems = pgTable('library_items', {
 id: text('id').primaryKey(),
 slug: text('slug').notNull().unique(),
 type: text('type').notNull(),
 title: text('title').notNull(),
 summary: text('summary').notNull().default(''),
 body: text('body').notNull().default(''),
 language: text('language').notNull().default('fr'),
 author: text('author').notNull().default(''),
 year: integer('year'),
 mediaId: text('media_id').references(()=>mediaAssets.id,{onDelete:'restrict'}),
 imageId: text('image_id').references(()=>uploadedImages.id,{onDelete:'restrict'}),
 rubrique: text('rubrique').notNull(),
 subjects: jsonb('subjects').$type<string[]>().notNull().default([]),
 keywords: jsonb('keywords').$type<string[]>().notNull().default([]),
 credit: text('credit').notNull().default(''),
 featured: boolean('featured').notNull().default(false),
 rightsConfirmed: boolean('rights_confirmed').notNull().default(false),
 publishedAt: timestamp('published_at',{withTimezone:true,mode:'string'}),
 archivedAt: timestamp('archived_at',{withTimezone:true,mode:'string'}),
 updatedAt: date('updated_at'),
 updatedBy: text('updated_by').references(()=>users.id,{onDelete:'set null'}),
 version: integer('version').notNull().default(1),
}, t=>[check('library_items_state',sql`${t.archivedAt} IS NULL OR ${t.publishedAt} IS NULL`),index('library_items_published').on(t.publishedAt),index('library_items_media').on(t.mediaId),index('library_items_image').on(t.imageId)]).enableRLS();

export const libraryItemImages = pgTable('library_item_images', {
 itemId: text('item_id').notNull().references(()=>libraryItems.id,{onDelete:'cascade'}),
 imageId: text('image_id').notNull().references(()=>uploadedImages.id,{onDelete:'restrict'}),
 position: integer('position').notNull(),
 caption: text('caption').notNull().default(''),
}, t=>[primaryKey({columns:[t.itemId,t.imageId]}),index('library_item_images_image').on(t.imageId)]).enableRLS();

/** The careers and destinations a resource is about. */
export const libraryItemFiches = pgTable('library_item_fiches', {
 itemId: text('item_id').notNull().references(()=>libraryItems.id,{onDelete:'cascade'}),
 ficheId: text('fiche_id').notNull().references(()=>fiches.id,{onDelete:'cascade'}),
}, t=>[primaryKey({columns:[t.itemId,t.ficheId]}),index('library_item_fiches_fiche').on(t.ficheId)]).enableRLS();

/** Daily totals only: nothing about the visitors is stored. */
export const libraryStats = pgTable('library_stats', {
 itemId: text('item_id').notNull().references(()=>libraryItems.id,{onDelete:'cascade'}),
 day: pgDate('day').notNull(),
 views: integer('views').notNull().default(0),
 downloads: integer('downloads').notNull().default(0),
}, t=>[primaryKey({columns:[t.itemId,t.day]})]).enableRLS();
