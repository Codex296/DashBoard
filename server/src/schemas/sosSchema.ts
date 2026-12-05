import { z } from 'zod';

export const sosPacketSchema = z
  .object({
    packetId: z.string().trim().min(1, 'packetId is required'),
    senderNodeId: z.string().trim().min(1, 'senderNodeId is required'),
    senderName: z.string().trim().min(1, 'senderName is required'),
    message: z.string().min(1, 'message is required'),
    hopCount: z.number().int().nonnegative('hopCount must be a non-negative integer'),
    hopPath: z.array(z.string()),
    gatewayNodeId: z.string().trim().min(1, 'gatewayNodeId is required'),
    gatewayName: z.string().trim().min(1, 'gatewayName is required'),
    createdAtMs: z.number().int().nonnegative('createdAtMs must be a non-negative integer'),
    uploadedAtMs: z.number().int().nonnegative('uploadedAtMs must be a non-negative integer'),
    latitude: z
      .number()
      .finite()
      .min(-90, 'latitude must be >= -90')
      .max(90, 'latitude must be <= 90')
      .nullable()
      .optional()
      .transform((val) => val ?? null),
    longitude: z
      .number()
      .finite()
      .min(-180, 'longitude must be >= -180')
      .max(180, 'longitude must be <= 180')
      .nullable()
      .optional()
      .transform((val) => val ?? null),
    accuracyMeters: z
      .number()
      .finite()
      .nonnegative('accuracyMeters must be non-negative')
      .nullable()
      .optional()
      .transform((val) => val ?? null),
  })
  .passthrough();

export type SosPacketInput = z.infer<typeof sosPacketSchema>;
