
import { z } from 'zod';

export const loginSchema = z.object({
    email: z.string().trim().email('Please enter a valid email address'),
    password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z.object({
    name: z.string()
        .trim()
        .min(3, 'Name must contain at least 3 characters')
        .max(50, 'Name cannot exceed 50 characters'),

    email: z.string()
        .trim()
        .email('Please enter a valid email address'),

    password: z.string()
        .min(8, 'Password must contain at least 8 characters')
        .regex(/[A-Z]/, 'Add at least one uppercase letter (A-Z)')
        .regex(/[a-z]/, 'Add at least one lowercase letter (a-z)')
        .regex(/[0-9]/, 'Add at least one number (0-9)')
        .regex(/[^A-Za-z0-9]/, 'Add at least one special character (@, #, $)'),

    confirmPassword: z.string()
        .min(1, 'Please confirm your password'),
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    }
);

export type LoginFormData = z.infer<typeof loginSchema>;
export type RegisterFormData = z.infer<typeof registerSchema>;
