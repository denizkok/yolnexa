import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../lib/errors';
import { resetDemoData } from '../services/demoService';

export const demoRouter = Router();

const resetSchema = z.object({
  includeUserRecords: z.boolean().optional().default(false),
});

demoRouter.post(
  '/reset',
  asyncHandler(async (req, res) => {
    const parsed = resetSchema.parse(req.body ?? {});
    const result = await resetDemoData({
      includeUserRecords: parsed.includeUserRecords,
    });

    res.json({
      success: true,
      data: result,
    });
  })
);
