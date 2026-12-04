import { z } from "zod";
import { validateWithZod } from "./task.validator.js";

export const GraphUsersQuerySchema = z.object({
    pageSize: z.coerce
        .number()
        .int({ message: 'pageSize harus berupa bilangan bulat' })
        .min(1, { message: 'pageSize minimal 1' })
        .max(20, { message: 'pageSize maksimal 50' })
        .optional()
        .default(10),
    cursor: z
        .string()
        .trim()
        .min(1, { message: 'cursor tidak boleh kosong' })
        .max(1000, { message: 'cursor terlalu panjang' })
        .refine((val) => !/^https?:\/\//i.test(val) && !/\s/.test(val), {
            message: 'cursor tidak valid',
        })
        .optional(),
});

export type GraphUserQuery = z.infer<typeof GraphUsersQuerySchema>;

export const validateGraphUsersQuery = (input: unknown): GraphUserQuery => validateWithZod(GraphUsersQuerySchema, input);
