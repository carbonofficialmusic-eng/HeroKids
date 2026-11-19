import { Router, type IRouter } from "express";
import { GetHandbookParams } from "@workspace/api-zod";
import { ObjectStorageService } from "../objectStorage";
import { handbookFiles, handbookObjectPath } from "../lib/handbooks";
import { logger } from "../lib/logger";

const router: IRouter = Router();
const storage = new ObjectStorageService();

// Public product documentation: no family data or sign-in is needed to save a PDF.
router.get(["/handbooks/:language", "/handbooks/:language/download"], async (req, res): Promise<void> => {
  const params = GetHandbookParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid handbook request" });
    return;
  }

  try {
    const { language } = params.data;
    const file = await storage.searchPublicObject(handbookObjectPath(language));
    if (!file) {
      res.status(404).json({ error: "Handbook not found" });
      return;
    }
    const [metadata] = await file.getMetadata();
    res.set({
      "Content-Type": "application/pdf",
      "Content-Length": String(metadata.size),
      "Content-Disposition": `${req.path.endsWith("/download") ? "attachment" : "inline"}; filename="${handbookFiles[language]}"`,
      "Content-Language": language === "zh" ? "zh-CN" : language === "pt" ? "pt-PT" : language,
      "Cache-Control": "public, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    });
    file.createReadStream()
      .on("error", (error) => {
        (req.log ?? logger).error({ err: error }, "Handbook stream failed");
        if (!res.headersSent) {
          res.removeHeader("Content-Length");
          res.removeHeader("Content-Disposition");
          res.removeHeader("Content-Language");
          res.set("Cache-Control", "no-store");
          res.status(503).json({ error: "Handbook temporarily unavailable" });
        } else {
          res.destroy();
        }
      })
      .pipe(res);
  } catch (error) {
    (req.log ?? logger).error({ err: error }, "Handbook download failed");
    res.status(503).set("Cache-Control", "no-store").json({ error: "Handbook temporarily unavailable" });
  }
});

export default router;
