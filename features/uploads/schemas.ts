import { z } from 'zod';

import { ACCEPTED_IMAGE_TYPES, type AllowedImageType } from './constants';

export const uploadTypeSchema = z.enum(['profile', 'project']);

export const presignedUrlRequestSchema = z.object({
  type: uploadTypeSchema,
  filename: z.string().max(255),
  contentType: z.enum(
    ACCEPTED_IMAGE_TYPES as [AllowedImageType, ...AllowedImageType[]],
    { error: 'Only PNG, JPEG, WebP or GIF images are allowed' }
  ),
  entityId: z.string().optional(),
});

export const confirmUploadSchema = z.object({
  key: z.string().max(512),
  type: uploadTypeSchema,
  entityId: z.string().optional(),
});

export const deleteUploadSchema = z.object({
  type: uploadTypeSchema,
  entityId: z.string(),
});

export type PresignedUrlRequest = z.infer<typeof presignedUrlRequestSchema>;
export type ConfirmUpload = z.infer<typeof confirmUploadSchema>;
export type DeleteUpload = z.infer<typeof deleteUploadSchema>;
