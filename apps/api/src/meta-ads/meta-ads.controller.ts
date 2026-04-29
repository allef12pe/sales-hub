import { BadRequestException, Controller, Post, Body, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- NestJS DI requer value import
import { MetaAdsService } from "./meta-ads.service";
import { z } from "zod";

const InsightsBodySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dateFrom deve ser YYYY-MM-DD"),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dateTo deve ser YYYY-MM-DD"),
});

@UseGuards(JwtAuthGuard)
@Controller("meta-ads")
export class MetaAdsController {
  constructor(private readonly metaAds: MetaAdsService) {}

  /** POST /api/meta-ads/insights — passthrough para Meta Graph API */
  @Post("insights")
  async insights(@Body() body: unknown) {
    const parsed = InsightsBodySchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.metaAds.getInsights(parsed.data.dateFrom, parsed.data.dateTo);
  }
}
