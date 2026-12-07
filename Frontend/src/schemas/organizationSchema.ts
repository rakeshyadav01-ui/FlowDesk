
import { z } from 'zod';

export const organizationSchema = z.object({
    name: z.string()
        .trim()
        .min(3, 'Organization name must be at least 3 characters')
        .max(100, 'Organization name cannot exceed 100 characters'),

    description: z.string()
        .max(500, 'Description cannot exceed 500 characters')
        .optional(),

    email: z.string()
        .trim()
        .email('Enter a valid email address')
        .or(z.literal(''))
        .optional(),

    address: z.string()
        .max(250, 'Address cannot exceed 250 characters')
        .optional(),
});

export type OrganizationFormData = z.infer<typeof organizationSchema>;
