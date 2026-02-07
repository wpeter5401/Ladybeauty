import { config } from "dotenv";
import path from "path";

// Load environment variables FIRST - before any other imports
config({ path: path.resolve(process.cwd(), ".env.local") });
config({ path: path.resolve(process.cwd(), ".env") });

if (process.env.NODE_ENV !== "production") {
	console.log("📂 Environment loaded from:", process.cwd());
	console.log(
		"🔍 SUPABASE_URL:",
		process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ? "✓" : "✗"
	);
	console.log(
		"🔍 SUPABASE_SERVICE_ROLE:",
		process.env.SUPABASE_SERVICE_ROLE ?? process.env.VITE_SUPABASE_SERVICE_ROLE
			? "✓"
			: "✗"
	);
}
