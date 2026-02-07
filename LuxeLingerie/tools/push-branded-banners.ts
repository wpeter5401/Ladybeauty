import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const { createBanner } = await import("../server/services/supabase-banners");

const banners = [
  {
    title: "Unveiling Confidence & Elegance",
    subtitle: "Lady Beauty • Signature Collection that turns everyday moments into a statement",
    image_url: "https://dummyimage.com/1600x600/111827/ffffff.png&text=Unveiling+Confidence+%26+Elegance",
    button_text: "Shop the Edit",
    button_link: "/",
    is_active: true,
    order: 1
  },
  {
    title: "Luxe Lace Edit",
    subtitle: "Soft, sculpted, and unforgettable — unveiling confidence & elegance",
    image_url: "https://dummyimage.com/1600x600/0f172a/ffffff.png&text=Luxe+Lace+Edit",
    button_text: "Explore New Arrivals",
    button_link: "/",
    is_active: true,
    order: 2
  },
  {
    title: "Everyday Confidence",
    subtitle: "Effortless comfort, elevated — confidence & elegance in every layer",
    image_url: "https://dummyimage.com/1600x600/1f2937/ffffff.png&text=Everyday+Confidence",
    button_text: "Discover Essentials",
    button_link: "/",
    is_active: true,
    order: 3
  }
];

try {
  const created = [];
  for (const banner of banners) {
    const result = await createBanner(banner);
    created.push(result);
  }

  console.log("✅ Created banners:");
  for (const banner of created) {
    console.log(`- #${banner.id}: ${banner.title}`);
  }
} catch (error) {
  console.error("❌ Failed to create banners:", error);
  process.exitCode = 1;
}
