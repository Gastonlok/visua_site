CREATE TABLE "storage_deletions" (
	"key" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "storage_deletions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "uploaded_images" ALTER COLUMN "data" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "storage" text DEFAULT 'database' NOT NULL;--> statement-breakpoint
ALTER TABLE "uploaded_images" ADD COLUMN "storage" text DEFAULT 'database' NOT NULL;--> statement-breakpoint
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_storage" CHECK ("media_assets"."storage" IN ('database','r2'));--> statement-breakpoint
ALTER TABLE "uploaded_images" ADD CONSTRAINT "uploaded_images_storage" CHECK ("uploaded_images"."storage" = 'r2' OR ("uploaded_images"."storage" = 'database' AND "uploaded_images"."data" IS NOT NULL));--> statement-breakpoint
CREATE FUNCTION "public"."queue_storage_deletion"() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
	INSERT INTO public.storage_deletions (key) VALUES (TG_ARGV[0] || OLD.id) ON CONFLICT (key) DO NOTHING;
	RETURN OLD;
END
$$;--> statement-breakpoint
CREATE TRIGGER "media_assets_storage_deletion" AFTER DELETE ON "media_assets" FOR EACH ROW WHEN (OLD.storage = 'r2') EXECUTE FUNCTION "public"."queue_storage_deletion"('media/');--> statement-breakpoint
CREATE TRIGGER "uploaded_images_storage_deletion" AFTER DELETE ON "uploaded_images" FOR EACH ROW WHEN (OLD.storage = 'r2') EXECUTE FUNCTION "public"."queue_storage_deletion"('images/');
