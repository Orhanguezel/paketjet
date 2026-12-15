import { z } from "zod";

export const deletionRequestFormSchema = (accountEmail: string) =>
  z.object({
    confirm_email: z
      .string()
      .trim()
      .refine((v) => v.toLowerCase() === accountEmail.toLowerCase(), "Hesabının e-posta adresini aynen yaz."),
    reason: z.string().trim().max(500, "Not en fazla 500 karakter olabilir.").optional(),
    acknowledged: z.literal(true, { message: "Devam etmek için saklanacak kayıtları okuduğunu onayla." }),
  });
