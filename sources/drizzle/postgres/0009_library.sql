CREATE TABLE "library_item_fiches" (
	"item_id" text NOT NULL,
	"fiche_id" text NOT NULL,
	CONSTRAINT "library_item_fiches_item_id_fiche_id_pk" PRIMARY KEY("item_id","fiche_id")
);
--> statement-breakpoint
ALTER TABLE "library_item_fiches" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_item_images" (
	"item_id" text NOT NULL,
	"image_id" text NOT NULL,
	"position" integer NOT NULL,
	"caption" text DEFAULT '' NOT NULL,
	CONSTRAINT "library_item_images_item_id_image_id_pk" PRIMARY KEY("item_id","image_id")
);
--> statement-breakpoint
ALTER TABLE "library_item_images" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_items" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"type" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"language" text DEFAULT 'fr' NOT NULL,
	"author" text DEFAULT '' NOT NULL,
	"year" integer,
	"media_id" text,
	"image_id" text,
	"rubrique" text NOT NULL,
	"subjects" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"credit" text DEFAULT '' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"rights_confirmed" boolean DEFAULT false NOT NULL,
	"published_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "library_items_slug_unique" UNIQUE("slug"),
	CONSTRAINT "library_items_state" CHECK ("library_items"."archived_at" IS NULL OR "library_items"."published_at" IS NULL)
);
--> statement-breakpoint
ALTER TABLE "library_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_stats" (
	"item_id" text NOT NULL,
	"day" date NOT NULL,
	"views" integer DEFAULT 0 NOT NULL,
	"downloads" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "library_stats_item_id_day_pk" PRIMARY KEY("item_id","day")
);
--> statement-breakpoint
ALTER TABLE "library_stats" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "library_terms" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"slug" text NOT NULL,
	"parent_id" text,
	"label" text NOT NULL,
	"label_en" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"hidden" boolean DEFAULT false NOT NULL,
	"image_id" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text,
	"version" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "library_terms_kind" CHECK ("library_terms"."kind" IN ('rubrique','sujet'))
);
--> statement-breakpoint
ALTER TABLE "library_terms" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "library_item_fiches" ADD CONSTRAINT "library_item_fiches_item_id_library_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."library_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_item_fiches" ADD CONSTRAINT "library_item_fiches_fiche_id_fiches_id_fk" FOREIGN KEY ("fiche_id") REFERENCES "public"."fiches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_item_images" ADD CONSTRAINT "library_item_images_item_id_library_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."library_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_item_images" ADD CONSTRAINT "library_item_images_image_id_uploaded_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."uploaded_images"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_items" ADD CONSTRAINT "library_items_media_id_media_assets_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_items" ADD CONSTRAINT "library_items_image_id_uploaded_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."uploaded_images"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_items" ADD CONSTRAINT "library_items_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_stats" ADD CONSTRAINT "library_stats_item_id_library_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."library_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_terms" ADD CONSTRAINT "library_terms_image_id_uploaded_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."uploaded_images"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "library_terms" ADD CONSTRAINT "library_terms_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "library_item_fiches_fiche" ON "library_item_fiches" USING btree ("fiche_id");--> statement-breakpoint
CREATE INDEX "library_item_images_image" ON "library_item_images" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "library_items_published" ON "library_items" USING btree ("published_at");--> statement-breakpoint
CREATE INDEX "library_items_media" ON "library_items" USING btree ("media_id");--> statement-breakpoint
CREATE INDEX "library_items_image" ON "library_items" USING btree ("image_id");--> statement-breakpoint
CREATE UNIQUE INDEX "library_terms_slug" ON "library_terms" USING btree ("kind","slug");--> statement-breakpoint
CREATE INDEX "library_terms_image" ON "library_terms" USING btree ("image_id");--> statement-breakpoint
ALTER TABLE "media_assets" DROP CONSTRAINT "media_assets_kind_check";--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_kind_check" CHECK ("kind" IN ('video','document','audio','panorama'));
