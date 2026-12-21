import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_products_presentation3d" AS ENUM('photo', 'pack');
  CREATE TYPE "public"."enum__products_v_version_presentation3d" AS ENUM('photo', 'pack');
  CREATE TABLE "homepage_marquee_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "_homepage_v_version_marquee_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  ALTER TABLE "products" ADD COLUMN "presentation3d" "enum_products_presentation3d" DEFAULT 'photo';
  ALTER TABLE "_products_v" ADD COLUMN "version_presentation3d" "enum__products_v_version_presentation3d" DEFAULT 'photo';
  ALTER TABLE "homepage" ADD COLUMN "manifesto" varchar;
  ALTER TABLE "_homepage_v" ADD COLUMN "version_manifesto" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "experience_webgl" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "experience_smooth_scroll" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "experience_custom_cursor" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "experience_intro" boolean DEFAULT true;
  ALTER TABLE "site_settings" ADD COLUMN "experience_intro_tagline" varchar DEFAULT 'Manufacturing · Private Label · Export';
  ALTER TABLE "homepage_marquee_items" ADD CONSTRAINT "homepage_marquee_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."homepage"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_homepage_v_version_marquee_items" ADD CONSTRAINT "_homepage_v_version_marquee_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_homepage_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "homepage_marquee_items_order_idx" ON "homepage_marquee_items" USING btree ("_order");
  CREATE INDEX "homepage_marquee_items_parent_id_idx" ON "homepage_marquee_items" USING btree ("_parent_id");
  CREATE INDEX "_homepage_v_version_marquee_items_order_idx" ON "_homepage_v_version_marquee_items" USING btree ("_order");
  CREATE INDEX "_homepage_v_version_marquee_items_parent_id_idx" ON "_homepage_v_version_marquee_items" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "homepage_marquee_items" CASCADE;
  DROP TABLE "_homepage_v_version_marquee_items" CASCADE;
  ALTER TABLE "products" DROP COLUMN "presentation3d";
  ALTER TABLE "_products_v" DROP COLUMN "version_presentation3d";
  ALTER TABLE "homepage" DROP COLUMN "manifesto";
  ALTER TABLE "_homepage_v" DROP COLUMN "version_manifesto";
  ALTER TABLE "site_settings" DROP COLUMN "experience_webgl";
  ALTER TABLE "site_settings" DROP COLUMN "experience_smooth_scroll";
  ALTER TABLE "site_settings" DROP COLUMN "experience_custom_cursor";
  ALTER TABLE "site_settings" DROP COLUMN "experience_intro";
  ALTER TABLE "site_settings" DROP COLUMN "experience_intro_tagline";
  DROP TYPE "public"."enum_products_presentation3d";
  DROP TYPE "public"."enum__products_v_version_presentation3d";`)
}
