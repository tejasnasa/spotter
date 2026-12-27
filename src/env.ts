import { z } from "zod";

const aiModeSchema = z.enum(["live", "off", "fake"]).default("off");

const envSchema = z
  .object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DATABASE_URL_UNPOOLED: z.string().optional(),
    DEEPSEEK_API_KEY: z.string().optional(),
    DEEPSEEK_MODEL: z.string().min(1).default("deepseek-flash"),
    AI_MODE: aiModeSchema,
    AI_DAILY_CAP: z.coerce.number().int().min(0).max(10000).default(300),
    VERCEL_ENV: z.string().optional(),
    NODE_ENV: z.string().optional(),
  })
  .superRefine((val, ctx) => {
    const isProdDeployment =
      val.VERCEL_ENV === "production" ||
      (val.NODE_ENV === "production" && !val.VERCEL_ENV);

    if (isProdDeployment && val.AI_MODE === "fake") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["AI_MODE"],
        message: "AI_MODE=fake is not allowed in production deployments",
      });
    }

    if (val.AI_MODE === "live" && (!val.DEEPSEEK_API_KEY || val.DEEPSEEK_API_KEY.trim() === "")) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["DEEPSEEK_API_KEY"],
        message: "DEEPSEEK_API_KEY is required when AI_MODE=live",
      });
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const summary = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${summary}`);
  }
  return result.data;
}

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
